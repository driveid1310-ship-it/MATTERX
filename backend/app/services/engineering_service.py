"""Phase 10 — Engineering Intelligence & Transparent Sustainability Service.

Operates strictly on real, curated MaterialProperty and EnvironmentalMetric rows.
Never fabricates missing scientific measurements or labels partial LCI data as a complete LCA.
"""

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    EnvironmentalMetric,
    Material,
    MaterialCategory,
    MaterialProperty,
)

EVIDENCE_RANK = {
    "low": 1,
    "moderate": 2,
    "high": 3,
}

SAFETY_RANK = {
    "general_educational": 1,
    "laboratory_process": 2,
    "industrial_process": 3,
    "unknown_insufficient": 4,
    "hazardous_restricted": 5,
}

METHODOLOGY_DISCLOSURE = (
    "Engineering screening and substitution outputs are derived exclusively from curated "
    "MATTERX property records and attributed environmental metrics. Missing properties are "
    "reported as unavailable rather than interpolated. Partial cradle-to-gate LCI entries "
    "do NOT constitute a complete ISO 14040/14044 life-cycle assessment (LCA)."
)


def _extract_numeric_summary(prop: MaterialProperty) -> dict | None:
    """Return exact numeric bounds/midpoint from a real MaterialProperty row."""
    if prop.value_numeric is not None:
        val = float(prop.value_numeric)
        return {
            "midpoint": val,
            "min": val,
            "max": val,
            "is_range": False,
            "raw_name": prop.property_name,
            "unit": prop.unit,
            "test_condition": prop.test_condition,
            "uncertainty": prop.uncertainty,
            "confidence_level": prop.confidence_level,
            "data_origin": prop.data_origin,
        }
    if prop.value_min is not None or prop.value_max is not None:
        lo = float(prop.value_min) if prop.value_min is not None else float(prop.value_max)  # type: ignore[arg-type]
        hi = float(prop.value_max) if prop.value_max is not None else float(prop.value_min)  # type: ignore[arg-type]
        return {
            "midpoint": round((lo + hi) / 2.0, 4),
            "min": lo,
            "max": hi,
            "is_range": lo != hi,
            "raw_name": prop.property_name,
            "unit": prop.unit,
            "test_condition": prop.test_condition,
            "uncertainty": prop.uncertainty,
            "confidence_level": prop.confidence_level,
            "data_origin": prop.data_origin,
        }
    return None


def _extract_canonical_properties(props: list[MaterialProperty]) -> dict:
    """Map real MaterialProperty rows into canonical comparable slots without fabricating values."""
    density = None
    melting_c = None
    tg_c = None
    chemical_notes: list[dict] = []
    electrical_notes: list[dict] = []

    for p in props:
        name_l = p.property_name.lower()
        unit_l = (p.unit or "").lower()

        if "density" in name_l and ("g/cm" in unit_l or "g/cm³" in unit_l):
            parsed = _extract_numeric_summary(p)
            if parsed and density is None:
                density = parsed
        elif any(k in name_l for k in ("melting", "softening")) and ("°c" in unit_l or "c" == unit_l):
            parsed = _extract_numeric_summary(p)
            if parsed and melting_c is None:
                melting_c = parsed
        elif ("glass transition" in name_l or "(tg" in name_l) and ("°c" in unit_l or "c" == unit_l):
            parsed = _extract_numeric_summary(p)
            if parsed and tg_c is None:
                tg_c = parsed

        if p.property_group == "chemical":
            chemical_notes.append(
                {
                    "name": p.property_name,
                    "value": p.value_text if p.value_text else p.value_numeric,
                    "unit": p.unit,
                    "confidence_level": p.confidence_level,
                }
            )
        elif p.property_group == "electrical":
            electrical_notes.append(
                {
                    "name": p.property_name,
                    "value": p.value_text if p.value_text else p.value_numeric,
                    "unit": p.unit,
                    "confidence_level": p.confidence_level,
                }
            )

    missing_slots: list[str] = []
    if density is None:
        missing_slots.append("density_g_cm3")
    if melting_c is None:
        missing_slots.append("melting_or_softening_c")
    if tg_c is None:
        missing_slots.append("glass_transition_c")

    return {
        "density_g_cm3": density,
        "melting_or_softening_c": melting_c,
        "glass_transition_c": tg_c,
        "chemical_properties": chemical_notes,
        "electrical_properties": electrical_notes,
        "missing_properties": missing_slots,
    }


def _summarize_metrics(metrics: list[EnvironmentalMetric]) -> dict:
    quantitative: list[dict] = []
    qualitative: list[dict] = []
    for m in metrics:
        entry = {
            "id": m.id,
            "metric_name": m.metric_name,
            "value_numeric": m.value_numeric,
            "unit": m.unit,
            "scope": m.scope,
            "geographic_scope": m.geographic_scope,
            "qualitative_assessment": m.qualitative_assessment,
            "uncertainty_note": m.uncertainty_note,
            "is_verified_quantitative": m.is_verified_quantitative,
        }
        if m.is_verified_quantitative and m.value_numeric is not None:
            quantitative.append(entry)
        else:
            qualitative.append(entry)

    return {
        "quantitative_lci": quantitative,
        "qualitative_assessments": qualitative,
        "has_quantitative_lci": len(quantitative) > 0,
        "lca_completeness": "partial_cradle_to_gate_lci" if quantitative else "qualitative_only",
    }


def _build_engineering_profile(mat: Material, category_names: dict[str, str]) -> dict:
    canon = _extract_canonical_properties(list(mat.properties))
    env = _summarize_metrics(list(mat.environmental_metrics))
    routes_count = len(mat.transformation_routes)
    hazards_count = len(mat.hazards)

    if routes_count >= 2:
        recyclability_tier = "multiple_documented_pathways"
    elif routes_count == 1:
        recyclability_tier = "single_documented_pathway"
    else:
        recyclability_tier = "no_pathway_documented"

    return {
        "id": mat.id,
        "slug": mat.slug,
        "name": mat.name,
        "category": mat.category,
        "category_name": category_names.get(mat.category, mat.category),
        "chemical_formula": mat.chemical_formula,
        "cas_number": mat.cas_number,
        "resin_identification_code": mat.resin_identification_code,
        "safety_classification": mat.safety_classification,
        "evidence_quality": mat.evidence_quality,
        "composition_completeness": mat.composition_completeness,
        "routes_count": routes_count,
        "hazards_count": hazards_count,
        "recyclability_indicator": recyclability_tier,
        "recycling_overview": mat.recycling_overview,
        "uncertainty_notes": mat.uncertainty_notes,
        "properties": canon,
        "sustainability": env,
    }


def _load_materials_with_engineering_data(db: Session) -> tuple[list[Material], dict[str, str]]:
    cats = db.execute(select(MaterialCategory.slug, MaterialCategory.name)).all()
    category_names = {slug: name for slug, name in cats}
    mats = list(
        db.scalars(
            select(Material).options(
                selectinload(Material.properties),
                selectinload(Material.environmental_metrics),
                selectinload(Material.transformation_routes),
                selectinload(Material.hazards),
            )
        ).all()
    )
    return mats, category_names


def _range_overlaps(slot: dict | None, lo: float | None, hi: float | None) -> bool:
    if lo is None and hi is None:
        return True
    if slot is None:
        return False
    s_min = float(slot["min"])
    s_max = float(slot["max"])
    if lo is not None and s_max < lo:
        return False
    if hi is not None and s_min > hi:
        return False
    return True


def screen_materials(
    db: Session,
    *,
    category: str | None = None,
    safety_classification: str | None = None,
    min_evidence_quality: str | None = None,
    has_quantitative_lci: bool | None = None,
    has_routes: bool | None = None,
    density_min: float | None = None,
    density_max: float | None = None,
    melting_min: float | None = None,
    melting_max: float | None = None,
    tg_min: float | None = None,
    tg_max: float | None = None,
) -> dict:
    mats, cat_names = _load_materials_with_engineering_data(db)
    min_ev_rank = EVIDENCE_RANK.get(min_evidence_quality, 0) if min_evidence_quality else 0

    filtered: list[dict] = []
    for mat in mats:
        if category and mat.category != category:
            continue
        if safety_classification and mat.safety_classification != safety_classification:
            continue
        if min_ev_rank and EVIDENCE_RANK.get(mat.evidence_quality, 0) < min_ev_rank:
            continue

        profile = _build_engineering_profile(mat, cat_names)
        if has_quantitative_lci is True and not profile["sustainability"]["has_quantitative_lci"]:
            continue
        if has_quantitative_lci is False and profile["sustainability"]["has_quantitative_lci"]:
            continue
        if has_routes is True and profile["routes_count"] == 0:
            continue
        if has_routes is False and profile["routes_count"] > 0:
            continue
        if not _range_overlaps(profile["properties"]["density_g_cm3"], density_min, density_max):
            continue
        if not _range_overlaps(profile["properties"]["melting_or_softening_c"], melting_min, melting_max):
            continue
        if not _range_overlaps(profile["properties"]["glass_transition_c"], tg_min, tg_max):
            continue

        filtered.append(profile)

    filtered.sort(key=lambda x: (-int(x["sustainability"]["has_quantitative_lci"]), -x["routes_count"], x["name"]))
    return {
        "total": len(filtered),
        "items": filtered,
        "methodology_disclosure": METHODOLOGY_DISCLOSURE,
        "filters_applied": {
            "category": category,
            "safety_classification": safety_classification,
            "min_evidence_quality": min_evidence_quality,
            "has_quantitative_lci": has_quantitative_lci,
            "has_routes": has_routes,
            "density_min": density_min,
            "density_max": density_max,
            "melting_min": melting_min,
            "melting_max": melting_max,
            "tg_min": tg_min,
            "tg_max": tg_max,
        },
    }


def _compute_delta(target_slot: dict | None, alt_slot: dict | None) -> float | None:
    if target_slot is None or alt_slot is None:
        return None
    return round(float(alt_slot["midpoint"]) - float(target_slot["midpoint"]), 4)


def get_material_substitutions(
    db: Session,
    material_ref: str,
    *,
    priority: str = "balanced",
    limit: int = 6,
) -> dict | None:
    mats, cat_names = _load_materials_with_engineering_data(db)
    target_mat = next(
        (m for m in mats if m.slug == material_ref or m.id == material_ref),
        None,
    )
    if target_mat is None:
        return None

    target = _build_engineering_profile(target_mat, cat_names)
    candidates: list[dict] = []

    for mat in mats:
        if mat.id == target_mat.id:
            continue
        alt = _build_engineering_profile(mat, cat_names)

        d_density = _compute_delta(
            target["properties"]["density_g_cm3"],
            alt["properties"]["density_g_cm3"],
        )
        d_melting = _compute_delta(
            target["properties"]["melting_or_softening_c"],
            alt["properties"]["melting_or_softening_c"],
        )
        d_tg = _compute_delta(
            target["properties"]["glass_transition_c"],
            alt["properties"]["glass_transition_c"],
        )

        # Transparent, deterministic rubric — never represents a black-box scientific score
        score = 0
        trade_offs: list[str] = []
        if alt["category"] == target["category"]:
            score += 4
            trade_offs.append("Same material family")
        if alt["routes_count"] > target["routes_count"]:
            score += 2
            trade_offs.append(f"More documented pathways ({alt['routes_count']} vs {target['routes_count']})")
        elif alt["routes_count"] > 0:
            score += 1
        if alt["sustainability"]["has_quantitative_lci"]:
            score += 3 if priority == "sustainability" else 2
            trade_offs.append("Has verified quantitative LCI benchmark")
        if SAFETY_RANK.get(alt["safety_classification"], 4) < SAFETY_RANK.get(target["safety_classification"], 4):
            score += 2
            trade_offs.append("Lower hazard tier than baseline")
        elif SAFETY_RANK.get(alt["safety_classification"], 4) > SAFETY_RANK.get(target["safety_classification"], 4):
            trade_offs.append("Higher hazard classification — verify controls")
        if d_density is not None:
            if priority == "lightweight" and d_density < 0:
                score += 3
                trade_offs.append(f"Lower density ({d_density:+.3g} g/cm³)")
            elif d_density > 0:
                trade_offs.append(f"Higher density ({d_density:+.3g} g/cm³)")
            elif d_density < 0:
                trade_offs.append(f"Lower density ({d_density:+.3g} g/cm³)")
        if d_melting is not None:
            if priority == "thermal" and d_melting > 0:
                score += 3
            trade_offs.append(f"Melting/softening delta ({d_melting:+.1f} °C)")
        if alt["evidence_quality"] == "high":
            score += 1

        if score <= 0:
            continue

        candidates.append(
            {
                "material": alt,
                "suitability_rank_points": score,
                "property_deltas": {
                    "density_g_cm3_delta": d_density,
                    "melting_or_softening_c_delta": d_melting,
                    "glass_transition_c_delta": d_tg,
                },
                "trade_offs": trade_offs if trade_offs else ["Different material class; manual engineering validation required"],
                "data_completeness_warning": (
                    f"Missing {len(alt['properties']['missing_properties'])} canonical property slot(s)"
                    if alt["properties"]["missing_properties"]
                    else None
                ),
            }
        )

    candidates.sort(key=lambda c: (-c["suitability_rank_points"], c["material"]["name"]))
    return {
        "target": target,
        "priority": priority,
        "total_candidates": len(candidates),
        "alternatives": candidates[:limit],
        "methodology_disclosure": METHODOLOGY_DISCLOSURE,
        "assumptions": [
            "Ranking points are transparent heuristic sorting aids, NOT validated engineering safety approvals.",
            "Property deltas use midpoint of reported range when a material lists min/max bounds.",
            "Partial quantitative LCI data is never extrapolated to cover unmeasured life-cycle stages.",
        ],
    }


def compare_materials_engineering(db: Session, material_refs: list[str]) -> tuple[dict | None, str | None]:
    unique_refs: list[str] = []
    for ref in material_refs:
        clean = ref.strip()
        if clean and clean not in unique_refs:
            unique_refs.append(clean)

    if len(unique_refs) < 2 or len(unique_refs) > 4:
        return None, "Provide between 2 and 4 distinct material slugs or IDs."

    cats = db.execute(select(MaterialCategory.slug, MaterialCategory.name)).all()
    cat_names = {slug: name for slug, name in cats}

    mats = list(
        db.scalars(
            select(Material)
            .options(
                selectinload(Material.properties),
                selectinload(Material.environmental_metrics),
                selectinload(Material.transformation_routes),
                selectinload(Material.hazards),
            )
            .where(or_(Material.slug.in_(unique_refs), Material.id.in_(unique_refs)))
        ).all()
    )
    by_key: dict[str, Material] = {}
    for m in mats:
        by_key[m.slug] = m
        by_key[m.id] = m

    ordered: list[dict] = []
    missing_refs: list[str] = []
    for ref in unique_refs:
        found = by_key.get(ref)
        if not found:
            missing_refs.append(ref)
        else:
            ordered.append(_build_engineering_profile(found, cat_names))

    if missing_refs:
        return None, f"Unknown material reference(s): {', '.join(missing_refs)}."

    quant_total = sum(len(m["sustainability"]["quantitative_lci"]) for m in ordered)
    qual_total = sum(len(m["sustainability"]["qualitative_assessments"]) for m in ordered)
    missing_lci = sum(1 for m in ordered if not m["sustainability"]["has_quantitative_lci"])

    return (
        {
            "materials": ordered,
            "summary": {
                "quantitative_lci_count": quant_total,
                "qualitative_assessment_count": qual_total,
                "materials_without_quantitative_lci": missing_lci,
                "all_complete_lca": False,
            },
            "methodology_disclosure": METHODOLOGY_DISCLOSURE,
            "assumptions": [
                "Each quantitative LCI metric retains its original functional unit, system boundary, and geography.",
                "Direct cross-material GWP comparisons are valid ONLY when system boundary and functional unit match.",
                "Missing property or LCI entries are intentionally left null/unavailable.",
            ],
        },
        None,
    )

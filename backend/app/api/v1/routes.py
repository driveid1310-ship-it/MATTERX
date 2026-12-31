from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas import (
    RouteCompareRequest,
    RouteCompareResponse,
    RouteListResponse,
    TransformationRouteDetailOut,
)
from app.services.transformation_service import compare_routes, get_route_detail_dict, list_routes

router = APIRouter(prefix="/routes", tags=["Transformation Routes"])


@router.get("", response_model=RouteListResponse, summary="List and filter transformation routes")
def get_routes(
    material: str | None = Query(default=None, max_length=120),
    process_category: str | None = Query(default=None, max_length=32),
    maturity_level: str | None = Query(default=None, max_length=32),
    safety_classification: str | None = Query(default=None, max_length=48),
    evidence_basis: str | None = Query(default=None, max_length=48),
    q: str | None = Query(default=None, max_length=200),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> RouteListResponse:
    items, total = list_routes(
        db,
        material_ref=material,
        process_category=process_category,
        maturity_level=maturity_level,
        safety_classification=safety_classification,
        evidence_basis=evidence_basis,
        q=q,
        limit=limit,
        offset=offset,
    )
    return RouteListResponse(items=items, total=total, limit=limit, offset=offset)


@router.post("/compare", response_model=RouteCompareResponse, summary="Compare 2 to 4 transformation routes side-by-side")
def post_compare_routes(
    payload: RouteCompareRequest,
    db: Session = Depends(get_db),
) -> RouteCompareResponse:
    routes, notes = compare_routes(db, payload.route_ids)
    if len(routes) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least two valid distinct transformation routes are required for comparison.",
        )
    return RouteCompareResponse(routes=routes, comparison_notes=notes)


@router.get("/{route_ref}/feasibility", summary="Assess transformation route feasibility, constraints, and environmental evidence")
def get_route_feasibility(
    route_ref: str,
    db: Session = Depends(get_db),
) -> dict:
    detail = get_route_detail_dict(db, route_ref)
    if not detail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transformation route '{route_ref}' was not found.",
        )

    mat_slug = detail["primary_material_slug"]
    all_for_material, _ = list_routes(db, material_ref=mat_slug, limit=24, offset=0)
    alternatives = [
        {
            "slug": r["slug"],
            "title": r["title"],
            "process_category": r["process_category"],
            "maturity_level": r["maturity_level"],
            "evidence_basis": r["evidence_basis"],
            "safety_classification": r["safety_classification"],
        }
        for r in all_for_material
        if r["slug"] != detail["slug"]
    ]

    env_metrics = detail.get("environmental_metrics") or []
    serialized_env = [
        {
            "metric_name": m.metric_name,
            "scope": m.scope,
            "value_numeric": float(m.value_numeric) if m.value_numeric is not None else None,
            "unit": m.unit,
            "qualitative_assessment": m.qualitative_assessment,
            "uncertainty_note": m.uncertainty_note,
            "is_verified_quantitative": bool(m.is_verified_quantitative),
            "geographic_scope": m.geographic_scope,
        }
        for m in env_metrics
    ]
    quantitative_env = [m for m in serialized_env if m["is_verified_quantitative"]]
    qualitative_env = [m for m in serialized_env if not m["is_verified_quantitative"]]

    input_constraints = [
        {
            "input_name": inp.input_name,
            "role": inp.role,
            "purity_requirement": inp.purity_requirement,
            "contamination_tolerance": inp.contamination_tolerance,
        }
        for inp in (detail.get("inputs") or [])
    ]

    hazards = [
        {
            "hazard_category": h.hazard_category,
            "severity": h.severity,
            "title": h.title,
            "description": h.description,
        }
        for h in (detail.get("hazards") or [])
    ]

    safety_controls = [
        {
            "control_level": sc.control_level,
            "title": sc.title,
            "description": sc.description,
        }
        for sc in (detail.get("safety_controls") or [])
    ]

    sources = []
    seen_src_ids: set[str] = set()
    for ev in detail.get("evidence") or []:
        s = getattr(ev, "source", None)
        if s is not None and s.id not in seen_src_ids:
            seen_src_ids.add(s.id)
            sources.append(
                {
                    "id": s.id,
                    "title": s.title,
                    "authors_or_org": s.authors_or_org,
                    "source_type": s.source_type,
                    "publisher": s.publisher,
                    "publication_date": s.publication_date,
                    "doi": s.doi,
                    "url": s.url,
                }
            )

    maturity = detail.get("maturity_level")
    if maturity == "commercial":
        maturity_interpretation = "Industrially practiced route where feedstock sorting and facility controls are established."
    elif maturity == "pilot":
        maturity_interpretation = "Pilot-scale demonstration; commercial economics and long-term consistency remain under evaluation."
    else:
        maturity_interpretation = "Laboratory or emerging research concept; NOT a commercially proven industrial process."

    return {
        "route_slug": detail["slug"],
        "title": detail["title"],
        "primary_material_slug": mat_slug,
        "process_category": detail["process_category"],
        "maturity_level": maturity,
        "maturity_interpretation": maturity_interpretation,
        "scale_suitability": detail.get("scale_suitability"),
        "safety_classification": detail.get("safety_classification"),
        "evidence_basis": detail.get("evidence_basis"),
        "evidence_quality": detail.get("evidence_quality"),
        "geographic_applicability": detail.get("geographic_applicability"),
        "regulatory_notes": detail.get("regulatory_notes"),
        "energy_considerations": detail.get("energy_considerations"),
        "limitations": detail.get("limitations"),
        "uncertainty_notes": detail.get("uncertainty_notes"),
        "input_constraints": input_constraints,
        "hazards": hazards,
        "safety_controls": safety_controls,
        "environmental_evidence": {
            "quantitative_lci_count": len(quantitative_env),
            "qualitative_observation_count": len(qualitative_env),
            "quantitative_metrics": quantitative_env,
            "qualitative_observations": qualitative_env,
            "lca_boundary_disclosure": (
                "Partial LCI or qualitative environmental observations only. "
                "Do NOT represent a complete ISO 14040/14044 life-cycle assessment (LCA)."
            ),
        },
        "source_count": len(sources),
        "sources": sources,
        "alternative_routes": alternatives,
    }


@router.get("/{route_ref}", response_model=TransformationRouteDetailOut, summary="Get transformation route detail and React Flow graph")
def get_route_detail(
    route_ref: str,
    db: Session = Depends(get_db),
) -> dict:
    detail = get_route_detail_dict(db, route_ref)
    if not detail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transformation route '{route_ref}' was not found.",
        )
    return detail

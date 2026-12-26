from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    EvidenceLink,
    Material,
    MaterialAlias,
    MaterialCategory,
    TransformationRoute,
)


def list_categories_with_counts(db: Session) -> list[dict]:
    """Return active material categories ordered by display_order with material counts."""
    counts_sub = (
        select(Material.category, func.count(Material.id).label("cnt"))
        .group_by(Material.category)
        .subquery()
    )
    stmt = (
        select(MaterialCategory, func.coalesce(counts_sub.c.cnt, 0))
        .outerjoin(counts_sub, MaterialCategory.slug == counts_sub.c.category)
        .where(MaterialCategory.is_active.is_(True))
        .order_by(MaterialCategory.display_order.asc(), MaterialCategory.name.asc())
    )
    rows = db.execute(stmt).all()
    return [
        {
            "slug": cat.slug,
            "name": cat.name,
            "description": cat.description,
            "icon_name": cat.icon_name,
            "display_order": cat.display_order,
            "material_count": int(cnt),
        }
        for cat, cnt in rows
    ]


def _build_material_summary(
    mat: Material,
    category_names: dict[str, str],
    route_counts: dict[str, int],
) -> dict:
    return {
        "id": mat.id,
        "slug": mat.slug,
        "name": mat.name,
        "category": mat.category,
        "category_name": category_names.get(mat.category, mat.category),
        "chemical_name": mat.chemical_name,
        "chemical_formula": mat.chemical_formula,
        "cas_number": mat.cas_number,
        "resin_identification_code": mat.resin_identification_code,
        "composition_completeness": mat.composition_completeness,
        "summary": mat.summary,
        "safety_classification": mat.safety_classification,
        "evidence_quality": mat.evidence_quality,
        "data_origin": mat.data_origin,
        "is_featured": mat.is_featured,
        "aliases": [a.alias for a in mat.aliases],
        "routes_count": route_counts.get(mat.id, 0),
    }


def list_materials(
    db: Session,
    *,
    q: str | None = None,
    category: str | None = None,
    safety_classification: str | None = None,
    evidence_quality: str | None = None,
    composition_completeness: str | None = None,
    has_routes: bool | None = None,
    featured: bool | None = None,
    sort_by: str = "featured_name",
    limit: int = 24,
    offset: int = 0,
) -> tuple[list[dict], int]:
    """Search, filter, sort, and paginate material profiles."""
    stmt: Select[tuple[Material]] = select(Material).options(selectinload(Material.aliases))

    if category:
        stmt = stmt.where(Material.category == category.strip())
    if safety_classification:
        stmt = stmt.where(Material.safety_classification == safety_classification.strip())
    if evidence_quality:
        stmt = stmt.where(Material.evidence_quality == evidence_quality.strip())
    if composition_completeness:
        stmt = stmt.where(Material.composition_completeness == composition_completeness.strip())
    if has_routes is not None:
        routed_ids = select(TransformationRoute.primary_material_id).distinct()
        stmt = stmt.where(Material.id.in_(routed_ids) if has_routes else ~Material.id.in_(routed_ids))
    if featured is not None:
        stmt = stmt.where(Material.is_featured.is_(featured))

    if q and q.strip():
        term = f"%{q.strip()}%"
        alias_match = (
            select(MaterialAlias.material_id)
            .where(MaterialAlias.alias.ilike(term))
        )
        stmt = stmt.where(
            or_(
                Material.name.ilike(term),
                Material.slug.ilike(term),
                Material.chemical_name.ilike(term),
                Material.chemical_formula.ilike(term),
                Material.cas_number.ilike(term),
                Material.iupac_name.ilike(term),
                Material.resin_identification_code.ilike(term),
                Material.summary.ilike(term),
                Material.id.in_(alias_match),
            )
        )

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = int(db.scalar(count_stmt) or 0)

    if sort_by == "name_asc":
        stmt = stmt.order_by(Material.name.asc())
    elif sort_by == "name_desc":
        stmt = stmt.order_by(Material.name.desc())
    elif sort_by == "category":
        stmt = stmt.order_by(Material.category.asc(), Material.name.asc())
    elif sort_by == "evidence":
        stmt = stmt.order_by(Material.evidence_quality.asc(), Material.name.asc())
    else:
        stmt = stmt.order_by(Material.is_featured.desc(), Material.name.asc())

    materials = list(db.scalars(stmt.limit(limit).offset(offset)).all())

    cat_rows = db.execute(select(MaterialCategory.slug, MaterialCategory.name)).all()
    category_names = {slug: name for slug, name in cat_rows}

    route_rows = db.execute(
        select(TransformationRoute.primary_material_id, func.count(TransformationRoute.id))
        .group_by(TransformationRoute.primary_material_id)
    ).all()
    route_counts = {mat_id: int(cnt) for mat_id, cnt in route_rows}

    items = [_build_material_summary(m, category_names, route_counts) for m in materials]
    return items, total


def get_material_by_ref(db: Session, material_ref: str) -> Material | None:
    """Resolve a material by UUID or slug with eager-loaded scientific relationships."""
    stmt = (
        select(Material)
        .options(
            selectinload(Material.category_ref),
            selectinload(Material.aliases),
            selectinload(Material.compositions),
            selectinload(Material.properties),
            selectinload(Material.hazards),
            selectinload(Material.safety_controls),
            selectinload(Material.environmental_metrics),
            selectinload(Material.transformation_routes),
        )
        .where(or_(Material.id == material_ref, Material.slug == material_ref))
    )
    return db.scalar(stmt)


def get_material_detail_dict(db: Session, material_ref: str) -> dict | None:
    """Assemble full structured MaterialDetailOut dictionary with source evidence."""
    mat = get_material_by_ref(db, material_ref)
    if not mat:
        return None

    ev_stmt = (
        select(EvidenceLink)
        .options(selectinload(EvidenceLink.source))
        .where(
            EvidenceLink.entity_type == "material",
            EvidenceLink.entity_id == mat.id,
        )
    )
    evidence_links = list(db.scalars(ev_stmt).all())

    return {
        "id": mat.id,
        "slug": mat.slug,
        "name": mat.name,
        "category": mat.category,
        "category_name": mat.category_ref.name if mat.category_ref else mat.category,
        "chemical_name": mat.chemical_name,
        "chemical_formula": mat.chemical_formula,
        "cas_number": mat.cas_number,
        "pubchem_cid": mat.pubchem_cid,
        "iupac_name": mat.iupac_name,
        "resin_identification_code": mat.resin_identification_code,
        "composition_completeness": mat.composition_completeness,
        "contamination_notes": mat.contamination_notes,
        "summary": mat.summary,
        "applications": mat.applications or [],
        "identification_limitations": mat.identification_limitations,
        "breakdown_overview": mat.breakdown_overview,
        "dissolution_separation_overview": mat.dissolution_separation_overview,
        "recycling_overview": mat.recycling_overview,
        "transformation_overview": mat.transformation_overview,
        "safety_classification": mat.safety_classification,
        "evidence_quality": mat.evidence_quality,
        "uncertainty_notes": mat.uncertainty_notes,
        "data_origin": mat.data_origin,
        "is_featured": mat.is_featured,
        "created_at": mat.created_at,
        "updated_at": mat.updated_at,
        "aliases": mat.aliases,
        "compositions": mat.compositions,
        "properties": mat.properties,
        "hazards": mat.hazards,
        "safety_controls": mat.safety_controls,
        "environmental_metrics": mat.environmental_metrics,
        "routes": mat.transformation_routes,
        "evidence": evidence_links,
    }

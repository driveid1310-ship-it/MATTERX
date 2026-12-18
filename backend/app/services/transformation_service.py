from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    EvidenceLink,
    Material,
    Process,
    RouteProduct,
    TransformationRoute,
)


def list_processes(db: Session, process_category: str | None = None) -> list[Process]:
    stmt = select(Process)
    if process_category:
        stmt = stmt.where(Process.process_category == process_category.strip())
    stmt = stmt.order_by(Process.process_category.asc(), Process.name.asc())
    return list(db.scalars(stmt).all())


def _route_summary_dict(route: TransformationRoute) -> dict:
    return {
        "id": route.id,
        "slug": route.slug,
        "title": route.title,
        "primary_material_id": route.primary_material_id,
        "primary_material_slug": route.primary_material.slug if route.primary_material else "",
        "primary_material_name": route.primary_material.name if route.primary_material else "",
        "process_id": route.process_id,
        "process_name": route.process.name if route.process else "",
        "process_category": route.process_category,
        "summary": route.summary,
        "maturity_level": route.maturity_level,
        "scale_suitability": route.scale_suitability,
        "safety_classification": route.safety_classification,
        "evidence_basis": route.evidence_basis,
        "evidence_quality": route.evidence_quality,
        "geographic_applicability": route.geographic_applicability,
    }


def list_routes(
    db: Session,
    *,
    material_ref: str | None = None,
    process_category: str | None = None,
    maturity_level: str | None = None,
    safety_classification: str | None = None,
    evidence_basis: str | None = None,
    q: str | None = None,
    limit: int = 24,
    offset: int = 0,
) -> tuple[list[dict], int]:
    stmt = select(TransformationRoute).options(
        selectinload(TransformationRoute.primary_material),
        selectinload(TransformationRoute.process),
    )

    if material_ref:
        mat = db.scalar(
            select(Material).where(or_(Material.id == material_ref, Material.slug == material_ref))
        )
        if not mat:
            return [], 0
        stmt = stmt.where(TransformationRoute.primary_material_id == mat.id)

    if process_category:
        stmt = stmt.where(TransformationRoute.process_category == process_category.strip())
    if maturity_level:
        stmt = stmt.where(TransformationRoute.maturity_level == maturity_level.strip())
    if safety_classification:
        stmt = stmt.where(TransformationRoute.safety_classification == safety_classification.strip())
    if evidence_basis:
        stmt = stmt.where(TransformationRoute.evidence_basis == evidence_basis.strip())

    if q and q.strip():
        term = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                TransformationRoute.title.ilike(term),
                TransformationRoute.summary.ilike(term),
                TransformationRoute.mechanism_overview.ilike(term),
            )
        )

    total = int(db.scalar(select(func.count()).select_from(stmt.subquery())) or 0)
    stmt = stmt.order_by(TransformationRoute.title.asc()).limit(limit).offset(offset)
    routes = list(db.scalars(stmt).all())
    return [_route_summary_dict(r) for r in routes], total


def get_route_detail_dict(db: Session, route_ref: str) -> dict | None:
    stmt = (
        select(TransformationRoute)
        .options(
            selectinload(TransformationRoute.primary_material),
            selectinload(TransformationRoute.process),
            selectinload(TransformationRoute.inputs),
            selectinload(TransformationRoute.outputs),
            selectinload(TransformationRoute.route_products).selectinload(RouteProduct.product),
            selectinload(TransformationRoute.hazards),
            selectinload(TransformationRoute.safety_controls),
            selectinload(TransformationRoute.environmental_metrics),
        )
        .where(or_(TransformationRoute.id == route_ref, TransformationRoute.slug == route_ref))
    )
    route = db.scalar(stmt)
    if not route:
        return None

    ev_stmt = (
        select(EvidenceLink)
        .options(selectinload(EvidenceLink.source))
        .where(
            EvidenceLink.entity_type == "transformation_route",
            EvidenceLink.entity_id == route.id,
        )
    )
    evidence_links = list(db.scalars(ev_stmt).all())

    base = _route_summary_dict(route)
    base.update(
        {
            "mechanism_overview": route.mechanism_overview,
            "uncertainty_notes": route.uncertainty_notes,
            "regulatory_notes": route.regulatory_notes,
            "limitations": route.limitations,
            "energy_considerations": route.energy_considerations,
            "graph_metadata": route.graph_metadata or {"nodes": [], "edges": []},
            "created_at": route.created_at,
            "updated_at": route.updated_at,
            "inputs": route.inputs,
            "outputs": route.outputs,
            "route_products": route.route_products,
            "hazards": route.hazards,
            "safety_controls": route.safety_controls,
            "environmental_metrics": route.environmental_metrics,
            "evidence": evidence_links,
        }
    )
    return base


def compare_routes(db: Session, route_refs: list[str]) -> tuple[list[dict], list[str]]:
    """Load 2-4 transformation routes and produce analytical comparison notes without fabricated metrics."""
    routes: list[dict] = []
    seen_ids: set[str] = set()
    for ref in route_refs:
        detail = get_route_detail_dict(db, ref)
        if detail and detail["id"] not in seen_ids:
            seen_ids.add(detail["id"])
            routes.append(detail)

    notes: list[str] = []
    if len(routes) >= 2:
        categories = {r["process_category"] for r in routes}
        if len(categories) > 1:
            notes.append(
                f"Routes span distinct process categories ({', '.join(sorted(categories))}); "
                "dissolution, separation, recycling, decomposition, and transformation differ fundamentally in polymer/bond preservation."
            )
        bases = {r["evidence_basis"] for r in routes}
        if "illustrative_pathway" in bases:
            notes.append(
                "One or more selected routes are marked illustrative/research-stage and must not be treated as commercially validated industrial practice."
            )
        safety_levels = {r["safety_classification"] for r in routes}
        if "hazardous_restricted" in safety_levels:
            notes.append(
                "At least one compared pathway carries a hazardous_restricted classification requiring specialized industrial containment and regulatory permitting."
            )
        notes.append(
            "MATTERX reports qualitative energy and environmental assessments with explicit uncertainty rather than fabricated single-number LCA percentages."
        )
    return routes, notes

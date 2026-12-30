from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user
from app.core.database import get_db
from app.core.rate_limit import limit_pubchem
from app.models import Material, SearchHistory, User
from app.schemas import MaterialDetailOut, MaterialListResponse, TransformationRouteSummaryOut
from app.services.adapters.pubchem import PubChemAdapter
from app.services.material_service import get_material_detail_dict, list_materials
from app.services.transformation_service import list_routes

router = APIRouter(prefix="/materials", tags=["Materials"])


@router.get("", response_model=MaterialListResponse, summary="List and filter materials")
def get_materials(
    q: str | None = Query(default=None, max_length=200),
    category: str | None = Query(default=None, max_length=64),
    safety_classification: str | None = Query(default=None, max_length=48),
    evidence_quality: str | None = Query(default=None, max_length=32),
    composition_completeness: str | None = Query(default=None, max_length=32),
    has_routes: bool | None = Query(default=None),
    featured: bool | None = Query(default=None),
    sort_by: str = Query(default="featured_name", pattern="^(featured_name|name_asc|name_desc|category|evidence)$"),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> MaterialListResponse:
    items, total = list_materials(
        db,
        q=q,
        category=category,
        safety_classification=safety_classification,
        evidence_quality=evidence_quality,
        composition_completeness=composition_completeness,
        has_routes=has_routes,
        featured=featured,
        sort_by=sort_by,
        limit=limit,
        offset=offset,
    )
    return MaterialListResponse(items=items, total=total, limit=limit, offset=offset)


@router.get("/search", response_model=MaterialListResponse, summary="Search materials by name, formula, CAS, or alias")
def search_materials(
    q: str = Query(default="", max_length=200),
    category: str | None = Query(default=None, max_length=64),
    safety_classification: str | None = Query(default=None, max_length=48),
    composition_completeness: str | None = Query(default=None, max_length=32),
    has_routes: bool | None = Query(default=None),
    sort_by: str = Query(default="featured_name", pattern="^(featured_name|name_asc|name_desc|category|evidence)$"),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> MaterialListResponse:
    items, total = list_materials(
        db,
        q=q,
        category=category,
        safety_classification=safety_classification,
        composition_completeness=composition_completeness,
        has_routes=has_routes,
        sort_by=sort_by,
        limit=limit,
        offset=offset,
    )
    if current_user and q.strip():
        db.add(
            SearchHistory(
                user_id=current_user.id,
                query_text=q.strip(),
                category_filter=category,
                results_count=total,
            )
        )
        db.commit()
    return MaterialListResponse(items=items, total=total, limit=limit, offset=offset)


@router.get("/{material_ref}", response_model=MaterialDetailOut, summary="Get complete scientific profile for a material")
def get_material_detail(
    material_ref: str,
    db: Session = Depends(get_db),
) -> dict:
    detail = get_material_detail_dict(db, material_ref)
    if not detail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Material '{material_ref}' was not found.",
        )
    return detail


@router.get("/{material_ref}/routes", response_model=list[TransformationRouteSummaryOut], summary="List transformation routes for a material")
def get_material_routes(
    material_ref: str,
    db: Session = Depends(get_db),
) -> list[dict]:
    detail = get_material_detail_dict(db, material_ref)
    if not detail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Material '{material_ref}' was not found.",
        )
    routes, _ = list_routes(db, material_ref=detail["id"], limit=50, offset=0)
    return routes


@router.get("/{material_ref}/related", summary="Discover related materials from real catalog relationships")
def get_related_materials(
    material_ref: str,
    limit: int = Query(default=6, ge=1, le=12),
    db: Session = Depends(get_db),
) -> dict:
    detail = get_material_detail_dict(db, material_ref)
    if not detail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Material '{material_ref}' was not found.",
        )

    candidates = list(
        db.scalars(
            select(Material).where(Material.id != detail["id"])
        ).all()
    )
    scored: list[tuple[int, Material, str]] = []
    target_cat = detail["category"]
    target_safety = detail["safety_classification"]
    target_evidence = detail["evidence_quality"]

    for mat in candidates:
        score = 0
        reasons: list[str] = []
        if mat.category == target_cat:
            score += 4
            reasons.append("Same scientific class")
        if mat.safety_classification == target_safety:
            score += 1
            reasons.append("Comparable safety tier")
        if mat.evidence_quality == target_evidence:
            score += 1
        if mat.transformation_routes:
            score += 1
            reasons.append("Has transformation pathways")
        if score >= 3:
            scored.append((score, mat, " · ".join(reasons) if reasons else "Catalog neighbor"))

    scored.sort(key=lambda t: (-t[0], t[1].name))
    items = [
        {
            "id": mat.id,
            "slug": mat.slug,
            "name": mat.name,
            "category": mat.category,
            "chemical_formula": mat.chemical_formula,
            "cas_number": mat.cas_number,
            "safety_classification": mat.safety_classification,
            "evidence_quality": mat.evidence_quality,
            "routes_count": len(mat.transformation_routes),
            "relationship_reason": reason,
        }
        for _score, mat, reason in scored[:limit]
    ]
    return {
        "material_slug": detail["slug"],
        "total": len(items),
        "items": items,
    }


@router.get(
    "/{material_ref}/pubchem-preview",
    dependencies=[Depends(limit_pubchem)],
    summary="Live non-destructive PubChem verification lookup",
)
async def preview_pubchem_metadata(
    material_ref: str,
    db: Session = Depends(get_db),
) -> dict:
    detail = get_material_detail_dict(db, material_ref)
    if not detail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Material '{material_ref}' was not found.",
        )
    lookup_name = detail.get("chemical_name") or detail["name"]
    result = await PubChemAdapter().search(lookup_name, limit=2)
    return {
        "material_slug": detail["slug"],
        "query_used": lookup_name,
        "ok": result.ok,
        "attribution": result.attribution,
        "records": result.records,
        "error": result.error,
    }

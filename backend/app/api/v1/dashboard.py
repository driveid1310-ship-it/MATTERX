from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import (
    Material,
    RecentView,
    SavedMaterial,
    SavedRoute,
    SearchHistory,
    TransformationRoute,
    User,
)
from app.schemas import DashboardSummaryOut, SavedItemCreate, SearchHistoryCreate

router = APIRouter(prefix="/dashboard", tags=["User Dashboard"])


@router.get("", response_model=DashboardSummaryOut, summary="Get authenticated user's saved materials, routes, recent views, and search history")
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardSummaryOut:
    saved_mats = list(
        db.scalars(
            select(SavedMaterial)
            .options(selectinload(SavedMaterial.material))
            .where(SavedMaterial.user_id == current_user.id)
            .order_by(desc(SavedMaterial.created_at))
        ).all()
    )
    saved_routes = list(
        db.scalars(
            select(SavedRoute)
            .options(selectinload(SavedRoute.route))
            .where(SavedRoute.user_id == current_user.id)
            .order_by(desc(SavedRoute.created_at))
        ).all()
    )
    recents = list(
        db.scalars(
            select(RecentView)
            .options(selectinload(RecentView.material))
            .where(RecentView.user_id == current_user.id)
            .order_by(desc(RecentView.viewed_at))
            .limit(12)
        ).all()
    )
    searches = list(
        db.scalars(
            select(SearchHistory)
            .where(SearchHistory.user_id == current_user.id)
            .order_by(desc(SearchHistory.created_at))
            .limit(20)
        ).all()
    )

    return DashboardSummaryOut(
        saved_materials=[
            {
                "id": sm.id,
                "material_id": sm.material_id,
                "slug": sm.material.slug,
                "name": sm.material.name,
                "category": sm.material.category,
                "safety_classification": sm.material.safety_classification,
                "notes": sm.notes,
                "created_at": sm.created_at.isoformat(),
            }
            for sm in saved_mats
            if sm.material
        ],
        saved_routes=[
            {
                "id": sr.id,
                "route_id": sr.route_id,
                "slug": sr.route.slug,
                "title": sr.route.title,
                "process_category": sr.route.process_category,
                "maturity_level": sr.route.maturity_level,
                "evidence_basis": sr.route.evidence_basis,
                "notes": sr.notes,
                "created_at": sr.created_at.isoformat(),
            }
            for sr in saved_routes
            if sr.route
        ],
        recent_views=[
            {
                "id": rv.id,
                "material_id": rv.material_id,
                "slug": rv.material.slug,
                "name": rv.material.name,
                "category": rv.material.category,
                "viewed_at": rv.viewed_at.isoformat(),
            }
            for rv in recents
            if rv.material
        ],
        search_history=[
            {
                "id": sh.id,
                "query_text": sh.query_text,
                "category_filter": sh.category_filter,
                "results_count": sh.results_count,
                "created_at": sh.created_at.isoformat(),
            }
            for sh in searches
        ],
    )


@router.post("/saved-materials/{material_ref}", status_code=status.HTTP_201_CREATED)
def save_material(
    material_ref: str,
    payload: SavedItemCreate | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    mat = db.scalar(select(Material).where(or_(Material.id == material_ref, Material.slug == material_ref)))
    if not mat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found.")
    existing = db.scalar(
        select(SavedMaterial).where(
            SavedMaterial.user_id == current_user.id,
            SavedMaterial.material_id == mat.id,
        )
    )
    if existing:
        if payload and payload.notes is not None:
            existing.notes = payload.notes
            db.commit()
        return {"saved": True, "material_id": mat.id, "slug": mat.slug}

    db.add(SavedMaterial(user_id=current_user.id, material_id=mat.id, notes=payload.notes if payload else None))
    db.commit()
    return {"saved": True, "material_id": mat.id, "slug": mat.slug}


@router.delete("/saved-materials/{material_ref}")
def remove_saved_material(
    material_ref: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    mat = db.scalar(select(Material).where(or_(Material.id == material_ref, Material.slug == material_ref)))
    if mat:
        existing = db.scalar(
            select(SavedMaterial).where(
                SavedMaterial.user_id == current_user.id,
                SavedMaterial.material_id == mat.id,
            )
        )
        if existing:
            db.delete(existing)
            db.commit()
    return {"saved": False}


@router.post("/saved-routes/{route_ref}", status_code=status.HTTP_201_CREATED)
def save_route(
    route_ref: str,
    payload: SavedItemCreate | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    route = db.scalar(
        select(TransformationRoute).where(or_(TransformationRoute.id == route_ref, TransformationRoute.slug == route_ref))
    )
    if not route:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transformation route not found.")
    existing = db.scalar(
        select(SavedRoute).where(
            SavedRoute.user_id == current_user.id,
            SavedRoute.route_id == route.id,
        )
    )
    if existing:
        return {"saved": True, "route_id": route.id, "slug": route.slug}

    db.add(SavedRoute(user_id=current_user.id, route_id=route.id, notes=payload.notes if payload else None))
    db.commit()
    return {"saved": True, "route_id": route.id, "slug": route.slug}


@router.delete("/saved-routes/{route_ref}")
def remove_saved_route(
    route_ref: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    route = db.scalar(
        select(TransformationRoute).where(or_(TransformationRoute.id == route_ref, TransformationRoute.slug == route_ref))
    )
    if route:
        existing = db.scalar(
            select(SavedRoute).where(
                SavedRoute.user_id == current_user.id,
                SavedRoute.route_id == route.id,
            )
        )
        if existing:
            db.delete(existing)
            db.commit()
    return {"saved": False}


@router.post("/recent-views/{material_ref}")
def record_recent_view(
    material_ref: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    mat = db.scalar(select(Material).where(or_(Material.id == material_ref, Material.slug == material_ref)))
    if not mat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found.")
    existing = db.scalar(
        select(RecentView).where(
            RecentView.user_id == current_user.id,
            RecentView.material_id == mat.id,
        )
    )
    if existing:
        existing.viewed_at = datetime.now(UTC)
    else:
        db.add(RecentView(user_id=current_user.id, material_id=mat.id))
    db.commit()
    return {"recorded": True, "material_id": mat.id}


@router.post("/search-history", status_code=status.HTTP_201_CREATED)
def record_search_history(
    payload: SearchHistoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    entry = SearchHistory(
        user_id=current_user.id,
        query_text=payload.query_text.strip(),
        category_filter=payload.category_filter,
        results_count=payload.results_count,
    )
    db.add(entry)
    db.commit()
    return {"id": entry.id}

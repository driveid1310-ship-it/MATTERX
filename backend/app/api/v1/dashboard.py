import json
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import (
    Material,
    RecentView,
    ResearchCollection,
    SavedMaterial,
    SavedRoute,
    SearchHistory,
    TransformationRoute,
    User,
)
from app.schemas import (
    CollectionShareRequest,
    DashboardSummaryOut,
    ResearchCollectionCreate,
    ResearchCollectionOut,
    ResearchCollectionUpdate,
    SavedItemCreate,
    SearchHistoryCreate,
    SharedCollectionOut,
)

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


def _clean_slug_list(values: list[str]) -> list[str]:
    seen: set[str] = set()
    cleaned: list[str] = []
    for raw in values:
        slug = str(raw).strip().lower()[:120]
        if slug and slug not in seen:
            seen.add(slug)
            cleaned.append(slug)
    return cleaned[:50]


def _serialize_collection(item: ResearchCollection) -> ResearchCollectionOut:
    try:
        mat_slugs = json.loads(item.material_slugs_json or "[]")
    except ValueError:
        mat_slugs = []
    try:
        route_slugs = json.loads(item.route_slugs_json or "[]")
    except ValueError:
        route_slugs = []
    return ResearchCollectionOut(
        id=item.id,
        name=item.name,
        notes=item.notes,
        material_slugs=mat_slugs if isinstance(mat_slugs, list) else [],
        route_slugs=route_slugs if isinstance(route_slugs, list) else [],
        is_shared=bool(item.is_shared),
        share_token=item.share_token if item.is_shared else None,
        share_expires_at=item.share_expires_at.isoformat() if item.share_expires_at else None,
        created_at=item.created_at.isoformat(),
        updated_at=item.updated_at.isoformat(),
    )


@router.get("/collections", response_model=list[ResearchCollectionOut], summary="List authenticated user's research collections")
def list_research_collections(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ResearchCollectionOut]:
    rows = list(
        db.scalars(
            select(ResearchCollection)
            .where(ResearchCollection.user_id == current_user.id)
            .order_by(desc(ResearchCollection.updated_at))
        ).all()
    )
    return [_serialize_collection(r) for r in rows]


@router.post("/collections", response_model=ResearchCollectionOut, status_code=status.HTTP_201_CREATED, summary="Create a persistent research collection")
def create_research_collection(
    payload: ResearchCollectionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchCollectionOut:
    col = ResearchCollection(
        user_id=current_user.id,
        name=payload.name.strip(),
        notes=payload.notes.strip() if payload.notes is not None else None,
        material_slugs_json=json.dumps(_clean_slug_list(payload.material_slugs)),
        route_slugs_json=json.dumps(_clean_slug_list(payload.route_slugs)),
    )
    db.add(col)
    db.commit()
    db.refresh(col)
    return _serialize_collection(col)


@router.patch("/collections/{collection_id}", response_model=ResearchCollectionOut, summary="Update an owned research collection")
def update_research_collection(
    collection_id: str,
    payload: ResearchCollectionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchCollectionOut:
    col = db.scalar(
        select(ResearchCollection).where(
            ResearchCollection.id == collection_id,
            ResearchCollection.user_id == current_user.id,
        )
    )
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found.")
    if payload.name is not None:
        col.name = payload.name.strip()
    if payload.notes is not None:
        col.notes = payload.notes.strip()
    if payload.material_slugs is not None:
        col.material_slugs_json = json.dumps(_clean_slug_list(payload.material_slugs))
    if payload.route_slugs is not None:
        col.route_slugs_json = json.dumps(_clean_slug_list(payload.route_slugs))
    col.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(col)
    return _serialize_collection(col)


@router.delete("/collections/{collection_id}", summary="Delete an owned research collection")
def delete_research_collection(
    collection_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    col = db.scalar(
        select(ResearchCollection).where(
            ResearchCollection.id == collection_id,
            ResearchCollection.user_id == current_user.id,
        )
    )
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found.")
    db.delete(col)
    db.commit()
    return {"deleted": True, "id": collection_id}


@router.post("/collections/{collection_id}/share", response_model=ResearchCollectionOut, summary="Enable or rotate read-only share link for an owned collection")
def share_research_collection(
    collection_id: str,
    payload: CollectionShareRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchCollectionOut:
    col = db.scalar(
        select(ResearchCollection).where(
            ResearchCollection.id == collection_id,
            ResearchCollection.user_id == current_user.id,
        )
    )
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found.")
    days = payload.expires_in_days if payload and payload.expires_in_days is not None else 30
    col.is_shared = True
    col.share_token = secrets.token_urlsafe(32)
    col.share_expires_at = datetime.now(UTC) + timedelta(days=days)
    col.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(col)
    return _serialize_collection(col)


@router.delete("/collections/{collection_id}/share", response_model=ResearchCollectionOut, summary="Revoke read-only share link for an owned collection")
def revoke_research_collection_share(
    collection_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchCollectionOut:
    col = db.scalar(
        select(ResearchCollection).where(
            ResearchCollection.id == collection_id,
            ResearchCollection.user_id == current_user.id,
        )
    )
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found.")
    col.is_shared = False
    col.share_token = None
    col.share_expires_at = None
    col.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(col)
    return _serialize_collection(col)


@router.get("/shared/{share_token}", response_model=SharedCollectionOut, summary="Read-only public view of a shared collection (no owner PII exposed)")
def get_shared_collection(
    share_token: str,
    db: Session = Depends(get_db),
) -> SharedCollectionOut:
    token = share_token.strip()
    if len(token) < 16:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shared collection not found or expired.")
    col = db.scalar(
        select(ResearchCollection).where(
            ResearchCollection.share_token == token,
            ResearchCollection.is_shared.is_(True),
        )
    )
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shared collection not found or expired.")
    if col.share_expires_at is not None:
        expires = col.share_expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=UTC)
        if expires <= datetime.now(UTC):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shared collection not found or expired.")
    try:
        mat_slugs = json.loads(col.material_slugs_json or "[]")
    except ValueError:
        mat_slugs = []
    try:
        route_slugs = json.loads(col.route_slugs_json or "[]")
    except ValueError:
        route_slugs = []
    return SharedCollectionOut(
        name=col.name,
        notes=col.notes,
        material_slugs=mat_slugs if isinstance(mat_slugs, list) else [],
        route_slugs=route_slugs if isinstance(route_slugs, list) else [],
        updated_at=col.updated_at.isoformat(),
        expires_at=col.share_expires_at.isoformat() if col.share_expires_at else None,
    )

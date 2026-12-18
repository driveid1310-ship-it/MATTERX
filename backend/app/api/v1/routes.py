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

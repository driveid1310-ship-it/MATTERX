from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.engineering_service import (
    compare_materials_engineering,
    get_material_substitutions,
    screen_materials,
)

router = APIRouter(prefix="/engineering", tags=["Engineering & Sustainability Intelligence"])


class EngineeringCompareRequest(BaseModel):
    material_slugs: list[str] = Field(min_length=2, max_length=4)


@router.get("/screen", summary="Screen materials by real physical/thermal ranges and LCI availability")
def engineering_screen(
    category: str | None = Query(default=None, max_length=64),
    safety_classification: str | None = Query(default=None, max_length=48),
    min_evidence_quality: str | None = Query(default=None, pattern="^(low|moderate|high)$"),
    has_quantitative_lci: bool | None = Query(default=None),
    has_routes: bool | None = Query(default=None),
    density_min: float | None = Query(default=None, ge=0),
    density_max: float | None = Query(default=None, ge=0),
    melting_min: float | None = Query(default=None),
    melting_max: float | None = Query(default=None),
    tg_min: float | None = Query(default=None),
    tg_max: float | None = Query(default=None),
    db: Session = Depends(get_db),
) -> dict:
    return screen_materials(
        db,
        category=category,
        safety_classification=safety_classification,
        min_evidence_quality=min_evidence_quality,
        has_quantitative_lci=has_quantitative_lci,
        has_routes=has_routes,
        density_min=density_min,
        density_max=density_max,
        melting_min=melting_min,
        melting_max=melting_max,
        tg_min=tg_min,
        tg_max=tg_max,
    )


@router.get(
    "/substitute/{material_ref}",
    summary="Find real catalog material alternatives with transparent deltas and trade-offs",
)
def engineering_substitute(
    material_ref: str,
    priority: str = Query(default="balanced", pattern="^(balanced|sustainability|thermal|lightweight)$"),
    limit: int = Query(default=6, ge=1, le=12),
    db: Session = Depends(get_db),
) -> dict:
    result = get_material_substitutions(db, material_ref, priority=priority, limit=limit)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Material '{material_ref}' was not found.",
        )
    return result


@router.post("/compare", summary="Side-by-side engineering & sustainability comparison for 2-4 materials")
def engineering_compare(
    payload: EngineeringCompareRequest,
    db: Session = Depends(get_db),
) -> dict:
    result, err = compare_materials_engineering(db, payload.material_slugs)
    if err:
        code = status.HTTP_404_NOT_FOUND if "Unknown material" in err else status.HTTP_422_UNPROCESSABLE_ENTITY
        raise HTTPException(status_code=code, detail=err)
    return result

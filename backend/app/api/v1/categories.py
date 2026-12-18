from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas import MaterialCategoryOut
from app.services.material_service import list_categories_with_counts

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=list[MaterialCategoryOut], summary="List all material categories with counts")
def get_categories(db: Session = Depends(get_db)) -> list[dict]:
    return list_categories_with_counts(db)

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas import ProcessOut
from app.services.transformation_service import list_processes

router = APIRouter(prefix="/processes", tags=["Processes"])


@router.get("", response_model=list[ProcessOut], summary="List scientific transformation processes")
def get_processes(
    process_category: str | None = Query(default=None, max_length=32),
    db: Session = Depends(get_db),
) -> list:
    return list_processes(db, process_category=process_category)

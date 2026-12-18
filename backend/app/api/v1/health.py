from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import engine, get_db
from app.models import Material, TransformationRoute
from app.schemas import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, summary="Service and dependency health status")
def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    settings = get_settings()
    db_ok = False
    materials_count = 0
    routes_count = 0
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
        materials_count = db.query(Material).count()
        routes_count = db.query(TransformationRoute).count()
    except Exception:
        db_ok = False

    return HealthResponse(
        status="ok" if db_ok else "degraded",
        service=settings.app_name,
        version=settings.app_version,
        database_connected=db_ok,
        database_dialect=engine.dialect.name,
        materials_count=materials_count,
        routes_count=routes_count,
        llm_configured=settings.is_llm_configured,
        llm_provider=settings.llm_provider,
        embedding_configured=settings.is_embedding_configured,
        vision_configured=settings.is_vision_configured,
        vision_provider=settings.vision_provider,
        pubchem_enabled=settings.pubchem_enabled,
    )

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import engine, get_db
from app.core.rate_limit import check_redis_health
from app.models import Material, TransformationRoute
from app.schemas import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health/live", summary="Lightweight process liveness probe")
def health_live() -> dict:
    settings = get_settings()
    return {"status": "alive", "service": settings.app_name, "version": settings.app_version}


@router.get("/health", response_model=HealthResponse, summary="Service and dependency health status")
@router.get("/health/ready", response_model=HealthResponse, summary="Readiness probe (DB + optional Redis)")
def health_check(db: Session = Depends(get_db)) -> HealthResponse | JSONResponse:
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

    redis_status = check_redis_health()

    payload = HealthResponse(
        status="ok" if db_ok else "unhealthy",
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
        demo_login_enabled=settings.is_demo_account_enabled,
        google_auth_enabled=settings.is_google_auth_enabled,
        redis_status=redis_status,
    )
    if not db_ok:
        return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content=payload.model_dump())
    return payload

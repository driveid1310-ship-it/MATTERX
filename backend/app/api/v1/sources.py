from dataclasses import asdict

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Source
from app.schemas import AdapterStatusOut, SourceOut
from app.services.adapters import get_all_adapters, list_adapter_statuses

router = APIRouter(prefix="/sources", tags=["Scientific Sources & Adapters"])


@router.get("", response_model=list[SourceOut], summary="List all cited scientific and regulatory sources")
def list_sources(
    external_system: str | None = Query(default=None, max_length=48),
    db: Session = Depends(get_db),
) -> list:
    stmt = select(Source)
    if external_system:
        stmt = stmt.where(Source.external_system == external_system.strip())
    stmt = stmt.order_by(Source.publication_date.desc(), Source.title.asc())
    return list(db.scalars(stmt).all())


@router.get("/adapters", response_model=list[AdapterStatusOut], summary="Inspect external scientific data adapter configurations and license terms")
def get_adapters_status() -> list[dict]:
    return [asdict(meta) for meta in list_adapter_statuses()]


@router.get("/adapters/{adapter_name}/search", summary="Query a compliant external scientific adapter")
async def query_external_adapter(
    adapter_name: str,
    q: str = Query(min_length=2, max_length=160),
    limit: int = Query(default=3, ge=1, le=10),
) -> dict:
    adapters = get_all_adapters()
    adapter = adapters.get(adapter_name.strip().lower())
    if not adapter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown external adapter '{adapter_name}'.",
        )
    res = await adapter.search(q, limit=limit)
    return {
        "adapter_name": res.adapter_name,
        "ok": res.ok,
        "data_origin": res.data_origin,
        "attribution": res.attribution,
        "records": res.records,
        "error": res.error,
    }

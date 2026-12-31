from collections import Counter
from dataclasses import asdict

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.cache import catalog_cache
from app.core.database import get_db
from app.models import EnvironmentalMetric, Material, MaterialProperty, Source, TransformationRoute
from app.schemas import AdapterStatusOut, SourceOut
from app.services.adapters import get_all_adapters, list_adapter_statuses
from app.services.provenance_service import classify_evidence_tier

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


@router.get("/provenance-summary", summary="Aggregated evidence classification & LCI coverage counts")
def get_provenance_summary(db: Session = Depends(get_db)) -> dict:
    cached = catalog_cache.get("provenance_summary")
    if cached is not None:
        return cached

    sources = list(db.scalars(select(Source)).all())
    tier_counts = Counter(classify_evidence_tier(s.source_type) for s in sources)
    materials_count = int(db.scalar(select(func.count(Material.id))) or 0)
    routes_count = int(db.scalar(select(func.count(TransformationRoute.id))) or 0)
    routed_materials_count = int(
        db.scalar(select(func.count(func.distinct(TransformationRoute.primary_material_id)))) or 0
    )
    material_property_count = int(db.scalar(select(func.count(MaterialProperty.id))) or 0)
    quant_lci = int(
        db.scalar(
            select(func.count(EnvironmentalMetric.id)).where(
                EnvironmentalMetric.is_verified_quantitative.is_(True)
            )
        )
        or 0
    )
    qual_lci = int(
        db.scalar(
            select(func.count(EnvironmentalMetric.id)).where(
                EnvironmentalMetric.is_verified_quantitative.is_(False)
            )
        )
        or 0
    )

    payload = {
        "total_sources": len(sources),
        "evidence_tier_counts": dict(tier_counts),
        "materials_count": materials_count,
        "routes_count": routes_count,
        "routed_materials_count": routed_materials_count,
        "unrouted_materials_count": max(0, materials_count - routed_materials_count),
        "material_property_count": material_property_count,
        "verified_quantitative_lci_count": quant_lci,
        "qualitative_observation_count": qual_lci,
        "cached": False,
    }
    catalog_cache.set("provenance_summary", {**payload, "cached": True}, ttl_seconds=180.0)
    return payload


@router.get("/adapters", response_model=list[AdapterStatusOut], summary="Inspect external scientific data adapter configurations and license terms")
def get_adapters_status() -> list[dict]:
    return [asdict(meta) for meta in list_adapter_statuses()]


@router.get("/adapters/{adapter_name}/search", summary="Query a compliant external scientific adapter")
async def query_external_adapter(
    adapter_name: str,
    q: str = Query(min_length=2, max_length=160),
    limit: int = Query(default=3, ge=1, le=10),
) -> dict:
    clean_name = adapter_name.strip().lower()
    adapters = get_all_adapters()
    adapter = adapters.get(clean_name)
    if not adapter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown external adapter '{adapter_name}'.",
        )
    cache_key = f"adapter:{clean_name}:{q.strip().lower()}:{limit}"
    cached = catalog_cache.get(cache_key)
    if cached is not None:
        return {**cached, "cached": True}

    res = await adapter.search(q, limit=limit)
    payload = {
        "adapter_name": res.adapter_name,
        "ok": res.ok,
        "data_origin": res.data_origin,
        "attribution": res.attribution,
        "records": res.records,
        "error": res.error,
        "cached": False,
    }
    if res.ok:
        catalog_cache.set(cache_key, payload, ttl_seconds=300.0)
    return payload

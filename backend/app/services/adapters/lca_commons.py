import httpx

from app.core.config import get_settings
from app.core.logging import logger
from app.services.adapters.base import AdapterLookupResult, AdapterMetadata, ExternalAdapterBase


class LCACommonsAdapter(ExternalAdapterBase):
    """Client adapter for USDA NAL / Federal LCA Commons (openLCA JSON-LD repository)."""

    BASE_URL = "https://www.lcacommons.gov/lca-collaboration/ws/public/search"

    def get_metadata(self) -> AdapterMetadata:
        settings = get_settings()
        configured = bool(settings.lca_commons_api_key.strip())
        return AdapterMetadata(
            adapter_name="lca_commons",
            display_name="Federal LCA Commons (USDA NAL / openLCA)",
            status="available" if configured else "requires_api_key",
            license_summary="Predominantly U.S. Federal Public Domain (USDA, EPA, DOE, NREL, NIST); check dataset-level attribution.",
            rate_limit_policy="Requires free api.data.gov key for NAL gateway; openLCA JSON-LD schema.",
            configured=configured,
            notes="Set LCA_COMMONS_API_KEY in environment to query Federal LCA repositories live.",
        )

    async def search(self, query: str, limit: int = 5) -> AdapterLookupResult:
        settings = get_settings()
        if not settings.lca_commons_api_key.strip():
            return AdapterLookupResult(
                adapter_name="lca_commons",
                ok=False,
                data_origin="imported_lca_commons",
                error="LCA_COMMONS_API_KEY is not configured. Add an api.data.gov key to enable live queries.",
                attribution="Federal LCA Commons (USDA NAL)",
            )
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(
                    self.BASE_URL,
                    params={"query": query, "pageSize": limit, "api_key": settings.lca_commons_api_key},
                    headers={"User-Agent": "MATTERX/0.1"},
                )
                resp.raise_for_status()
                payload = resp.json()
                items = payload.get("data", [])[:limit] if isinstance(payload, dict) else []
                return AdapterLookupResult(
                    adapter_name="lca_commons",
                    ok=True,
                    data_origin="imported_lca_commons",
                    records=items,
                    attribution="Federal LCA Commons (U.S. Government Public Domain / openLCA JSON-LD)",
                )
        except Exception as exc:
            logger.warning("LCA Commons query failed gracefully for '%s': %s", query, exc)
            return AdapterLookupResult(
                adapter_name="lca_commons",
                ok=False,
                data_origin="imported_lca_commons",
                error=f"Federal LCA Commons lookup unavailable: {exc}",
            )

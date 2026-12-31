import httpx

from app.core.config import get_settings
from app.core.logging import logger
from app.services.adapters.base import AdapterLookupResult, AdapterMetadata, ExternalAdapterBase
from app.services.provenance_service import deduplicate_literature_records


class OpenLiteratureAdapter(ExternalAdapterBase):
    """Open scientific literature adapter using Crossref REST API and OpenAlex (CC0)."""

    CROSSREF_URL = "https://api.crossref.org/works"
    OPENALEX_URL = "https://api.openalex.org/works"

    def get_metadata(self) -> AdapterMetadata:
        settings = get_settings()
        return AdapterMetadata(
            adapter_name="open_literature",
            display_name="Open Scientific Literature (Crossref & OpenAlex)",
            status="available",
            license_summary="OpenAlex works metadata under CC0 1.0 Public Domain; Crossref factual metadata open for reuse.",
            rate_limit_policy="Crossref Polite Pool (mailto param) or OpenAlex API key recommended for higher throughput.",
            configured=True,
            notes=f"Crossref polite pool email configured: {bool(settings.crossref_mailto)}; OpenAlex key configured: {bool(settings.openalex_api_key)}.",
        )

    async def search(self, query: str, limit: int = 4) -> AdapterLookupResult:
        settings = get_settings()
        params: dict[str, str | int] = {"search": query, "per-page": limit}
        if settings.openalex_api_key:
            params["api_key"] = settings.openalex_api_key

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(
                    self.OPENALEX_URL,
                    params=params,
                    headers={"User-Agent": "MATTERX/0.1 (Scientific Research Platform)"},
                )
                resp.raise_for_status()
                results = resp.json().get("results", [])[:limit]
                records = [
                    {
                        "title": item.get("display_name"),
                        "doi": item.get("doi"),
                        "publication_year": item.get("publication_year"),
                        "cited_by_count": item.get("cited_by_count"),
                        "url": item.get("doi") or item.get("id"),
                    }
                    for item in results
                ]
                return AdapterLookupResult(
                    adapter_name="open_literature",
                    ok=True,
                    data_origin="imported_open_literature",
                    records=deduplicate_literature_records(records),
                    attribution="OpenAlex (CC0 1.0)",
                )
        except Exception as exc:
            logger.warning("OpenAlex lookup failed, trying Crossref fallback: %s", exc)
            try:
                cr_params: dict[str, str | int] = {
                    "query": query,
                    "rows": limit,
                    "select": "DOI,title,published-print,URL",
                }
                if settings.crossref_mailto:
                    cr_params["mailto"] = settings.crossref_mailto
                async with httpx.AsyncClient(timeout=8.0) as client:
                    resp = await client.get(
                        self.CROSSREF_URL,
                        params=cr_params,
                        headers={"User-Agent": f"MATTERX/0.1 (mailto:{settings.crossref_mailto or 'research@matterx.local'})"},
                    )
                    resp.raise_for_status()
                    items = resp.json().get("message", {}).get("items", [])[:limit]
                    records = [
                        {
                            "title": (it.get("title") or [""])[0],
                            "doi": it.get("DOI"),
                            "url": it.get("URL"),
                        }
                        for it in items
                    ]
                    return AdapterLookupResult(
                        adapter_name="open_literature",
                        ok=True,
                        data_origin="imported_open_literature",
                        records=records,
                        attribution="Crossref REST API",
                    )
            except Exception as exc2:
                logger.warning("Open literature adapters failed gracefully: %s", exc2)
                return AdapterLookupResult(
                    adapter_name="open_literature",
                    ok=False,
                    data_origin="imported_open_literature",
                    error=f"Open literature lookup unavailable: {exc2}",
                )

"""Semantic Scholar Academic Graph API adapter."""

import httpx

from app.core.config import get_settings
from app.core.logging import logger
from app.services.adapters.base import AdapterLookupResult, AdapterMetadata, ExternalAdapterBase


class SemanticScholarAdapter(ExternalAdapterBase):
    """Scholarly paper discovery using official Semantic Scholar Graph API."""

    SEARCH_URL = "https://api.semanticscholar.org/graph/v1/paper/search"

    def get_metadata(self) -> AdapterMetadata:
        settings = get_settings()
        has_key = bool(settings.semantic_scholar_api_key.strip())
        return AdapterMetadata(
            adapter_name="semantic_scholar",
            display_name="Semantic Scholar (Academic Graph)",
            status="available",
            license_summary="Metadata & permitted abstracts via Semantic Scholar Academic Graph API; respect publisher rights on full text.",
            rate_limit_policy=(
                "Authenticated API key configured (higher throughput)."
                if has_key
                else "Public unauthenticated tier is strictly rate-limited; set SEMANTIC_SCHOLAR_API_KEY for production volume."
            ),
            configured=True,
            notes=f"API key configured: {has_key}.",
        )

    async def search(self, query: str, limit: int = 4) -> AdapterLookupResult:
        settings = get_settings()
        api_key = settings.semantic_scholar_api_key.strip()
        params = {
            "query": query.strip(),
            "limit": max(1, min(limit, 10)),
            "fields": "title,authors,year,venue,citationCount,externalIds,url,openAccessPdf",
        }
        headers = {"User-Agent": "MATTERX/1.0 (Scientific Research Platform)"}
        if api_key:
            headers["x-api-key"] = api_key

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(self.SEARCH_URL, params=params, headers=headers)
                if resp.status_code == 429:
                    return AdapterLookupResult(
                        adapter_name="semantic_scholar",
                        ok=False,
                        data_origin="imported_semantic_scholar",
                        error="Semantic Scholar rate limit reached (HTTP 429). Retry later.",
                        attribution="Semantic Scholar Academic Graph API",
                    )
                resp.raise_for_status()
                items = resp.json().get("data", [])[:limit]
                records = []
                for item in items:
                    ext = item.get("externalIds") or {}
                    doi = ext.get("DOI")
                    authors = [a.get("name") for a in (item.get("authors") or []) if a.get("name")]
                    records.append(
                        {
                            "title": item.get("title"),
                            "authors": authors[:5],
                            "publication_year": item.get("year"),
                            "venue": item.get("venue"),
                            "cited_by_count": item.get("citationCount"),
                            "doi": doi,
                            "url": f"https://doi.org/{doi}" if doi else item.get("url"),
                        }
                    )
                return AdapterLookupResult(
                    adapter_name="semantic_scholar",
                    ok=True,
                    data_origin="imported_semantic_scholar",
                    records=records,
                    attribution="Semantic Scholar Academic Graph API",
                )
        except Exception as exc:
            logger.warning("Semantic Scholar adapter failed gracefully: %s", exc)
            return AdapterLookupResult(
                adapter_name="semantic_scholar",
                ok=False,
                data_origin="imported_semantic_scholar",
                error=f"Semantic Scholar lookup unavailable: {exc}",
                attribution="Semantic Scholar Academic Graph API",
            )

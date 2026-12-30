"""Materials Project API adapter (requires free API key; no scraping)."""

import httpx

from app.core.config import get_settings
from app.core.logging import logger
from app.services.adapters.base import AdapterLookupResult, AdapterMetadata, ExternalAdapterBase


class MaterialsProjectAdapter(ExternalAdapterBase):
    """Computed crystal structures and properties via official Materials Project REST API."""

    SUMMARY_URL = "https://api.materialsproject.org/materials/summary/"

    def get_metadata(self) -> AdapterMetadata:
        settings = get_settings()
        configured = bool(settings.materials_project_api_key.strip())
        return AdapterMetadata(
            adapter_name="materials_project",
            display_name="Materials Project (Computed Properties)",
            status="available" if configured else "requires_api_key",
            license_summary="Materials Project data licensed under CC BY 4.0 (attribution required).",
            rate_limit_policy="Authenticated REST API key required (MATERIALS_PROJECT_API_KEY); computed DFT values are distinct from experimental measurements.",
            configured=configured,
            notes=(
                "Key configured; returns computed crystal properties with explicit provenance."
                if configured
                else "Set MATERIALS_PROJECT_API_KEY to enable live DFT computed property lookups."
            ),
        )

    async def search(self, query: str, limit: int = 4) -> AdapterLookupResult:
        settings = get_settings()
        api_key = settings.materials_project_api_key.strip()
        if not api_key:
            return AdapterLookupResult(
                adapter_name="materials_project",
                ok=False,
                data_origin="external_api_unavailable",
                error="Materials Project API key not configured (set MATERIALS_PROJECT_API_KEY).",
                attribution="Materials Project (CC BY 4.0)",
            )

        clean_query = query.strip()
        params = {
            "formula": clean_query,
            "_limit": max(1, min(limit, 10)),
            "_fields": "material_id,formula_pretty,band_gap,density,energy_above_hull,crystal_system,is_stable",
        }
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(
                    self.SUMMARY_URL,
                    params=params,
                    headers={
                        "X-API-KEY": api_key,
                        "User-Agent": "MATTERX/1.0 (Scientific Material Intelligence)",
                    },
                )
                if resp.status_code == 429:
                    return AdapterLookupResult(
                        adapter_name="materials_project",
                        ok=False,
                        data_origin="imported_materials_project",
                        error="Materials Project rate limit reached (HTTP 429). Retry later.",
                        attribution="Materials Project (CC BY 4.0)",
                    )
                resp.raise_for_status()
                items = resp.json().get("data", [])[:limit]
                records = [
                    {
                        "material_id": item.get("material_id"),
                        "formula": item.get("formula_pretty"),
                        "density_g_cm3": item.get("density"),
                        "band_gap_ev": item.get("band_gap"),
                        "energy_above_hull_ev": item.get("energy_above_hull"),
                        "crystal_system": item.get("crystal_system"),
                        "is_stable": item.get("is_stable"),
                        "value_basis": "computed_dft",
                        "url": f"https://next-gen.materialsproject.org/materials/{item.get('material_id')}",
                    }
                    for item in items
                    if item.get("material_id")
                ]
                return AdapterLookupResult(
                    adapter_name="materials_project",
                    ok=True,
                    data_origin="imported_materials_project",
                    records=records,
                    attribution="Materials Project (CC BY 4.0) — DFT computed values",
                )
        except Exception as exc:
            logger.warning("Materials Project adapter failed gracefully: %s", exc)
            return AdapterLookupResult(
                adapter_name="materials_project",
                ok=False,
                data_origin="imported_materials_project",
                error=f"Materials Project lookup unavailable: {exc}",
                attribution="Materials Project (CC BY 4.0)",
            )

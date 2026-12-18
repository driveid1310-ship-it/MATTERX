import asyncio
import time
from urllib.parse import quote

import httpx

from app.core.config import get_settings
from app.core.logging import logger
from app.services.adapters.base import AdapterLookupResult, AdapterMetadata, ExternalAdapterBase


class PubChemAdapter(ExternalAdapterBase):
    """Programmatic client for NCBI PubChem PUG REST API (U.S. Gov Public Domain)."""

    BASE_URL = "https://pubchem.ncbi.nlm.nih.gov/rest/pug"
    _last_request_ts: float = 0.0
    _rate_lock = asyncio.Lock()

    def get_metadata(self) -> AdapterMetadata:
        settings = get_settings()
        return AdapterMetadata(
            adapter_name="pubchem",
            display_name="NCBI PubChem PUG REST",
            status="available" if settings.pubchem_enabled else "disabled",
            license_summary="U.S. Government Public Domain (NCBI/NLM/NIH); third-party annotations may retain original rights.",
            rate_limit_policy="Maximum 5 requests/second per NCBI guidelines; bulk downloads use PubChem FTP.",
            configured=settings.pubchem_enabled,
            notes="Attribution to NCBI PubChem required; no endorsement implied.",
        )

    async def _throttle(self) -> None:
        async with self._rate_lock:
            now = time.monotonic()
            elapsed = now - self._last_request_ts
            if elapsed < 0.25:
                await asyncio.sleep(0.25 - elapsed)
            self._last_request_ts = time.monotonic()

    async def search(self, query: str, limit: int = 3) -> AdapterLookupResult:
        settings = get_settings()
        if not settings.pubchem_enabled:
            return AdapterLookupResult(
                adapter_name="pubchem",
                ok=False,
                data_origin="imported_pubchem",
                error="PubChem adapter disabled via configuration.",
            )

        clean_query = query.strip()
        if not clean_query:
            return AdapterLookupResult(
                adapter_name="pubchem",
                ok=False,
                data_origin="imported_pubchem",
                error="Query cannot be empty.",
            )

        url = (
            f"{self.BASE_URL}/compound/name/{quote(clean_query)}"
            "/property/MolecularFormula,MolecularWeight,IUPACName,CanonicalSMILES/JSON"
        )
        try:
            await self._throttle()
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(url, headers={"User-Agent": "MATTERX/0.1 (Scientific Material Platform)"})
                if resp.status_code == 404:
                    return AdapterLookupResult(
                        adapter_name="pubchem",
                        ok=True,
                        data_origin="imported_pubchem",
                        records=[],
                        attribution="NCBI PubChem PUG REST",
                    )
                resp.raise_for_status()
                payload = resp.json()
                props = payload.get("PropertyTable", {}).get("Properties", [])[:limit]
                records = [
                    {
                        "cid": p.get("CID"),
                        "molecular_formula": p.get("MolecularFormula"),
                        "molecular_weight": p.get("MolecularWeight"),
                        "iupac_name": p.get("IUPACName"),
                        "canonical_smiles": p.get("CanonicalSMILES"),
                        "url": f"https://pubchem.ncbi.nlm.nih.gov/compound/{p.get('CID')}",
                    }
                    for p in props
                ]
                return AdapterLookupResult(
                    adapter_name="pubchem",
                    ok=True,
                    data_origin="imported_pubchem",
                    records=records,
                    attribution="NCBI PubChem (Public Domain, PUG REST)",
                )
        except Exception as exc:
            logger.warning("PubChem lookup failed gracefully for '%s': %s", clean_query, exc)
            return AdapterLookupResult(
                adapter_name="pubchem",
                ok=False,
                data_origin="imported_pubchem",
                error=f"PubChem service unavailable or timed out: {exc}",
            )

from typing import Any

from app.services.adapters.base import AdapterLookupResult, AdapterMetadata, ExternalAdapterBase


class PoLyInfoAdapter(ExternalAdapterBase):
    """Policy-compliant adapter for NIMS PoLyInfo polymer database.

    MatNavi Terms of Use strictly prohibit automated scraping and mass downloading.
    Programmatic integration is limited to licensed NIMS dataset exports or open
    CC-BY-4.0 RDF Portal subsets supplied explicitly by the operator.
    """

    def get_metadata(self) -> AdapterMetadata:
        return AdapterMetadata(
            adapter_name="polyinfo",
            display_name="NIMS PoLyInfo (MatNavi)",
            status="restricted_terms_no_scraping",
            license_summary="Proprietary institutional database (NIMS MatNavi Terms); automated scraping prohibited. Licensed datasets or CC-BY-4.0 RDF subsets only.",
            rate_limit_policy="No public unauthenticated API; manual institutional lookup or licensed offline dataset import.",
            configured=False,
            notes="Automated web scraping is disabled by policy in MATTERX to respect MatNavi Terms of Use.",
        )

    async def search(self, query: str, limit: int = 5) -> AdapterLookupResult:
        return AdapterLookupResult(
            adapter_name="polyinfo",
            ok=False,
            data_origin="curated",
            records=[],
            error=(
                "Live scraping of NIMS PoLyInfo is disabled by policy: MatNavi Terms of Use prohibit "
                "automated data harvesting. Import licensed NIMS RDF/JSON exports instead."
            ),
            attribution="NIMS PoLyInfo (MatNavi — Licensed Dataset Import Only)",
        )

    def normalize_licensed_export(self, record: dict[str, Any]) -> dict[str, Any]:
        """Normalize an operator-provided licensed PoLyInfo RDF/JSON record."""
        return {
            "polymer_name": record.get("polymer_name"),
            "polyinfo_id": record.get("polyinfo_id"),
            "repeat_unit": record.get("repeat_unit"),
            "properties": record.get("properties", []),
            "license_note": "NIMS PoLyInfo Licensed Dataset Import",
        }

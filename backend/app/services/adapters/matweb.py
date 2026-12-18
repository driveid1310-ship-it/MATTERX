from typing import Any

from app.services.adapters.base import AdapterLookupResult, AdapterMetadata, ExternalAdapterBase


class MatWebAdapter(ExternalAdapterBase):
    """Policy-compliant adapter for MatWeb material property datasheets.

    MatWeb does not offer a public developer API and prohibits automated scraping
    or republication of compiled datasheets under its Terms of Use.
    """

    def get_metadata(self) -> AdapterMetadata:
        return AdapterMetadata(
            adapter_name="matweb",
            display_name="MatWeb Material Property Data",
            status="restricted_terms_no_scraping",
            license_summary="Proprietary compiled datasheets; redistribution and automated harvesting prohibited without enterprise license.",
            rate_limit_policy="No public REST/GraphQL API; human browser lookup or enterprise data feed only.",
            configured=False,
            notes="Scraping disabled by policy. Supports enterprise-licensed sheet ingestion only.",
        )

    async def search(self, query: str, limit: int = 5) -> AdapterLookupResult:
        return AdapterLookupResult(
            adapter_name="matweb",
            ok=False,
            data_origin="curated",
            records=[],
            error=(
                "Automated querying of MatWeb is disabled: MatWeb provides no public developer API "
                "and forbids scraping under its Terms of Use."
            ),
            attribution="MatWeb (Enterprise License Required for Programmatic Ingestion)",
        )

    def parse_authorized_sheet(self, sheet: dict[str, Any]) -> dict[str, Any]:
        """Parse an explicitly licensed MatWeb enterprise export record."""
        return {
            "material_name": sheet.get("name"),
            "matweb_id": sheet.get("matweb_id"),
            "properties": sheet.get("properties", []),
            "source_attribution": "Authorized MatWeb Enterprise Datasheet",
        }

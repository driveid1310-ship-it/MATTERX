from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any


@dataclass
class AdapterMetadata:
    adapter_name: str
    display_name: str
    status: str  # "available" | "requires_api_key" | "restricted_terms_no_scraping"
    license_summary: str
    rate_limit_policy: str
    configured: bool
    notes: str


@dataclass
class AdapterLookupResult:
    adapter_name: str
    ok: bool
    data_origin: str
    records: list[dict[str, Any]] = field(default_factory=list)
    error: str | None = None
    attribution: str = ""


class ExternalAdapterBase(ABC):
    """Base contract for external scientific data integrations."""

    @abstractmethod
    def get_metadata(self) -> AdapterMetadata:
        raise NotImplementedError

    @abstractmethod
    async def search(self, query: str, limit: int = 5) -> AdapterLookupResult:
        raise NotImplementedError

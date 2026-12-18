from app.services.adapters.base import AdapterMetadata
from app.services.adapters.lca_commons import LCACommonsAdapter
from app.services.adapters.matweb import MatWebAdapter
from app.services.adapters.open_literature import OpenLiteratureAdapter
from app.services.adapters.polyinfo import PoLyInfoAdapter
from app.services.adapters.pubchem import PubChemAdapter


def get_all_adapters():
    return {
        "pubchem": PubChemAdapter(),
        "polyinfo": PoLyInfoAdapter(),
        "matweb": MatWebAdapter(),
        "lca_commons": LCACommonsAdapter(),
        "open_literature": OpenLiteratureAdapter(),
    }


def list_adapter_statuses() -> list[AdapterMetadata]:
    return [adapter.get_metadata() for adapter in get_all_adapters().values()]

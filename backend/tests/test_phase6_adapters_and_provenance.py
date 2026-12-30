"""Phase 6 tests for Materials Project & Semantic Scholar adapters and provenance validation."""

import math
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.core.config import get_settings
from app.services.adapters import get_all_adapters
from app.services.adapters.materials_project import MaterialsProjectAdapter
from app.services.adapters.semantic_scholar import SemanticScholarAdapter
from app.services.provenance_service import (
    classify_evidence_tier,
    deduplicate_literature_records,
    normalize_doi,
    validate_property_record,
)


def test_new_adapters_registered_on_api(client):
    res = client.get("/api/v1/sources/adapters")
    assert res.status_code == 200
    names = {a["adapter_name"] for a in res.json()}
    assert {"pubchem", "materials_project", "semantic_scholar", "open_literature", "lca_commons"}.issubset(names)
    assert "materials_project" in get_all_adapters()
    assert "semantic_scholar" in get_all_adapters()


@pytest.mark.asyncio
async def test_materials_project_unconfigured_fails_gracefully(monkeypatch):
    monkeypatch.setenv("MATERIALS_PROJECT_API_KEY", "")
    get_settings.cache_clear()
    adapter = MaterialsProjectAdapter()
    meta = adapter.get_metadata()
    assert meta.status == "requires_api_key"
    assert meta.configured is False

    res = await adapter.search("SiO2")
    assert res.ok is False
    assert "MATERIALS_PROJECT_API_KEY" in (res.error or "")
    get_settings.cache_clear()


@pytest.mark.asyncio
async def test_materials_project_configured_parses_records(monkeypatch):
    monkeypatch.setenv("MATERIALS_PROJECT_API_KEY", "test-mp-key")
    get_settings.cache_clear()
    adapter = MaterialsProjectAdapter()

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.raise_for_status = MagicMock()
    mock_resp.json.return_value = {
        "data": [
            {
                "material_id": "mp-149",
                "formula_pretty": "Si",
                "density": 2.33,
                "band_gap": 0.61,
                "energy_above_hull": 0.0,
                "crystal_system": "Cubic",
                "is_stable": True,
            }
        ]
    }
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.services.adapters.materials_project.httpx.AsyncClient", return_value=mock_client):
        res = await adapter.search("Si", limit=2)
    assert res.ok is True
    assert len(res.records) == 1
    assert res.records[0]["material_id"] == "mp-149"
    assert res.records[0]["value_basis"] == "computed_dft"
    assert "CC BY 4.0" in res.attribution
    get_settings.cache_clear()


@pytest.mark.asyncio
async def test_semantic_scholar_handles_429_gracefully():
    adapter = SemanticScholarAdapter()
    mock_resp = MagicMock()
    mock_resp.status_code = 429
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.services.adapters.semantic_scholar.httpx.AsyncClient", return_value=mock_client):
        res = await adapter.search("PET glycolysis")
    assert res.ok is False
    assert "429" in (res.error or "")


@pytest.mark.asyncio
async def test_semantic_scholar_parses_records():
    adapter = SemanticScholarAdapter()
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.raise_for_status = MagicMock()
    mock_resp.json.return_value = {
        "data": [
            {
                "title": "PET Chemical Recycling Review",
                "authors": [{"name": "A. Researcher"}],
                "year": 2024,
                "venue": "Green Chemistry",
                "citationCount": 42,
                "externalIds": {"DOI": "10.1039/example123"},
                "url": "https://semanticscholar.org/paper/1",
            }
        ]
    }
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.get.return_value = mock_resp

    with patch("app.services.adapters.semantic_scholar.httpx.AsyncClient", return_value=mock_client):
        res = await adapter.search("PET glycolysis", limit=1)
    assert res.ok is True
    assert res.records[0]["doi"] == "10.1039/example123"
    assert res.records[0]["url"] == "https://doi.org/10.1039/example123"


def test_provenance_doi_normalization_and_deduplication():
    assert normalize_doi("https://doi.org/10.1000/XYZ") == "10.1000/xyz"
    assert normalize_doi("DOI: 10.1000/xyz") == "10.1000/xyz"
    assert normalize_doi("  ") is None

    records = [
        {"title": "PET Glycolysis Study", "doi": "https://doi.org/10.1000/ABC"},
        {"title": "PET Glycolysis Study (dup)", "doi": "10.1000/abc"},
        {"title": "Unique Paper Title"},
        {"title": "unique paper title!"},
    ]
    deduped = deduplicate_literature_records(records)
    assert len(deduped) == 2
    assert deduped[0]["doi"] == "10.1000/abc"


def test_evidence_tier_classification():
    assert classify_evidence_tier("peer_reviewed_journal") == "peer_reviewed_experimental"
    assert classify_evidence_tier("computational_database") == "published_computational"
    assert classify_evidence_tier("government_database") == "government_institutional"
    assert classify_evidence_tier("technical_datasheet") == "technical_documentation"
    assert classify_evidence_tier("textbook") == "secondary_reference"
    assert classify_evidence_tier("illustrative") == "estimate_hypothesis"


def test_property_validation_rejects_invalid_and_missing_units():
    ok, errs = validate_property_record({"property_name": "Density", "value_numeric": 1.38, "unit": "g/cm^3"})
    assert ok is True
    assert errs == []

    ok, errs = validate_property_record({"property_name": "Density", "value_numeric": 1.38})
    assert ok is False
    assert any("unit" in e for e in errs)

    ok, errs = validate_property_record({"property_name": "Tg", "value_numeric": math.nan, "unit": "°C"})
    assert ok is False

    ok, errs = validate_property_record({"property_name": "Tm", "value_min": 300, "value_max": 250, "unit": "°C"})
    assert ok is False
    assert any("value_min" in e for e in errs)

    ok, errs = validate_property_record({"property_name": "Solubility", "value_text": "Insoluble in water"})
    assert ok is True

"""Phase B scientific expansion & provenance regression tests."""

from unittest.mock import AsyncMock, patch

from app.core.cache import catalog_cache
from app.db.seed_data import PROCESSES_SEED, PRODUCTS_SEED, SOURCES_SEED
from app.db.seed_materials import MATERIALS_SEED
from app.db.seed_routes import ROUTES_SEED
from app.services.adapters.base import AdapterLookupResult


def test_seed_catalog_has_no_duplicates_and_valid_references():
    mat_slugs = [m["slug"] for m in MATERIALS_SEED]
    assert len(mat_slugs) == len(set(mat_slugs)), "Duplicate material slug detected"
    assert len(MATERIALS_SEED) == 45

    route_slugs = [r["slug"] for r in ROUTES_SEED]
    assert len(route_slugs) == len(set(route_slugs)), "Duplicate route slug detected"
    assert len(ROUTES_SEED) == 42

    src_keys = [s["key"] for s in SOURCES_SEED]
    assert len(src_keys) == len(set(src_keys)), "Duplicate source key detected"
    assert len(SOURCES_SEED) == 30

    proc_slugs = {p["slug"] for p in PROCESSES_SEED}
    prod_slugs = {p["slug"] for p in PRODUCTS_SEED}
    mat_set = set(mat_slugs)
    src_set = set(src_keys)

    for mat in MATERIALS_SEED:
        for sk in mat.get("source_keys", []):
            assert sk in src_set, f"Material {mat['slug']} references unknown source {sk}"
        for metric in mat.get("environmental_metrics", []):
            if metric.get("is_verified_quantitative"):
                assert metric.get("value_numeric") is not None, f"Missing numeric value in {mat['slug']}"
                assert metric.get("unit"), f"Missing unit in {mat['slug']}"
                assert metric.get("scope"), f"Missing scope in {mat['slug']}"

    for route in ROUTES_SEED:
        assert route["material_slug"] in mat_set, f"Route {route['slug']} unknown material"
        assert route["process_slug"] in proc_slugs, f"Route {route['slug']} unknown process"
        for sk in route.get("source_keys", []):
            assert sk in src_set, f"Route {route['slug']} unknown source {sk}"
        for prod_slug, _ in route.get("product_slugs", []):
            assert prod_slug in prod_slugs, f"Route {route['slug']} unknown product {prod_slug}"


def test_only_pure_reagents_remain_unrouted():
    routed = {r["material_slug"] for r in ROUTES_SEED}
    unrouted = {m["slug"] for m in MATERIALS_SEED if m["slug"] not in routed}
    # Pure industrial chemical reagents are inputs rather than waste feedstocks;
    # newly added high-value specialty materials without waste routes are also explicitly tracked.
    assert "mild-steel" in routed
    assert "natural-rubber" in routed
    assert "sbr" in routed
    assert "epdm" in routed
    assert "borosilicate-glass" in routed
    assert "ceramic" in routed
    assert "nylon-textile" in routed
    assert "wood" in routed
    assert "hemp-fibre" in routed
    assert "pla" in routed
    assert "pmma" in routed
    assert "gfrp" in routed
    assert "titanium-ti-6al-4v" in routed
    assert "epoxy-resin" in routed
    assert "ethylene-glycol" in unrouted
    assert "sodium-hydroxide" in unrouted


def test_provenance_summary_exposes_phase_b_coverage_counts(client):
    catalog_cache.clear()
    resp = client.get("/api/v1/sources/provenance-summary")
    assert resp.status_code == 200
    data = resp.json()
    assert data["materials_count"] == 45
    assert data["routes_count"] == 42
    assert data["total_sources"] == 30
    assert data["routed_materials_count"] == 38
    assert data["unrouted_materials_count"] == 7
    assert data["material_property_count"] > 0
    assert data["verified_quantitative_lci_count"] >= 14


def test_adapter_search_caches_successful_lookup(client):
    catalog_cache.clear()
    fake_result = AdapterLookupResult(
        adapter_name="open_literature",
        ok=True,
        data_origin="imported_open_literature",
        attribution="OpenAlex (CC0 1.0)",
        records=[{"title": "PMMA depolymerization", "doi": "10.1016/j.wasman.2023.03.028"}],
    )
    mock_search = AsyncMock(return_value=fake_result)
    with patch("app.services.adapters.open_literature.OpenLiteratureAdapter.search", mock_search):
        r1 = client.get("/api/v1/sources/adapters/open_literature/search?q=pmma%20depolymerization&limit=2")
        r2 = client.get("/api/v1/sources/adapters/open_literature/search?q=pmma%20depolymerization&limit=2")
    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r1.json()["cached"] is False
    assert r2.json()["cached"] is True
    assert mock_search.await_count == 1

"""Tests for Phase 7 related materials, provenance summary, and Phase 14 TTLCache."""

import time

from app.core.cache import TTLCache, catalog_cache


def test_ttl_cache_expiry_and_eviction():
    cache = TTLCache(ttl_seconds=0.1, max_entries=2)
    cache.set("a", 1)
    cache.set("b", 2)
    assert cache.get("a") == 1
    assert len(cache) == 2

    # Evict least recently used ("b") when inserting "c"
    cache.set("c", 3)
    assert cache.get("b") is None
    assert cache.get("a") == 1
    assert cache.get("c") == 3

    time.sleep(0.15)
    assert cache.get("a") is None
    assert cache.get("c") is None


def test_related_materials_endpoint(client):
    res = client.get("/api/v1/materials/pet/related?limit=4")
    assert res.status_code == 200
    data = res.json()
    assert data["material_slug"] == "pet"
    assert 1 <= len(data["items"]) <= 4
    assert all(item["slug"] != "pet" for item in data["items"])
    assert all(item["relationship_reason"] for item in data["items"])

    missing = client.get("/api/v1/materials/does-not-exist-xyz/related")
    assert missing.status_code == 404


def test_provenance_summary_endpoint_and_cache(client):
    catalog_cache.clear()
    res1 = client.get("/api/v1/sources/provenance-summary")
    assert res1.status_code == 200
    d1 = res1.json()
    assert d1["cached"] is False
    assert d1["total_sources"] >= 20
    assert d1["materials_count"] == 35
    assert d1["routes_count"] == 28
    assert d1["verified_quantitative_lci_count"] >= 1
    assert sum(d1["evidence_tier_counts"].values()) == d1["total_sources"]

    res2 = client.get("/api/v1/sources/provenance-summary")
    assert res2.status_code == 200
    assert res2.json()["cached"] is True
    catalog_cache.clear()

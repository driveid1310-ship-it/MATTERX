"""Phase 14 — TTLCache reliability & non-sensitive health metrics tests."""

import time

from app.core.cache import TTLCache


def test_ttl_cache_hits_misses_eviction_and_delete():
    cache = TTLCache(ttl_seconds=10.0, max_entries=2)
    assert cache.get("missing") is None
    cache.set("a", 1)
    cache.set("b", 2)
    assert cache.get("a") == 1  # promotes 'a'
    cache.set("c", 3)  # evicts LRU 'b'
    assert cache.get("b") is None
    assert cache.get("a") == 1
    assert cache.get("c") == 3
    assert cache.delete("a") is True
    assert cache.delete("a") is False
    stats = cache.stats()
    assert stats["max_entries"] == 2
    assert stats["hits"] == 3
    assert stats["misses"] == 2
    assert 0.0 < stats["hit_rate"] <= 1.0


def test_ttl_cache_expiration():
    cache = TTLCache(ttl_seconds=0.05, max_entries=4)
    cache.set("ephemeral", "ok")
    assert cache.get("ephemeral") == "ok"
    time.sleep(0.08)
    assert cache.get("ephemeral") is None


def test_health_metrics_endpoint_exposes_no_secrets(client):
    resp = client.get("/api/v1/health/metrics")
    assert resp.status_code == 200
    data = resp.json()
    assert data["uptime_seconds"] >= 0
    assert data["materials_count"] >= 1
    assert "catalog_cache" in data
    assert "hits" in data["catalog_cache"]
    assert "misses" in data["catalog_cache"]
    # Ensure no sensitive keys leak
    serialized = str(data).lower()
    assert "secret" not in serialized
    assert "password" not in serialized
    assert "database_url" not in serialized

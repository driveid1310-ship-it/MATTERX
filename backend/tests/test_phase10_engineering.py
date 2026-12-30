"""Phase 10 — Engineering & Sustainability Intelligence API tests."""


def test_engineering_screen_returns_real_profiles_and_disclosure(client):
    resp = client.get("/api/v1/engineering/screen")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] > 0
    assert "not constitute a complete iso 14040/14044" in data["methodology_disclosure"].lower()
    first = data["items"][0]
    assert "properties" in first
    assert "sustainability" in first
    assert "recyclability_indicator" in first


def test_engineering_screen_filters_quantitative_lci_and_density(client):
    resp = client.get("/api/v1/engineering/screen?has_quantitative_lci=true")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] > 0
    for item in data["items"]:
        assert item["sustainability"]["has_quantitative_lci"] is True
        assert item["sustainability"]["lca_completeness"] == "partial_cradle_to_gate_lci"
        assert len(item["sustainability"]["quantitative_lci"]) >= 1

    # Density range filtering (polymers around 0.8–1.5 g/cm3)
    poly_resp = client.get("/api/v1/engineering/screen?density_min=0.8&density_max=1.5")
    assert poly_resp.status_code == 200
    poly_data = poly_resp.json()
    assert poly_data["total"] > 0
    for item in poly_data["items"]:
        dens = item["properties"]["density_g_cm3"]
        assert dens is not None
        assert dens["max"] >= 0.8 and dens["min"] <= 1.5


def test_engineering_substitute_pet_with_honest_deltas_and_404(client):
    resp = client.get("/api/v1/engineering/substitute/pet?priority=sustainability&limit=5")
    assert resp.status_code == 200
    data = resp.json()
    assert data["target"]["slug"] == "pet"
    assert data["priority"] == "sustainability"
    assert len(data["alternatives"]) > 0
    assert len(data["assumptions"]) >= 2
    for alt in data["alternatives"]:
        assert alt["material"]["slug"] != "pet"
        assert "property_deltas" in alt
        assert "trade_offs" in alt
        assert isinstance(alt["trade_offs"], list)

    miss = client.get("/api/v1/engineering/substitute/does-not-exist-xyz")
    assert miss.status_code == 404


def test_engineering_compare_validation_and_lci_separation(client):
    # Fewer than 2 distinct slugs rejected
    bad_low = client.post("/api/v1/engineering/compare", json={"material_slugs": ["pet"]})
    assert bad_low.status_code == 422

    # Duplicate collapsing leaves 1 distinct slug -> 422
    bad_dup = client.post("/api/v1/engineering/compare", json={"material_slugs": ["pet", "pet"]})
    assert bad_dup.status_code == 422

    # Unknown slug -> 404
    bad_slug = client.post("/api/v1/engineering/compare", json={"material_slugs": ["pet", "nonexistent-mat"]})
    assert bad_slug.status_code == 404

    # Valid 3-material comparison
    ok = client.post("/api/v1/engineering/compare", json={"material_slugs": ["pet", "hdpe", "pp"]})
    assert ok.status_code == 200
    data = ok.json()
    assert len(data["materials"]) == 3
    assert data["summary"]["all_complete_lca"] is False
    assert data["summary"]["quantitative_lci_count"] >= 3
    assert len(data["assumptions"]) >= 2
    for mat in data["materials"]:
        assert mat["sustainability"]["lca_completeness"] in (
            "partial_cradle_to_gate_lci",
            "qualitative_only",
        )

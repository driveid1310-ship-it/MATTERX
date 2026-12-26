def test_health_endpoint(client):
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database_connected"] is True
    assert body["materials_count"] >= 30
    assert body["routes_count"] >= 14


def test_categories_endpoint(client):
    resp = client.get("/api/v1/categories")
    assert resp.status_code == 200
    cats = resp.json()
    slugs = {c["slug"] for c in cats}
    assert "plastics-polymers" in slugs
    assert "batteries-ewaste" in slugs
    assert "chemicals-industrial" in slugs
    assert all(c["material_count"] >= 1 for c in cats)


def test_search_by_name_formula_and_alias(client):
    r_name = client.get("/api/v1/materials/search", params={"q": "Polyethylene Terephthalate"})
    assert r_name.status_code == 200
    assert any(m["slug"] == "pet" for m in r_name.json()["items"])

    r_formula = client.get("/api/v1/materials/search", params={"q": "C2H6O2"})
    assert r_formula.status_code == 200
    assert any(m["slug"] == "ethylene-glycol" for m in r_formula.json()["items"])

    r_alias = client.get("/api/v1/materials/search", params={"q": "WPCB"})
    assert r_alias.status_code == 200
    assert any(m["slug"] == "printed-circuit-board" for m in r_alias.json()["items"])


def test_filter_sort_and_pagination(client):
    resp = client.get(
        "/api/v1/materials",
        params={"category": "rubber-elastomers", "sort_by": "name_asc", "limit": 2, "offset": 0},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 4
    assert len(data["items"]) == 2
    assert data["items"][0]["name"] <= data["items"][1]["name"]


def test_material_detail_and_not_found(client):
    ok = client.get("/api/v1/materials/pet")
    assert ok.status_code == 200
    detail = ok.json()
    assert detail["slug"] == "pet"
    assert len(detail["compositions"]) >= 1
    assert len(detail["properties"]) >= 3
    assert len(detail["routes"]) >= 2
    assert len(detail["evidence"]) >= 2

    missing = client.get("/api/v1/materials/non-existent-material-xyz")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "http_404"


def test_filter_has_routes_and_composition_completeness(client):
    routed = client.get("/api/v1/materials", params={"has_routes": True, "limit": 50})
    assert routed.status_code == 200
    routed_items = routed.json()["items"]
    assert len(routed_items) >= 1
    assert all(m["routes_count"] >= 1 for m in routed_items)

    unrouted = client.get("/api/v1/materials", params={"has_routes": False, "limit": 50})
    assert unrouted.status_code == 200
    unrouted_items = unrouted.json()["items"]
    assert len(unrouted_items) >= 1
    assert all(m["routes_count"] == 0 for m in unrouted_items)

    well_defined = client.get(
        "/api/v1/materials",
        params={"composition_completeness": "well_defined", "limit": 50},
    )
    assert well_defined.status_code == 200
    wd_items = well_defined.json()["items"]
    assert len(wd_items) >= 1
    assert all(m["composition_completeness"] == "well_defined" for m in wd_items)

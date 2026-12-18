def test_routes_list_and_filter(client):
    resp = client.get("/api/v1/routes", params={"process_category": "dissolution"})
    assert resp.status_code == 200
    items = resp.json()["items"]
    assert len(items) >= 1
    assert all(r["process_category"] == "dissolution" for r in items)


def test_material_routes_and_graph_structure(client):
    resp = client.get("/api/v1/materials/pet/routes")
    assert resp.status_code == 200
    routes = resp.json()
    assert len(routes) >= 2

    detail = client.get("/api/v1/routes/pet-chemical-glycolysis-to-bhet")
    assert detail.status_code == 200
    body = detail.json()
    assert body["evidence_basis"] == "experimentally_documented"
    assert len(body["graph_metadata"]["nodes"]) >= 3
    assert len(body["graph_metadata"]["edges"]) >= 2
    assert len(body["inputs"]) >= 1
    assert len(body["outputs"]) >= 1


def test_processes_and_route_not_found(client):
    proc_resp = client.get("/api/v1/processes")
    assert proc_resp.status_code == 200
    procs = proc_resp.json()
    assert {"dissolution", "degradation", "decomposition", "separation", "recycling", "transformation"}.issubset(
        {p["process_category"] for p in procs}
    )

    filtered = client.get("/api/v1/processes", params={"process_category": "transformation"})
    assert filtered.status_code == 200
    assert len(filtered.json()) >= 1
    assert all(p["process_category"] == "transformation" for p in filtered.json())

    missing_route = client.get("/api/v1/routes/non-existent-route-slug")
    assert missing_route.status_code == 404
    assert missing_route.json()["error"]["code"] == "http_404"


def test_compare_routes_endpoint(client):
    resp = client.post(
        "/api/v1/routes/compare",
        json={
            "route_ids": [
                "pet-bottle-to-recycled-fibre",
                "pet-chemical-glycolysis-to-bhet",
                "cfrp-mild-solvolysis-illustrative",
            ]
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["routes"]) == 3
    assert any("illustrative" in note.lower() for note in data["comparison_notes"])

    bad = client.post("/api/v1/routes/compare", json={"route_ids": ["pet-bottle-to-recycled-fibre"]})
    assert bad.status_code == 422

    dup_bad = client.post(
        "/api/v1/routes/compare",
        json={"route_ids": ["pet-bottle-to-recycled-fibre", "pet-bottle-to-recycled-fibre"]},
    )
    assert dup_bad.status_code == 400
    assert dup_bad.json()["error"]["code"] == "http_400"

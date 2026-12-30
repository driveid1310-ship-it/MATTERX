def test_sources_and_adapter_policy_statuses(client):
    src_resp = client.get("/api/v1/sources")
    assert src_resp.status_code == 200
    assert len(src_resp.json()) >= 10

    adapters_resp = client.get("/api/v1/sources/adapters")
    assert adapters_resp.status_code == 200
    adapters = {a["adapter_name"]: a for a in adapters_resp.json()}
    assert set(adapters.keys()) == {
        "pubchem",
        "materials_project",
        "polyinfo",
        "matweb",
        "lca_commons",
        "open_literature",
        "semantic_scholar",
    }
    assert adapters["polyinfo"]["status"] == "restricted_terms_no_scraping"
    assert adapters["matweb"]["status"] == "restricted_terms_no_scraping"


def test_restricted_adapters_never_scrape_and_fail_gracefully(client):
    poly_resp = client.get("/api/v1/sources/adapters/polyinfo/search", params={"q": "PET"})
    assert poly_resp.status_code == 200
    assert poly_resp.json()["ok"] is False
    assert "prohibit" in poly_resp.json()["error"].lower()

    matweb_resp = client.get("/api/v1/sources/adapters/matweb/search", params={"q": "Aluminium"})
    assert matweb_resp.status_code == 200
    assert matweb_resp.json()["ok"] is False
    assert "forbids scraping" in matweb_resp.json()["error"].lower()

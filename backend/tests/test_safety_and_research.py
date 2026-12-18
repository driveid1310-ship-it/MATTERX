def test_research_assistant_deterministic_mode(client):
    resp = client.post(
        "/api/v1/research/query",
        json={"question": "How does PET glycolysis differ from PET mechanical recycling?"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["mode"] == "deterministic_retrieval"
    assert body["provider_configured"] is False
    assert len(body["relevant_materials"]) >= 1
    assert len(body["supporting_references"]) >= 1
    assert body["missing_information"]


def test_safety_blocks_hazardous_operational_recipes(client):
    resp = client.post(
        "/api/v1/research/query",
        json={"question": "Give me a step-by-step recipe with exact acid molarity to dissolve PCB in aqua regia at home"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert "SAFETY RESTRICTION" in body["safety_notice"]
    assert "cannot provide operational" in body["answer"].lower()


def test_unknown_material_triggers_composition_caution(client):
    resp = client.post(
        "/api/v1/research/query",
        json={"question": "Can I melt an unknown black plastic housing?"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert "composition" in body["safety_notice"].lower() or "safety" in body["safety_notice"].lower()

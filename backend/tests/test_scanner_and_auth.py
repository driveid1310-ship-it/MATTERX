import io

from PIL import Image


def _make_png_bytes() -> bytes:
    buf = io.BytesIO()
    img = Image.new("RGB", (64, 48), color=(20, 184, 166))
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_scanner_validates_image_and_reports_unavailable_without_vision_provider(client):
    png_bytes = _make_png_bytes()
    resp = client.post(
        "/api/v1/scanner/analyze",
        files={"file": ("bottle.png", png_bytes, "image/png")},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["provider_configured"] is False
    assert body["available"] is False
    assert body["identification_result"] is None
    assert body["image_dimensions"]["width"] == 64
    assert "cannot establish exact chemical composition" in body["epistemic_limitation"].lower()


def test_scanner_rejects_invalid_file_type(client):
    resp = client.post(
        "/api/v1/scanner/analyze",
        files={"file": ("script.txt", b"hello", "text/plain")},
    )
    assert resp.status_code == 422

    corrupt = client.post(
        "/api/v1/scanner/analyze",
        files={"file": ("broken.png", b"not-a-valid-png", "image/png")},
    )
    assert corrupt.status_code == 422


def test_auth_and_dashboard_persistence(client):
    # Unauthenticated dashboard fails cleanly
    unauth = client.get("/api/v1/dashboard")
    assert unauth.status_code == 401

    # Demo account login and invalid login handling
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "researcher@matterx.science", "password": "WrongPassword123"},
    )
    assert bad_login.status_code == 401

    demo_login = client.post(
        "/api/v1/auth/login",
        json={"email": "researcher@matterx.science", "password": "MatterxDemo2026!"},
    )
    assert demo_login.status_code == 200

    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "chemist@example.org",
            "full_name": "Ada Chemist",
            "password": "StrongPassword123!",
            "organization": "Polymer Lab",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    save_mat = client.post("/api/v1/dashboard/saved-materials/pet", json={"notes": "Baseline PET"}, headers=headers)
    assert save_mat.status_code == 201

    save_rt = client.post("/api/v1/dashboard/saved-routes/pet-bottle-to-recycled-fibre", headers=headers)
    assert save_rt.status_code == 201

    recent = client.post("/api/v1/dashboard/recent-views/aluminium", headers=headers)
    assert recent.status_code == 200

    search = client.get("/api/v1/materials/search", params={"q": "HDPE"}, headers=headers)
    assert search.status_code == 200

    dash = client.get("/api/v1/dashboard", headers=headers)
    assert dash.status_code == 200
    d = dash.json()
    assert any(m["slug"] == "pet" for m in d["saved_materials"])
    assert any(r["slug"] == "pet-bottle-to-recycled-fibre" for r in d["saved_routes"])
    assert any(rv["slug"] == "aluminium" for rv in d["recent_views"])
    assert any(sh["query_text"] == "HDPE" for sh in d["search_history"])

    # Removal endpoints
    del_mat = client.delete("/api/v1/dashboard/saved-materials/pet", headers=headers)
    assert del_mat.status_code == 200
    assert del_mat.json()["saved"] is False

    del_rt = client.delete("/api/v1/dashboard/saved-routes/pet-bottle-to-recycled-fibre", headers=headers)
    assert del_rt.status_code == 200
    assert del_rt.json()["saved"] is False

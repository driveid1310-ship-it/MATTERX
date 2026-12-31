"""Phase D5 — Persistent research collections CRUD, ownership isolation & Alembic 0004 migration tests."""

from pathlib import Path

from sqlalchemy import create_engine, inspect

from alembic import command
from alembic.config import Config
from app.core.config import get_settings


def _alembic_cfg(db_url: str) -> Config:
    backend_dir = Path(__file__).resolve().parents[1]
    cfg = Config(str(backend_dir / "alembic.ini"))
    cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)
    return cfg


def test_alembic_0003_to_0004_upgrade_and_downgrade(tmp_path, monkeypatch):
    db_path = tmp_path / "phase_d_mig.db"
    db_url = f"sqlite:///{db_path.as_posix()}"
    monkeypatch.setenv("DATABASE_URL", db_url)
    get_settings.cache_clear()
    try:
        cfg = _alembic_cfg(db_url)
        command.upgrade(cfg, "0003_google_oauth")
        eng = create_engine(db_url)
        assert "research_collections" not in inspect(eng).get_table_names()
        eng.dispose()

        command.upgrade(cfg, "0004_research_collections")
        eng = create_engine(db_url)
        assert "research_collections" in inspect(eng).get_table_names()
        eng.dispose()

        command.downgrade(cfg, "0003_google_oauth")
        eng = create_engine(db_url)
        assert "research_collections" not in inspect(eng).get_table_names()
        eng.dispose()

        command.upgrade(cfg, "head")
        eng = create_engine(db_url)
        assert "research_collections" in inspect(eng).get_table_names()
        eng.dispose()
    finally:
        get_settings.cache_clear()


def _register_and_login(client, email: str, password: str = "StrongPass!2026") -> dict:
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": email.split("@")[0], "password": password},
    )
    assert reg.status_code in (200, 201), reg.text
    csrf = client.cookies.get("matterx_csrf_token", "")
    return {"X-CSRF-Token": csrf} if csrf else {}


def test_collections_require_auth(client):
    assert client.get("/api/v1/dashboard/collections").status_code == 401
    assert (
        client.post("/api/v1/dashboard/collections", json={"name": "Anon Test"}).status_code == 401
    )


def test_collections_crud_and_strict_ownership(client):
    headers_a = _register_and_login(client, "researcher.a@example.com")

    created = client.post(
        "/api/v1/dashboard/collections",
        headers=headers_a,
        json={
            "name": "Bioplastics Study",
            "notes": "Compare PLA vs PET.",
            "material_slugs": ["pla", "PET", "pla"],
            "route_slugs": ["pla-industrial-composting-hydrolysis"],
        },
    )
    assert created.status_code == 201, created.text
    col = created.json()
    assert col["name"] == "Bioplastics Study"
    assert col["material_slugs"] == ["pla", "pet"]  # normalized & deduplicated
    col_id = col["id"]

    listed = client.get("/api/v1/dashboard/collections")
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    patched = client.patch(
        f"/api/v1/dashboard/collections/{col_id}",
        headers=headers_a,
        json={"name": "Bioplastics Study v2", "notes": "Updated notes."},
    )
    assert patched.status_code == 200
    assert patched.json()["name"] == "Bioplastics Study v2"

    # Sign out A, sign in B — strict isolation: B must NOT see, edit, or delete A's collection
    client.post("/api/v1/auth/logout", headers=headers_a)
    headers_b = _register_and_login(client, "researcher.b@example.com")

    assert client.get("/api/v1/dashboard/collections").json() == []
    assert (
        client.patch(
            f"/api/v1/dashboard/collections/{col_id}",
            headers=headers_b,
            json={"name": "Hacked"},
        ).status_code
        == 404
    )
    assert (
        client.delete(f"/api/v1/dashboard/collections/{col_id}", headers=headers_b).status_code == 404
    )

    # Sign back in as A and delete cleanly
    client.post("/api/v1/auth/logout", headers=headers_b)
    login_a = client.post(
        "/api/v1/auth/login",
        json={"email": "researcher.a@example.com", "password": "StrongPass!2026"},
    )
    assert login_a.status_code == 200
    csrf_a = client.cookies.get("matterx_csrf_token", "")
    del_resp = client.delete(
        f"/api/v1/dashboard/collections/{col_id}",
        headers={"X-CSRF-Token": csrf_a} if csrf_a else {},
    )
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True
    assert client.get("/api/v1/dashboard/collections").json() == []

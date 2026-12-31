"""Phase E — Transformation feasibility assessment, controlled collection sharing, and Alembic 0005 tests."""

from datetime import UTC, datetime, timedelta
from pathlib import Path

from sqlalchemy import create_engine, inspect

from alembic import command
from alembic.config import Config
from app.core.config import get_settings
from app.models import ResearchCollection


def _alembic_cfg(db_url: str) -> Config:
    backend_dir = Path(__file__).resolve().parents[1]
    cfg = Config(str(backend_dir / "alembic.ini"))
    cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)
    return cfg


def test_alembic_0004_to_0005_upgrade_and_downgrade(tmp_path, monkeypatch):
    db_path = tmp_path / "phase_e_mig.db"
    db_url = f"sqlite:///{db_path.as_posix()}"
    monkeypatch.setenv("DATABASE_URL", db_url)
    get_settings.cache_clear()
    try:
        cfg = _alembic_cfg(db_url)
        command.upgrade(cfg, "0004_research_collections")
        eng = create_engine(db_url)
        cols_0004 = {c["name"] for c in inspect(eng).get_columns("research_collections")}
        assert "share_token" not in cols_0004
        eng.dispose()

        command.upgrade(cfg, "0005_collection_sharing")
        eng = create_engine(db_url)
        cols_0005 = {c["name"] for c in inspect(eng).get_columns("research_collections")}
        assert {"is_shared", "share_token", "share_expires_at"}.issubset(cols_0005)
        eng.dispose()

        command.downgrade(cfg, "0004_research_collections")
        eng = create_engine(db_url)
        cols_down = {c["name"] for c in inspect(eng).get_columns("research_collections")}
        assert "share_token" not in cols_down
        eng.dispose()

        command.upgrade(cfg, "head")
        eng = create_engine(db_url)
        cols_head = {c["name"] for c in inspect(eng).get_columns("research_collections")}
        assert "share_token" in cols_head
        eng.dispose()
    finally:
        get_settings.cache_clear()


def test_route_feasibility_endpoint(client):
    ok = client.get("/api/v1/routes/pet-bottle-to-recycled-fibre/feasibility")
    assert ok.status_code == 200
    data = ok.json()
    assert data["route_slug"] == "pet-bottle-to-recycled-fibre"
    assert data["maturity_level"] == "commercial"
    assert "ISO 14040/14044" in data["environmental_evidence"]["lca_boundary_disclosure"]
    assert data["source_count"] >= 1
    assert isinstance(data["alternative_routes"], list)

    lab = client.get("/api/v1/routes/epoxy-thermoset-solvolysis-lab/feasibility")
    assert lab.status_code == 200
    assert "NOT a commercially proven" in lab.json()["maturity_interpretation"]

    missing = client.get("/api/v1/routes/does-not-exist/feasibility")
    assert missing.status_code == 404


def _register(client, email: str) -> dict:
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": email.split("@")[0], "password": "StrongPass!2026"},
    )
    assert reg.status_code in (200, 201), reg.text
    csrf = client.cookies.get("matterx_csrf_token", "")
    return {"X-CSRF-Token": csrf} if csrf else {}


def test_collection_sharing_lifecycle_expiration_and_isolation(client, db_session):
    headers_owner = _register(client, "owner.e@example.com")
    created = client.post(
        "/api/v1/dashboard/collections",
        headers=headers_owner,
        json={"name": "Shared Polymers", "notes": "Read-only share", "material_slugs": ["pet", "pla"]},
    )
    assert created.status_code == 201
    col_id = created.json()["id"]

    # Enable sharing
    shared = client.post(
        f"/api/v1/dashboard/collections/{col_id}/share",
        headers=headers_owner,
        json={"expires_in_days": 14},
    )
    assert shared.status_code == 200
    token = shared.json()["share_token"]
    assert shared.json()["is_shared"] is True
    assert token and len(token) >= 24

    # Logout so request is anonymous; public read-only view works with zero PII leaked
    client.post("/api/v1/auth/logout", headers=headers_owner)
    pub = client.get(f"/api/v1/dashboard/shared/{token}")
    assert pub.status_code == 200
    pub_json = pub.json()
    assert pub_json["name"] == "Shared Polymers"
    assert "user_id" not in pub_json
    assert "email" not in pub_json

    # Non-owner cannot share or revoke owner's collection
    headers_other = _register(client, "other.e@example.com")
    assert client.post(f"/api/v1/dashboard/collections/{col_id}/share", headers=headers_other).status_code == 404
    assert client.delete(f"/api/v1/dashboard/collections/{col_id}/share", headers=headers_other).status_code == 404
    client.post("/api/v1/auth/logout", headers=headers_other)

    # Expired token returns 404
    col_row = db_session.get(ResearchCollection, col_id)
    assert col_row is not None
    col_row.share_expires_at = datetime.now(UTC) - timedelta(minutes=5)
    db_session.commit()
    assert client.get(f"/api/v1/dashboard/shared/{token}").status_code == 404

    # Restore expiry, sign back in as owner, revoke share -> returns 404
    col_row.share_expires_at = datetime.now(UTC) + timedelta(days=7)
    db_session.commit()
    client.post("/api/v1/auth/login", json={"email": "owner.e@example.com", "password": "StrongPass!2026"})
    csrf = client.cookies.get("matterx_csrf_token", "")
    rev = client.delete(
        f"/api/v1/dashboard/collections/{col_id}/share",
        headers={"X-CSRF-Token": csrf} if csrf else {},
    )
    assert rev.status_code == 200
    assert rev.json()["is_shared"] is False
    assert rev.json()["share_token"] is None
    assert client.get(f"/api/v1/dashboard/shared/{token}").status_code == 404

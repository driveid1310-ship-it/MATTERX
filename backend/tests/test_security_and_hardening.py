import asyncio
import io

import pytest
from PIL import Image
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings
from app.core.database import Base, get_db
from app.core.rate_limit import rate_limiter
from app.db.seed_loader import seed_database
from app.main import create_app
from app.models import User


def _make_png_bytes(size: tuple[int, int] = (32, 32)) -> bytes:
    buf = io.BytesIO()
    img = Image.new("RGB", size, color=(20, 184, 166))
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_production_refuses_missing_or_insecure_secret():
    with pytest.raises(ValidationError, match="MATTERX_SECRET_KEY"):
        Settings(MATTERX_ENV="production", MATTERX_SECRET_KEY="")

    with pytest.raises(ValidationError, match="MATTERX_SECRET_KEY"):
        Settings(
            MATTERX_ENV="production",
            MATTERX_SECRET_KEY="dev-only-matterx-insecure-fallback-key-change-in-production",
        )

    with pytest.raises(ValidationError, match="MATTERX_SECRET_KEY"):
        Settings(MATTERX_ENV="production", MATTERX_SECRET_KEY="short-secret")

    valid = Settings(
        MATTERX_ENV="production",
        MATTERX_SECRET_KEY="a9f4c2e8b1d073654e92a1c4d8f7b3e60192837465abcdef",
    )
    assert valid.is_production is True
    assert valid.is_demo_account_enabled is False


def test_demo_account_disabled_in_production_and_configurable(tmp_path):
    # Production refuses enabling demo mode with public default password
    with pytest.raises(ValidationError, match="MATTERX_ENABLE_DEMO_ACCOUNT"):
        Settings(
            MATTERX_ENV="production",
            MATTERX_SECRET_KEY="a9f4c2e8b1d073654e92a1c4d8f7b3e60192837465abcdef",
            MATTERX_ENABLE_DEMO_ACCOUNT=True,
        )

    # Fresh seed with demo disabled creates 0 demo users
    db_file = tmp_path / "no_demo.db"
    engine = create_engine(f"sqlite+pysqlite:///{db_file.as_posix()}", future=True)
    Base.metadata.create_all(bind=engine)
    LocalSession = sessionmaker(bind=engine, class_=Session)
    with LocalSession() as session:
        asyncio.run(seed_database(session, enable_demo_account=False))
        demo_user = session.scalar(select(User).where(User.email == "researcher@matterx.science"))
        assert demo_user is None


def test_demo_login_endpoint_enabled_and_disabled_modes(client, monkeypatch):
    # Enabled by default in development
    enabled_resp = client.post("/api/v1/auth/demo")
    assert enabled_resp.status_code == 200
    assert enabled_resp.json()["user"]["email"] == "researcher@matterx.science"

    # Disabled when MATTERX_ENABLE_DEMO_ACCOUNT=false
    monkeypatch.setenv("MATTERX_ENABLE_DEMO_ACCOUNT", "false")
    get_settings.cache_clear()
    try:
        disabled_resp = client.post("/api/v1/auth/demo")
        assert disabled_resp.status_code == 403
        health = client.get("/api/v1/health").json()
        assert health["demo_login_enabled"] is False
    finally:
        get_settings.cache_clear()


def test_scanner_security_size_mime_spoof_and_decompression_bomb(client, monkeypatch):
    # 1. Oversized file returns HTTP 413
    monkeypatch.setenv("SCANNER_MAX_UPLOAD_MB", "1")
    get_settings.cache_clear()
    try:
        oversized = b"\x89PNG\r\n\x1a\n" + (b"0" * (1024 * 1024 + 128))
        resp_big = client.post(
            "/api/v1/scanner/analyze",
            files={"file": ("huge.png", oversized, "image/png")},
        )
        assert resp_big.status_code == 413
    finally:
        get_settings.cache_clear()

    # 2. MIME/content mismatch (JPEG bytes declared as image/png) -> HTTP 422
    jpg_buf = io.BytesIO()
    Image.new("RGB", (24, 24), color=(255, 0, 0)).save(jpg_buf, format="JPEG")
    resp_spoof = client.post(
        "/api/v1/scanner/analyze",
        files={"file": ("fake.png", jpg_buf.getvalue(), "image/png")},
    )
    assert resp_spoof.status_code == 422
    assert "does not match" in resp_spoof.json()["error"]["message"].lower()

    # 3. Decompression bomb protection -> HTTP 422 without stack trace
    monkeypatch.setenv("SCANNER_MAX_IMAGE_PIXELS", "100000")
    get_settings.cache_clear()
    try:
        bomb_png = _make_png_bytes((400, 400))  # 160,000 pixels > 100,000
        resp_bomb = client.post(
            "/api/v1/scanner/analyze",
            files={"file": ("bomb.png", bomb_png, "image/png")},
        )
        assert resp_bomb.status_code == 422
        msg = resp_bomb.json()["error"]["message"].lower()
        assert "pixel" in msg or "decompression" in msg
        assert "traceback" not in msg
    finally:
        get_settings.cache_clear()


def test_rate_limiting_enforced_and_ignores_spoofed_xff(client, monkeypatch):
    monkeypatch.setenv("MATTERX_RATE_LIMIT_LOGIN_MAX", "2")
    monkeypatch.setenv("MATTERX_TRUST_PROXY_HEADERS", "false")
    get_settings.cache_clear()
    rate_limiter.reset()
    try:
        for idx in range(2):
            r = client.post(
                "/api/v1/auth/login",
                json={"email": "nobody@example.com", "password": "bad"},
                headers={"X-Forwarded-For": f"10.0.0.{idx + 1}"},
            )
            assert r.status_code == 401

        # Third request with different spoofed X-Forwarded-For must still hit HTTP 429
        r3 = client.post(
            "/api/v1/auth/login",
            json={"email": "nobody@example.com", "password": "bad"},
            headers={"X-Forwarded-For": "203.0.113.99"},
        )
        assert r3.status_code == 429
        assert r3.headers.get("Retry-After") is not None
        assert r3.json()["error"]["code"] == "rate_limit_exceeded"
    finally:
        get_settings.cache_clear()
        rate_limiter.reset()


def test_rate_limiting_register_research_and_scanner(client, monkeypatch):
    monkeypatch.setenv("MATTERX_RATE_LIMIT_REGISTER_MAX", "1")
    monkeypatch.setenv("MATTERX_RATE_LIMIT_RESEARCH_MAX", "1")
    monkeypatch.setenv("MATTERX_RATE_LIMIT_SCANNER_MAX", "1")
    get_settings.cache_clear()
    rate_limiter.reset()
    try:
        reg1 = client.post(
            "/api/v1/auth/register",
            json={"email": "rl1@example.org", "full_name": "Rate Tester", "password": "StrongPassword123!"},
        )
        assert reg1.status_code == 201
        reg2 = client.post(
            "/api/v1/auth/register",
            json={"email": "rl2@example.org", "full_name": "Rate Tester", "password": "StrongPassword123!"},
        )
        assert reg2.status_code == 429

        q1 = client.post("/api/v1/research/query", json={"question": "What is PET?"})
        assert q1.status_code == 200
        q2 = client.post("/api/v1/research/query", json={"question": "What is HDPE?"})
        assert q2.status_code == 429

        png = _make_png_bytes()
        s1 = client.post("/api/v1/scanner/analyze", files={"file": ("a.png", png, "image/png")})
        assert s1.status_code == 200
        s2 = client.post("/api/v1/scanner/analyze", files={"file": ("b.png", png, "image/png")})
        assert s2.status_code == 429
    finally:
        get_settings.cache_clear()
        rate_limiter.reset()


def test_http_security_headers_present(client):
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    assert resp.headers.get("X-Content-Type-Options") == "nosniff"
    assert resp.headers.get("X-Frame-Options") == "DENY"
    assert resp.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "frame-ancestors 'none'" in (resp.headers.get("Content-Security-Policy") or "")


def test_health_endpoint_returns_503_when_database_unavailable():
    app = create_app()

    class BrokenSession:
        def execute(self, *_args, **_kwargs):
            raise RuntimeError("Database connection lost")

    def _broken_db():
        yield BrokenSession()

    app.dependency_overrides[get_db] = _broken_db
    from fastapi.testclient import TestClient

    with TestClient(app) as c:
        resp = c.get("/api/v1/health")
        assert resp.status_code == 503
        body = resp.json()
        assert body["status"] == "unhealthy"
        assert body["database_connected"] is False


def test_postgres_url_normalization_and_alias():
    s1 = Settings(DATABASE_URL="postgres://u:p@db.example.com:5432/matterx")
    assert s1.database_url == "postgresql+psycopg://u:p@db.example.com:5432/matterx"

    s2 = Settings(MATTERX_DATABASE_URL="postgresql://u:p@db.example.com:5432/matterx")
    assert s2.database_url == "postgresql+psycopg://u:p@db.example.com:5432/matterx"

    eng = create_engine(s2.database_url)
    assert eng.dialect.driver == "psycopg"


def test_health_live_ready_and_request_id_header(client):
    live = client.get("/api/v1/health/live")
    assert live.status_code == 200
    assert live.json()["status"] == "alive"
    assert "x-request-id" in live.headers

    ready = client.get("/api/v1/health/ready", headers={"X-Request-ID": "trace-abc-123"})
    assert ready.status_code == 200
    assert ready.headers["x-request-id"] == "trace-abc-123"
    body = ready.json()
    assert body["status"] == "ok"
    assert body["redis_status"] == "not_configured"


def test_redis_sliding_window_limiter_quota_and_fallback(monkeypatch):
    import json as _json
    import logging

    from app.core.logging import JsonLogFormatter
    from app.core.rate_limit import InMemorySlidingWindowLimiter, RedisSlidingWindowLimiter

    class _FakePipe:
        def __init__(self, store: dict[str, list[tuple[str, float]]]):
            self._store = store
            self._ops: list = []

        def zremrangebyscore(self, key, _min, cutoff):
            self._ops.append(("zrem", key, float(cutoff)))

        def zcard(self, key):
            self._ops.append(("zcard", key))

        def zrange(self, key, start, end, withscores=False):
            self._ops.append(("zrange", key, start, end, withscores))

        def zadd(self, key, mapping):
            self._ops.append(("zadd", key, mapping))

        def expire(self, key, ttl):
            self._ops.append(("expire", key, ttl))

        def execute(self):
            out = []
            for op in self._ops:
                kind = op[0]
                if kind == "zrem":
                    _, k, cutoff = op
                    items = [x for x in self._store.get(k, []) if x[1] > cutoff]
                    self._store[k] = items
                    out.append(0)
                elif kind == "zcard":
                    out.append(len(self._store.get(op[1], [])))
                elif kind == "zrange":
                    items = sorted(self._store.get(op[1], []), key=lambda x: x[1])
                    out.append(items[:1])
                elif kind == "zadd":
                    _, k, mapping = op
                    lst = self._store.setdefault(k, [])
                    for m, score in mapping.items():
                        lst.append((m, float(score)))
                    out.append(len(mapping))
                elif kind == "expire":
                    out.append(True)
            self._ops.clear()
            return out

    class _FakeRedis:
        def __init__(self):
            self.store: dict[str, list[tuple[str, float]]] = {}
            self.fail = False

        def ping(self):
            if self.fail:
                raise ConnectionError("redis down")
            return True

        def pipeline(self):
            if self.fail:
                raise ConnectionError("redis down")
            return _FakePipe(self.store)

    fallback = InMemorySlidingWindowLimiter()
    limiter = RedisSlidingWindowLimiter("redis://localhost:6379/0", fallback)
    fake = _FakeRedis()
    limiter._client = fake

    assert limiter.ping() is True
    assert limiter.check("k1", max_requests=2, window_seconds=60)[0] is True
    assert limiter.check("k1", max_requests=2, window_seconds=60)[0] is True
    allowed, retry = limiter.check("k1", max_requests=2, window_seconds=60)
    assert allowed is False
    assert retry >= 1

    # Graceful fallback when Redis is unreachable
    fake.fail = True
    assert limiter.ping() is False
    assert limiter.check("k2", max_requests=1, window_seconds=60)[0] is True
    assert limiter.check("k2", max_requests=1, window_seconds=60)[0] is False

    # Structured JSON formatter emits valid JSON
    formatter = JsonLogFormatter()
    rec = logging.LogRecord("matterx", logging.INFO, __file__, 1, "hello %s", ("world",), None)
    parsed = _json.loads(formatter.format(rec))
    assert parsed["level"] == "INFO"
    assert parsed["message"] == "hello world"


def test_trusted_proxy_cidr_resolution_and_spoof_rejection(monkeypatch):
    from types import SimpleNamespace

    from app.core.rate_limit import resolve_client_ip

    monkeypatch.setenv("MATTERX_TRUST_PROXY_HEADERS", "true")
    monkeypatch.setenv("MATTERX_TRUSTED_PROXIES", "127.0.0.1,::1,10.0.0.0/8,100.64.0.0/10")
    get_settings.cache_clear()
    try:
        # Trusted private CIDR proxy forwards real client IP, ignoring spoofed left-most entry
        req_trusted = SimpleNamespace(
            client=SimpleNamespace(host="10.22.3.4"),
            headers={"x-forwarded-for": "198.51.100.77, 203.0.113.5, 100.64.1.2"},
        )
        assert resolve_client_ip(req_trusted) == "203.0.113.5"

        # Untrusted public direct peer cannot spoof X-Forwarded-For
        req_untrusted = SimpleNamespace(
            client=SimpleNamespace(host="198.51.100.9"),
            headers={"x-forwarded-for": "1.2.3.4"},
        )
        assert resolve_client_ip(req_untrusted) == "198.51.100.9"
    finally:
        get_settings.cache_clear()

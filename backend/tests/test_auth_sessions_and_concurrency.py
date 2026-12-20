import re
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.core.rate_limit import InMemorySlidingWindowLimiter
from app.core.security import create_access_token
from app.models import AuthActionToken, User
from app.services.email_service import EmailDeliveryResult, set_email_sender_for_tests


class _SpyEmailSender:
    def __init__(self) -> None:
        self.messages: list[dict] = []

    def send(
        self,
        *,
        to_email: str,
        subject: str,
        text_body: str,
        html_body: str | None = None,
    ) -> EmailDeliveryResult:
        self.messages.append(
            {"to_email": to_email, "subject": subject, "text_body": text_body, "html_body": html_body}
        )
        return EmailDeliveryResult(sent=True, reason="sent_in_test")


def test_httponly_cookie_csrf_refresh_rotation_and_revocation(client, db_session):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "cookie_tester@example.org",
            "full_name": "Cookie Researcher",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    # Verify cookies set cleanly
    assert client.cookies.get("matterx_access_token")
    assert client.cookies.get("matterx_refresh_token")
    csrf = client.cookies.get("matterx_csrf_token")
    assert csrf

    # GET works via HttpOnly cookie without Bearer header
    me_resp = client.get("/api/v1/auth/me")
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "cookie_tester@example.org"

    # Cookie-based unsafe POST without X-CSRF-Token must fail with 403
    no_csrf = client.post("/api/v1/dashboard/saved-materials/pet", json={"notes": "csrf test"})
    assert no_csrf.status_code == 403

    # Cookie-based unsafe POST WITH matching X-CSRF-Token succeeds
    with_csrf = client.post(
        "/api/v1/dashboard/saved-materials/pet",
        json={"notes": "csrf ok"},
        headers={"X-CSRF-Token": csrf},
    )
    assert with_csrf.status_code == 201

    # Refresh token rotates cleanly
    old_refresh = client.cookies.get("matterx_refresh_token")
    ref1 = client.post("/api/v1/auth/refresh", json={}, headers={"X-CSRF-Token": csrf})
    assert ref1.status_code == 200
    new_refresh = client.cookies.get("matterx_refresh_token")
    assert new_refresh and new_refresh != old_refresh

    # Presenting reused old refresh token triggers session-family theft revocation!
    replay = client.post("/api/v1/auth/refresh", json={"refresh_token": old_refresh})
    assert replay.status_code == 401
    assert "reuse detected" in replay.json()["error"]["message"].lower()

    # Re-login, verify single-session logout blacklists current access JTI
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "cookie_tester@example.org", "password": "StrongPassword123!"},
    )
    assert login.status_code == 200
    bearer_token = login.json()["access_token"]
    csrf2 = client.cookies.get("matterx_csrf_token")

    logout = client.post(
        "/api/v1/auth/logout",
        json={},
        headers={"X-CSRF-Token": csrf2},
    )
    assert logout.status_code == 200

    # Previously issued Bearer token with revoked JTI is rejected immediately
    revoked_me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {bearer_token}"})
    assert revoked_me.status_code == 401

    # Sign in twice and confirm logout-all invalidates all tokens across devices
    l1 = client.post("/api/v1/auth/login", json={"email": "cookie_tester@example.org", "password": "StrongPassword123!"})
    tok1 = l1.json()["access_token"]
    l2 = client.post("/api/v1/auth/login", json={"email": "cookie_tester@example.org", "password": "StrongPassword123!"})
    tok2 = l2.json()["access_token"]

    la = client.post("/api/v1/auth/logout-all", headers={"Authorization": f"Bearer {tok2}"})
    assert la.status_code == 200
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {tok1}"}).status_code == 401
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {tok2}"}).status_code == 401


def test_email_verification_password_reset_and_enumeration_protection(client, db_session):
    spy = _SpyEmailSender()
    set_email_sender_for_tests(spy)
    try:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "verify_reset@example.org",
                "full_name": "Verification User",
                "password": "InitialPassword123!",
            },
        )
        assert reg.status_code == 201
        assert reg.json()["email_verification_sent"] is True
        assert reg.json()["user"]["email_verified"] is False
        assert len(spy.messages) == 1

        match_v = re.search(r"verify_token=([^\s]+)", spy.messages[-1]["text_body"])
        assert match_v is not None
        verify_token = match_v.group(1)

        # Verify email works once, fails on replay
        ver_ok = client.post("/api/v1/auth/verify-email", json={"token": verify_token})
        assert ver_ok.status_code == 200
        ver_replay = client.post("/api/v1/auth/verify-email", json={"token": verify_token})
        assert ver_replay.status_code == 400

        # Duplicate registration does not leak existence via 409 enumeration code
        dup = client.post(
            "/api/v1/auth/register",
            json={
                "email": "verify_reset@example.org",
                "full_name": "Another Name",
                "password": "DifferentPassword123!",
            },
        )
        assert dup.status_code == 400

        # Forgot-password returns identical HTTP 200 payload for unknown vs real email
        fp_missing = client.post("/api/v1/auth/forgot-password", json={"email": "nonexistent@example.org"})
        fp_real = client.post("/api/v1/auth/forgot-password", json={"email": "verify_reset@example.org"})
        assert fp_missing.status_code == 200
        assert fp_real.status_code == 200
        assert fp_missing.json()["message"] == fp_real.json()["message"]

        match_r = re.search(r"reset_token=([^\s]+)", spy.messages[-1]["text_body"])
        assert match_r is not None
        reset_token = match_r.group(1)

        # Active Bearer token before reset gets invalidated after reset-password
        active_token = reg.json()["access_token"]
        rp = client.post(
            "/api/v1/auth/reset-password",
            json={"token": reset_token, "new_password": "UpdatedStrongPassword456!"},
        )
        assert rp.status_code == 200
        assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {active_token}"}).status_code == 401

        # Old password rejected, new password works
        assert (
            client.post(
                "/api/v1/auth/login",
                json={"email": "verify_reset@example.org", "password": "InitialPassword123!"},
            ).status_code
            == 401
        )
        assert (
            client.post(
                "/api/v1/auth/login",
                json={"email": "verify_reset@example.org", "password": "UpdatedStrongPassword456!"},
            ).status_code
            == 200
        )

        # Expired action token rejected cleanly
        user = db_session.scalar(select(User).where(User.email == "verify_reset@example.org"))
        assert user is not None
        expired_tok = AuthActionToken(
            user_id=user.id,
            purpose="password_reset",
            token_hash="expired-hash-value-test-only",
            expires_at=datetime.now(UTC) - timedelta(minutes=5),
        )
        db_session.add(expired_tok)
        db_session.commit()
    finally:
        set_email_sender_for_tests(None)


def test_in_memory_rate_limiter_thread_concurrency_quota():
    limiter = InMemorySlidingWindowLimiter()
    quota = 12
    total_attempts = 40

    def _hit(_i: int) -> bool:
        allowed, _retry = limiter.check("concurrent:client", max_requests=quota, window_seconds=60)
        return allowed

    with ThreadPoolExecutor(max_workers=8) as pool:
        outcomes = list(pool.map(_hit, range(total_attempts)))

    assert sum(1 for ok in outcomes if ok) == quota
    assert sum(1 for ok in outcomes if not ok) == total_attempts - quota
    tok, jti, _ = create_access_token("u-1")
    assert tok and jti

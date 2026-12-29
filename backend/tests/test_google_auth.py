"""Tests for Google Sign-In, explicit account linking, origin CSRF check, and migration 0003."""

from unittest.mock import patch

import pytest
from google.auth.exceptions import GoogleAuthError

from app.core.config import get_settings
from app.core.security import hash_password
from app.models import User
from app.services import google_auth_service

TEST_CLIENT_ID = "123456789-test.apps.googleusercontent.com"
ALLOWED_ORIGIN = "http://localhost:3000"


@pytest.fixture
def google_enabled(monkeypatch):
    monkeypatch.setenv("GOOGLE_OAUTH_ENABLED", "true")
    monkeypatch.setenv("GOOGLE_CLIENT_ID", TEST_CLIENT_ID)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def _fake_verify_claims(claims: dict):
    """Return a mock verify_oauth2_token function returning controlled claims."""

    def _verify(token, request, audience, clock_skew_in_seconds=0):
        if token == "invalid-token":
            raise GoogleAuthError("Bad signature")
        if token == "expired-token":
            raise ValueError("Token expired")
        if claims.get("aud") != audience:
            raise ValueError("Wrong audience")
        return claims

    return _verify


def test_google_auth_origin_csrf_guard(client, google_enabled):
    claims = {
        "iss": "https://accounts.google.com",
        "aud": TEST_CLIENT_ID,
        "sub": "sub-origin-1",
        "email": "origin@example.org",
        "email_verified": True,
        "name": "Origin Tester",
    }
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(claims),
    ):
        # Missing Origin & Referer -> blocked
        res_missing = client.post(
            "/api/v1/auth/google",
            json={"credential": "x" * 40},
        )
        assert res_missing.status_code == 403

        # Disallowed Origin -> blocked
        res_evil = client.post(
            "/api/v1/auth/google",
            json={"credential": "x" * 40},
            headers={"Origin": "https://evil.example"},
        )
        assert res_evil.status_code == 403


def test_google_auth_invalid_expired_wrong_aud_unverified(client, google_enabled):
    headers = {"Origin": ALLOWED_ORIGIN}

    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims({}),
    ):
        assert (
            client.post(
                "/api/v1/auth/google",
                json={"credential": "invalid-token" + "a" * 20},
                headers=headers,
            ).status_code
            == 401
        )
        assert (
            client.post(
                "/api/v1/auth/google",
                json={"credential": "expired-token" + "a" * 20},
                headers=headers,
            ).status_code
            == 401
        )

    # Specifically raise GoogleAuthError / expired / wrong audience
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=GoogleAuthError("Invalid signature"),
    ):
        assert (
            client.post(
                "/api/v1/auth/google",
                json={"credential": "a" * 40},
                headers=headers,
            ).status_code
            == 401
        )

    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=ValueError("Token expired, 1000 < 2000"),
    ):
        assert (
            client.post(
                "/api/v1/auth/google",
                json={"credential": "a" * 40},
                headers=headers,
            ).status_code
            == 401
        )

    wrong_aud_claims = {
        "iss": "https://accounts.google.com",
        "aud": "other-client.apps.googleusercontent.com",
        "sub": "sub-aud",
        "email": "aud@example.org",
        "email_verified": True,
    }
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(wrong_aud_claims),
    ):
        assert (
            client.post(
                "/api/v1/auth/google",
                json={"credential": "a" * 40},
                headers=headers,
            ).status_code
            == 401
        )

    unverified_claims = {
        "iss": "https://accounts.google.com",
        "aud": TEST_CLIENT_ID,
        "sub": "sub-unverified",
        "email": "unverified@example.org",
        "email_verified": False,
        "name": "Unverified",
    }
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(unverified_claims),
    ):
        res = client.post(
            "/api/v1/auth/google",
            json={"credential": "a" * 40},
            headers=headers,
        )
        assert res.status_code == 401


def test_google_auth_three_account_cases_and_password_guard(client, db_session, google_enabled):
    headers = {"Origin": ALLOWED_ORIGIN}

    # Case C: Brand-new Google-only account
    new_claims = {
        "iss": "https://accounts.google.com",
        "aud": TEST_CLIENT_ID,
        "sub": "google-sub-new-123",
        "email": "newgoogle@example.org",
        "email_verified": True,
        "name": "Dr. Google New",
    }
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(new_claims),
    ):
        res = client.post(
            "/api/v1/auth/google",
            json={"credential": "g" * 40},
            headers=headers,
        )
        assert res.status_code == 200, res.text
        data = res.json()
        assert data["user"]["email"] == "newgoogle@example.org"
        assert data["user"]["email_verified"] is True
        assert data["user"]["has_password"] is False
        assert data["user"]["has_google"] is True
        assert data["user"]["auth_provider"] == "google"

    # Google-only account cannot log in with password (401, no crash)
    pw_res = client.post(
        "/api/v1/auth/login",
        json={"email": "newgoogle@example.org", "password": "any-password-123"},
    )
    assert pw_res.status_code == 401

    # Case A: Existing Google user signs in again by google_sub
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(new_claims),
    ):
        res_again = client.post(
            "/api/v1/auth/google",
            json={"credential": "g" * 40},
            headers=headers,
        )
        assert res_again.status_code == 200
        assert res_again.json()["user"]["id"] == data["user"]["id"]

    # Case B: Existing password account with same email -> 409 Conflict (NO auto-link)
    local_user = User(
        email="existinglocal@example.org",
        full_name="Existing Local",
        password_hash=hash_password("LocalSecret2026!"),
        email_verified=False,
    )
    db_session.add(local_user)
    db_session.commit()

    collision_claims = {
        "iss": "https://accounts.google.com",
        "aud": TEST_CLIENT_ID,
        "sub": "google-sub-collision-456",
        "email": "existinglocal@example.org",
        "email_verified": True,
        "name": "Existing Local",
    }
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(collision_claims),
    ):
        res_conflict = client.post(
            "/api/v1/auth/google",
            json={"credential": "c" * 40},
            headers=headers,
        )
        assert res_conflict.status_code == 409
        db_session.refresh(local_user)
        assert local_user.google_sub is None


def test_google_link_requires_session_csrf_password_and_matching_email(
    client, db_session, google_enabled
):
    email = "linkme@example.org"
    password = "LinkPassword2026!"

    # Unauthenticated -> 401
    assert (
        client.post(
            "/api/v1/auth/google/link",
            json={"credential": "l" * 40, "current_password": password},
        ).status_code
        == 401
    )

    # Register local user (sets HttpOnly cookies + CSRF cookie)
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": "Link User", "password": password},
    )
    assert reg.status_code == 201
    csrf = client.cookies.get("matterx_csrf_token")
    assert csrf

    matching_claims = {
        "iss": "https://accounts.google.com",
        "aud": TEST_CLIENT_ID,
        "sub": "google-sub-linked-789",
        "email": email,
        "email_verified": True,
        "name": "Link User",
    }
    mismatch_claims = {
        **matching_claims,
        "sub": "google-sub-wrong-email",
        "email": "someoneelse@example.org",
    }

    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(matching_claims),
    ):
        # Missing CSRF header -> 403
        res_no_csrf = client.post(
            "/api/v1/auth/google/link",
            json={"credential": "l" * 40, "current_password": password},
        )
        assert res_no_csrf.status_code == 403

        # Wrong current_password -> 401
        res_bad_pw = client.post(
            "/api/v1/auth/google/link",
            json={"credential": "l" * 40, "current_password": "WrongPassword123"},
            headers={"X-CSRF-Token": csrf},
        )
        assert res_bad_pw.status_code == 401

    # Mismatched Google email -> 400
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(mismatch_claims),
    ):
        res_mismatch = client.post(
            "/api/v1/auth/google/link",
            json={"credential": "l" * 40, "current_password": password},
            headers={"X-CSRF-Token": csrf},
        )
        assert res_mismatch.status_code == 400

    # Valid link -> 200 and derived auth_provider == "both"
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(matching_claims),
    ):
        res_ok = client.post(
            "/api/v1/auth/google/link",
            json={"credential": "l" * 40, "current_password": password},
            headers={"X-CSRF-Token": csrf},
        )
        assert res_ok.status_code == 200, res_ok.text
        user_out = res_ok.json()
        assert user_out["has_password"] is True
        assert user_out["has_google"] is True
        assert user_out["auth_provider"] == "both"
        assert user_out["email_verified"] is True

    # Already-linked check -> 409
    with patch(
        "app.services.google_auth_service.google_id_token.verify_oauth2_token",
        side_effect=_fake_verify_claims(matching_claims),
    ):
        res_dup = client.post(
            "/api/v1/auth/google/link",
            json={"credential": "l" * 40, "current_password": password},
            headers={"X-CSRF-Token": csrf},
        )
        assert res_dup.status_code == 409


def test_cert_cache_helper_resets_cleanly():
    google_auth_service.clear_google_cert_cache()
    assert google_auth_service._google_transport._cached_response is None

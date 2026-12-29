"""Server-side Google ID token verification with explicit certificate caching."""

import threading
import time
from dataclasses import dataclass
from typing import Any

import requests
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

_GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v1/certs"
_CERT_CACHE_TTL_SECONDS = 600.0  # Explicit 10-minute bounded TTL cache
_ALLOWED_ISSUERS = ("accounts.google.com", "https://accounts.google.com")


class GoogleTokenVerificationError(ValueError):
    """Raised when a Google ID token fails signature, issuer, audience, or claim checks."""


@dataclass(frozen=True)
class VerifiedGoogleIdentity:
    sub: str
    email: str
    email_verified: bool
    name: str
    picture: str | None = None


class _CachedCertResponse:
    """Minimal response wrapper returned to google-auth transport."""

    def __init__(self, status: int, headers: dict[str, str], data: bytes) -> None:
        self.status = status
        self.headers = headers
        self.data = data


class _CachedGoogleCertRequest(google_requests.Request):
    """Transport wrapper that explicitly caches Google's X.509 cert JSON in memory."""

    def __init__(self, ttl_seconds: float = _CERT_CACHE_TTL_SECONDS) -> None:
        super().__init__(session=requests.Session())
        self._ttl_seconds = ttl_seconds
        self._lock = threading.Lock()
        self._cached_at = 0.0
        self._cached_response: _CachedCertResponse | None = None

    def __call__(
        self,
        url: str,
        method: str = "GET",
        body: Any = None,
        headers: dict[str, str] | None = None,
        timeout: float | None = 10,
        **kwargs: Any,
    ) -> Any:
        if method.upper() == "GET" and url == _GOOGLE_CERTS_URL:
            now = time.monotonic()
            with self._lock:
                if (
                    self._cached_response is not None
                    and (now - self._cached_at) < self._ttl_seconds
                ):
                    return self._cached_response

            resp = super().__call__(
                url=url,
                method=method,
                body=body,
                headers=headers,
                timeout=timeout,
                **kwargs,
            )
            if int(getattr(resp, "status", 0)) == 200:
                wrapped = _CachedCertResponse(
                    status=resp.status,
                    headers=dict(resp.headers),
                    data=resp.data,
                )
                with self._lock:
                    self._cached_response = wrapped
                    self._cached_at = time.monotonic()
                return wrapped
            return resp

        return super().__call__(
            url=url,
            method=method,
            body=body,
            headers=headers,
            timeout=timeout,
            **kwargs,
        )


_google_transport = _CachedGoogleCertRequest()


def clear_google_cert_cache() -> None:
    """Clear the cached Google certificates (useful for tests)."""
    with _google_transport._lock:
        _google_transport._cached_response = None
        _google_transport._cached_at = 0.0


def verify_google_id_token(credential: str, *, expected_client_id: str) -> VerifiedGoogleIdentity:
    """Cryptographically verify a Google ID token and validate core claims."""
    if not expected_client_id:
        raise GoogleTokenVerificationError("Google Sign-In is not configured on the server.")
    token = credential.strip()
    if not token:
        raise GoogleTokenVerificationError("Google credential token is missing.")

    try:
        claims = google_id_token.verify_oauth2_token(
            token,
            _google_transport,
            expected_client_id,
            clock_skew_in_seconds=10,
        )
    except (GoogleAuthError, ValueError) as exc:
        raise GoogleTokenVerificationError(f"Invalid or expired Google token: {exc}") from exc

    issuer = str(claims.get("iss") or "")
    if issuer not in _ALLOWED_ISSUERS:
        raise GoogleTokenVerificationError("Unexpected Google token issuer.")

    sub = str(claims.get("sub") or "").strip()
    if not sub:
        raise GoogleTokenVerificationError("Google token is missing subject identifier.")

    email = str(claims.get("email") or "").lower().strip()
    if not email:
        raise GoogleTokenVerificationError("Google token is missing email claim.")

    email_verified = bool(claims.get("email_verified"))
    if not email_verified:
        raise GoogleTokenVerificationError("Google account email address is not verified.")

    name = str(claims.get("name") or email.split("@")[0]).strip()[:160]
    picture = claims.get("picture")
    return VerifiedGoogleIdentity(
        sub=sub,
        email=email,
        email_verified=True,
        name=name or email.split("@")[0],
        picture=str(picture) if picture else None,
    )

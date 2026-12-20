import hashlib
import hmac
import os
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import jwt

from app.core.config import get_settings

ALGORITHM = "HS256"
PBKDF2_ITERATIONS = 260_000
_DUMMY_SALT = b"matterx-dummy-01"
_DUMMY_HASH = hashlib.pbkdf2_hmac("sha256", b"dummy-password-for-timing", _DUMMY_SALT, PBKDF2_ITERATIONS)


def hash_password(password: str) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256 with a random 16-byte salt."""
    salt = os.urandom(16)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against a stored PBKDF2-HMAC-SHA256 hash."""
    try:
        algo, iterations_str, salt_hex, hash_hex = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        iterations = int(iterations_str)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
    except (ValueError, TypeError):
        return False

    candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return hmac.compare_digest(candidate, expected)


def dummy_password_verify(password: str) -> None:
    """Consume equivalent CPU time when email lookup misses to resist timing enumeration."""
    candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), _DUMMY_SALT, PBKDF2_ITERATIONS)
    hmac.compare_digest(candidate, _DUMMY_HASH)


def create_access_token(
    subject: str,
    extra_claims: dict[str, Any] | None = None,
    *,
    token_version: int = 1,
) -> tuple[str, str, datetime]:
    """Create a signed JWT access token returning (token, jti, expires_at)."""
    settings = get_settings()
    now = datetime.now(UTC)
    expire = now + timedelta(minutes=settings.access_token_expire_minutes)
    jti = str(uuid.uuid4())
    payload: dict[str, Any] = {
        "sub": subject,
        "jti": jti,
        "tv": token_version,
        "exp": expire,
        "iat": now,
    }
    if extra_claims:
        payload.update(extra_claims)
    token = jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)
    return token, jti, expire


def decode_access_token(token: str) -> dict[str, Any] | None:
    """Decode and validate a JWT access token; returns None on invalid/expired token."""
    settings = get_settings()
    try:
        return jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None


def generate_opaque_token(nbytes: int = 36) -> str:
    """Generate a cryptographically random URL-safe opaque token."""
    return secrets.token_urlsafe(nbytes)


def hash_opaque_token(raw_token: str, *, purpose: str = "session") -> str:
    """Compute a domain-separated HMAC-SHA256 digest of an opaque secret token."""
    settings = get_settings()
    return hmac.new(
        settings.secret_key.encode(),
        f"{purpose}:{raw_token}".encode(),
        hashlib.sha256,
    ).hexdigest()

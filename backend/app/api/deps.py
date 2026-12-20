import hmac

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models import RevokedToken, User

ACCESS_COOKIE_NAME = "matterx_access_token"
REFRESH_COOKIE_NAME = "matterx_refresh_token"
CSRF_COOKIE_NAME = "matterx_csrf_token"
CSRF_HEADER_NAME = "X-CSRF-Token"

bearer_scheme = HTTPBearer(auto_error=False)


def extract_access_token(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None,
) -> tuple[str | None, bool]:
    """Extract access token from Bearer header or HttpOnly cookie; returns (token, used_cookie)."""
    if credentials and credentials.credentials:
        return credentials.credentials, False
    cookie_token = request.cookies.get(ACCESS_COOKIE_NAME)
    if cookie_token:
        return cookie_token, True
    return None, False


def enforce_cookie_csrf(request: Request) -> None:
    """Validate double-submit CSRF token on unsafe HTTP methods authenticated by cookies."""
    if request.method.upper() not in ("POST", "PUT", "PATCH", "DELETE"):
        return
    cookie_csrf = request.cookies.get(CSRF_COOKIE_NAME, "")
    header_csrf = request.headers.get(CSRF_HEADER_NAME, "")
    if not cookie_csrf or not header_csrf or not hmac.compare_digest(cookie_csrf, header_csrf):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF validation failed.",
        )


def resolve_user_from_access_token(db: Session, token: str) -> tuple[User, dict] | None:
    """Validate signature, expiration, JTI revocation blocklist, and user token_version."""
    payload = decode_access_token(token)
    if not payload or not payload.get("sub"):
        return None
    jti = payload.get("jti")
    if jti and db.get(RevokedToken, str(jti)) is not None:
        return None
    user = db.get(User, str(payload["sub"]))
    if not user or not user.is_active:
        return None
    if int(payload.get("tv", 1)) != int(user.token_version):
        return None
    return user, payload


def get_optional_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User | None:
    """Return authenticated user if valid Bearer or HttpOnly cookie session is present, else None."""
    token, used_cookie = extract_access_token(request, credentials)
    if not token:
        return None
    if used_cookie and request.method.upper() in ("POST", "PUT", "PATCH", "DELETE"):
        cookie_csrf = request.cookies.get(CSRF_COOKIE_NAME, "")
        header_csrf = request.headers.get(CSRF_HEADER_NAME, "")
        if not cookie_csrf or not header_csrf or not hmac.compare_digest(cookie_csrf, header_csrf):
            return None
    resolved = resolve_user_from_access_token(db, token)
    return resolved[0] if resolved else None


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Require valid non-revoked user session via Bearer or CSRF-checked HttpOnly cookie."""
    token, used_cookie = extract_access_token(request, credentials)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials required.",
        )
    if used_cookie:
        enforce_cookie_csrf(request)
    resolved = resolve_user_from_access_token(db, token)
    if not resolved:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid, expired, or revoked access token.",
        )
    return resolved[0]

import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.api.deps import (
    ACCESS_COOKIE_NAME,
    CSRF_COOKIE_NAME,
    REFRESH_COOKIE_NAME,
    bearer_scheme,
    enforce_cookie_csrf,
    extract_access_token,
    get_current_user,
    resolve_user_from_access_token,
)
from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import (
    limit_login,
    limit_password_reset,
    limit_refresh,
    limit_register,
)
from app.core.security import (
    create_access_token,
    dummy_password_verify,
    generate_opaque_token,
    hash_opaque_token,
    hash_password,
    verify_password,
)
from app.models import AuthActionToken, RevokedToken, User, UserSession
from app.schemas import (
    AuthMessageResponse,
    EmailOnlyRequest,
    GoogleAuthRequest,
    GoogleLinkRequest,
    LogoutRequest,
    RefreshTokenRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserCreate,
    UserLogin,
    UserOut,
    VerifyEmailRequest,
)
from app.services.email_service import send_auth_email
from app.services.google_auth_service import (
    GoogleTokenVerificationError,
    verify_google_id_token,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _normalize_origin(raw_url: str | None) -> str | None:
    if not raw_url:
        return None
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return None
    return f"{parsed.scheme}://{parsed.netloc}".lower()


def _enforce_allowed_origin(request: Request) -> None:
    """Validate request Origin (or Referer origin) on /auth/google to mitigate login CSRF."""
    settings = get_settings()
    allowed: set[str] = set()
    for origin in settings.cors_origins:
        norm = _normalize_origin(origin)
        if norm:
            allowed.add(norm)
    base_norm = _normalize_origin(settings.app_base_url)
    if base_norm:
        allowed.add(base_norm)

    req_origin = _normalize_origin(request.headers.get("origin")) or _normalize_origin(
        request.headers.get("referer")
    )
    if not req_origin or req_origin not in allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Request origin is not permitted for Google Sign-In.",
        )


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def _set_auth_cookies(
    response: Response,
    *,
    access_token: str,
    refresh_token: str,
    csrf_token: str,
) -> None:
    settings = get_settings()
    secure = settings.is_cookie_secure
    samesite = settings.normalized_cookie_samesite
    domain = settings.cookie_domain or None

    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=secure,
        samesite=samesite,
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
        domain=domain,
    )
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=secure,
        samesite=samesite,
        max_age=settings.refresh_token_expire_days * 86400,
        path="/api/v1/auth",
        domain=domain,
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        secure=secure,
        samesite=samesite,
        max_age=settings.refresh_token_expire_days * 86400,
        path="/",
        domain=domain,
    )


def _clear_auth_cookies(response: Response) -> None:
    settings = get_settings()
    domain = settings.cookie_domain or None
    response.delete_cookie(key=ACCESS_COOKIE_NAME, path="/", domain=domain)
    response.delete_cookie(key=REFRESH_COOKIE_NAME, path="/api/v1/auth", domain=domain)
    response.delete_cookie(key=CSRF_COOKIE_NAME, path="/", domain=domain)


def _issue_session_and_tokens(
    db: Session,
    user: User,
    response: Response,
    *,
    family_id: str | None = None,
    email_verification_sent: bool = False,
) -> tuple[TokenResponse, UserSession]:
    settings = get_settings()
    access_token, _jti, _exp = create_access_token(
        user.id,
        {"email": user.email, "role": user.role},
        token_version=user.token_version,
    )
    raw_refresh = generate_opaque_token(36)
    refresh_hash = hash_opaque_token(raw_refresh, purpose="refresh")
    csrf_token = generate_opaque_token(24)

    session_row = UserSession(
        user_id=user.id,
        family_id=family_id or str(uuid.uuid4()),
        refresh_token_hash=refresh_hash,
        expires_at=datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days),
    )
    db.add(session_row)
    db.commit()
    db.refresh(session_row)

    _set_auth_cookies(
        response,
        access_token=access_token,
        refresh_token=raw_refresh,
        csrf_token=csrf_token,
    )
    return (
        TokenResponse(
            access_token=access_token,
            refresh_token=raw_refresh,
            email_verification_sent=email_verification_sent,
            user=UserOut.model_validate(user),
        ),
        session_row,
    )


def _create_and_send_action_token(
    db: Session,
    user: User,
    *,
    purpose: str,
    ttl_minutes: int,
) -> bool:
    settings = get_settings()
    raw_token = generate_opaque_token(32)
    token_hash = hash_opaque_token(raw_token, purpose=purpose)

    # Invalidate prior unconsumed tokens for the same user & purpose
    now = datetime.now(UTC)
    db.execute(
        update(AuthActionToken)
        .where(
            AuthActionToken.user_id == user.id,
            AuthActionToken.purpose == purpose,
            AuthActionToken.consumed_at.is_(None),
        )
        .values(consumed_at=now)
    )
    db.add(
        AuthActionToken(
            user_id=user.id,
            purpose=purpose,
            token_hash=token_hash,
            expires_at=now + timedelta(minutes=ttl_minutes),
        )
    )
    db.commit()

    base_url = settings.app_base_url.rstrip("/")
    if purpose == "email_verification":
        link = f"{base_url}/dashboard?verify_token={raw_token}"
        result = send_auth_email(
            to_email=user.email,
            subject="Verify your MATTERX researcher email",
            text_body=(
                f"Hello {user.full_name},\n\n"
                f"Verify your email address for MATTERX by opening: {link}\n\n"
                "This link expires in 24 hours."
            ),
        )
    else:
        link = f"{base_url}/dashboard?reset_token={raw_token}"
        result = send_auth_email(
            to_email=user.email,
            subject="MATTERX password reset request",
            text_body=(
                f"Hello {user.full_name},\n\n"
                f"Reset your MATTERX password using this single-use link: {link}\n\n"
                "This link expires in 15 minutes. If you did not request this, ignore this email."
            ),
        )
    return result.sent


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(limit_register)],
)
def register(
    payload: UserCreate,
    response: Response,
    db: Session = Depends(get_db),
) -> TokenResponse:
    normalized_email = payload.email.lower().strip()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing:
        dummy_password_verify(payload.password)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to complete registration. Verify your details or sign in if you already hold an account.",
        )

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        organization=payload.organization.strip() if payload.organization else None,
        email_verified=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    sent = _create_and_send_action_token(db, user, purpose="email_verification", ttl_minutes=1440)
    token_resp, _ = _issue_session_and_tokens(db, user, response, email_verification_sent=sent)
    return token_resp


@router.post("/login", response_model=TokenResponse, dependencies=[Depends(limit_login)])
def login(
    payload: UserLogin,
    response: Response,
    db: Session = Depends(get_db),
) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email.lower().strip()))
    if not user or not user.password_hash:
        dummy_password_verify(payload.password)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not verify_password(payload.password, user.password_hash) or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    token_resp, _ = _issue_session_and_tokens(db, user, response)
    return token_resp


@router.post("/google", response_model=TokenResponse, dependencies=[Depends(limit_login)])
def google_sign_in(
    payload: GoogleAuthRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Verify Google ID token and issue session cookies without auto-linking existing accounts."""
    settings = get_settings()
    if not settings.is_google_auth_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google Sign-In is not configured on this server.",
        )

    _enforce_allowed_origin(request)

    try:
        identity = verify_google_id_token(
            payload.credential,
            expected_client_id=settings.google_client_id.strip(),
        )
    except GoogleTokenVerificationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc

    # Case A: Existing user already linked to this Google subject ID
    user_by_sub = db.scalar(select(User).where(User.google_sub == identity.sub))
    if user_by_sub:
        if not user_by_sub.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account is inactive.",
            )
        token_resp, _ = _issue_session_and_tokens(db, user_by_sub, response)
        return token_resp

    # Case B: Email already has a password account -> DO NOT auto-link
    existing_email_user = db.scalar(select(User).where(User.email == identity.email))
    if existing_email_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "An account with this email already exists. "
                "Please sign in with your password first, then link Google from your Dashboard."
            ),
        )

    # Case C: Brand-new Google-only account (password_hash=None, email_verified=True)
    new_user = User(
        email=identity.email,
        full_name=identity.name,
        password_hash=None,
        google_sub=identity.sub,
        email_verified=True,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    token_resp, _ = _issue_session_and_tokens(db, new_user, response)
    return token_resp


@router.post("/google/link", response_model=UserOut, dependencies=[Depends(limit_login)])
def link_google_account(
    payload: GoogleLinkRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    """Explicitly link a Google account to an authenticated password user (requires CSRF + password)."""
    settings = get_settings()
    if not settings.is_google_auth_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google Sign-In is not configured on this server.",
        )

    if current_user.google_sub:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A Google account is already linked to this profile.",
        )

    if not current_user.password_hash:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This account does not have a local password configured.",
        )

    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Current password is incorrect.",
        )

    try:
        identity = verify_google_id_token(
            payload.credential,
            expected_client_id=settings.google_client_id.strip(),
        )
    except GoogleTokenVerificationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc

    if identity.email != current_user.email.lower().strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google account email must match your signed-in account email.",
        )

    sub_owner = db.scalar(select(User).where(User.google_sub == identity.sub))
    if sub_owner and sub_owner.id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This Google account is already linked to a different user.",
        )

    current_user.google_sub = identity.sub
    current_user.email_verified = True
    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.post("/demo", response_model=TokenResponse, dependencies=[Depends(limit_login)])
def demo_login(response: Response, db: Session = Depends(get_db)) -> TokenResponse:
    """Issue cookies and token for the non-privileged demo researcher when explicitly enabled."""
    settings = get_settings()
    if not settings.is_demo_account_enabled:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo researcher login is disabled in this environment.",
        )

    demo_email = settings.demo_account_email.lower().strip()
    user = db.scalar(select(User).where(User.email == demo_email))
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Demo researcher account is not seeded in the database.",
        )

    token_resp, _ = _issue_session_and_tokens(db, user, response)
    return token_resp


@router.post("/refresh", response_model=TokenResponse, dependencies=[Depends(limit_refresh)])
def refresh_session(
    request: Request,
    response: Response,
    payload: RefreshTokenRequest | None = None,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Rotate refresh token cleanly; revokes entire session family on replay detection."""
    body_token = payload.refresh_token if payload and payload.refresh_token else None
    cookie_token = request.cookies.get(REFRESH_COOKIE_NAME)
    raw_refresh = body_token or cookie_token
    if not body_token and cookie_token:
        enforce_cookie_csrf(request)

    if not raw_refresh:
        _clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token missing.",
        )

    token_hash = hash_opaque_token(raw_refresh, purpose="refresh")
    session_row = db.scalar(select(UserSession).where(UserSession.refresh_token_hash == token_hash))
    if not session_row:
        _clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh session.",
        )

    now = datetime.now(UTC)
    if session_row.revoked_at is not None:
        # Refresh token reuse detected -> revoke entire session family & invalidate user JWTs
        db.execute(
            update(UserSession)
            .where(UserSession.family_id == session_row.family_id, UserSession.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        user_obj = db.get(User, session_row.user_id)
        if user_obj:
            user_obj.token_version += 1
        db.commit()
        _clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token reuse detected. All tokens in this session family were revoked.",
        )

    if _as_utc(session_row.expires_at) <= now:
        session_row.revoked_at = now
        db.commit()
        _clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh session expired.",
        )

    user = db.get(User, session_row.user_id)
    if not user or not user.is_active:
        session_row.revoked_at = now
        db.commit()
        _clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account inactive or unavailable.",
        )

    session_row.revoked_at = now
    db.flush()
    token_resp, new_row = _issue_session_and_tokens(db, user, response, family_id=session_row.family_id)
    session_row.replaced_by_session_id = new_row.id
    db.commit()
    return token_resp


@router.post("/logout", response_model=AuthMessageResponse)
def logout(
    request: Request,
    response: Response,
    payload: LogoutRequest | None = None,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AuthMessageResponse:
    """Revoke current access token JTI and refresh session and clear cookies."""
    token, used_cookie = extract_access_token(request, credentials)
    cookie_refresh = request.cookies.get(REFRESH_COOKIE_NAME)
    if used_cookie or (cookie_refresh and not (payload and payload.refresh_token)):
        enforce_cookie_csrf(request)

    now = datetime.now(UTC)
    if token:
        resolved = resolve_user_from_access_token(db, token)
        if resolved:
            user, claims = resolved
            jti = claims.get("jti")
            exp_ts = claims.get("exp")
            if jti and db.get(RevokedToken, str(jti)) is None:
                exp_dt = (
                    datetime.fromtimestamp(float(exp_ts), tz=UTC)
                    if exp_ts
                    else now + timedelta(minutes=60)
                )
                db.add(
                    RevokedToken(
                        jti=str(jti),
                        user_id=user.id,
                        expires_at=exp_dt,
                        revoked_at=now,
                    )
                )

    raw_refresh = (payload.refresh_token if payload and payload.refresh_token else None) or cookie_refresh
    if raw_refresh:
        refresh_hash = hash_opaque_token(raw_refresh, purpose="refresh")
        db.execute(
            update(UserSession)
            .where(UserSession.refresh_token_hash == refresh_hash, UserSession.revoked_at.is_(None))
            .values(revoked_at=now)
        )

    db.commit()
    _clear_auth_cookies(response)
    return AuthMessageResponse(message="Signed out and active session revoked.")


@router.post("/logout-all", response_model=AuthMessageResponse)
def logout_all_sessions(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AuthMessageResponse:
    """Invalidate all issued access tokens and refresh sessions for the authenticated user."""
    now = datetime.now(UTC)
    current_user.token_version += 1
    db.execute(
        update(UserSession)
        .where(UserSession.user_id == current_user.id, UserSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.commit()
    _clear_auth_cookies(response)
    return AuthMessageResponse(message="All active sessions invalidated.")


@router.post(
    "/verify-email",
    response_model=AuthMessageResponse,
    dependencies=[Depends(limit_password_reset)],
)
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)) -> AuthMessageResponse:
    token_hash = hash_opaque_token(payload.token.strip(), purpose="email_verification")
    record = db.scalar(
        select(AuthActionToken).where(
            AuthActionToken.token_hash == token_hash,
            AuthActionToken.purpose == "email_verification",
        )
    )
    now = datetime.now(UTC)
    if not record or record.consumed_at is not None or _as_utc(record.expires_at) <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification link is invalid or has expired.",
        )

    user = db.get(User, record.user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification link is invalid or has expired.",
        )

    user.email_verified = True
    record.consumed_at = now
    db.commit()
    return AuthMessageResponse(message="Email address verified successfully.")


@router.post(
    "/verify-email/resend",
    response_model=AuthMessageResponse,
    dependencies=[Depends(limit_password_reset)],
)
def resend_verification(payload: EmailOnlyRequest, db: Session = Depends(get_db)) -> AuthMessageResponse:
    """Enumeration-safe verification resend endpoint."""
    user = db.scalar(select(User).where(User.email == payload.email.lower().strip()))
    dispatched = False
    if user and user.is_active and not user.email_verified:
        dispatched = _create_and_send_action_token(
            db,
            user,
            purpose="email_verification",
            ttl_minutes=1440,
        )
    return AuthMessageResponse(
        message="If an unverified account exists for that email, a verification link has been queued.",
        email_dispatched=dispatched if dispatched else None,
    )


@router.post(
    "/forgot-password",
    response_model=AuthMessageResponse,
    dependencies=[Depends(limit_password_reset)],
)
def forgot_password(payload: EmailOnlyRequest, db: Session = Depends(get_db)) -> AuthMessageResponse:
    """Enumeration-safe password reset trigger returning a constant response."""
    user = db.scalar(select(User).where(User.email == payload.email.lower().strip()))
    dispatched = False
    if user and user.is_active:
        dispatched = _create_and_send_action_token(
            db,
            user,
            purpose="password_reset",
            ttl_minutes=15,
        )
    return AuthMessageResponse(
        message="If an account exists for that email, password reset instructions have been queued.",
        email_dispatched=dispatched if dispatched else None,
    )


@router.post(
    "/reset-password",
    response_model=AuthMessageResponse,
    dependencies=[Depends(limit_password_reset)],
)
def reset_password(
    payload: ResetPasswordRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthMessageResponse:
    """Consume single-use reset token, update password, and revoke all prior user sessions."""
    token_hash = hash_opaque_token(payload.token.strip(), purpose="password_reset")
    record = db.scalar(
        select(AuthActionToken).where(
            AuthActionToken.token_hash == token_hash,
            AuthActionToken.purpose == "password_reset",
        )
    )
    now = datetime.now(UTC)
    if not record or record.consumed_at is not None or _as_utc(record.expires_at) <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset link is invalid or has expired.",
        )

    user = db.get(User, record.user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset link is invalid or has expired.",
        )

    user.password_hash = hash_password(payload.new_password)
    user.token_version += 1
    record.consumed_at = now
    db.execute(
        update(UserSession)
        .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.commit()
    _clear_auth_cookies(response)
    return AuthMessageResponse(message="Password updated successfully. Please sign in with your new password.")


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)

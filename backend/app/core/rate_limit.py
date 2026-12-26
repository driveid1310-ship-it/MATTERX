import math
import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

from app.core.config import get_settings


class InMemorySlidingWindowLimiter:
    """Thread-safe per-process sliding-window rate limiter.

    Note: In-memory storage applies per worker process. Multi-worker or multi-replica
    production deployments should enforce shared rate limits at the reverse proxy,
    API gateway, or Redis layer.
    """

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()

    def check(self, key: str, *, max_requests: int, window_seconds: int) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                retry_after = max(1, math.ceil(window_seconds - (now - bucket[0])))
                return False, retry_after
            bucket.append(now)
            return True, 0


rate_limiter = InMemorySlidingWindowLimiter()


def resolve_client_ip(request: Request) -> str:
    """Resolve client IP without trusting spoofable X-Forwarded-For headers by default.

    Only honors X-Forwarded-For when MATTERX_TRUST_PROXY_HEADERS=true AND the direct
    peer IP is in MATTERX_TRUSTED_PROXIES, extracting the rightmost untrusted hop.
    """
    settings = get_settings()
    direct_ip = request.client.host if request.client and request.client.host else "unknown"

    if settings.trust_proxy_headers and direct_ip in settings.trusted_proxies:
        forwarded_for = request.headers.get("x-forwarded-for", "")
        if forwarded_for:
            hops = [hop.strip() for hop in forwarded_for.split(",") if hop.strip()]
            for hop in reversed(hops):
                if hop not in settings.trusted_proxies:
                    return hop
            if hops:
                return hops[0]

    return direct_ip


def enforce_rate_limit(request: Request, *, scope: str, max_requests: int) -> None:
    """Enforce sliding-window rate limit for the given endpoint scope."""
    settings = get_settings()
    if not settings.rate_limit_enabled:
        return

    client_ip = resolve_client_ip(request)
    allowed, retry_after = rate_limiter.check(
        f"{scope}:{client_ip}",
        max_requests=max_requests,
        window_seconds=settings.rate_limit_window_seconds,
    )
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "message": f"Rate limit exceeded for {scope}. Please retry in {retry_after} seconds.",
                "retry_after_seconds": retry_after,
                "scope": scope,
            },
            headers={"Retry-After": str(retry_after)},
        )


def limit_login(request: Request) -> None:
    enforce_rate_limit(request, scope="auth_login", max_requests=get_settings().rate_limit_login_max)


def limit_register(request: Request) -> None:
    enforce_rate_limit(request, scope="auth_register", max_requests=get_settings().rate_limit_register_max)


def limit_research(request: Request) -> None:
    enforce_rate_limit(request, scope="research_query", max_requests=get_settings().rate_limit_research_max)


def limit_scanner(request: Request) -> None:
    enforce_rate_limit(request, scope="scanner_analyze", max_requests=get_settings().rate_limit_scanner_max)


def limit_refresh(request: Request) -> None:
    enforce_rate_limit(request, scope="auth_refresh", max_requests=get_settings().rate_limit_refresh_max)


def limit_password_reset(request: Request) -> None:
    enforce_rate_limit(
        request,
        scope="auth_password_reset",
        max_requests=get_settings().rate_limit_password_reset_max,
    )


def limit_pubchem(request: Request) -> None:
    enforce_rate_limit(request, scope="pubchem_preview", max_requests=20)

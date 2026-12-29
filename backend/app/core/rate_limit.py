import ipaddress
import math
import threading
import time
import uuid
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

from app.core.config import get_settings
from app.core.logging import logger


class InMemorySlidingWindowLimiter:
    """Thread-safe per-process sliding-window rate limiter."""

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


class RedisSlidingWindowLimiter:
    """Multi-worker sliding-window rate limiter backed by Redis sorted sets.

    Falls back to the in-memory limiter if Redis is temporarily unreachable so
    a cache outage does not cause a total API availability failure.
    """

    def __init__(self, redis_url: str, fallback: InMemorySlidingWindowLimiter) -> None:
        import redis

        self._client = redis.Redis.from_url(
            redis_url,
            decode_responses=True,
            socket_connect_timeout=1.5,
            socket_timeout=1.5,
        )
        self._fallback = fallback

    def ping(self) -> bool:
        try:
            return bool(self._client.ping())
        except Exception:
            return False

    def check(self, key: str, *, max_requests: int, window_seconds: int) -> tuple[bool, int]:
        now = time.time()
        cutoff = now - window_seconds
        redis_key = f"matterx:rl:{key}"
        member = f"{now}:{uuid.uuid4().hex[:8]}"
        try:
            pipe = self._client.pipeline()
            pipe.zremrangebyscore(redis_key, "-inf", cutoff)
            pipe.zcard(redis_key)
            pipe.zrange(redis_key, 0, 0, withscores=True)
            _, count, oldest = pipe.execute()

            if int(count) >= max_requests:
                oldest_ts = float(oldest[0][1]) if oldest else now
                retry_after = max(1, math.ceil(window_seconds - (now - oldest_ts)))
                return False, retry_after

            write_pipe = self._client.pipeline()
            write_pipe.zadd(redis_key, {member: now})
            write_pipe.expire(redis_key, window_seconds + 5)
            write_pipe.execute()
            return True, 0
        except Exception as exc:
            logger.warning("Redis rate limiter unavailable (%s); falling back to in-memory limiter.", type(exc).__name__)
            return self._fallback.check(key, max_requests=max_requests, window_seconds=window_seconds)


rate_limiter = InMemorySlidingWindowLimiter()
_redis_limiter_cache: tuple[str, RedisSlidingWindowLimiter] | None = None
_redis_limiter_lock = threading.Lock()


def _get_active_limiter() -> InMemorySlidingWindowLimiter | RedisSlidingWindowLimiter:
    global _redis_limiter_cache
    redis_url = get_settings().redis_url.strip()
    if not redis_url:
        return rate_limiter

    with _redis_limiter_lock:
        if _redis_limiter_cache and _redis_limiter_cache[0] == redis_url:
            return _redis_limiter_cache[1]
        limiter = RedisSlidingWindowLimiter(redis_url, rate_limiter)
        _redis_limiter_cache = (redis_url, limiter)
        return limiter


def check_redis_health() -> str:
    """Return 'not_configured', 'ok', or 'unreachable' for health/readiness probes."""
    redis_url = get_settings().redis_url.strip()
    if not redis_url:
        return "not_configured"
    limiter = _get_active_limiter()
    if isinstance(limiter, RedisSlidingWindowLimiter):
        return "ok" if limiter.ping() else "unreachable"
    return "not_configured"


def _is_trusted_proxy(ip_str: str, trusted_entries: set[str]) -> bool:
    """Return True if ip_str matches an exact trusted proxy IP or CIDR subnet."""
    if not ip_str or not trusted_entries:
        return False
    if ip_str in trusted_entries:
        return True
    try:
        candidate = ipaddress.ip_address(ip_str)
    except ValueError:
        return False
    for entry in trusted_entries:
        if "/" not in entry:
            continue
        try:
            if candidate in ipaddress.ip_network(entry, strict=False):
                return True
        except ValueError:
            continue
    return False


def resolve_client_ip(request: Request) -> str:
    """Resolve client IP without trusting spoofable X-Forwarded-For headers by default.

    Only honors X-Forwarded-For when MATTERX_TRUST_PROXY_HEADERS=true AND the direct
    peer IP matches an exact entry or CIDR subnet in MATTERX_TRUSTED_PROXIES,
    extracting the rightmost untrusted hop.
    """
    settings = get_settings()
    direct_ip = request.client.host if request.client and request.client.host else "unknown"
    trusted = settings.trusted_proxies

    if settings.trust_proxy_headers and _is_trusted_proxy(direct_ip, trusted):
        forwarded_for = request.headers.get("x-forwarded-for", "")
        if forwarded_for:
            hops = [hop.strip() for hop in forwarded_for.split(",") if hop.strip()]
            for hop in reversed(hops):
                if not _is_trusted_proxy(hop, trusted):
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
    limiter = _get_active_limiter()
    allowed, retry_after = limiter.check(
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

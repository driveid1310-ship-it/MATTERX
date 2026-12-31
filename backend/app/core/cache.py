"""Bounded thread-safe TTL cache with optional Redis backing (zero paid infrastructure)."""

import json
import threading
import time
from collections import OrderedDict
from typing import Any

from app.core.config import get_settings
from app.core.logging import logger


class TTLCache:
    """Bounded FIFO/LRU-style in-memory TTL cache with optional Redis write-through."""

    def __init__(self, ttl_seconds: float = 300.0, max_entries: int = 128, namespace: str = "matterx:cache:") -> None:
        self._ttl_seconds = ttl_seconds
        self._max_entries = max(1, max_entries)
        self._namespace = namespace
        self._lock = threading.Lock()
        self._store: OrderedDict[str, tuple[float, Any]] = OrderedDict()
        self._hits = 0
        self._misses = 0
        self._redis_client_state: tuple[str, Any] | None = None

    def _get_redis_client(self) -> Any | None:
        redis_url = get_settings().redis_url.strip()
        if not redis_url:
            return None
        with self._lock:
            if self._redis_client_state and self._redis_client_state[0] == redis_url:
                return self._redis_client_state[1]
            try:
                import redis

                client = redis.Redis.from_url(
                    redis_url,
                    decode_responses=True,
                    socket_connect_timeout=1.5,
                    socket_timeout=1.5,
                    max_connections=8,
                )
                self._redis_client_state = (redis_url, client)
                return client
            except Exception as exc:
                logger.warning("Optional Redis cache initialization failed (%s); using in-memory cache.", type(exc).__name__)
                return None

    def _rkey(self, key: str) -> str:
        return f"{self._namespace}{key}"

    def get(self, key: str) -> Any | None:
        rclient = self._get_redis_client()
        if rclient is not None:
            try:
                raw = rclient.get(self._rkey(key))
                if raw is not None:
                    with self._lock:
                        self._hits += 1
                    return json.loads(raw)
            except Exception as exc:
                logger.warning("Redis cache GET failed (%s); falling back to in-memory cache.", type(exc).__name__)

        now = time.monotonic()
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                self._misses += 1
                return None
            expires_at, value = entry
            if now >= expires_at:
                del self._store[key]
                self._misses += 1
                return None
            self._hits += 1
            self._store.move_to_end(key)
            return value

    def set(self, key: str, value: Any, ttl_seconds: float | None = None) -> None:
        ttl = self._ttl_seconds if ttl_seconds is None else ttl_seconds
        expires_at = time.monotonic() + ttl
        with self._lock:
            if key in self._store:
                self._store.move_to_end(key)
            self._store[key] = (expires_at, value)
            while len(self._store) > self._max_entries:
                self._store.popitem(last=False)

        rclient = self._get_redis_client()
        if rclient is not None:
            try:
                rclient.setex(self._rkey(key), max(1, int(ttl)), json.dumps(value))
            except Exception as exc:
                logger.warning("Redis cache SET failed (%s); kept in-memory copy.", type(exc).__name__)

    def delete(self, key: str) -> bool:
        removed = False
        with self._lock:
            if key in self._store:
                del self._store[key]
                removed = True
        rclient = self._get_redis_client()
        if rclient is not None:
            try:
                rclient.delete(self._rkey(key))
            except Exception:
                pass
        return removed

    def clear(self) -> None:
        with self._lock:
            self._store.clear()

    def stats(self) -> dict[str, int | float | str]:
        with self._lock:
            total = self._hits + self._misses
            hit_rate = round(self._hits / total, 4) if total > 0 else 0.0
            backend = "redis_with_memory_fallback" if get_settings().redis_url.strip() else "in_memory"
            return {
                "backend": backend,
                "entries": len(self._store),
                "max_entries": self._max_entries,
                "ttl_seconds": self._ttl_seconds,
                "hits": self._hits,
                "misses": self._misses,
                "hit_rate": hit_rate,
            }

    def __len__(self) -> int:
        with self._lock:
            return len(self._store)


catalog_cache = TTLCache(ttl_seconds=300.0, max_entries=64)

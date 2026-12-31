"""Bounded zero-secret AI & retrieval observability telemetry (no prompts/secrets logged)."""

import threading
from collections import defaultdict


class AITelemetry:
    """Thread-safe in-memory counters for provider availability, errors, fallbacks, and latency."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._requests: dict[str, int] = defaultdict(int)
        self._errors: dict[str, int] = defaultdict(int)
        self._fallbacks: dict[str, int] = defaultdict(int)
        self._latency_sum_ms: dict[str, float] = defaultdict(float)
        self._last_latency_ms: dict[str, float] = {}
        self._tokens_used: dict[str, int] = defaultdict(int)

    def record(
        self,
        component: str,
        *,
        latency_ms: float = 0.0,
        error: bool = False,
        fallback: bool = False,
        tokens: int = 0,
    ) -> None:
        with self._lock:
            self._requests[component] += 1
            if error:
                self._errors[component] += 1
            if fallback:
                self._fallbacks[component] += 1
            if latency_ms >= 0:
                self._latency_sum_ms[component] += latency_ms
                self._last_latency_ms[component] = round(latency_ms, 2)
            if tokens > 0:
                self._tokens_used[component] += int(tokens)

    def snapshot(self) -> dict[str, dict[str, int | float]]:
        with self._lock:
            out: dict[str, dict[str, int | float]] = {}
            for key, count in self._requests.items():
                avg = round(self._latency_sum_ms[key] / count, 2) if count > 0 else 0.0
                out[key] = {
                    "requests": count,
                    "errors": self._errors[key],
                    "fallbacks": self._fallbacks[key],
                    "avg_latency_ms": avg,
                    "last_latency_ms": self._last_latency_ms.get(key, 0.0),
                    "tokens_used": self._tokens_used[key],
                }
            return out

    def reset(self) -> None:
        with self._lock:
            self._requests.clear()
            self._errors.clear()
            self._fallbacks.clear()
            self._latency_sum_ms.clear()
            self._last_latency_ms.clear()
            self._tokens_used.clear()


ai_telemetry = AITelemetry()

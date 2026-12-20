import hashlib
import math
import re

import httpx

from app.core.config import get_settings
from app.core.logging import logger
from app.models.source import VECTOR_EMBEDDING_DIM

VECTOR_DIM = VECTOR_EMBEDDING_DIM


def normalize_l2(vec: list[float]) -> list[float]:
    """L2-normalize a dense vector safely without zero division."""
    norm = math.sqrt(sum(v * v for v in vec))
    if norm == 0.0:
        return [0.0] * len(vec)
    return [round(v / norm, 6) for v in vec]


def fit_vector_dim(vec: list[float], target_dim: int = VECTOR_DIM) -> list[float]:
    """Map an arbitrary-length embedding deterministically into the fixed pgvector dimension."""
    if not vec:
        return [0.0] * target_dim
    if len(vec) == target_dim:
        return normalize_l2(vec)
    projected = [0.0] * target_dim
    for i, val in enumerate(vec):
        digest = hashlib.blake2b(f"proj:{i}".encode(), digest_size=6).digest()
        idx = int.from_bytes(digest[:4], "little") % target_dim
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        projected[idx] += sign * float(val)
    return normalize_l2(projected)


def _deterministic_vector(text: str, dim: int = VECTOR_DIM) -> list[float]:
    """Build a deterministic L2-normalized token + trigram hashing vector for offline RAG retrieval."""
    vec = [0.0] * dim
    normalized = re.sub(r"[^a-z0-9\s\-+]", " ", text.lower())
    tokens = [tok for tok in normalized.split() if len(tok) >= 2]
    features: list[tuple[str, float]] = []
    for tok in tokens:
        features.append((f"w:{tok}", 1.5))
        if len(tok) >= 4:
            for i in range(len(tok) - 2):
                features.append((f"g:{tok[i:i+3]}", 0.35))
    for i in range(len(tokens) - 1):
        features.append((f"b:{tokens[i]}_{tokens[i+1]}", 1.1))

    for feat, weight in features:
        digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
        idx = int.from_bytes(digest[:4], "little") % dim
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        vec[idx] += sign * weight

    return normalize_l2(vec)


def cosine_similarity(a: list[float], b: list[float]) -> float:
    """Compute cosine similarity between two equal-length vectors."""
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b, strict=False))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return dot / (na * nb)


async def embed_text(text: str) -> tuple[list[float], str]:
    """Generate a fixed-dimension embedding via configured provider or deterministic local vector."""
    settings = get_settings()
    if settings.is_embedding_configured:
        provider = settings.embedding_provider.strip().lower()
        base_url = (settings.embedding_base_url or settings.llm_base_url).rstrip("/")
        api_key = settings.embedding_api_key or settings.llm_api_key
        model = settings.embedding_model
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                if provider == "ollama":
                    resp = await client.post(
                        f"{base_url}/api/embeddings",
                        json={"model": model, "prompt": text},
                    )
                    resp.raise_for_status()
                    emb = resp.json().get("embedding", [])
                    if emb:
                        return fit_vector_dim([float(x) for x in emb]), f"ollama:{model}"
                else:
                    resp = await client.post(
                        f"{base_url}/embeddings",
                        headers={"Authorization": f"Bearer {api_key}"},
                        json={"model": model, "input": text},
                    )
                    resp.raise_for_status()
                    data = resp.json().get("data", [])
                    if data and data[0].get("embedding"):
                        return fit_vector_dim([float(x) for x in data[0]["embedding"]]), f"openai_compatible:{model}"
        except Exception as exc:
            logger.warning("External embedding provider failed; falling back to local lexical vector: %s", exc)

    return _deterministic_vector(text), "lexical_hash_v1"

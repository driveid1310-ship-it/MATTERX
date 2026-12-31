from collections import Counter

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.ai_metrics import ai_telemetry
from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import limit_research
from app.models import KnowledgeChunk
from app.schemas import ResearchQueryRequest, ResearchQueryResponse
from app.services.embedding_service import VECTOR_DIM
from app.services.research_service import (
    _load_material_summaries_by_ids,
    _retrieve_chunks,
    run_research_query,
)

router = APIRouter(prefix="/research", tags=["Research Assistant"])


@router.get("/status", summary="Non-secret AI, embedding, vision, and RAG indexing status")
def research_status(db: Session = Depends(get_db)) -> dict:
    settings = get_settings()
    chunks = list(db.scalars(select(KnowledgeChunk)).all())
    model_counts = Counter(ch.embedding_model or "unknown" for ch in chunks)
    dialect = db.bind.dialect.name if db.bind is not None else "sqlite"
    return {
        "llm_configured": settings.is_llm_configured,
        "llm_provider": settings.llm_provider,
        "embedding_configured": settings.is_embedding_configured,
        "embedding_provider": settings.embedding_provider,
        "vision_configured": settings.is_vision_configured,
        "vision_provider": settings.vision_provider,
        "vector_dimension": VECTOR_DIM,
        "retrieval_mode": "pgvector_hybrid" if dialect == "postgresql" else "lexical_hash_hybrid",
        "indexed_chunks": len(chunks),
        "embedding_model_breakdown": dict(model_counts),
        "ai_telemetry": ai_telemetry.snapshot(),
    }


@router.get("/semantic-search", summary="Hybrid vector + lexical similarity search over curated scientific chunks")
async def semantic_search(
    q: str = Query(min_length=2, max_length=240),
    limit: int = Query(default=6, ge=1, le=20),
    db: Session = Depends(get_db),
) -> dict:
    dialect = db.bind.dialect.name if db.bind is not None else "sqlite"
    ranked = await _retrieve_chunks(db, q, top_k=limit)
    mat_ids: list[str] = []
    chunk_hits: list[dict] = []
    for ch, score in ranked:
        chunk_hits.append(
            {
                "chunk_id": ch.id,
                "entity_type": ch.entity_type,
                "entity_id": ch.entity_id,
                "title": ch.title,
                "score": round(float(score), 4),
                "embedding_model": ch.embedding_model,
            }
        )
        if ch.entity_type == "material" and ch.entity_id not in mat_ids:
            mat_ids.append(ch.entity_id)

    materials = _load_material_summaries_by_ids(db, mat_ids)
    return {
        "query": q,
        "retrieval_mode": "pgvector_hybrid" if dialect == "postgresql" else "lexical_hash_hybrid",
        "similarity_disclaimer": (
            "Similarity scores rank textual/vector relevance across curated MATTERX records. "
            "Semantic similarity does NOT constitute scientific proof or analytical identification."
        ),
        "materials": materials,
        "chunk_hits": chunk_hits,
    }


@router.post(
    "/query",
    response_model=ResearchQueryResponse,
    dependencies=[Depends(limit_research)],
    summary="Query MATTERX RAG / deterministic scientific research assistant",
)
async def query_research_assistant(
    payload: ResearchQueryRequest,
    db: Session = Depends(get_db),
) -> dict:
    return await run_research_query(
        db,
        question=payload.question,
        material_slug=payload.material_slug,
        include_external_literature=payload.include_external_literature,
    )

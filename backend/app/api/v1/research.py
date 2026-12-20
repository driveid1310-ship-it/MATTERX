from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import limit_research
from app.schemas import ResearchQueryRequest, ResearchQueryResponse
from app.services.research_service import run_research_query

router = APIRouter(prefix="/research", tags=["Research Assistant"])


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

import asyncio
import shutil
from pathlib import Path

from sqlalchemy import create_engine, select, text
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session, sessionmaker

from alembic import command
from alembic.config import Config
from app.core.config import get_settings
from app.db.seed_loader import backfill_knowledge_chunk_vectors, seed_database
from app.models import EnvironmentalMetric, KnowledgeChunk, Material, Source, TransformationRoute
from app.services.embedding_service import VECTOR_DIM, fit_vector_dim
from app.services.research_service import build_pgvector_similarity_query


def test_pgvector_similarity_query_compiles_for_postgresql():
    vec = fit_vector_dim([float(i) for i in range(1536)])
    assert len(vec) == VECTOR_DIM

    stmt = build_pgvector_similarity_query(vec, candidate_limit=15)
    compiled = str(stmt.compile(dialect=postgresql.dialect()))
    assert "<=>" in compiled
    assert "knowledge_chunks.embedding" in compiled
    assert "LIMIT" in compiled


def test_alembic_0001_to_0002_preserves_and_backfills_vectors(tmp_path, monkeypatch):
    src_db = Path(__file__).resolve().parents[1] / "matterx.db"
    db_copy = tmp_path / "upgrade_test.db"
    shutil.copyfile(src_db, db_copy)

    # Downgrade test DB to 0001 if already at 0002 or test on fresh 0001 sqlite DB
    monkeypatch.setenv("DATABASE_URL", f"sqlite+pysqlite:///{db_copy.as_posix()}")
    get_settings.cache_clear()
    try:
        alembic_cfg = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
        alembic_cfg.set_main_option("sqlalchemy.url", f"sqlite+pysqlite:///{db_copy.as_posix()}")

        engine = create_engine(f"sqlite+pysqlite:///{db_copy.as_posix()}", future=True)
        with engine.connect() as conn:
            ver = conn.execute(text("SELECT version_num FROM alembic_version")).scalar()
        if ver == "0002_pgvector_and_auth_sessions":
            command.downgrade(alembic_cfg, "0001_initial_schema")

        command.upgrade(alembic_cfg, "0002_pgvector_and_auth_sessions")

        SessionLocal = sessionmaker(bind=engine, class_=Session)
        with SessionLocal() as session:
            # Verify backfill preserved existing JSON embeddings cleanly into embedding column
            chunks = list(session.scalars(select(KnowledgeChunk)).all())
            assert len(chunks) >= 54
            assert all(ch.embedding is not None and len(ch.embedding) == VECTOR_DIM for ch in chunks)
            assert all(ch.embedding == ch.embedding_json for ch in chunks)

            # Null out one chunk vector and verify safe regeneration/backfill
            chunks[0].embedding = None
            session.commit()
            fixed = asyncio.run(backfill_knowledge_chunk_vectors(session))
            assert fixed == 1
            session.refresh(chunks[0])
            assert chunks[0].embedding is not None and len(chunks[0].embedding) == VECTOR_DIM

            # Incremental seed upgrades existing DB cleanly with new routes, sources & LCI metrics
            counts = asyncio.run(seed_database(session))
            assert counts["materials"] == 35
            assert counts["routes"] >= 28
            assert counts["sources"] >= 23
    finally:
        get_settings.cache_clear()


def test_knowledge_base_expanded_routes_and_traceable_quantitative_metrics(db_session):
    routes = list(db_session.scalars(select(TransformationRoute)).all())
    materials = list(db_session.scalars(select(Material)).all())
    sources = list(db_session.scalars(select(Source)).all())

    routed_mat_ids = {r.primary_material_id for r in routes}
    assert len(materials) == 35
    assert len(routes) >= 28
    assert len(routed_mat_ids) >= 24
    assert len(sources) >= 23

    # Mild steel intentionally remains unrouted for unrouted material safety UX contract
    mild_steel = db_session.scalar(select(Material).where(Material.slug == "mild-steel"))
    assert mild_steel is not None
    assert mild_steel.id not in routed_mat_ids

    # Newly added scientific routes exist and retain safety/evidence metadata
    pc_route = db_session.scalar(select(TransformationRoute).where(TransformationRoute.slug == "pc-catalytic-alcoholysis-to-bpa"))
    assert pc_route is not None
    assert pc_route.evidence_basis == "experimentally_documented"

    stainless_route = db_session.scalar(select(TransformationRoute).where(TransformationRoute.slug == "stainless-steel-eaf-aod-remelting"))
    assert stainless_route is not None
    assert stainless_route.evidence_basis == "industrially_practiced"

    # Traceable quantitative LCA metrics require explicit numeric, unit, scope & uncertainty notes
    quant_metrics = list(
        db_session.scalars(select(EnvironmentalMetric).where(EnvironmentalMetric.is_verified_quantitative.is_(True))).all()
    )
    assert len(quant_metrics) >= 10
    for em in quant_metrics:
        assert em.value_numeric is not None
        assert em.unit
        assert em.scope
        assert em.uncertainty_note

    # Qualitative-only metrics are not conflated with quantitative LCA numbers
    qual_metrics = list(
        db_session.scalars(select(EnvironmentalMetric).where(EnvironmentalMetric.is_verified_quantitative.is_(False))).all()
    )
    assert len(qual_metrics) >= 15
    assert all(em.value_numeric is None for em in qual_metrics)

import asyncio
import uuid
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import MetaData, create_engine, insert, select, text
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session, sessionmaker

from alembic import command
from alembic.config import Config
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.seed_data import SOURCES_SEED
from app.db.seed_loader import backfill_knowledge_chunk_vectors, seed_database
from app.models import (
    EnvironmentalMetric,
    KnowledgeChunk,
    Material,
    Source,
    TransformationRoute,
    User,
)
from app.services.embedding_service import VECTOR_DIM, embed_text, fit_vector_dim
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
    """Build an isolated 0001 database, seed realistic records/vectors, and verify 0001->0002 migration."""
    backend_dir = Path(__file__).resolve().parents[1]
    db_file = tmp_path / "upgrade_test.db"
    db_url = f"sqlite+pysqlite:///{db_file.as_posix()}"

    monkeypatch.setenv("DATABASE_URL", db_url)
    get_settings.cache_clear()
    engine = create_engine(db_url, future=True)
    try:
        alembic_cfg = Config(str(backend_dir / "alembic.ini"))
        alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
        alembic_cfg.set_main_option("sqlalchemy.url", db_url)

        # 1. Create clean 0001 schema via actual Alembic migration
        command.upgrade(alembic_cfg, "0001_initial_schema")

        with engine.connect() as conn:
            ver_0001 = conn.execute(text("SELECT version_num FROM alembic_version")).scalar()
        assert ver_0001 == "0001_initial_schema"

        meta_0001 = MetaData()
        meta_0001.reflect(bind=engine)
        assert "user_sessions" not in meta_0001.tables
        assert "embedding" not in meta_0001.tables["knowledge_chunks"].c
        assert "email_verified" not in meta_0001.tables["users"].c

        # 2. Populate representative 0001 records (legacy user, source, and 54 JSON-embedded knowledge chunks)
        now = datetime.now(UTC)
        source_seed = {k: v for k, v in SOURCES_SEED[0].items() if k != "key"}
        source_id = str(uuid.uuid4())
        legacy_user_id = str(uuid.uuid4())

        chunk_rows: list[dict] = []
        for idx in range(54):
            title = f"Archive Entry {idx + 1}: Polymer Recovery"
            content = f"Seeded pre-migration scientific passage #{idx + 1} for PET glycolysis and separation."
            raw_vec, model_name = asyncio.run(embed_text(f"{title}\n{content}"))
            fitted = fit_vector_dim(raw_vec, VECTOR_DIM)
            chunk_rows.append(
                {
                    "id": str(uuid.uuid4()),
                    "entity_type": "reference_passage",
                    "entity_id": source_id,
                    "source_id": source_id,
                    "title": title,
                    "content": content,
                    "embedding_json": fitted,
                    "embedding_model": model_name,
                    "created_at": now,
                }
            )

        with engine.begin() as conn:
            conn.execute(
                insert(meta_0001.tables["users"]).values(
                    id=legacy_user_id,
                    email="legacy0001@matterx.science",
                    full_name="Legacy 0001 Researcher",
                    password_hash=hash_password("LegacyStrongPassword123!"),
                    role="researcher",
                    organization="Archive Lab",
                    is_active=True,
                    created_at=now,
                    updated_at=now,
                )
            )
            conn.execute(insert(meta_0001.tables["sources"]).values(id=source_id, **source_seed))
            conn.execute(insert(meta_0001.tables["knowledge_chunks"]), chunk_rows)

        # 3. Migrate 0001 -> 0002 using real Alembic upgrade path
        command.upgrade(alembic_cfg, "0002_pgvector_and_auth_sessions")

        with engine.connect() as conn:
            ver_0002 = conn.execute(text("SELECT version_num FROM alembic_version")).scalar()
        assert ver_0002 == "0002_pgvector_and_auth_sessions"

        meta_0002 = MetaData()
        meta_0002.reflect(bind=engine)
        assert {"user_sessions", "revoked_tokens", "auth_action_tokens"}.issubset(meta_0002.tables.keys())

        # Migrate 0002 -> 0003 (head) so ORM User matches migrated schema
        command.upgrade(alembic_cfg, "head")
        with engine.connect() as conn:
            ver_head = conn.execute(text("SELECT version_num FROM alembic_version")).scalar()
        assert ver_head == "0004_research_collections"

        SessionLocal = sessionmaker(bind=engine, class_=Session)
        with SessionLocal() as session:
            # Verify legacy 0001 user survived migration with safe 0002/0003 column defaults
            legacy_user = session.scalar(select(User).where(User.email == "legacy0001@matterx.science"))
            assert legacy_user is not None
            assert legacy_user.email_verified is False
            assert legacy_user.token_version == 1
            assert legacy_user.google_sub is None
            assert legacy_user.password_hash is not None
            assert legacy_user.auth_provider == "local"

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
            assert chunks[0].embedding == chunks[0].embedding_json

            # Incremental seed upgrades existing DB cleanly with new routes, sources & LCI metrics
            counts = asyncio.run(seed_database(session))
            assert counts["materials"] == 45
            assert counts["routes"] >= 42
            assert counts["sources"] >= 30
    finally:
        engine.dispose()
        get_settings.cache_clear()


def test_knowledge_base_expanded_routes_and_traceable_quantitative_metrics(db_session):
    routes = list(db_session.scalars(select(TransformationRoute)).all())
    materials = list(db_session.scalars(select(Material)).all())
    sources = list(db_session.scalars(select(Source)).all())

    routed_mat_ids = {r.primary_material_id for r in routes}
    assert len(materials) == 45
    assert len(routes) >= 42
    assert len(routed_mat_ids) >= 38
    assert len(sources) >= 30

    # Pure chemical reagent (ethylene-glycol) remains intentionally unrouted for unrouted material safety UX contract
    ethylene_glycol = db_session.scalar(select(Material).where(Material.slug == "ethylene-glycol"))
    assert ethylene_glycol is not None
    assert ethylene_glycol.id not in routed_mat_ids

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

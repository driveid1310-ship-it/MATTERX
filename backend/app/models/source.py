from datetime import datetime

from pgvector.sqlalchemy import Vector
from sqlalchemy import JSON, DateTime, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import new_uuid, utcnow

VECTOR_EMBEDDING_DIM = 128


class Source(Base):
    __tablename__ = "sources"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    title: Mapped[str] = mapped_column(String(360), nullable=False)
    authors_or_org: Mapped[str] = mapped_column(String(240), nullable=False)
    source_type: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    publisher: Mapped[str] = mapped_column(String(180), nullable=False)
    publication_date: Mapped[str] = mapped_column(String(32), nullable=False)
    access_date: Mapped[str] = mapped_column(String(32), nullable=False)
    doi: Mapped[str | None] = mapped_column(String(160), index=True, nullable=True)
    url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    license_terms: Mapped[str] = mapped_column(String(240), nullable=False)
    external_system: Mapped[str] = mapped_column(String(48), default="curated", index=True, nullable=False)
    external_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    citation_text: Mapped[str] = mapped_column(Text, nullable=False)

    evidence_links = relationship("EvidenceLink", back_populates="source", cascade="all, delete-orphan")


class EvidenceLink(Base):
    __tablename__ = "evidence_links"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    source_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("sources.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    entity_type: Mapped[str] = mapped_column(String(48), index=True, nullable=False)
    entity_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)
    claim_summary: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_strength: Mapped[str] = mapped_column(String(64), default="authoritative_database", nullable=False)
    confidence: Mapped[str] = mapped_column(String(32), default="moderate", nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    source = relationship("Source", back_populates="evidence_links")


class KnowledgeChunk(Base):
    """Indexed scientific passage storing both JSON fallback and native pgvector(128) embeddings."""

    __tablename__ = "knowledge_chunks"
    __table_args__ = (
        Index(
            "ix_knowledge_chunks_embedding_hnsw",
            "embedding",
            postgresql_using="hnsw",
            postgresql_with={"m": 16, "ef_construction": 64},
            postgresql_ops={"embedding": "vector_cosine_ops"},
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    entity_type: Mapped[str] = mapped_column(String(48), index=True, nullable=False)
    entity_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)
    source_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("sources.id", ondelete="SET NULL"),
        nullable=True,
    )
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    embedding_json: Mapped[list[float]] = mapped_column(JSON, default=list, nullable=False)
    embedding: Mapped[list[float] | None] = mapped_column(
        Vector(VECTOR_EMBEDDING_DIM).with_variant(JSON(), "sqlite"),
        nullable=True,
    )
    embedding_model: Mapped[str] = mapped_column(String(80), default="lexical_hash_v1", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

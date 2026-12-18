from datetime import datetime
from typing import Any

from sqlalchemy import JSON, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    EvidenceBasis,
    EvidenceQuality,
    MaturityLevel,
    ProcessCategory,
    SafetyClassification,
    new_uuid,
    utcnow,
)


class TransformationRoute(Base):
    __tablename__ = "transformation_routes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    slug: Mapped[str] = mapped_column(String(140), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    primary_material_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("materials.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    process_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("processes.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    process_category: Mapped[str] = mapped_column(
        String(32),
        default=ProcessCategory.RECYCLING.value,
        index=True,
        nullable=False,
    )

    summary: Mapped[str] = mapped_column(Text, nullable=False)
    mechanism_overview: Mapped[str] = mapped_column(Text, nullable=False)
    maturity_level: Mapped[str] = mapped_column(
        String(32),
        default=MaturityLevel.INDUSTRIAL.value,
        index=True,
        nullable=False,
    )
    scale_suitability: Mapped[str] = mapped_column(String(64), default="industrial_only", nullable=False)
    safety_classification: Mapped[str] = mapped_column(
        String(48),
        default=SafetyClassification.INDUSTRIAL_PROCESS.value,
        index=True,
        nullable=False,
    )
    evidence_basis: Mapped[str] = mapped_column(
        String(48),
        default=EvidenceBasis.EXPERIMENTALLY_DOCUMENTED.value,
        index=True,
        nullable=False,
    )
    evidence_quality: Mapped[str] = mapped_column(
        String(32),
        default=EvidenceQuality.MODERATE.value,
        nullable=False,
    )
    uncertainty_notes: Mapped[str] = mapped_column(Text, nullable=False)
    geographic_applicability: Mapped[str] = mapped_column(String(240), default="Global industrial facilities", nullable=False)
    regulatory_notes: Mapped[str] = mapped_column(Text, nullable=False)
    limitations: Mapped[str] = mapped_column(Text, nullable=False)
    energy_considerations: Mapped[str] = mapped_column(Text, nullable=False)
    graph_metadata: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    primary_material = relationship("Material", back_populates="transformation_routes", foreign_keys=[primary_material_id])
    process = relationship("Process", back_populates="routes")
    inputs = relationship("RouteInput", back_populates="route", cascade="all, delete-orphan")
    outputs = relationship("RouteOutput", back_populates="route", cascade="all, delete-orphan")
    route_products = relationship("RouteProduct", back_populates="route", cascade="all, delete-orphan")
    hazards = relationship("Hazard", back_populates="route", cascade="all, delete-orphan")
    safety_controls = relationship("SafetyControl", back_populates="route", cascade="all, delete-orphan")
    environmental_metrics = relationship("EnvironmentalMetric", back_populates="route", cascade="all, delete-orphan")


class RouteInput(Base):
    __tablename__ = "route_inputs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    route_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("transformation_routes.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    material_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("materials.id", ondelete="SET NULL"),
        nullable=True,
    )
    input_name: Mapped[str] = mapped_column(String(200), nullable=False)
    role: Mapped[str] = mapped_column(String(64), default="primary_feedstock", nullable=False)
    purity_requirement: Mapped[str] = mapped_column(Text, nullable=False)
    contamination_tolerance: Mapped[str] = mapped_column(Text, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    route = relationship("TransformationRoute", back_populates="inputs")
    material = relationship("Material", foreign_keys=[material_id])


class RouteOutput(Base):
    __tablename__ = "route_outputs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    route_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("transformation_routes.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    output_material_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("materials.id", ondelete="SET NULL"),
        nullable=True,
    )
    output_name: Mapped[str] = mapped_column(String(200), nullable=False)
    output_type: Mapped[str] = mapped_column(String(64), default="secondary_material", nullable=False)
    expected_applications: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    yield_status: Mapped[str] = mapped_column(Text, nullable=False)
    quality_grade: Mapped[str] = mapped_column(String(160), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    route = relationship("TransformationRoute", back_populates="outputs")
    output_material = relationship("Material", foreign_keys=[output_material_id])


class Product(Base):
    __tablename__ = "products"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    product_sector: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    typical_applications: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)

    route_products = relationship("RouteProduct", back_populates="product", cascade="all, delete-orphan")


class RouteProduct(Base):
    __tablename__ = "route_products"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    route_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("transformation_routes.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    product_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("products.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    substitution_potential: Mapped[str] = mapped_column(String(64), default="blended_replacement", nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    route = relationship("TransformationRoute", back_populates="route_products")
    product = relationship("Product", back_populates="route_products")

from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    CompositionCompleteness,
    DataOrigin,
    EvidenceQuality,
    SafetyClassification,
    new_uuid,
    utcnow,
)


class MaterialCategory(Base):
    """Extensible category registry allowing new material classes without schema migrations."""

    __tablename__ = "material_categories"

    slug: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    icon_name: Mapped[str] = mapped_column(String(64), default="Layers", nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=100, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    materials = relationship("Material", back_populates="category_ref")


class Material(Base):
    __tablename__ = "materials"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    category: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("material_categories.slug", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )

    chemical_name: Mapped[str | None] = mapped_column(String(255), index=True, nullable=True)
    chemical_formula: Mapped[str | None] = mapped_column(String(120), index=True, nullable=True)
    cas_number: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    pubchem_cid: Mapped[int | None] = mapped_column(Integer, nullable=True)
    iupac_name: Mapped[str | None] = mapped_column(String(300), nullable=True)
    resin_identification_code: Mapped[str | None] = mapped_column(String(32), nullable=True)

    composition_completeness: Mapped[str] = mapped_column(
        String(48),
        default=CompositionCompleteness.WELL_DEFINED.value,
        nullable=False,
    )
    contamination_notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    summary: Mapped[str] = mapped_column(Text, nullable=False)
    applications: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    identification_limitations: Mapped[str] = mapped_column(Text, nullable=False)

    breakdown_overview: Mapped[str] = mapped_column(Text, nullable=False)
    dissolution_separation_overview: Mapped[str] = mapped_column(Text, nullable=False)
    recycling_overview: Mapped[str] = mapped_column(Text, nullable=False)
    transformation_overview: Mapped[str] = mapped_column(Text, nullable=False)

    safety_classification: Mapped[str] = mapped_column(
        String(48),
        default=SafetyClassification.GENERAL_EDUCATIONAL.value,
        index=True,
        nullable=False,
    )
    evidence_quality: Mapped[str] = mapped_column(
        String(32),
        default=EvidenceQuality.MODERATE.value,
        nullable=False,
    )
    uncertainty_notes: Mapped[str] = mapped_column(Text, nullable=False)
    data_origin: Mapped[str] = mapped_column(
        String(48),
        default=DataOrigin.CURATED.value,
        nullable=False,
    )
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    category_ref = relationship("MaterialCategory", back_populates="materials")
    aliases = relationship("MaterialAlias", back_populates="material", cascade="all, delete-orphan")
    compositions = relationship("MaterialComposition", back_populates="material", cascade="all, delete-orphan")
    properties = relationship("MaterialProperty", back_populates="material", cascade="all, delete-orphan")
    transformation_routes = relationship(
        "TransformationRoute",
        back_populates="primary_material",
        foreign_keys="TransformationRoute.primary_material_id",
        cascade="all, delete-orphan",
    )
    hazards = relationship("Hazard", back_populates="material", cascade="all, delete-orphan")
    safety_controls = relationship("SafetyControl", back_populates="material", cascade="all, delete-orphan")
    environmental_metrics = relationship("EnvironmentalMetric", back_populates="material", cascade="all, delete-orphan")


class MaterialAlias(Base):
    __tablename__ = "material_aliases"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    material_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("materials.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    alias: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    alias_type: Mapped[str] = mapped_column(String(48), default="common_name", nullable=False)

    material = relationship("Material", back_populates="aliases")


class MaterialComposition(Base):
    __tablename__ = "material_compositions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    material_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("materials.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    component_name: Mapped[str] = mapped_column(String(200), nullable=False)
    chemical_formula: Mapped[str | None] = mapped_column(String(120), nullable=True)
    component_role: Mapped[str] = mapped_column(String(64), default="base_component", nullable=False)
    percentage_min: Mapped[float | None] = mapped_column(Float, nullable=True)
    percentage_max: Mapped[float | None] = mapped_column(Float, nullable=True)
    unit: Mapped[str] = mapped_column(String(32), default="% wt", nullable=False)
    is_known: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    uncertainty_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    material = relationship("Material", back_populates="compositions")


class MaterialProperty(Base):
    __tablename__ = "material_properties"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    material_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("materials.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    property_group: Mapped[str] = mapped_column(String(48), index=True, nullable=False)
    property_name: Mapped[str] = mapped_column(String(160), nullable=False)
    value_numeric: Mapped[float | None] = mapped_column(Float, nullable=True)
    value_min: Mapped[float | None] = mapped_column(Float, nullable=True)
    value_max: Mapped[float | None] = mapped_column(Float, nullable=True)
    value_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    unit: Mapped[str | None] = mapped_column(String(64), nullable=True)
    test_condition: Mapped[str | None] = mapped_column(String(160), nullable=True)
    uncertainty: Mapped[str | None] = mapped_column(String(160), nullable=True)
    confidence_level: Mapped[str] = mapped_column(String(32), default="moderate", nullable=False)
    data_origin: Mapped[str] = mapped_column(String(48), default="curated", nullable=False)

    material = relationship("Material", back_populates="properties")

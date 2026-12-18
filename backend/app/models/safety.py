from sqlalchemy import Boolean, Float, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import new_uuid


class Hazard(Base):
    __tablename__ = "hazards"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    material_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("materials.id", ondelete="CASCADE"),
        index=True,
        nullable=True,
    )
    route_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("transformation_routes.id", ondelete="CASCADE"),
        index=True,
        nullable=True,
    )
    hazard_category: Mapped[str] = mapped_column(String(64), nullable=False)
    severity: Mapped[str] = mapped_column(String(32), default="moderate", nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    regulatory_flag: Mapped[str | None] = mapped_column(String(160), nullable=True)

    material = relationship("Material", back_populates="hazards")
    route = relationship("TransformationRoute", back_populates="hazards")


class SafetyControl(Base):
    __tablename__ = "safety_controls"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    material_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("materials.id", ondelete="CASCADE"),
        index=True,
        nullable=True,
    )
    route_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("transformation_routes.id", ondelete="CASCADE"),
        index=True,
        nullable=True,
    )
    control_level: Mapped[str] = mapped_column(String(64), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    applicable_jurisdiction: Mapped[str | None] = mapped_column(String(120), nullable=True)

    material = relationship("Material", back_populates="safety_controls")
    route = relationship("TransformationRoute", back_populates="safety_controls")


class EnvironmentalMetric(Base):
    __tablename__ = "environmental_metrics"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    material_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("materials.id", ondelete="CASCADE"),
        index=True,
        nullable=True,
    )
    route_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("transformation_routes.id", ondelete="CASCADE"),
        index=True,
        nullable=True,
    )
    metric_name: Mapped[str] = mapped_column(String(160), nullable=False)
    scope: Mapped[str] = mapped_column(String(160), nullable=False)
    value_numeric: Mapped[float | None] = mapped_column(Float, nullable=True)
    unit: Mapped[str | None] = mapped_column(String(64), nullable=True)
    qualitative_assessment: Mapped[str] = mapped_column(Text, nullable=False)
    uncertainty_note: Mapped[str] = mapped_column(Text, nullable=False)
    is_verified_quantitative: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    geographic_scope: Mapped[str | None] = mapped_column(String(120), nullable=True)

    material = relationship("Material", back_populates="environmental_metrics")
    route = relationship("TransformationRoute", back_populates="environmental_metrics")

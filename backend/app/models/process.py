from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import MaturityLevel, ProcessCategory, SafetyClassification, new_uuid


class Process(Base):
    __tablename__ = "processes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    process_category: Mapped[str] = mapped_column(
        String(32),
        default=ProcessCategory.TRANSFORMATION.value,
        index=True,
        nullable=False,
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    maturity_level: Mapped[str] = mapped_column(
        String(32),
        default=MaturityLevel.INDUSTRIAL.value,
        nullable=False,
    )
    safety_classification: Mapped[str] = mapped_column(
        String(48),
        default=SafetyClassification.GENERAL_EDUCATIONAL.value,
        nullable=False,
    )
    requires_controlled_facility: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    limitations: Mapped[str] = mapped_column(Text, nullable=False)

    routes = relationship("TransformationRoute", back_populates="process")

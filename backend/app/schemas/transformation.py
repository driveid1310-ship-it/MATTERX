from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from app.schemas.material import (
    EnvironmentalMetricOut,
    EvidenceLinkOut,
    HazardOut,
    SafetyControlOut,
)


class ProcessOut(BaseModel):
    id: str
    slug: str
    name: str
    process_category: str
    description: str
    maturity_level: str
    safety_classification: str
    requires_controlled_facility: bool
    limitations: str

    model_config = {"from_attributes": True}


class RouteInputOut(BaseModel):
    id: str
    material_id: str | None = None
    input_name: str
    role: str
    purity_requirement: str
    contamination_tolerance: str
    notes: str | None = None

    model_config = {"from_attributes": True}


class RouteOutputOut(BaseModel):
    id: str
    output_material_id: str | None = None
    output_name: str
    output_type: str
    expected_applications: list[str]
    yield_status: str
    quality_grade: str
    notes: str | None = None

    model_config = {"from_attributes": True}


class ProductOut(BaseModel):
    id: str
    slug: str
    name: str
    product_sector: str
    description: str
    typical_applications: list[str]

    model_config = {"from_attributes": True}


class RouteProductOut(BaseModel):
    id: str
    substitution_potential: str
    notes: str | None = None
    product: ProductOut

    model_config = {"from_attributes": True}


class TransformationRouteSummaryOut(BaseModel):
    id: str
    slug: str
    title: str
    primary_material_id: str
    primary_material_slug: str = ""
    primary_material_name: str = ""
    process_id: str
    process_name: str = ""
    process_category: str
    summary: str
    maturity_level: str
    scale_suitability: str
    safety_classification: str
    evidence_basis: str
    evidence_quality: str
    geographic_applicability: str

    model_config = {"from_attributes": True}


class TransformationRouteDetailOut(TransformationRouteSummaryOut):
    mechanism_overview: str
    uncertainty_notes: str
    regulatory_notes: str
    limitations: str
    energy_considerations: str
    graph_metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime

    inputs: list[RouteInputOut] = Field(default_factory=list)
    outputs: list[RouteOutputOut] = Field(default_factory=list)
    route_products: list[RouteProductOut] = Field(default_factory=list)
    hazards: list[HazardOut] = Field(default_factory=list)
    safety_controls: list[SafetyControlOut] = Field(default_factory=list)
    environmental_metrics: list[EnvironmentalMetricOut] = Field(default_factory=list)
    evidence: list[EvidenceLinkOut] = Field(default_factory=list)


class RouteListResponse(BaseModel):
    items: list[TransformationRouteSummaryOut]
    total: int
    limit: int
    offset: int


class RouteCompareRequest(BaseModel):
    route_ids: list[str] = Field(min_length=2, max_length=4)


class RouteCompareResponse(BaseModel):
    routes: list[TransformationRouteDetailOut]
    comparison_notes: list[str]

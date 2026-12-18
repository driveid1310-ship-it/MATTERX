from datetime import datetime

from pydantic import BaseModel, Field


class MaterialCategoryOut(BaseModel):
    slug: str
    name: str
    description: str
    icon_name: str
    display_order: int
    material_count: int = 0

    model_config = {"from_attributes": True}


class MaterialAliasOut(BaseModel):
    id: str
    alias: str
    alias_type: str

    model_config = {"from_attributes": True}


class MaterialCompositionOut(BaseModel):
    id: str
    component_name: str
    chemical_formula: str | None = None
    component_role: str
    percentage_min: float | None = None
    percentage_max: float | None = None
    unit: str
    is_known: bool
    uncertainty_note: str | None = None
    notes: str | None = None

    model_config = {"from_attributes": True}


class MaterialPropertyOut(BaseModel):
    id: str
    property_group: str
    property_name: str
    value_numeric: float | None = None
    value_min: float | None = None
    value_max: float | None = None
    value_text: str | None = None
    unit: str | None = None
    test_condition: str | None = None
    uncertainty: str | None = None
    confidence_level: str
    data_origin: str

    model_config = {"from_attributes": True}


class HazardOut(BaseModel):
    id: str
    hazard_category: str
    severity: str
    title: str
    description: str
    regulatory_flag: str | None = None

    model_config = {"from_attributes": True}


class SafetyControlOut(BaseModel):
    id: str
    control_level: str
    title: str
    description: str
    applicable_jurisdiction: str | None = None

    model_config = {"from_attributes": True}


class EnvironmentalMetricOut(BaseModel):
    id: str
    metric_name: str
    scope: str
    value_numeric: float | None = None
    unit: str | None = None
    qualitative_assessment: str
    uncertainty_note: str
    is_verified_quantitative: bool
    geographic_scope: str | None = None

    model_config = {"from_attributes": True}


class SourceOut(BaseModel):
    id: str
    title: str
    authors_or_org: str
    source_type: str
    publisher: str
    publication_date: str
    access_date: str
    doi: str | None = None
    url: str | None = None
    license_terms: str
    external_system: str
    external_id: str | None = None
    citation_text: str

    model_config = {"from_attributes": True}


class EvidenceLinkOut(BaseModel):
    id: str
    entity_type: str
    entity_id: str
    claim_summary: str
    evidence_strength: str
    confidence: str
    notes: str | None = None
    source: SourceOut

    model_config = {"from_attributes": True}


class MaterialSummaryOut(BaseModel):
    id: str
    slug: str
    name: str
    category: str
    category_name: str = ""
    chemical_name: str | None = None
    chemical_formula: str | None = None
    cas_number: str | None = None
    resin_identification_code: str | None = None
    composition_completeness: str
    summary: str
    safety_classification: str
    evidence_quality: str
    data_origin: str
    is_featured: bool
    aliases: list[str] = Field(default_factory=list)
    routes_count: int = 0

    model_config = {"from_attributes": True}


class RouteBriefOut(BaseModel):
    id: str
    slug: str
    title: str
    process_category: str
    maturity_level: str
    scale_suitability: str
    safety_classification: str
    evidence_basis: str
    evidence_quality: str
    summary: str

    model_config = {"from_attributes": True}


class MaterialDetailOut(BaseModel):
    id: str
    slug: str
    name: str
    category: str
    category_name: str
    chemical_name: str | None = None
    chemical_formula: str | None = None
    cas_number: str | None = None
    pubchem_cid: int | None = None
    iupac_name: str | None = None
    resin_identification_code: str | None = None
    composition_completeness: str
    contamination_notes: str | None = None
    summary: str
    applications: list[str]
    identification_limitations: str
    breakdown_overview: str
    dissolution_separation_overview: str
    recycling_overview: str
    transformation_overview: str
    safety_classification: str
    evidence_quality: str
    uncertainty_notes: str
    data_origin: str
    is_featured: bool
    created_at: datetime
    updated_at: datetime

    aliases: list[MaterialAliasOut] = Field(default_factory=list)
    compositions: list[MaterialCompositionOut] = Field(default_factory=list)
    properties: list[MaterialPropertyOut] = Field(default_factory=list)
    hazards: list[HazardOut] = Field(default_factory=list)
    safety_controls: list[SafetyControlOut] = Field(default_factory=list)
    environmental_metrics: list[EnvironmentalMetricOut] = Field(default_factory=list)
    routes: list[RouteBriefOut] = Field(default_factory=list)
    evidence: list[EvidenceLinkOut] = Field(default_factory=list)


class MaterialListResponse(BaseModel):
    items: list[MaterialSummaryOut]
    total: int
    limit: int
    offset: int

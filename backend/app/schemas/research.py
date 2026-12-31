from pydantic import BaseModel, Field

from app.schemas.material import MaterialSummaryOut, SourceOut


class ResearchQueryRequest(BaseModel):
    question: str = Field(min_length=3, max_length=1500)
    material_slug: str | None = None
    include_external_literature: bool = False


class ResearchCitation(BaseModel):
    source: SourceOut
    relevance_note: str


class ResearchQueryResponse(BaseModel):
    mode: str  # "rag_llm" | "deterministic_retrieval"
    provider_configured: bool
    provider_name: str
    answer: str
    safety_notice: str
    confidence: str
    uncertainty_summary: str
    missing_information: list[str] = Field(default_factory=list)
    relevant_materials: list[MaterialSummaryOut] = Field(default_factory=list)
    supporting_references: list[ResearchCitation] = Field(default_factory=list)
    citation_validation: dict | None = None
    contradiction_notes: list[str] = Field(default_factory=list)
    evidence_tiers_present: dict[str, int] = Field(default_factory=dict)
    retrieval_mode: str | None = None


class ScannerLabelParseRequest(BaseModel):
    label_text: str = Field(min_length=1, max_length=1000)


class ScannerAnalyzeResponse(BaseModel):
    provider_configured: bool
    provider_name: str
    available: bool
    filename: str
    content_type: str
    file_size_bytes: int
    image_dimensions: dict[str, int | str] | None = None
    identification_result: dict | None = None
    epistemic_limitation: str
    manual_search_suggested: bool = True
    suggested_categories: list[str] = Field(default_factory=list)
    message: str


class AdapterStatusOut(BaseModel):
    adapter_name: str
    display_name: str
    status: str  # "available" | "requires_api_key" | "restricted_terms_no_scraping"
    license_summary: str
    rate_limit_policy: str
    configured: bool
    notes: str


class SavedItemCreate(BaseModel):
    notes: str | None = Field(default=None, max_length=1000)


class SearchHistoryCreate(BaseModel):
    query_text: str = Field(min_length=1, max_length=240)
    category_filter: str | None = Field(default=None, max_length=64)
    results_count: int = Field(default=0, ge=0)


class SearchHistoryOut(BaseModel):
    id: str
    query_text: str
    category_filter: str | None = None
    results_count: int
    created_at: str


class DashboardSummaryOut(BaseModel):
    saved_materials: list[dict]
    saved_routes: list[dict]
    recent_views: list[dict]
    search_history: list[SearchHistoryOut]


class ResearchCollectionCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    notes: str | None = Field(default=None, max_length=4000)
    material_slugs: list[str] = Field(default_factory=list, max_length=50)
    route_slugs: list[str] = Field(default_factory=list, max_length=50)


class ResearchCollectionUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    notes: str | None = Field(default=None, max_length=4000)
    material_slugs: list[str] | None = Field(default=None, max_length=50)
    route_slugs: list[str] | None = Field(default=None, max_length=50)


class ResearchCollectionOut(BaseModel):
    id: str
    name: str
    notes: str | None = None
    material_slugs: list[str] = Field(default_factory=list)
    route_slugs: list[str] = Field(default_factory=list)
    is_shared: bool = False
    share_token: str | None = None
    share_expires_at: str | None = None
    created_at: str
    updated_at: str


class CollectionShareRequest(BaseModel):
    expires_in_days: int | None = Field(default=30, ge=1, le=365)


class SharedCollectionOut(BaseModel):
    name: str
    notes: str | None = None
    material_slugs: list[str] = Field(default_factory=list)
    route_slugs: list[str] = Field(default_factory=list)
    updated_at: str
    expires_at: str | None = None

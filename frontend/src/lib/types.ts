export type ProcessCategory =
  | "dissolution"
  | "degradation"
  | "decomposition"
  | "separation"
  | "recycling"
  | "transformation";

export type SafetyClassification =
  | "general_educational"
  | "industrial_process"
  | "laboratory_process"
  | "hazardous_restricted"
  | "unknown_insufficient";

export type MaturityLevel =
  | "commercial"
  | "industrial"
  | "laboratory"
  | "emerging"
  | "conceptual";

export type EvidenceBasis =
  | "industrially_practiced"
  | "experimentally_documented"
  | "literature_review"
  | "illustrative_pathway"
  | "insufficient_evidence";

export interface MaterialCategory {
  slug: string;
  name: string;
  description: string;
  icon_name: string;
  display_order: number;
  material_count: number;
}

export interface MaterialSummary {
  id: string;
  slug: string;
  name: string;
  category: string;
  category_name: string;
  chemical_name: string | null;
  chemical_formula: string | null;
  cas_number: string | null;
  resin_identification_code: string | null;
  composition_completeness: string;
  summary: string;
  safety_classification: SafetyClassification;
  evidence_quality: string;
  data_origin: string;
  is_featured: boolean;
  aliases: string[];
  routes_count: number;
}

export interface MaterialAlias {
  id: string;
  alias: string;
  alias_type: string;
}

export interface MaterialComposition {
  id: string;
  component_name: string;
  chemical_formula: string | null;
  component_role: string;
  percentage_min: number | null;
  percentage_max: number | null;
  unit: string;
  is_known: boolean;
  uncertainty_note: string | null;
  notes: string | null;
}

export interface MaterialProperty {
  id: string;
  property_group: string;
  property_name: string;
  value_numeric: number | null;
  value_min: number | null;
  value_max: number | null;
  value_text: string | null;
  unit: string | null;
  test_condition: string | null;
  uncertainty: string | null;
  confidence_level: string;
  data_origin: string;
}

export interface Hazard {
  id: string;
  hazard_category: string;
  severity: string;
  title: string;
  description: string;
  regulatory_flag: string | null;
}

export interface SafetyControl {
  id: string;
  control_level: string;
  title: string;
  description: string;
  applicable_jurisdiction: string | null;
}

export interface EnvironmentalMetric {
  id: string;
  metric_name: string;
  scope: string;
  value_numeric: number | null;
  unit: string | null;
  qualitative_assessment: string;
  uncertainty_note: string;
  is_verified_quantitative: boolean;
  geographic_scope: string | null;
}

export interface SourceRecord {
  id: string;
  title: string;
  authors_or_org: string;
  source_type: string;
  publisher: string;
  publication_date: string;
  access_date: string;
  doi: string | null;
  url: string | null;
  license_terms: string;
  external_system: string;
  external_id: string | null;
  citation_text: string;
}

export interface EvidenceLink {
  id: string;
  entity_type: string;
  entity_id: string;
  claim_summary: string;
  evidence_strength: string;
  confidence: string;
  notes: string | null;
  source: SourceRecord;
}

export interface RouteBrief {
  id: string;
  slug: string;
  title: string;
  process_category: ProcessCategory;
  maturity_level: MaturityLevel;
  scale_suitability: string;
  safety_classification: SafetyClassification;
  evidence_basis: EvidenceBasis;
  evidence_quality: string;
  summary: string;
}

export interface MaterialDetail extends Omit<MaterialSummary, "aliases" | "routes_count"> {
  pubchem_cid: number | null;
  iupac_name: string | null;
  contamination_notes: string | null;
  applications: string[];
  identification_limitations: string;
  breakdown_overview: string;
  dissolution_separation_overview: string;
  recycling_overview: string;
  transformation_overview: string;
  uncertainty_notes: string;
  created_at: string;
  updated_at: string;
  aliases: MaterialAlias[];
  compositions: MaterialComposition[];
  properties: MaterialProperty[];
  hazards: Hazard[];
  safety_controls: SafetyControl[];
  environmental_metrics: EnvironmentalMetric[];
  routes: RouteBrief[];
  evidence: EvidenceLink[];
}

export interface RouteInput {
  id: string;
  material_id: string | null;
  input_name: string;
  role: string;
  purity_requirement: string;
  contamination_tolerance: string;
  notes: string | null;
}

export interface RouteOutput {
  id: string;
  output_material_id: string | null;
  output_name: string;
  output_type: string;
  expected_applications: string[];
  yield_status: string;
  quality_grade: string;
  notes: string | null;
}

export interface ProductRecord {
  id: string;
  slug: string;
  name: string;
  product_sector: string;
  description: string;
  typical_applications: string[];
}

export interface RouteProduct {
  id: string;
  substitution_potential: string;
  notes: string | null;
  product: ProductRecord;
}

export interface GraphNodeData {
  id: string;
  type: "input" | "process" | "intermediate" | "output";
  label: string;
  subtitle: string;
  category: string;
  x: number;
  y: number;
}

export interface GraphEdgeData {
  id: string;
  source: string;
  target: string;
  label: string;
  process_category: ProcessCategory;
  evidence_basis: EvidenceBasis;
}

export interface TransformationRouteSummary {
  id: string;
  slug: string;
  title: string;
  primary_material_id: string;
  primary_material_slug: string;
  primary_material_name: string;
  process_id: string;
  process_name: string;
  process_category: ProcessCategory;
  summary: string;
  maturity_level: MaturityLevel;
  scale_suitability: string;
  safety_classification: SafetyClassification;
  evidence_basis: EvidenceBasis;
  evidence_quality: string;
  geographic_applicability: string;
}

export interface TransformationRouteDetail extends TransformationRouteSummary {
  mechanism_overview: string;
  uncertainty_notes: string;
  regulatory_notes: string;
  limitations: string;
  energy_considerations: string;
  graph_metadata: {
    nodes: GraphNodeData[];
    edges: GraphEdgeData[];
  };
  inputs: RouteInput[];
  outputs: RouteOutput[];
  route_products: RouteProduct[];
  hazards: Hazard[];
  safety_controls: SafetyControl[];
  environmental_metrics: EnvironmentalMetric[];
  evidence: EvidenceLink[];
}

export interface RouteCompareResponse {
  routes: TransformationRouteDetail[];
  comparison_notes: string[];
}

export interface ResearchResponse {
  mode: "rag_llm" | "deterministic_retrieval";
  provider_configured: boolean;
  provider_name: string;
  answer: string;
  safety_notice: string;
  confidence: string;
  uncertainty_summary: string;
  missing_information: string[];
  relevant_materials: MaterialSummary[];
  supporting_references: Array<{
    source: SourceRecord;
    relevance_note: string;
  }>;
  citation_validation?: {
    valid: boolean;
    retrieved_source_count: number;
    mentioned_doi_count: number;
    verified_dois: string[];
    unverified_dois: string[];
  } | null;
  contradiction_notes?: string[];
  evidence_tiers_present?: Record<string, number>;
  retrieval_mode?: string | null;
}

export interface ScannerLabelParseResponse {
  input_text_length: number;
  candidates: Array<{
    detected_code: string;
    candidate_material_slug: string;
    confidence: string;
    note: string;
  }>;
  ambiguity_warnings: string[];
  requires_human_confirmation: boolean;
  epistemic_limitation: string;
}

export interface ScannerAnalyzeResponse {
  provider_configured: boolean;
  provider_name: string;
  available: boolean;
  filename: string;
  content_type: string;
  file_size_bytes: number;
  image_dimensions: {
    width: number;
    height: number;
    format: string;
  } | null;
  identification_result: {
    suspected_material_name?: string;
    suspected_category?: string;
    visual_cues?: string[];
    confidence?: string;
    verification_steps?: string[];
  } | null;
  epistemic_limitation: string;
  manual_search_suggested: boolean;
  suggested_categories: string[];
  message: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  organization: string | null;
  is_active: boolean;
  email_verified?: boolean;
  has_password?: boolean;
  has_google?: boolean;
  auth_provider?: "local" | "google" | "both";
  created_at: string;
}

export interface DashboardSummary {
  saved_materials: Array<{
    id: string;
    material_id: string;
    slug: string;
    name: string;
    category: string;
    safety_classification: SafetyClassification;
    notes: string | null;
    created_at: string;
  }>;
  saved_routes: Array<{
    id: string;
    route_id: string;
    slug: string;
    title: string;
    process_category: ProcessCategory;
    maturity_level: MaturityLevel;
    evidence_basis: EvidenceBasis;
    notes: string | null;
    created_at: string;
  }>;
  recent_views: Array<{
    id: string;
    material_id: string;
    slug: string;
    name: string;
    category: string;
    viewed_at: string;
  }>;
  search_history: Array<{
    id: string;
    query_text: string;
    category_filter: string | null;
    results_count: number;
    created_at: string;
  }>;
}

export interface AdapterStatus {
  adapter_name: string;
  display_name: string;
  status: string;
  license_summary: string;
  rate_limit_policy: string;
  configured: boolean;
  notes: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  version: string;
  database_connected: boolean;
  database_dialect: string;
  materials_count: number;
  routes_count: number;
  llm_configured: boolean;
  llm_provider: string;
  embedding_configured: boolean;
  vision_configured: boolean;
  vision_provider: string;
  pubchem_enabled: boolean;
  demo_login_enabled?: boolean;
  google_auth_enabled?: boolean;
}

export interface RelatedMaterialItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  chemical_formula: string | null;
  cas_number: string | null;
  safety_classification: SafetyClassification;
  evidence_quality: string;
  routes_count: number;
  relationship_reason: string;
}

export interface RelatedMaterialsResponse {
  material_slug: string;
  total: number;
  items: RelatedMaterialItem[];
}

export interface ProvenanceSummary {
  total_sources: number;
  evidence_tier_counts: Record<string, number>;
  materials_count: number;
  routes_count: number;
  routed_materials_count?: number;
  unrouted_materials_count?: number;
  material_property_count?: number;
  verified_quantitative_lci_count: number;
  qualitative_observation_count: number;
  cached: boolean;
}

export interface EngineeringPropertySlot {
  midpoint: number;
  min: number;
  max: number;
  is_range: boolean;
  raw_name: string;
  unit: string | null;
  test_condition: string | null;
  uncertainty: string | null;
  confidence_level: string;
  data_origin: string;
}

export interface EngineeringMetricEntry {
  id: string;
  metric_name: string;
  value_numeric: number | null;
  unit: string | null;
  scope: string;
  geographic_scope: string | null;
  qualitative_assessment: string;
  uncertainty_note: string;
  is_verified_quantitative: boolean;
}

export interface EngineeringMaterialProfile {
  id: string;
  slug: string;
  name: string;
  category: string;
  category_name: string;
  chemical_formula: string | null;
  cas_number: string | null;
  resin_identification_code: string | null;
  safety_classification: SafetyClassification;
  evidence_quality: string;
  composition_completeness: string;
  routes_count: number;
  hazards_count: number;
  recyclability_indicator: string;
  recycling_overview: string;
  uncertainty_notes: string;
  properties: {
    density_g_cm3: EngineeringPropertySlot | null;
    melting_or_softening_c: EngineeringPropertySlot | null;
    glass_transition_c: EngineeringPropertySlot | null;
    chemical_properties: Array<{ name: string; value: string | number | null; unit: string | null; confidence_level: string }>;
    electrical_properties: Array<{ name: string; value: string | number | null; unit: string | null; confidence_level: string }>;
    missing_properties: string[];
  };
  sustainability: {
    quantitative_lci: EngineeringMetricEntry[];
    qualitative_assessments: EngineeringMetricEntry[];
    has_quantitative_lci: boolean;
    lca_completeness: "partial_cradle_to_gate_lci" | "qualitative_only";
  };
}

export interface EngineeringScreenResponse {
  total: number;
  items: EngineeringMaterialProfile[];
  methodology_disclosure: string;
}

export interface EngineeringSubstitutionAlternative {
  material: EngineeringMaterialProfile;
  suitability_rank_points: number;
  property_deltas: {
    density_g_cm3_delta: number | null;
    melting_or_softening_c_delta: number | null;
    glass_transition_c_delta: number | null;
  };
  trade_offs: string[];
  data_completeness_warning: string | null;
}

export interface EngineeringSubstitutionResponse {
  target: EngineeringMaterialProfile;
  priority: string;
  total_candidates: number;
  alternatives: EngineeringSubstitutionAlternative[];
  methodology_disclosure: string;
  assumptions: string[];
}

export interface EngineeringCompareResponse {
  materials: EngineeringMaterialProfile[];
  summary: {
    quantitative_lci_count: number;
    qualitative_assessment_count: number;
    materials_without_quantitative_lci: number;
    all_complete_lca: boolean;
  };
  methodology_disclosure: string;
  assumptions: string[];
}

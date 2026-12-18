import enum
import uuid
from datetime import UTC, datetime


def new_uuid() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(UTC)


class ProcessCategory(str, enum.Enum):
    DISSOLUTION = "dissolution"
    DEGRADATION = "degradation"
    DECOMPOSITION = "decomposition"
    SEPARATION = "separation"
    RECYCLING = "recycling"
    TRANSFORMATION = "transformation"


class SafetyClassification(str, enum.Enum):
    GENERAL_EDUCATIONAL = "general_educational"
    INDUSTRIAL_PROCESS = "industrial_process"
    LABORATORY_PROCESS = "laboratory_process"
    HAZARDOUS_RESTRICTED = "hazardous_restricted"
    UNKNOWN_INSUFFICIENT = "unknown_insufficient"


class MaturityLevel(str, enum.Enum):
    COMMERCIAL = "commercial"
    INDUSTRIAL = "industrial"
    LABORATORY = "laboratory"
    EMERGING = "emerging"
    CONCEPTUAL = "conceptual"


class EvidenceQuality(str, enum.Enum):
    HIGH = "high"
    MODERATE = "moderate"
    LOW = "low"
    PRELIMINARY = "preliminary"
    INSUFFICIENT = "insufficient"


class EvidenceBasis(str, enum.Enum):
    INDUSTRIALLY_PRACTICED = "industrially_practiced"
    EXPERIMENTALLY_DOCUMENTED = "experimentally_documented"
    LITERATURE_REVIEW = "literature_review"
    ILLUSTRATIVE_PATHWAY = "illustrative_pathway"
    INSUFFICIENT_EVIDENCE = "insufficient_evidence"


class CompositionCompleteness(str, enum.Enum):
    WELL_DEFINED = "well_defined"
    PARTIALLY_KNOWN = "partially_known"
    COMPLEX_MIXTURE = "complex_mixture"
    VARIABLE_WASTE_STREAM = "variable_waste_stream"
    UNKNOWN = "unknown"


class DataOrigin(str, enum.Enum):
    CURATED = "curated"
    IMPORTED_PUBCHEM = "imported_pubchem"
    IMPORTED_LCA_COMMONS = "imported_lca_commons"
    IMPORTED_OPEN_LITERATURE = "imported_open_literature"
    HYBRID = "hybrid"

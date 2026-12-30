"""Scientific evidence classification, validation, and deduplication utilities."""

import math
import re
from typing import Any

# Six Phase 6 evidence classifications
EVIDENCE_CLASSIFICATIONS = {
    "peer_reviewed_experimental": "Peer-Reviewed Experimental Evidence",
    "published_computational": "Published Computational Evidence",
    "government_institutional": "Government / Institutional Dataset",
    "technical_documentation": "Technical Documentation",
    "secondary_reference": "Secondary Reference",
    "estimate_hypothesis": "Estimate / Hypothesis",
}

_SOURCE_TYPE_TO_CLASS = {
    "peer_reviewed_journal": "peer_reviewed_experimental",
    "journal_article": "peer_reviewed_experimental",
    "experimental_study": "peer_reviewed_experimental",
    "computational_database": "published_computational",
    "dft_dataset": "published_computational",
    "government_database": "government_institutional",
    "regulatory_agency": "government_institutional",
    "institutional_report": "government_institutional",
    "lci_database": "government_institutional",
    "standards_body": "technical_documentation",
    "technical_datasheet": "technical_documentation",
    "manufacturer_sds": "technical_documentation",
    "textbook": "secondary_reference",
    "review_article": "secondary_reference",
    "reference_handbook": "secondary_reference",
    "illustrative": "estimate_hypothesis",
    "estimate": "estimate_hypothesis",
}


def normalize_doi(raw_doi: str | None) -> str | None:
    """Normalize a DOI string for reliable deduplication."""
    if not raw_doi:
        return None
    cleaned = raw_doi.strip().lower()
    for prefix in ("https://doi.org/", "http://doi.org/", "https://dx.doi.org/", "http://dx.doi.org/", "doi:"):
        if cleaned.startswith(prefix):
            cleaned = cleaned[len(prefix) :].strip()
    return cleaned or None


def normalize_title(raw_title: str | None) -> str:
    if not raw_title:
        return ""
    return re.sub(r"[^a-z0-9]+", " ", raw_title.lower()).strip()


def classify_evidence_tier(source_type: str | None) -> str:
    """Map a source_type into one of the six canonical Phase 6 evidence tiers."""
    if not source_type:
        return "secondary_reference"
    return _SOURCE_TYPE_TO_CLASS.get(source_type.strip().lower(), "secondary_reference")


def deduplicate_literature_records(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Deduplicate scholarly metadata records by normalized DOI, then normalized title."""
    seen_dois: set[str] = set()
    seen_titles: set[str] = set()
    unique: list[dict[str, Any]] = []

    for rec in records:
        doi = normalize_doi(rec.get("doi"))
        title_key = normalize_title(rec.get("title"))

        if doi and doi in seen_dois:
            continue
        if not doi and title_key and title_key in seen_titles:
            continue

        if doi:
            seen_dois.add(doi)
        if title_key:
            seen_titles.add(title_key)

        normalized = dict(rec)
        if doi:
            normalized["doi"] = doi
        unique.append(normalized)

    return unique


def validate_property_record(record: dict[str, Any]) -> tuple[bool, list[str]]:
    """Validate an incoming scientific property record before admission to the database."""
    errors: list[str] = []

    name = str(record.get("property_name") or "").strip()
    if not name:
        errors.append("property_name is required.")

    numeric_keys = ("value_numeric", "value_min", "value_max")
    has_numeric = False
    for key in numeric_keys:
        val = record.get(key)
        if val is None:
            continue
        has_numeric = True
        if not isinstance(val, int | float) or isinstance(val, bool) or not math.isfinite(val):
            errors.append(f"{key} must be a finite number.")

    val_min = record.get("value_min")
    val_max = record.get("value_max")
    if (
        isinstance(val_min, int | float)
        and isinstance(val_max, int | float)
        and math.isfinite(val_min)
        and math.isfinite(val_max)
        and val_min > val_max
    ):
        errors.append("value_min cannot exceed value_max.")

    if has_numeric and not str(record.get("unit") or "").strip():
        errors.append("unit is required when a numeric measurement is provided.")

    if not has_numeric and not str(record.get("value_text") or "").strip():
        errors.append("Either a numeric value/range or value_text is required.")

    return len(errors) == 0, errors

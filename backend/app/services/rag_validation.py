"""Phase C3 — Scientific RAG citation validation, contradiction detection, and evidence ranking."""

import re
from typing import Any

from app.services.provenance_service import classify_evidence_tier, normalize_doi

_DOI_PATTERN = re.compile(r"\b10\.\d{4,9}/[-._;()/:A-Za-z0-9]+\b")


def extract_dois(text: str) -> list[str]:
    """Extract normalized DOIs from generated or retrieved scientific text."""
    found: list[str] = []
    seen: set[str] = set()
    for raw in _DOI_PATTERN.findall(text or ""):
        cleaned = normalize_doi(raw.rstrip(".,;:)"))
        if cleaned and cleaned not in seen:
            seen.add(cleaned)
            found.append(cleaned)
    return found


def validate_citations(answer_text: str, citations: list[dict[str, Any]]) -> dict[str, Any]:
    """Verify every DOI cited in an answer corresponds to a real retrieved source.

    Flags unverified/potentially hallucinated DOIs explicitly so downstream UI and
    safety filters can qualify or withhold unsupported references.
    """
    retrieved_dois: set[str] = set()
    for item in citations:
        src = item.get("source")
        doi = getattr(src, "doi", None) if src is not None else item.get("doi")
        norm = normalize_doi(doi)
        if norm:
            retrieved_dois.add(norm)

    mentioned_dois = extract_dois(answer_text)
    verified = [d for d in mentioned_dois if d in retrieved_dois]
    unverified = [d for d in mentioned_dois if d not in retrieved_dois]

    return {
        "valid": len(unverified) == 0,
        "retrieved_source_count": len(citations),
        "mentioned_doi_count": len(mentioned_dois),
        "verified_dois": verified,
        "unverified_dois": unverified,
    }


def sanitize_unverified_dois(answer_text: str, validation: dict[str, Any]) -> str:
    """Append an explicit qualification note if an LLM answer mentions unverified DOIs."""
    unverified = validation.get("unverified_dois") or []
    if not unverified:
        return answer_text
    flagged = ", ".join(unverified)
    return (
        f"{answer_text}\n\n"
        f"[Citation Verification Warning] The following identifier(s) were NOT present in "
        f"MATTERX's retrieved source set and must be independently verified: {flagged}."
    )


def summarize_evidence_tiers(citations: list[dict[str, Any]]) -> dict[str, int]:
    """Count canonical evidence tiers represented across retrieved citations."""
    counts: dict[str, int] = {}
    for item in citations:
        src = item.get("source")
        src_type = getattr(src, "source_type", None) if src is not None else item.get("source_type")
        tier = classify_evidence_tier(src_type)
        counts[tier] = counts.get(tier, 0) + 1
    return counts


def detect_contradictions(
    matched_materials: list[dict[str, Any]],
    citations: list[dict[str, Any]],
) -> list[str]:
    """Identify honest evidence tensions (mixed tiers, variable composition, safety/maturity spread)."""
    notes: list[str] = []
    tiers = summarize_evidence_tiers(citations)

    if len(tiers) >= 2 and "secondary_reference" in tiers and "peer_reviewed_experimental" in tiers:
        notes.append(
            "Retrieved evidence mixes peer-reviewed experimental studies with secondary reference "
            "summaries; prioritize primary experimental conditions when comparing quantitative values."
        )

    qualities = {m.get("evidence_quality") for m in matched_materials if m.get("evidence_quality")}
    if len(qualities) >= 2 and "high" in qualities and ("low" in qualities or "moderate" in qualities):
        notes.append(
            "Matched materials span differing evidence-quality levels; avoid extrapolating "
            "well-characterized reference data directly onto complex or variable waste streams."
        )

    comp_states = {m.get("composition_completeness") for m in matched_materials if m.get("composition_completeness")}
    if "variable_waste_stream" in comp_states or "complex_mixture" in comp_states:
        notes.append(
            "One or more matched materials represent complex mixtures or variable waste streams; "
            "reported literature ranges may differ substantially from real post-consumer feedstock assays."
        )

    return notes

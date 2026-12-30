# MATTERX — Scientific Data Governance

MATTERX enforces strict provenance, epistemic honesty, and safety rules across all curated material profiles, transformation pathways, and research assistant outputs.

## Evidence Classifications (6 Tiers)

Defined in `backend/app/services/provenance_service.py`:
1. `peer_reviewed_experimental` — Peer-reviewed journal articles and experimental assays.
2. `published_computational` — Published DFT/computational datasets (e.g., Materials Project), tagged `value_basis: "computed_dft"`.
3. `institutional_dataset` — Government/public scientific registries (PubChem, EPA, USDA LCA Commons).
4. `technical_documentation` — ASTM/ISO standards and industry engineering specs.
5. `secondary_reference` — Reviews and encyclopedic syntheses.
6. `estimate_or_hypothesis` — Conceptual indicators never represented as experimentally measured facts.

## Core Rules
- **No fabrication:** Missing properties, DOIs, yields, and LCI metrics are explicitly left blank or labeled unavailable.
- **No silent overwriting:** Conflicting scientific measurements are preserved alongside their distinct sources and conditions.
- **Quantitative vs. qualitative separation:** `EnvironmentalMetric.is_verified_quantitative` distinguishes measured/traced numeric LCI values from qualitative assessments.
- **Contribution gating:** User corrections and source suggestions are never auto-promoted into trusted datasets without provenance verification and review.
- **Safety gating:** Actionable chemical recipes, strong acid ratios, and hazardous DIY processing steps are blocked at both input and output layers (`backend/app/services/safety_service.py`).

# MATTERX — External Data Sources

| Adapter | Status | Free Access | Key Required | License / Terms | Fallback |
|---|---|---|---|---|---|
| **NCBI PubChem** | `available` | Yes (keyless) | No | Public Domain | Curated local dossier |
| **OpenAlex** | `available` | Yes (polite pool) | Optional free key | CC0 1.0 | Crossref fallback |
| **Crossref** | `available` | Yes (polite pool) | No | Open Metadata | Curated citations |
| **Materials Project** | `requires_api_key` | Yes (free account) | `MATERIALS_PROJECT_API_KEY` | CC BY 4.0 | Reports `requires_api_key` cleanly |
| **Semantic Scholar** | `available` (rate-limited) | Yes | Optional free key | Free API Tier (`429` handled) | OpenAlex / Crossref |
| **USDA LCA Commons** | `requires_api_key` | Yes (free account) | `LCA_COMMONS_API_KEY` | Public Domain | Curated LCI / qualitative notes |
| **NIMS PoLyInfo / MatWeb** | `restricted_terms_no_scraping` | Excluded | N/A | Terms restrict scraping | Curated records |

See [FREE_TECHNOLOGY_AUDIT.md](FREE_TECHNOLOGY_AUDIT.md) for the complete zero-cost audit.

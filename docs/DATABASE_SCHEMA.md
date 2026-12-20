# MATTERX Database Schema

## Design Principles

1. **Normalization & Extensibility**: Categories live in `material_categories` so new material classes can be added via data without schema alterations.
2. **Mixture & Unknown Composition Support**: `materials.composition_completeness` (`well_defined`, `partially_known`, `complex_mixture`, `variable_waste_stream`, `unknown`), `contamination_notes`, and `material_compositions.is_known` explicitly capture incomplete knowledge.
3. **Uncertainty Separation**: Measured values (`value_numeric`, `value_min`, `value_max`, `unit`, `test_condition`) are stored separately from `uncertainty` and `confidence_level`.
4. **Multi-Source Attribution**: Polymorphic `evidence_links` connect any entity (`material`, `transformation_route`, etc.) to multiple `sources` with publication dates, access dates, DOIs/URLs, license terms, and `external_system` origin flags (`curated`, `pubchem`, `lca_commons`, `crossref`).

## Entity Inventory (25 Tables — Migrations `0001_initial_schema` & `0002_pgvector_and_auth_sessions`)

| Table | Purpose |
| :--- | :--- |
| `users` | Authenticated user accounts, hashed credentials, roles, `email_verified`, `token_version` |
| `user_sessions` | Stateful rotating refresh token families with reuse-theft family revocation |
| `revoked_tokens` | Short-lived revoked access-token `jti` blocklist for immediate logout invalidation |
| `auth_action_tokens` | Timed single-use hashed tokens for email verification and password reset |
| `material_categories` | Extensible material class registry (11 initial categories) |
| `materials` | Core material profiles, chemical IDs, overviews, safety/evidence tiers |
| `material_aliases` | Abbreviations, trade names, IUPAC names, recycling codes |
| `material_compositions` | Known and unknown components with wt% ranges and uncertainty notes |
| `material_properties` | Physical, thermal, chemical, electrical properties with units & confidence |
| `processes` | Scientific mechanism catalog separated across the 6 process categories |
| `transformation_routes` | Pathway records with maturity, scale suitability, regulatory notes, graph JSON (28 routes across 24 materials) |
| `route_inputs` | Feedstock inputs, purity requirements, contamination tolerance |
| `route_outputs` | Outputs, quality grades, expected applications, non-fabricated yield status |
| `products` | Downstream secondary or chemical products (19 curated products) |
| `route_products` | Mapping of routes to products and substitution potential |
| `hazards` | Material and route hazards with severity and regulatory flags |
| `safety_controls` | Facility engineering, regulatory, and waste controls |
| `environmental_metrics` | Traced quantitative LCI records (`is_verified_quantitative=True` on 6 core materials) plus explicitly separated qualitative observations |
| `sources` | Verified bibliographic, agency, database, and LCA references (23 curated sources) |
| `evidence_links` | Many-to-many source claims linked to materials and routes |
| `knowledge_chunks` | Indexed passages plus `embedding` (`VECTOR(128)` with PostgreSQL HNSW `vector_cosine_ops` index; `JSON` variant fallback on SQLite) |
| `saved_materials` | User-bookmarked materials |
| `saved_routes` | User-bookmarked transformation pathways |
| `search_history` | Logged explorer queries for authenticated users |
| `recent_views` | Recently viewed material history for authenticated users |

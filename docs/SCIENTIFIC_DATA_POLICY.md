# Scientific Data Policy & External Source Governance

## 1. Scientific Integrity Commitments

1. **No Fabricated Numbers**: MATTERX never invents recovery yields, process temperatures, LCA carbon savings, or chemical constants. Where figures depend on feedstock purity, catalyst selection, or regional power grids, MATTERX records bounded ranges or qualitative assessments with explicit `uncertainty_note` fields.
2. **Distinction of Scientific Processes**:
   - **Dissolution**: Solvent-mediated physical solvation preserving polymer covalent chains.
   - **Degradation**: Unintended or environmental reduction in molar mass and properties (UV, oxidation, hydrolysis).
   - **Decomposition**: Bond cleavage into simpler chemical units, gases, oils, char, or biogas (pyrolysis, anaerobic digestion).
   - **Separation**: Physical or selective segregation of mixtures without transforming primary value fractions.
   - **Recycling**: Closed- or open-loop recovery into secondary raw materials.
   - **Transformation**: Chemical/solvolytic/catalytic conversion into distinct chemical feedstocks or monomers.
3. **Illustrative vs. Documented Pathways**: Experimental/industrial pathways (`industrially_practiced`, `experimentally_documented`) are explicitly distinguished from research/illustrative routes (`illustrative_pathway`).
4. **Curated vs. Imported Data**: Every property and source carries `data_origin` / `external_system` attribution.

## 2. External Data Adapter Policy & Licensing Analysis

| Source | API / Access Status | License & Terms | MATTERX Policy |
| :--- | :--- | :--- | :--- |
| **NCBI PubChem** | Official PUG REST API | U.S. Gov Public Domain; attribution required; max ~5 req/sec | Live adapter enabled with `0.25s` rate throttling and timeout fallback |
| **NIMS PoLyInfo** | No open unauthenticated API | MatNavi Terms strictly forbid scraping & mass download; fee-based datasets or CC-BY-4.0 RDF subsets | **Automated scraping disabled**; supports licensed export normalization only |
| **MatWeb** | No public REST/GraphQL API | Compiled datasheets copyrighted; scraping/republication prohibited | **Automated scraping disabled**; supports enterprise-licensed datasheet import only |
| **USDA NAL Federal LCA Commons** | Official REST gateway (`api.nal.usda.gov` / openLCA JSON-LD) | Predominantly U.S. Federal Public Domain; free `api.data.gov` key required | Live adapter enabled when `LCA_COMMONS_API_KEY` is supplied; graceful degradation otherwise |
| **OpenAlex & Crossref** | Open REST APIs | OpenAlex CC0 1.0; Crossref open factual metadata (Polite Pool via `mailto`) | Live optional metadata lookup with graceful offline fallback |

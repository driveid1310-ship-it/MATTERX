# MATTERX System Architecture

## 1. Architectural Overview

MATTERX separates domain data curation, scientific pathway orchestration, safety enforcement, external scientific adapters, and interactive graph visualization across a clean two-tier client-API architecture backed by relational + vector storage.

```text
+-------------------------------------------------------------------+
|                     Next.js 15 App Router UI                      |
|  Discover | Explorer | Detail | React Flow | Compare | RAG | Scan |
+---------------------------------+---------------------------------+
                                  | REST + JSON + JWT Bearer
                                  v
+-------------------------------------------------------------------+
|                        FastAPI Application                        |
|  API v1 Routers -> Domain Services -> Safety Gate & RAG Retriever |
|                    -> Compliant External Adapters                 |
+---------------------------------+---------------------------------+
                                  | SQLAlchemy 2.0 + Alembic
                                  v
+-------------------------------------------------------------------+
|          PostgreSQL 16 + pgvector (SQLite local fallback)         |
|  Normalized Material, Route, Process, Evidence, Safety & User DB  |
+-------------------------------------------------------------------+
```

## 2. Backend Layering

- **`app/core/`**: Pydantic `Settings` environment management, SQLAlchemy engine/session factory (handling both PostgreSQL and SQLite foreign keys), PBKDF2-HMAC-SHA256 + JWT authentication, and structured console logging.
- **`app/models/`**: 22 normalized SQLAlchemy 2.0 ORM tables covering categories, materials, aliases, compositions, properties, processes, transformation routes, route inputs/outputs, products, hazards, safety controls, environmental metrics, sources, evidence links, knowledge chunks, and user workspace records.
- **`app/schemas/`**: Strict Pydantic v2 request/response contracts driving OpenAPI `/docs`.
- **`app/services/`**:
  - `material_service.py`: Search across name, aliases, formula, CAS, and resin codes; filtering and sorting.
  - `transformation_service.py`: Pathway detail assembly, React Flow metadata delivery, and 2–4 route side-by-side comparisons.
  - `safety_service.py`: Operational recipe refusal filter and epistemic unknown-composition banners.
  - `embedding_service.py` & `research_service.py`: Hybrid semantic-vector + keyword RAG retrieval with deterministic non-LLM fallback and optional OpenAI-compatible/Ollama LLM integration.
  - `scanner_service.py`: Pillow-verified image validation and gated vision provider invocation.
  - `adapters/`: Policy-compliant external connectors for PubChem, NIMS PoLyInfo, MatWeb, Federal LCA Commons, and Crossref/OpenAlex.

## 3. Frontend Layering

- **Design System (`src/components/ui/`)**: Dark graphite/midnight surface system with subtle teal/cyan scientific accents, reusable `Button`, `Input`, `Select`, `Textarea`, `Badge`, `Card`, `Tabs`, `Dialog`, `Skeleton`, `EmptyState`, `ErrorState`, and `SafetyBanner`.
- **Interactive Visualization**: `@xyflow/react` renders directed transformation pathway graphs with custom node cards, dashed vs. solid evidence edges, minimap, zoom controls, and an interactive node/edge inspector; `recharts` displays curated composition range charts and ordinal maturity comparisons without fabricated metrics.
- **Provider Independence**: No external LLM or vision keys are required for MVP operation; every AI/scanner feature degrades transparently and honestly.

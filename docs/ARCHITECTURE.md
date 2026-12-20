# MATTERX System Architecture

## 1. Architectural Overview

MATTERX separates domain data curation, scientific pathway orchestration, safety enforcement, external scientific adapters, and interactive graph visualization across a hardened two-tier client-API architecture backed by relational + vector storage.

```text
         +---------------------------------------------------+
         |        TLS Reverse Proxy / Ingress (Prod)         |
         |    HTTPS, Shared Rate Limits, Trusted IP Hops     |
         +-------------------------+-------------------------+
                                   |
          +------------------------+------------------------+
          v                                                 v
+-------------------------------+       +-------------------------------+
|  Next.js 15 App Router UI     |       |     FastAPI Backend API       |
|  Security Headers & CSP       | ----> |  Security Headers, Rate Limit |
|  Discover | Explorer | Graph  | REST  |  JWT Auth | Safety Gate | RAG |
|  Compare | RAG | Scan | Dash  | +JWT  |  Streaming Upload | Adapters  |
+-------------------------------+       +---------------+---------------+
                                                        | SQLAlchemy 2.0 + Alembic
                                                        v
                                        +-------------------------------+
                                        | PostgreSQL 16 + pgvector      |
                                        | (SQLite local dev fallback)   |
                                        +-------------------------------+
```

## 2. Backend Layering

- **`app/core/`**:
  - `config.py`: Pydantic `Settings` enforcing mandatory high-entropy `MATTERX_SECRET_KEY` and disabled-by-default demo credentials in `production`, plus cookie/CSRF, refresh TTL, and optional SMTP settings.
  - `database.py`: SQLAlchemy engine/session factory supporting PostgreSQL (`pgvector` `VECTOR(128)` + HNSW) and local SQLite (`PRAGMA foreign_keys=ON`, `JSON` vector variant fallback).
  - `security.py`: PBKDF2-HMAC-SHA256 password hashing, timing-safe anti-enumeration dummy verification, HS256 access JWT + `jti` support, rotating refresh tokens, and opaque verification/reset token digests.
  - `rate_limit.py`: Sliding-window per-IP rate limiter (`InMemorySlidingWindowLimiter`) with `MATTERX_TRUST_PROXY_HEADERS=false` anti-spoofing default (single-worker per-process; use Redis/ingress limits for multi-worker scaling).
- **`app/models/`**: 25 normalized SQLAlchemy 2.0 ORM tables covering categories, materials, aliases, compositions, properties, processes, transformation routes, route inputs/outputs, products, hazards, safety controls, environmental metrics, sources, evidence links, knowledge chunks (with native `VECTOR(128)` column & HNSW index), user workspace records, and auth sessions/revoked JTIs/action tokens.
- **`app/services/`**:
  - `material_service.py`: Search across name, aliases, formula, CAS, and resin codes; filtering and sorting.
  - `transformation_service.py`: Pathway detail assembly, React Flow metadata delivery, and 2–4 route side-by-side comparisons.
  - `safety_service.py`: Text normalization, multi-dimensional hazardous intent classification, LLM/deterministic output enforcement, and composition-uncertainty banners.
  - `embedding_service.py` & `research_service.py`: Native `pgvector` `<=>` cosine similarity queries on PostgreSQL (`build_pgvector_similarity_query`) with deterministic L2-normalized `128`-dim SQLite fallback, hybrid keyword RAG retrieval, and transparent deterministic/LLM fallback.
  - `email_service.py`: SMTP dispatch helper for verification and password-reset tokens (logs cleanly and reports non-configured status offline without leaking secrets).
  - `scanner_service.py`: Streaming byte-capped upload handling (`413`), Pillow format/MIME matching (`422`), decompression-bomb protection, and gated vision screening.
  - `adapters/`: Policy-compliant external connectors for PubChem, NIMS PoLyInfo, MatWeb, Federal LCA Commons, and Crossref/OpenAlex.

## 3. Frontend Layering & Production Build Notes

- **Design System (`src/components/ui/`)**: Dark graphite/midnight surface system with teal/cyan scientific accents, reusable UI primitives, and explicit loading/empty/error states.
- **Interactive Visualization**: `@xyflow/react` (`key={route.id}` viewport reset on route switch) and `recharts` composition/maturity charts.
- **Auth & Same-Origin Cookie Transport**: Browser requests send `credentials: "include"` and `X-CSRF-Token` over `/api/v1/*` rewritten by `next.config.ts` to `BACKEND_INTERNAL_URL`, eliminating `localStorage` JWT exposure.
- **Security Headers & Build-Time Config**: `next.config.ts` disables `X-Powered-By` and configures CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy`. `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` are evaluated at `next build` time.

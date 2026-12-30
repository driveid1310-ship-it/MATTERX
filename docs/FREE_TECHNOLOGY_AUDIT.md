# MATTERX — Free Technology Audit

MATTERX adheres to a **strictly free / open-source technology policy**. No paid AI APIs, paid vector databases, paid scrapers, or auto-billing services are required to run or deploy the platform.

| Component | Technology | License | Free Status | Limits / Notes | Registration | Payment Required | Fallback |
|---|---|---|---|---|---|---|---|
| **Frontend** | Next.js 15, React 19, TypeScript, Tailwind CSS | MIT | Free (OSS) | Local / Vercel Hobby (`$0`, non-commercial) | Vercel account for hosting | No | Self-host Docker |
| **Graphs / Charts** | `@xyflow/react`, `recharts`, `lucide-react` | MIT | Free (OSS) | Client-side rendering | None | No | Vertical List View on mobile |
| **Backend** | FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, Pillow | MIT / HPND | Free (OSS) | Single-worker free tier | None | No | — |
| **Database (Local)** | SQLite 3 (built into Python) | Public Domain | Free (OSS) | Zero setup local runtime | None | No | JSON vector column variant |
| **Database (Prod)** | Neon Serverless PostgreSQL 18 + `pgvector` | Apache-2.0 / PostgreSQL | Free Tier (`$0`) | 10 branches, 1 GB storage, 6h PITR, 1 manual snapshot | Free Neon account | No | SQLite or Docker Postgres |
| **Auth** | Cookie + CSRF + PBKDF2 + Optional Google GIS (`google-auth[requests]`) | Apache-2.0 / BSD | Free | `openid email profile` scopes only; no client secret needed | Free GCP project (optional) | No | Local email/password auth |
| **Caching** | `TTLCache` (`backend/app/core/cache.py`) | Project OSS | Free | Bounded in-memory per worker | None | No | Direct DB queries |
| **Embeddings / RAG** | `lexical_hash_v1` + hybrid keyword/vector retrieval | Project OSS | Free | Deterministic 128-dim L2 vectors (no GPU/API needed) | None | No | Keyword retrieval |
| **LLM / Vision** | Optional Ollama / OpenAI-compatible env hooks | User-controlled | Default: `none` | Never requires paid API billing | None | No | Deterministic retrieval & honest vision-unavailable state |
| **PubChem** | NCBI PubChem PUG REST API | Public Domain | Free | Rate-limited (keyless) | None | No | Curated local dossier |
| **OpenAlex** | OpenAlex Works API | CC0 1.0 | Free | Polite pool (`mailto`) / optional free key | Optional | No | Crossref fallback |
| **Crossref** | Crossref REST API | Open Metadata | Free | Polite pool (`mailto`) | None | No | Curated citations |
| **Materials Project** | Materials Project REST API | CC BY 4.0 | Free (API key) | Free account key (`MATERIALS_PROJECT_API_KEY`) | Free account | No | Reports `requires_api_key` cleanly |
| **Semantic Scholar** | Academic Graph API | Free API Tier | Free | Strictly rate-limited without key (`429` handled) | Optional free key | No | OpenAlex / Crossref |
| **NIMS PoLyInfo / MatWeb** | Policy-disabled | Restricted | **Excluded from scraping** | Never scraped in violation of terms | N/A | N/A | Curated records |
| **Testing & CI** | Pytest, Ruff, ESLint, TypeScript, Playwright, GitHub Actions | MIT / Apache-2.0 | Free | Public repo / free GitHub Actions minutes | GitHub | No | Local execution |
| **Backend Hosting** | Render Web Service (Free tier) | Free Tier (`$0`) | Free Tier (`$0`) | Sleeps after 15 min idle (~30–50s cold start) | Free Render account | No | Local / Docker Compose |

*Zero paid services or credit-card-required trials are enabled in MATTERX.*

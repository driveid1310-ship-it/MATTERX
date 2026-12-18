# MATTERX REST API Reference (`/api/v1`)

Interactive OpenAPI documentation is automatically served at `/docs` and `/redoc` when the FastAPI backend is running.

## Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Database connectivity, counts, LLM/Vision/PubChem configuration flags |
| `POST` | `/api/v1/auth/register` | Public | Register user and return JWT bearer token |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return JWT bearer token |
| `GET` | `/api/v1/auth/me` | Bearer | Current authenticated user profile |
| `GET` | `/api/v1/categories` | Public | Active material categories with item counts |
| `GET` | `/api/v1/materials` | Public | Paginated, filtered, and sorted materials list |
| `GET` | `/api/v1/materials/search` | Optional Bearer | Search by name, chemical name, formula, CAS, alias, or resin code (logs history if authenticated) |
| `GET` | `/api/v1/materials/{id}` | Public | Full material dossier by UUID or slug |
| `GET` | `/api/v1/materials/{id}/routes` | Public | Transformation routes for a material |
| `GET` | `/api/v1/materials/{id}/pubchem-preview` | Public | Non-destructive live PubChem PUG REST lookup |
| `GET` | `/api/v1/processes` | Public | Process taxonomy filtered optionally by `process_category` |
| `GET` | `/api/v1/routes` | Public | Filterable list of transformation pathways |
| `GET` | `/api/v1/routes/{id}` | Public | Full pathway detail including `graph_metadata` for React Flow |
| `POST` | `/api/v1/routes/compare` | Public | Compare 2–4 routes (`{"route_ids": [...]}`) |
| `POST` | `/api/v1/research/query` | Public | RAG or deterministic source-grounded scientific Q&A |
| `POST` | `/api/v1/scanner/analyze` | Public | Multipart image validation & gated vision analysis |
| `GET` | `/api/v1/sources` | Public | Cited scientific and regulatory sources |
| `GET` | `/api/v1/sources/adapters` | Public | External adapter policy & configuration status |
| `GET` | `/api/v1/sources/adapters/{name}/search` | Public | Query compliant external adapter |
| `GET` | `/api/v1/dashboard` | Bearer | User saved materials, saved routes, recent views, and search history |
| `POST`/`DELETE` | `/api/v1/dashboard/saved-materials/{id}` | Bearer | Save or unsave a material |
| `POST`/`DELETE` | `/api/v1/dashboard/saved-routes/{id}` | Bearer | Save or unsave a transformation route |
| `POST` | `/api/v1/dashboard/recent-views/{id}` | Bearer | Record a viewed material in user history |
| `POST` | `/api/v1/dashboard/search-history` | Bearer | Log a search query |

## Error Format

All HTTP and validation errors return a consistent JSON structure:

```json
{
  "error": {
    "code": "http_404",
    "message": "Material 'unknown-slug' was not found.",
    "details": null
  }
}
```

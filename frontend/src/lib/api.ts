import type {
  AdapterStatus,
  DashboardSummary,
  HealthStatus,
  MaterialCategory,
  MaterialDetail,
  MaterialSummary,
  ResearchResponse,
  RouteCompareResponse,
  ScannerAnalyzeResponse,
  SourceRecord,
  TransformationRouteDetail,
  TransformationRouteSummary,
  UserProfile,
} from "./types";

const API_BASE =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
    : process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const TOKEN_STORAGE_KEY = "matterx_access_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = "api_error") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = false, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);
  if (!(rest.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = getStoredToken();
  if (token && (auth || path.startsWith("/api/v1/materials/search") || path.startsWith("/api/v1/auth"))) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let code = `http_${res.status}`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        message = errJson.error.message;
        code = errJson.error.code || code;
      } else if (errJson?.detail) {
        message = typeof errJson.detail === "string" ? errJson.detail : JSON.stringify(errJson.detail);
      }
    } catch {
      // ignore json parse failure
    }
    throw new ApiError(message, res.status, code);
  }

  return res.json() as Promise<T>;
}

export const matterxApi = {
  health: () => apiFetch<HealthStatus>("/api/v1/health"),

  listCategories: () => apiFetch<MaterialCategory[]>("/api/v1/categories"),

  listMaterials: (params: {
    q?: string;
    category?: string;
    safety_classification?: string;
    featured?: boolean;
    sort_by?: string;
    limit?: number;
    offset?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.category) sp.set("category", params.category);
    if (params.safety_classification) sp.set("safety_classification", params.safety_classification);
    if (params.featured !== undefined) sp.set("featured", String(params.featured));
    if (params.sort_by) sp.set("sort_by", params.sort_by);
    if (params.limit !== undefined) sp.set("limit", String(params.limit));
    if (params.offset !== undefined) sp.set("offset", String(params.offset));
    const endpoint = params.q ? "/api/v1/materials/search" : "/api/v1/materials";
    return apiFetch<{ items: MaterialSummary[]; total: number; limit: number; offset: number }>(
      `${endpoint}?${sp.toString()}`
    );
  },

  getMaterial: (ref: string) => apiFetch<MaterialDetail>(`/api/v1/materials/${encodeURIComponent(ref)}`),

  getMaterialRoutes: (ref: string) =>
    apiFetch<TransformationRouteSummary[]>(`/api/v1/materials/${encodeURIComponent(ref)}/routes`),

  previewPubchem: (ref: string) =>
    apiFetch<{
      material_slug: string;
      query_used: string;
      ok: boolean;
      attribution: string;
      records: Array<{
        cid?: number;
        molecular_formula?: string;
        molecular_weight?: string;
        iupac_name?: string;
        canonical_smiles?: string;
        url?: string;
      }>;
      error?: string | null;
    }>(`/api/v1/materials/${encodeURIComponent(ref)}/pubchem-preview`),

  listRoutes: (params: {
    material?: string;
    process_category?: string;
    maturity_level?: string;
    evidence_basis?: string;
    q?: string;
    limit?: number;
  } = {}) => {
    const sp = new URLSearchParams();
    if (params.material) sp.set("material", params.material);
    if (params.process_category) sp.set("process_category", params.process_category);
    if (params.maturity_level) sp.set("maturity_level", params.maturity_level);
    if (params.evidence_basis) sp.set("evidence_basis", params.evidence_basis);
    if (params.q) sp.set("q", params.q);
    if (params.limit !== undefined) sp.set("limit", String(params.limit));
    return apiFetch<{ items: TransformationRouteSummary[]; total: number; limit: number; offset: number }>(
      `/api/v1/routes?${sp.toString()}`
    );
  },

  getRoute: (ref: string) => apiFetch<TransformationRouteDetail>(`/api/v1/routes/${encodeURIComponent(ref)}`),

  compareRoutes: (routeIds: string[]) =>
    apiFetch<RouteCompareResponse>("/api/v1/routes/compare", {
      method: "POST",
      body: JSON.stringify({ route_ids: routeIds }),
    }),

  researchQuery: (payload: {
    question: string;
    material_slug?: string;
    include_external_literature?: boolean;
  }) =>
    apiFetch<ResearchResponse>("/api/v1/research/query", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  analyzeImage: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<ScannerAnalyzeResponse>("/api/v1/scanner/analyze", {
      method: "POST",
      body: formData,
    });
  },

  listSources: () => apiFetch<SourceRecord[]>("/api/v1/sources"),

  listAdapters: () => apiFetch<AdapterStatus[]>("/api/v1/sources/adapters"),

  login: (email: string, password: string) =>
    apiFetch<{ access_token: string; token_type: string; user: UserProfile }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: { email: string; full_name: string; password: string; organization?: string }) =>
    apiFetch<{ access_token: string; token_type: string; user: UserProfile }>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  me: () => apiFetch<UserProfile>("/api/v1/auth/me", { auth: true }),

  getDashboard: () => apiFetch<DashboardSummary>("/api/v1/dashboard", { auth: true }),

  saveMaterial: (slug: string, notes?: string) =>
    apiFetch<{ saved: boolean }>(`/api/v1/dashboard/saved-materials/${encodeURIComponent(slug)}`, {
      method: "POST",
      auth: true,
      body: JSON.stringify({ notes: notes ?? null }),
    }),

  unsaveMaterial: (slug: string) =>
    apiFetch<{ saved: boolean }>(`/api/v1/dashboard/saved-materials/${encodeURIComponent(slug)}`, {
      method: "DELETE",
      auth: true,
    }),

  saveRoute: (slug: string, notes?: string) =>
    apiFetch<{ saved: boolean }>(`/api/v1/dashboard/saved-routes/${encodeURIComponent(slug)}`, {
      method: "POST",
      auth: true,
      body: JSON.stringify({ notes: notes ?? null }),
    }),

  unsaveRoute: (slug: string) =>
    apiFetch<{ saved: boolean }>(`/api/v1/dashboard/saved-routes/${encodeURIComponent(slug)}`, {
      method: "DELETE",
      auth: true,
    }),

  recordRecentView: (slug: string) =>
    apiFetch<{ recorded: boolean }>(`/api/v1/dashboard/recent-views/${encodeURIComponent(slug)}`, {
      method: "POST",
      auth: true,
    }),
};

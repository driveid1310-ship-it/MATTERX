import type {
  AdapterStatus,
  DashboardSummary,
  EngineeringCompareResponse,
  EngineeringScreenResponse,
  EngineeringSubstitutionResponse,
  HealthStatus,
  MaterialCategory,
  MaterialDetail,
  MaterialSummary,
  ProvenanceSummary,
  RelatedMaterialsResponse,
  ResearchResponse,
  RouteCompareResponse,
  ScannerAnalyzeResponse,
  ScannerLabelParseResponse,
  SourceRecord,
  TransformationRouteDetail,
  TransformationRouteSummary,
  UserProfile,
} from "./types";

const API_BASE =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_USE_DIRECT_API === "true" && process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL
      : ""
    : process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const LEGACY_TOKEN_STORAGE_KEY = "matterx_access_token";
const CSRF_COOKIE_NAME = "matterx_csrf_token";

export function clearLegacyStoredToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage access issues
  }
}

function getCookieValue(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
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

let inFlightRefresh: Promise<boolean> | null = null;

async function attemptCookieRefresh(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = (async () => {
    try {
      const headers = new Headers({ "Content-Type": "application/json" });
      const csrf = getCookieValue(CSRF_COOKIE_NAME);
      if (csrf) headers.set("X-CSRF-Token", csrf);
      const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
        method: "POST",
        headers,
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({}),
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean; _retriedRefresh?: boolean } = {}
): Promise<T> {
  const { auth = false, _retriedRefresh = false, headers: customHeaders, ...rest } = options;
  const method = (rest.method || "GET").toUpperCase();
  const headers = new Headers(customHeaders);
  if (!(rest.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (typeof window !== "undefined" && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = getCookieValue(CSRF_COOKIE_NAME);
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (
    res.status === 401 &&
    typeof window !== "undefined" &&
    !_retriedRefresh &&
    !path.startsWith("/api/v1/auth/login") &&
    !path.startsWith("/api/v1/auth/register") &&
    !path.startsWith("/api/v1/auth/demo") &&
    !path.startsWith("/api/v1/auth/refresh") &&
    (auth || path === "/api/v1/auth/me")
  ) {
    const refreshed = await attemptCookieRefresh();
    if (refreshed) {
      return apiFetch<T>(path, { ...options, _retriedRefresh: true });
    }
  }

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
    composition_completeness?: string;
    has_routes?: boolean;
    featured?: boolean;
    sort_by?: string;
    limit?: number;
    offset?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.category) sp.set("category", params.category);
    if (params.safety_classification) sp.set("safety_classification", params.safety_classification);
    if (params.composition_completeness) sp.set("composition_completeness", params.composition_completeness);
    if (params.has_routes !== undefined) sp.set("has_routes", String(params.has_routes));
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

  getRelatedMaterials: (ref: string, limit = 6) =>
    apiFetch<RelatedMaterialsResponse>(
      `/api/v1/materials/${encodeURIComponent(ref)}/related?limit=${limit}`
    ),

  getProvenanceSummary: () => apiFetch<ProvenanceSummary>("/api/v1/sources/provenance-summary"),

  parseScannerLabel: (labelText: string) =>
    apiFetch<ScannerLabelParseResponse>("/api/v1/scanner/parse-label", {
      method: "POST",
      body: JSON.stringify({ label_text: labelText }),
    }),

  screenEngineeringMaterials: (params: {
    category?: string;
    safety_classification?: string;
    min_evidence_quality?: string;
    has_quantitative_lci?: boolean;
    has_routes?: boolean;
    density_min?: number;
    density_max?: number;
    melting_min?: number;
    melting_max?: number;
    tg_min?: number;
    tg_max?: number;
  } = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v) !== "") sp.set(k, String(v));
    });
    return apiFetch<EngineeringScreenResponse>(`/api/v1/engineering/screen?${sp.toString()}`);
  },

  getMaterialSubstitutions: (ref: string, priority = "balanced", limit = 6) =>
    apiFetch<EngineeringSubstitutionResponse>(
      `/api/v1/engineering/substitute/${encodeURIComponent(ref)}?priority=${encodeURIComponent(priority)}&limit=${limit}`
    ),

  compareEngineeringMaterials: (materialSlugs: string[]) =>
    apiFetch<EngineeringCompareResponse>("/api/v1/engineering/compare", {
      method: "POST",
      body: JSON.stringify({ material_slugs: materialSlugs }),
    }),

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

  demoLogin: () =>
    apiFetch<{ access_token: string; token_type: string; user: UserProfile }>("/api/v1/auth/demo", {
      method: "POST",
    }),

  googleLogin: (credential: string) =>
    apiFetch<{ access_token: string; token_type: string; user: UserProfile }>("/api/v1/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    }),

  linkGoogleAccount: (credential: string, currentPassword: string) =>
    apiFetch<UserProfile>("/api/v1/auth/google/link", {
      method: "POST",
      auth: true,
      body: JSON.stringify({ credential, current_password: currentPassword }),
    }),

  register: (payload: { email: string; full_name: string; password: string; organization?: string }) =>
    apiFetch<{ access_token: string; token_type: string; email_verification_sent?: boolean; user: UserProfile }>(
      "/api/v1/auth/register",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  logout: () =>
    apiFetch<{ message: string }>("/api/v1/auth/logout", {
      method: "POST",
      auth: true,
      body: JSON.stringify({}),
    }),

  logoutAll: () =>
    apiFetch<{ message: string }>("/api/v1/auth/logout-all", {
      method: "POST",
      auth: true,
    }),

  forgotPassword: (email: string) =>
    apiFetch<{ message: string; email_dispatched?: boolean | null }>("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, newPassword: string) =>
    apiFetch<{ message: string }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, new_password: newPassword }),
    }),

  verifyEmail: (token: string) =>
    apiFetch<{ message: string }>("/api/v1/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    }),

  resendVerification: (email: string) =>
    apiFetch<{ message: string; email_dispatched?: boolean | null }>("/api/v1/auth/verify-email/resend", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  me: () => apiFetch<UserProfile>("/api/v1/auth/me", { auth: true }),

  getDashboard: () => apiFetch<DashboardSummary>("/api/v1/dashboard", { auth: true }),

  listCollections: () =>
    apiFetch<
      Array<{
        id: string;
        name: string;
        notes: string | null;
        material_slugs: string[];
        route_slugs: string[];
        created_at: string;
        updated_at: string;
      }>
    >("/api/v1/dashboard/collections", { auth: true }),

  createCollection: (payload: {
    name: string;
    notes?: string;
    material_slugs: string[];
    route_slugs?: string[];
  }) =>
    apiFetch<{
      id: string;
      name: string;
      notes: string | null;
      material_slugs: string[];
      route_slugs: string[];
      created_at: string;
      updated_at: string;
    }>("/api/v1/dashboard/collections", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  deleteCollection: (id: string) =>
    apiFetch<{ deleted: boolean; id: string }>(`/api/v1/dashboard/collections/${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth: true,
    }),

  shareCollection: (id: string, expiresInDays = 30) =>
    apiFetch<{
      id: string;
      is_shared: boolean;
      share_token: string | null;
      share_expires_at: string | null;
    }>(`/api/v1/dashboard/collections/${encodeURIComponent(id)}/share`, {
      method: "POST",
      auth: true,
      body: JSON.stringify({ expires_in_days: expiresInDays }),
    }),

  revokeCollectionShare: (id: string) =>
    apiFetch<{
      id: string;
      is_shared: boolean;
      share_token: string | null;
      share_expires_at: string | null;
    }>(`/api/v1/dashboard/collections/${encodeURIComponent(id)}/share`, {
      method: "DELETE",
      auth: true,
    }),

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

"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  GitCompareArrows,
  Info,
  List,
  Network,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "@/components/layout/AuthProvider";
import {
  TransformationGraph,
  type SelectedGraphItem,
} from "@/components/transformations/TransformationGraph";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  GlossaryTooltip,
  LoadingPanel,
  SafetyBanner,
  Select,
} from "@/components/ui";
import { matterxApi } from "@/lib/api";
import {
  EVIDENCE_BASIS_META,
  MATURITY_LABELS,
  PROCESS_CATEGORY_META,
  SAFETY_CLASS_META,
} from "@/lib/constants";
import type { TransformationRouteDetail, TransformationRouteSummary } from "@/lib/types";

const MATURITY_ORDER: Record<string, number> = {
  commercial: 5,
  industrial: 4,
  emerging: 3,
  laboratory: 2,
  conceptual: 1,
};

export function TransformationsClient() {
  const searchParams = useSearchParams();
  const initialRoute = searchParams.get("route") || "";
  const initialMaterial = searchParams.get("material") || "";
  const initialProcCat = searchParams.get("process_category") || "";
  const { user, openAuthModal } = useAuth();

  const [allFeedstocks, setAllFeedstocks] = React.useState<Array<{ slug: string; name: string }>>([]);
  const [routes, setRoutes] = React.useState<TransformationRouteSummary[]>([]);
  const [selectedSlug, setSelectedSlug] = React.useState(initialRoute);
  const [materialFilter, setMaterialFilter] = React.useState(initialMaterial);
  const [procCatFilter, setProcCatFilter] = React.useState(initialProcCat);
  const selectedSlugRef = React.useRef(initialRoute);
  selectedSlugRef.current = selectedSlug;

  const [routeDetail, setRouteDetail] = React.useState<TransformationRouteDetail | null>(null);
  const [inspected, setInspected] = React.useState<SelectedGraphItem | null>(null);
  const [loadingList, setLoadingList] = React.useState(true);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);
  const [savingRoute, setSavingRoute] = React.useState(false);
  const [routeSaveError, setRouteSaveError] = React.useState<string | null>(null);
  const [sortBy, setSortBy] = React.useState<"title" | "maturity" | "category">("title");
  const [displayMode, setDisplayMode] = React.useState<"graph" | "list">("graph");

  const sortedRoutes = React.useMemo(() => {
    const copy = [...routes];
    if (sortBy === "maturity") {
      copy.sort((a, b) => (MATURITY_ORDER[b.maturity_level] || 0) - (MATURITY_ORDER[a.maturity_level] || 0));
    } else if (sortBy === "category") {
      copy.sort((a, b) => a.process_category.localeCompare(b.process_category) || a.title.localeCompare(b.title));
    } else {
      copy.sort((a, b) => a.title.localeCompare(b.title));
    }
    return copy;
  }, [routes, sortBy]);

  React.useEffect(() => {
    setMaterialFilter(initialMaterial);
    setProcCatFilter(initialProcCat);
    if (initialRoute) {
      setSelectedSlug(initialRoute);
    }
  }, [initialRoute, initialMaterial, initialProcCat]);

  React.useEffect(() => {
    matterxApi
      .listRoutes({ limit: 100 })
      .then((res) => {
        const map = new Map<string, string>();
        for (const r of res.items) {
          if (r.primary_material_slug && r.primary_material_name) {
            map.set(r.primary_material_slug, r.primary_material_name);
          }
        }
        const sorted = Array.from(map.entries())
          .map(([slug, name]) => ({ slug, name }))
          .sort((a, b) => a.name.localeCompare(b.name));
        setAllFeedstocks(sorted);
      })
      .catch(() => {});
  }, []);

  const loadRoutes = React.useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const res = await matterxApi.listRoutes({
        material: materialFilter || undefined,
        process_category: procCatFilter || undefined,
        limit: 50,
      });
      setRoutes(res.items);
      if (res.items.length > 0) {
        const currentSlug = selectedSlugRef.current;
        const match = res.items.find((r) => r.slug === currentSlug) || res.items[0];
        if (match.slug !== currentSlug) {
          setSelectedSlug(match.slug);
        }
      } else {
        setSelectedSlug("");
        setRouteDetail(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transformation routes.");
    } finally {
      setLoadingList(false);
    }
  }, [materialFilter, procCatFilter]);

  React.useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  React.useEffect(() => {
    if (!selectedSlug) return;
    setLoadingDetail(true);
    setInspected(null);
    matterxApi
      .getRoute(selectedSlug)
      .then((d) => setRouteDetail(d))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load route detail."))
      .finally(() => setLoadingDetail(false));
  }, [selectedSlug]);

  React.useEffect(() => {
    if (!user || !routeDetail) {
      setSaved(false);
      return;
    }
    matterxApi
      .getDashboard()
      .then((d) => setSaved(d.saved_routes.some((r) => r.slug === routeDetail.slug)))
      .catch(() => {});
  }, [user, routeDetail]);

  const toggleSaveRoute = async () => {
    if (!routeDetail) return;
    if (!user) {
      openAuthModal();
      return;
    }
    setSavingRoute(true);
    setRouteSaveError(null);
    try {
      if (saved) {
        await matterxApi.unsaveRoute(routeDetail.slug);
        setSaved(false);
      } else {
        await matterxApi.saveRoute(routeDetail.slug);
        setSaved(true);
      }
    } catch (err) {
      setRouteSaveError(err instanceof Error ? err.message : "Failed to update saved route.");
    } finally {
      setSavingRoute(false);
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            02 / Pathway Graphs
          </p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Transformation <span className="font-serif font-normal italic text-ink-secondary">Explorer</span>
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-ink-muted sm:text-sm">
            Inspect interactive pathway graphs distinguishing dissolution, separation, recycling, degradation, decomposition, and chemical transformation.
          </p>
        </div>
        {routeDetail && (
          <div className="flex items-center gap-2">
            <Link href={`/compare?routes=${encodeURIComponent(routeDetail.slug)}`}>
              <Button variant="secondary" size="sm">
                <GitCompareArrows className="h-3.5 w-3.5" /> Compare Route
              </Button>
            </Link>
            <Button variant={saved ? "secondary" : "primary"} size="sm" disabled={savingRoute} onClick={toggleSaveRoute}>
              {savingRoute ? (
                <>Saving...</>
              ) : saved ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5 text-brand-fg" /> Saved Route
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" /> Save Route
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      {/* Filters & Route Selector */}
      <div className="grid gap-3 rounded-[4px] border border-line bg-surface p-4 md:grid-cols-12 sm:p-5">
        <div className="md:col-span-4">
          <label className="mb-1 block text-[11px] font-medium text-ink-muted">
            Select Transformation Pathway
          </label>
          <Select
            aria-label="Select transformation route"
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            disabled={loadingList || sortedRoutes.length === 0}
          >
            {sortedRoutes.map((r) => (
              <option key={r.id} value={r.slug}>
                {r.title} ({r.process_category})
              </option>
            ))}
          </Select>
        </div>

        <div className="md:col-span-3">
          <label className="mb-1 block text-[11px] font-medium text-ink-muted">
            Process Category Filter
          </label>
          <Select
            aria-label="Filter by process category"
            value={procCatFilter}
            onChange={(e) => {
              setProcCatFilter(e.target.value);
              setSelectedSlug("");
            }}
          >
            <option value="">All 6 Process Categories</option>
            <option value="dissolution">Dissolution (chain-preserving)</option>
            <option value="separation">Separation (physical / selective)</option>
            <option value="recycling">Recycling (secondary material)</option>
            <option value="transformation">Transformation (chemical conversion)</option>
            <option value="degradation">Degradation (property/MW loss)</option>
            <option value="decomposition">Decomposition (pyrolysis / digestion)</option>
          </Select>
        </div>

        <div className="md:col-span-3">
          <label className="mb-1 block text-[11px] font-medium text-ink-muted">
            Feedstock Material Filter
          </label>
          <Select
            aria-label="Filter by material"
            value={materialFilter}
            onChange={(e) => {
              setMaterialFilter(e.target.value);
              setSelectedSlug("");
            }}
          >
            <option value="">All Materials</option>
            {allFeedstocks.map((mat) => (
              <option key={mat.slug} value={mat.slug}>
                {mat.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-[11px] font-medium text-ink-muted">
            Sort Pathways
          </label>
          <Select
            aria-label="Sort transformation routes"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "title" | "maturity" | "category")}
          >
            <option value="title">Title (A–Z)</option>
            <option value="maturity">Maturity (High–Low)</option>
            <option value="category">Mechanism</option>
          </Select>
        </div>

        {/* Quick 6-Mechanism Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3 md:col-span-12">
          <span className="mr-1 text-[11px] font-medium text-ink-muted">Mechanisms:</span>
          {(
            [
              "dissolution",
              "separation",
              "recycling",
              "transformation",
              "degradation",
              "decomposition",
            ] as const
          ).map((cat) => {
            const active = procCatFilter === cat;
            const meta = PROCESS_CATEGORY_META[cat];
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setProcCatFilter(active ? "" : cat);
                  setSelectedSlug("");
                }}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-brand bg-brand-soft text-brand-fg"
                    : "border-line bg-subtle/50 text-ink-secondary hover:border-line-strong hover:text-ink"
                }`}
              >
                {meta.label}
              </button>
            );
          })}
          {(procCatFilter || materialFilter) && (
            <button
              type="button"
              onClick={() => {
                setProcCatFilter("");
                setMaterialFilter("");
                setSelectedSlug("");
              }}
              className="ml-auto text-[11px] font-medium text-brand-fg hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadRoutes} />}
      {routeSaveError && <ErrorState title="Workspace Action Failed" message={routeSaveError} />}

      {loadingDetail || (loadingList && !routeDetail) ? (
        <LoadingPanel label="Rendering interactive transformation graph..." />
      ) : !routeDetail ? (
        <EmptyState
          title={
            materialFilter
              ? `No interactive graph pathways seeded yet for '${materialFilter}'`
              : "No transformation routes match these filters"
          }
          description="Narrative degradation, dissolution, and recycling overviews are available in the material dossier, or you can view all 19 documented transformation graphs."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {materialFilter && (
                <Link href={`/materials/${encodeURIComponent(materialFilter)}`}>
                  <Button variant="primary" size="sm">Open Material Dossier</Button>
                </Link>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setMaterialFilter("");
                  setProcCatFilter("");
                }}
              >
                Show All Documented Routes
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Pathway Banner */}
          <Card>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                    PROCESS_CATEGORY_META[routeDetail.process_category]?.colorClass || ""
                  }`}
                >
                  Process: {PROCESS_CATEGORY_META[routeDetail.process_category]?.label}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                    EVIDENCE_BASIS_META[routeDetail.evidence_basis]?.colorClass || ""
                  }`}
                >
                  {EVIDENCE_BASIS_META[routeDetail.evidence_basis]?.label}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                    SAFETY_CLASS_META[routeDetail.safety_classification]?.colorClass || ""
                  }`}
                >
                  {routeDetail.safety_classification === "hazardous_restricted" && (
                    <ShieldAlert className="h-3 w-3" />
                  )}
                  {SAFETY_CLASS_META[routeDetail.safety_classification]?.label}
                </span>
                <Badge>Maturity: {MATURITY_LABELS[routeDetail.maturity_level]}</Badge>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-ink">{routeDetail.title}</h2>
                <Link
                  href={`/materials/${routeDetail.primary_material_slug}`}
                  className="text-xs font-medium text-brand-fg hover:underline"
                >
                  Primary Material: {routeDetail.primary_material_name}
                </Link>
              </div>
              <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">{routeDetail.summary}</p>
              <div className="grid grid-cols-2 gap-2 border-t border-line pt-4 text-[11px] sm:grid-cols-4">
                <div className="rounded-lg border border-line bg-subtle/50 px-3 py-2.5">
                  <div className="text-ink-muted">Scale Suitability</div>
                  <div className="mt-0.5 font-semibold capitalize text-ink">
                    {routeDetail.scale_suitability.replace(/_/g, " ")}
                  </div>
                </div>
                <div className="rounded-lg border border-line bg-subtle/50 px-3 py-2.5">
                  <div className="text-ink-muted">Feedstock Inputs</div>
                  <div className="mt-0.5 font-mono font-semibold text-ink">
                    {routeDetail.inputs.length}
                  </div>
                </div>
                <div className="rounded-lg border border-line bg-subtle/50 px-3 py-2.5">
                  <div className="text-ink-muted">Process Stages</div>
                  <div className="mt-0.5 font-mono font-semibold text-ink">
                    {routeDetail.graph_metadata.nodes.length}
                  </div>
                </div>
                <div className="rounded-lg border border-line bg-subtle/50 px-3 py-2.5">
                  <div className="text-ink-muted">Cited Sources</div>
                  <div className="mt-0.5 font-mono font-semibold text-ink">
                    {routeDetail.evidence.length}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {routeDetail.safety_classification === "hazardous_restricted" && (
            <SafetyBanner
              classification={routeDetail.safety_classification}
              message="Hazardous/Restricted Pathway: Shown strictly at an educational & industrial systems level. Do not attempt outside permitted facilities."
            />
          )}

          {/* Graph + Node/Edge Inspector */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <div className="inline-flex items-center gap-1 rounded-[8px] border border-line bg-surface p-0.5">
                  <button
                    type="button"
                    onClick={() => setDisplayMode("graph")}
                    aria-pressed={displayMode === "graph"}
                    className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      displayMode === "graph"
                        ? "bg-brand-soft text-brand-fg"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <Network className="h-3.5 w-3.5" /> Graph
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisplayMode("list")}
                    aria-pressed={displayMode === "list"}
                    className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      displayMode === "list"
                        ? "bg-brand-soft text-brand-fg"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <List className="h-3.5 w-3.5" /> List
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-sky-500/60 bg-sky-500/20" /> Input
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-brand/70 bg-brand-soft" /> Process
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-warning/60 bg-warning-soft" /> Intermediate
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-emerald-500/60 bg-emerald-500/20" /> Output
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 border-t-2 border-dashed border-warning" />
                    <GlossaryTooltip entryKey="illustrative-pathway" label="Illustrative" />
                  </span>
                </div>
              </div>

              {/* Graph view (desktop default; optional on mobile) */}
              <div className={displayMode === "graph" ? "block" : "hidden"}>
                <TransformationGraph route={routeDetail} onSelectItem={setInspected} />
              </div>

              {/* Vertical Stage-by-Stage List view (readable on mobile & desktop) */}
              {displayMode === "list" && (
                <div className="space-y-2 rounded-[8px] border border-line bg-surface p-4">
                  {(routeDetail.graph_metadata?.nodes || []).map((n, idx, arr) => (
                    <React.Fragment key={n.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setInspected({
                            kind: "node",
                            title: n.label,
                            subtitle: n.subtitle,
                          })
                        }
                        className={`w-full rounded-[8px] border p-3.5 text-left transition-colors hover:border-brand/50 ${
                          inspected?.kind === "node" && inspected?.title === n.label
                            ? "border-brand bg-brand-soft"
                            : "border-line bg-canvas"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                            Stage {idx + 1} · {n.type} · {n.category}
                          </span>
                          <Badge>{n.type}</Badge>
                        </div>
                        <div className="mt-1 font-display text-sm font-semibold text-ink">
                          {n.label}
                        </div>
                        <div className="mt-0.5 text-xs text-ink-secondary">{n.subtitle}</div>
                      </button>
                      {idx < arr.length - 1 && (
                        <div className="flex justify-center py-0.5 text-ink-muted">
                          <ArrowDown className="h-4 w-4 text-brand-fg" />
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Node &amp; Edge Inspector</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                {inspected ? (
                  <div className="rounded-md border border-brand/35 bg-brand-soft p-3.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-brand-fg">
                      Selected {inspected.kind}
                    </div>
                    <div className="mt-1 font-display text-sm font-semibold text-ink">
                      {inspected.title}
                    </div>
                    <p className="mt-1 text-ink-secondary">{inspected.subtitle}</p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 rounded-md border border-line bg-subtle/50 p-3 text-ink-muted">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-fg" />
                    <span>Select a node or edge in the diagram to inspect its stage role.</span>
                  </div>
                )}

                <div className="space-y-2 border-t border-line pt-3">
                  <div className="font-semibold text-ink">Scientific Mechanism</div>
                  <p className="leading-relaxed text-ink-secondary">{routeDetail.mechanism_overview}</p>
                </div>

                <div className="space-y-1.5 border-t border-line pt-3">
                  <div className="font-semibold text-ink">Limitations &amp; Uncertainty</div>
                  <p className="leading-relaxed text-ink-secondary">{routeDetail.limitations}</p>
                  <p className="text-amber-800 dark:text-amber-300/90">{routeDetail.uncertainty_notes}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Inputs, Outputs, Products & Evidence */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Input Requirements &amp; Contamination Tolerance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {routeDetail.inputs.map((inp) => (
                  <div key={inp.id} className="rounded-md border border-line bg-subtle/40 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{inp.input_name}</span>
                      <Badge>{inp.role.replace(/_/g, " ")}</Badge>
                    </div>
                    <p className="mt-1.5 text-ink-secondary">Purity: {inp.purity_requirement}</p>
                    <p className="mt-1 text-ink-muted">Tolerance: {inp.contamination_tolerance}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Outputs &amp; Expected Applications</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {routeDetail.outputs.map((out) => (
                  <div key={out.id} className="rounded-md border border-line bg-subtle/40 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{out.output_name}</span>
                      <Badge variant="emerald">{out.quality_grade}</Badge>
                    </div>
                    <p className="mt-1.5 text-ink-muted">Yield note: {out.yield_status}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {out.expected_applications.map((appName, i) => (
                        <span
                          key={i}
                          className="rounded border border-line bg-surface px-2 py-0.5 text-[11px] text-ink-secondary"
                        >
                          {appName}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
                {routeDetail.route_products.length > 0 && (
                  <div className="border-t border-line pt-3">
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Downstream Product Catalog Links
                    </div>
                    <div className="space-y-2">
                      {routeDetail.route_products.map((rp) => (
                        <div
                          key={rp.id}
                          className="rounded-md border border-line bg-subtle/40 p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-brand-fg">{rp.product.name}</span>
                            <Badge variant="cyan">{rp.substitution_potential.replace(/_/g, " ")}</Badge>
                          </div>
                          <p className="mt-1 text-ink-muted">{rp.product.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* References */}
          <Card>
            <CardHeader>
              <CardTitle>Supporting References &amp; Regulatory Context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-md border border-line bg-subtle/40 p-3">
                  <div className="font-semibold text-ink">Geographic &amp; Regulatory Scope</div>
                  <p className="mt-1 text-ink-muted">{routeDetail.geographic_applicability}</p>
                  <p className="mt-1 text-ink-secondary">{routeDetail.regulatory_notes}</p>
                </div>
                <div className="rounded-md border border-line bg-subtle/40 p-3">
                  <div className="font-semibold text-ink">Energy Considerations</div>
                  <p className="mt-1 text-ink-muted">{routeDetail.energy_considerations}</p>
                </div>
              </div>

              {routeDetail.evidence.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-subtle/40 p-3"
                >
                  <div>
                    <div className="font-medium text-ink">{ev.source.title}</div>
                    <div className="text-ink-muted">
                      {ev.source.authors_or_org} ({ev.source.publication_date}) · {ev.claim_summary}
                    </div>
                  </div>
                  {ev.source.url && (
                    <a
                      href={ev.source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-brand-fg hover:underline"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

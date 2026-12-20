"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  GitCompareArrows,
  Info,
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Transformation Explorer
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Inspect interactive React Flow pathway graphs distinguishing dissolution, separation, recycling, degradation, decomposition, and chemical transformation.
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
                  <BookmarkCheck className="h-3.5 w-3.5 text-teal-400" /> Saved Route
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
      <div className="glass-panel grid gap-3 rounded-xl p-4 md:grid-cols-12">
        <div className="md:col-span-5">
          <label className="mb-1 block text-[11px] font-medium text-slate-400">
            Select Transformation Pathway
          </label>
          <Select
            aria-label="Select transformation route"
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            disabled={loadingList || routes.length === 0}
          >
            {routes.map((r) => (
              <option key={r.id} value={r.slug}>
                {r.title} ({r.process_category})
              </option>
            ))}
          </Select>
        </div>

        <div className="md:col-span-4">
          <label className="mb-1 block text-[11px] font-medium text-slate-400">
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
          <label className="mb-1 block text-[11px] font-medium text-slate-400">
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
                <h2 className="font-display text-xl font-bold text-slate-100">{routeDetail.title}</h2>
                <Link
                  href={`/materials/${routeDetail.primary_material_slug}`}
                  className="text-xs font-medium text-teal-400 hover:underline"
                >
                  Primary Material: {routeDetail.primary_material_name}
                </Link>
              </div>
              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">{routeDetail.summary}</p>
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>Click any node or edge on the React Flow canvas to inspect scientific details.</span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-teal-400" /> Documented / Industrial
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-400" /> Illustrative
                  </span>
                </div>
              </div>
              <TransformationGraph route={routeDetail} onSelectItem={setInspected} />
            </div>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Node &amp; Edge Inspector</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                {inspected ? (
                  <div className="rounded-lg border border-teal-500/35 bg-teal-950/20 p-3.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-400">
                      Selected {inspected.kind}
                    </div>
                    <div className="mt-1 font-display text-sm font-semibold text-slate-100">
                      {inspected.title}
                    </div>
                    <p className="mt-1 text-slate-300">{inspected.subtitle}</p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 rounded-lg border border-slate-800 bg-graphite-950/60 p-3 text-slate-400">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                    <span>Select a node or edge in the diagram to inspect its stage role.</span>
                  </div>
                )}

                <div className="space-y-2 border-t border-slate-800 pt-3">
                  <div className="font-semibold text-slate-200">Scientific Mechanism</div>
                  <p className="leading-relaxed text-slate-400">{routeDetail.mechanism_overview}</p>
                </div>

                <div className="space-y-1.5 border-t border-slate-800 pt-3">
                  <div className="font-semibold text-slate-200">Limitations &amp; Uncertainty</div>
                  <p className="leading-relaxed text-slate-400">{routeDetail.limitations}</p>
                  <p className="text-amber-300/90">{routeDetail.uncertainty_notes}</p>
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
                  <div key={inp.id} className="rounded-lg border border-slate-800 bg-graphite-950/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">{inp.input_name}</span>
                      <Badge>{inp.role.replace(/_/g, " ")}</Badge>
                    </div>
                    <p className="mt-1.5 text-slate-300">Purity: {inp.purity_requirement}</p>
                    <p className="mt-1 text-slate-400">Tolerance: {inp.contamination_tolerance}</p>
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
                  <div key={out.id} className="rounded-lg border border-slate-800 bg-graphite-950/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">{out.output_name}</span>
                      <Badge variant="emerald">{out.quality_grade}</Badge>
                    </div>
                    <p className="mt-1.5 text-slate-400">Yield note: {out.yield_status}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {out.expected_applications.map((appName, i) => (
                        <span
                          key={i}
                          className="rounded border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[11px] text-slate-300"
                        >
                          {appName}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
                {routeDetail.route_products.length > 0 && (
                  <div className="border-t border-slate-800 pt-3">
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Downstream Product Catalog Links
                    </div>
                    <div className="space-y-2">
                      {routeDetail.route_products.map((rp) => (
                        <div
                          key={rp.id}
                          className="rounded-lg border border-slate-800/80 bg-graphite-900/60 p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-teal-300">{rp.product.name}</span>
                            <Badge variant="cyan">{rp.substitution_potential.replace(/_/g, " ")}</Badge>
                          </div>
                          <p className="mt-1 text-slate-400">{rp.product.description}</p>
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
                <div className="rounded-lg border border-slate-800 bg-graphite-950/60 p-3">
                  <div className="font-semibold text-slate-200">Geographic &amp; Regulatory Scope</div>
                  <p className="mt-1 text-slate-400">{routeDetail.geographic_applicability}</p>
                  <p className="mt-1 text-slate-300">{routeDetail.regulatory_notes}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-graphite-950/60 p-3">
                  <div className="font-semibold text-slate-200">Energy Considerations</div>
                  <p className="mt-1 text-slate-400">{routeDetail.energy_considerations}</p>
                </div>
              </div>

              {routeDetail.evidence.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-graphite-950/75 p-3"
                >
                  <div>
                    <div className="font-medium text-slate-100">{ev.source.title}</div>
                    <div className="text-slate-400">
                      {ev.source.authors_or_org} ({ev.source.publication_date}) · {ev.claim_summary}
                    </div>
                  </div>
                  {ev.source.url && (
                    <a
                      href={ev.source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-teal-400 hover:underline"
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

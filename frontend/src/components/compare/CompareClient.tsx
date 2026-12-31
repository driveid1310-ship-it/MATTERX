"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Check, ChevronDown, GitCompareArrows, Link2 } from "lucide-react";
import { matterxApi } from "@/lib/api";
import { formatUnit } from "@/lib/units";
import {
  EVIDENCE_BASIS_META,
  MATURITY_LABELS,
  PROCESS_CATEGORY_META,
  SAFETY_CLASS_META,
} from "@/lib/constants";
import type { MaturityLevel, TransformationRouteDetail, TransformationRouteSummary } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  LoadingPanel,
} from "@/components/ui";

const MATURITY_SCORE: Record<MaturityLevel, number> = {
  conceptual: 1,
  laboratory: 2,
  emerging: 3,
  industrial: 4,
  commercial: 5,
};

export function CompareClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetParam = searchParams.get("routes");
  const [selectorOpen, setSelectorOpen] = React.useState(false);
  const [onlyDiffs, setOnlyDiffs] = React.useState(false);
  const [copiedLink, setCopiedLink] = React.useState(false);

  const [allRoutes, setAllRoutes] = React.useState<TransformationRouteSummary[]>([]);
  const [selectedSlugs, setSelectedSlugs] = React.useState<string[]>([
    "pet-bottle-to-recycled-fibre",
    "pet-chemical-glycolysis-to-bhet",
  ]);
  const [compared, setCompared] = React.useState<TransformationRouteDetail[]>([]);
  const [notes, setNotes] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [comparing, setComparing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    matterxApi
      .listRoutes({ limit: 50 })
      .then((res) => {
        setAllRoutes(res.items);
        if (presetParam) {
          const parsed = presetParam
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          if (parsed.length === 1 && res.items.length > 1) {
            const second = res.items.find((r) => r.slug !== parsed[0])?.slug;
            setSelectedSlugs(second ? [parsed[0], second] : parsed);
          } else if (parsed.length >= 2) {
            setSelectedSlugs(parsed.slice(0, 4));
          }
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load routes."))
      .finally(() => setLoading(false));
  }, [presetParam]);

  const runComparison = React.useCallback(async (slugs: string[]) => {
    if (slugs.length < 2) {
      setCompared([]);
      return;
    }
    setComparing(true);
    setError(null);
    try {
      const res = await matterxApi.compareRoutes(slugs);
      setCompared(res.routes);
      setNotes(res.comparison_notes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compare routes.");
    } finally {
      setComparing(false);
    }
  }, []);

  React.useEffect(() => {
    if (selectedSlugs.length >= 2) {
      runComparison(selectedSlugs);
      const sp = new URLSearchParams();
      sp.set("routes", selectedSlugs.join(","));
      router.replace(`/compare?${sp.toString()}`, { scroll: false });
    }
  }, [selectedSlugs, runComparison, router]);

  const handleCopyShareLink = async () => {
    try {
      const url = `${window.location.origin}/compare?routes=${encodeURIComponent(selectedSlugs.join(","))}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const differsBy = (getter: (r: TransformationRouteDetail) => string) => {
    if (compared.length < 2) return false;
    return new Set(compared.map(getter)).size > 1;
  };
  const procDiffers = differsBy((r) => r.process_category);
  const maturityDiffers = differsBy((r) => r.maturity_level);
  const scaleDiffers = differsBy((r) => r.scale_suitability);
  const safetyDiffers = differsBy((r) => r.safety_classification);
  const evidenceDiffers = differsBy((r) => r.evidence_basis);

  const toggleRoute = (slug: string) => {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) {
        if (prev.length <= 2) return prev;
        return prev.filter((s) => s !== slug);
      }
      if (prev.length >= 4) return prev;
      return [...prev, slug];
    });
  };

  const applyPreset = (slugs: string[]) => {
    setSelectedSlugs(slugs);
  };

  const maturityChartData = compared.map((r) => ({
    name: r.title.length > 26 ? `${r.title.slice(0, 24)}…` : r.title,
    maturityIndex: MATURITY_SCORE[r.maturity_level] || 1,
    maturityLabel: MATURITY_LABELS[r.maturity_level],
  }));

  if (loading) return <LoadingPanel label="Loading comparison matrix..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            03 / Pathway Comparison
          </p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Compare <span className="font-serif font-normal italic text-ink-secondary">Transformation Routes</span>
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-ink-muted sm:text-sm">
            Evaluate 2 to 4 pathways side-by-side across process category, feedstock requirements, maturity, scale suitability, limitations, and evidence quality.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={handleCopyShareLink}>
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-brand-fg" /> Link Copied
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" /> Share Comparison
              </>
            )}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              applyPreset([
                "pet-bottle-to-recycled-fibre",
                "pet-chemical-glycolysis-to-bhet",
                "pet-environmental-degradation-pathway",
              ])
            }
          >
            PET: Recycling vs. Glycolysis vs. Degradation
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              applyPreset([
                "tire-rubber-mechanical-crumb-separation",
                "tire-rubber-anaerobic-pyrolysis",
              ])
            }
          >
            Tires: Crumb Grinding vs. Pyrolysis
          </Button>
        </div>
      </div>

      {/* Route Selection Pills (collapsible on mobile so comparison appears immediately) */}
      <Card>
        <CardHeader className="flex items-center justify-between gap-2">
          <CardTitle>Select 2 to 4 Pathways ({selectedSlugs.length} selected)</CardTitle>
          <button
            type="button"
            onClick={() => setSelectorOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary md:hidden"
            aria-expanded={selectorOpen}
          >
            {selectorOpen ? "Hide list" : "Change pathways"}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${selectorOpen ? "rotate-180" : ""}`} />
          </button>
        </CardHeader>
        <CardContent className={selectorOpen ? "block" : "hidden md:block"}>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {allRoutes.map((r) => {
              const active = selectedSlugs.includes(r.slug);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => toggleRoute(r.slug)}
                  aria-pressed={active}
                  className={`flex min-h-20 items-start justify-between gap-2 rounded-lg border p-3 text-left text-xs transition-[background-color,border-color,box-shadow,transform] hover:-translate-y-0.5 ${
                    active
                      ? "border-brand bg-brand-soft text-ink shadow-sm ring-1 ring-brand/10"
                      : "border-line bg-subtle/40 text-ink-secondary hover:border-brand/40 hover:bg-surface hover:text-ink hover:shadow-panel"
                  }`}
                >
                  <div>
                    <div className="font-medium">{r.title}</div>
                    <div className="mt-0.5 text-[11px] text-ink-muted">
                      {r.process_category} · {r.maturity_level}
                    </div>
                  </div>
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      active ? "border-brand bg-brand text-[var(--accent-primary-contrast)]" : "border-line-strong"
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {error && <ErrorState message={error} onRetry={() => runComparison(selectedSlugs)} />}

      {comparing ? (
        <LoadingPanel label="Computing route comparison..." />
      ) : compared.length >= 2 ? (
        <div className="space-y-6">
          {/* Analytical Comparison Notes */}
          {notes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GitCompareArrows className="h-4 w-4 text-brand-fg" /> Analytical Observations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-xs leading-relaxed text-ink-secondary">
                  {notes.map((n, idx) => {
                    const formatted = n
                      .replace(/\bhazardous_restricted\b/g, "Hazardous / Restricted")
                      .replace(/\bmoderately_hazardous\b/g, "Moderately Hazardous")
                      .replace(/\bstandard_controls\b/g, "Standard Controls")
                      .replace(/\billustrative_pathway\b/g, "Illustrative Pathway");
                    return (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                        <span>{formatted}</span>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Ordinal Maturity Tier Chart (explicitly non-LCA qualitative tier index) */}
          <Card>
            <CardHeader>
              <CardTitle>Technology Maturity Tier Comparison (Ordinal Stage 1–5)</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-3 text-[11px] text-ink-muted">
                1 = Conceptual · 2 = Laboratory · 3 = Emerging / Pilot · 4 = Industrial · 5 = Commercial. Environmental figures are intentionally NOT interpolated as synthetic numbers.
              </p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={maturityChartData} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" horizontal={false} />
                    <XAxis type="number" domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} stroke="var(--text-muted)" fontSize={11} />
                    <YAxis type="category" dataKey="name" width={190} stroke="var(--text-secondary)" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-default)",
                        borderRadius: "6px",
                        fontSize: "12px",
                        color: "var(--text-primary)",
                      }}
                      formatter={(_v, _k, item) => {
                        const label = String(item?.payload?.maturityLabel || "");
                        const seriesName: string = "Maturity Tier";
                        return [label, seriesName];
                      }}
                    />
                    <Bar dataKey="maturityIndex" fill="var(--accent-primary)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Side-by-Side Comparison Matrix */}
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Side-by-Side Comparison Matrix</CardTitle>
              <div className="flex items-center gap-3 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={onlyDiffs}
                    onChange={(e) => setOnlyDiffs(e.target.checked)}
                    className="h-3.5 w-3.5"
                  />
                  Highlight differences only
                </label>
                <span className="font-mono text-[10px] text-ink-muted sm:hidden">Swipe table →</span>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="sticky top-0 z-10">
                  <tr className="border-b border-line bg-surface">
                    <th className="w-48 p-4 font-semibold text-ink-muted">Dimension</th>
                    {compared.map((r) => (
                      <th key={r.id} className="p-4 align-top">
                        <Link
                          href={`/transformations?route=${encodeURIComponent(r.slug)}`}
                          className="font-display text-sm font-semibold text-brand-fg hover:underline"
                        >
                          {r.title}
                        </Link>
                        <div className="mt-1 font-normal text-ink-muted">
                          Feedstock: {r.primary_material_name}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(!onlyDiffs || procDiffers) && (
                  <tr className={procDiffers ? "bg-brand-soft/30" : ""}>
                    <td className="p-4 font-medium text-ink-muted">
                      <span>Process Category</span>
                      {procDiffers && <Badge variant="teal" className="ml-2">Differs</Badge>}
                    </td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            PROCESS_CATEGORY_META[r.process_category]?.colorClass || ""
                          }`}
                        >
                          {PROCESS_CATEGORY_META[r.process_category]?.label}
                        </span>
                      </td>
                    ))}
                  </tr>
                  )}
                  {(!onlyDiffs || maturityDiffers) && (
                  <tr className={maturityDiffers ? "bg-brand-soft/30" : ""}>
                    <td className="p-4 font-medium text-ink-muted">
                      <span>Technology Maturity</span>
                      {maturityDiffers && <Badge variant="teal" className="ml-2">Differs</Badge>}
                    </td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 text-ink">
                        {MATURITY_LABELS[r.maturity_level]}
                      </td>
                    ))}
                  </tr>
                  )}
                  {(!onlyDiffs || scaleDiffers) && (
                  <tr className={scaleDiffers ? "bg-brand-soft/30" : ""}>
                    <td className="p-4 font-medium text-ink-muted">
                      <span>Industrial vs. Lab Suitability</span>
                      {scaleDiffers && <Badge variant="teal" className="ml-2">Differs</Badge>}
                    </td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 capitalize text-ink">
                        {r.scale_suitability.replace(/_/g, " ")}
                      </td>
                    ))}
                  </tr>
                  )}
                  {(!onlyDiffs || safetyDiffers) && (
                  <tr className={safetyDiffers ? "bg-brand-soft/30" : ""}>
                    <td className="p-4 font-medium text-ink-muted">
                      <span>Safety Classification</span>
                      {safetyDiffers && <Badge variant="warning" className="ml-2">Differs</Badge>}
                    </td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            SAFETY_CLASS_META[r.safety_classification]?.colorClass || ""
                          }`}
                        >
                          {SAFETY_CLASS_META[r.safety_classification]?.label}
                        </span>
                      </td>
                    ))}
                  </tr>
                  )}
                  {!onlyDiffs && (
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Input Requirements</td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 align-top text-ink-secondary">
                        {r.inputs.map((i) => (
                          <div key={i.id} className="mb-2 last:mb-0">
                            <div className="font-medium text-ink">{i.input_name}</div>
                            <div className="text-[11px] text-ink-muted">{i.purity_requirement}</div>
                          </div>
                        ))}
                      </td>
                    ))}
                  </tr>
                  )}
                  {!onlyDiffs && (
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Output Products</td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 align-top text-ink-secondary">
                        {r.outputs.map((o) => (
                          <div key={o.id} className="mb-2 last:mb-0">
                            <div className="font-medium text-brand-fg">{o.output_name}</div>
                            <div className="text-[11px] text-ink-muted">{o.quality_grade}</div>
                          </div>
                        ))}
                      </td>
                    ))}
                  </tr>
                  )}
                  {!onlyDiffs && (
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Energy &amp; Environmental Notes</td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 align-top leading-relaxed text-ink-secondary">
                        <p>{r.energy_considerations}</p>
                        {r.environmental_metrics.length === 0 ? (
                          <div className="mt-1.5 text-[11px] text-ink-muted">
                            No single-number LCI benchmark seeded; do not interpolate across routes.
                          </div>
                        ) : (
                          r.environmental_metrics.map((em) => (
                            <div key={em.id} className="mt-2 rounded-[6px] border border-line bg-canvas p-2 text-[11px] text-ink-muted">
                              {em.is_verified_quantitative && em.value_numeric !== null && em.value_numeric !== undefined && (
                                <div className="font-mono font-semibold text-brand-fg">
                                  {em.value_numeric} {formatUnit(em.unit)}
                                </div>
                              )}
                              <div className="text-ink-secondary">{em.qualitative_assessment}</div>
                              <div className="mt-0.5 text-[10px] text-ink-muted">
                                Boundary: {em.scope}
                                {em.geographic_scope ? ` · ${em.geographic_scope}` : ""}
                              </div>
                            </div>
                          ))
                        )}
                      </td>
                    ))}
                  </tr>
                  )}
                  {!onlyDiffs && (
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Limitations</td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 align-top leading-relaxed text-ink-secondary">
                        {r.limitations}
                      </td>
                    ))}
                  </tr>
                  )}
                  {(!onlyDiffs || evidenceDiffers) && (
                  <tr className={evidenceDiffers ? "bg-brand-soft/30" : ""}>
                    <td className="p-4 font-medium text-ink-muted">
                      <span>Evidence Basis &amp; Sources</span>
                      {evidenceDiffers && <Badge variant="teal" className="ml-2">Differs</Badge>}
                    </td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 align-top space-y-1.5">
                        <div>
                          <span
                            className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                              EVIDENCE_BASIS_META[r.evidence_basis]?.colorClass || ""
                            }`}
                          >
                            {EVIDENCE_BASIS_META[r.evidence_basis]?.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge>Quality: {r.evidence_quality}</Badge>
                          <Badge>{r.evidence.length} {r.evidence.length === 1 ? "source" : "sources"}</Badge>
                        </div>
                        {r.evidence[0]?.source?.title && (
                          <p className="text-[11px] text-ink-secondary">
                            Primary ref: {r.evidence[0].source.title}
                          </p>
                        )}
                        <p className="text-[11px] text-amber-800 dark:text-amber-300/90">{r.uncertainty_notes}</p>
                      </td>
                    ))}
                  </tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">System Boundaries, Data Basis &amp; Missing Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-ink-secondary">
              {(() => {
                const quantCount = compared.reduce(
                  (acc, r) => acc + r.environmental_metrics.filter((m) => m.is_verified_quantitative).length,
                  0
                );
                const qualCount = compared.reduce(
                  (acc, r) => acc + r.environmental_metrics.filter((m) => !m.is_verified_quantitative).length,
                  0
                );
                const missingQuantRoutes = compared.filter(
                  (r) => !r.environmental_metrics.some((m) => m.is_verified_quantitative)
                ).length;
                return (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-md border border-line bg-subtle/40 p-3">
                      <div className="font-mono text-lg font-semibold text-brand-fg">{quantCount}</div>
                      <div className="text-[11px] text-ink-muted">Verified quantitative LCI entries</div>
                    </div>
                    <div className="rounded-md border border-line bg-subtle/40 p-3">
                      <div className="font-mono text-lg font-semibold text-ink">{qualCount}</div>
                      <div className="text-[11px] text-ink-muted">Qualitative assessments (non-numeric)</div>
                    </div>
                    <div className="rounded-md border border-line bg-subtle/40 p-3">
                      <div className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400">
                        {missingQuantRoutes} / {compared.length}
                      </div>
                      <div className="text-[11px] text-ink-muted">Routes without numeric LCI data</div>
                    </div>
                  </div>
                );
              })()}
              <p className="leading-relaxed text-ink-muted">
                MATTERX separates verified quantitative lifecycle indicators from qualitative assessments and never interpolates missing carbon footprint, energy, or water values across different feedstock purities or regional grid mixes. Always inspect each metric&apos;s stated system boundary (e.g. cradle-to-gate vs gate-to-gate) before engineering substitution decisions.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

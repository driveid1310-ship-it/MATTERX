"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Check, GitCompareArrows } from "lucide-react";
import { matterxApi } from "@/lib/api";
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
  const searchParams = useSearchParams();
  const presetParam = searchParams.get("routes");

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
    }
  }, [selectedSlugs, runComparison]);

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Compare Transformation Routes
          </h1>
          <p className="mt-1 text-xs text-ink-muted sm:text-sm">
            Evaluate 2 to 4 pathways side-by-side across process category, feedstock requirements, maturity, scale suitability, limitations, and evidence quality.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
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

      {/* Route Selection Pills */}
      <Card>
        <CardHeader>
          <CardTitle>Select 2 to 4 Pathways ({selectedSlugs.length} selected)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {allRoutes.map((r) => {
              const active = selectedSlugs.includes(r.slug);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => toggleRoute(r.slug)}
                  className={`flex items-start justify-between gap-2 rounded-md border p-2.5 text-left text-xs transition ${
                    active
                      ? "border-brand bg-brand-soft text-ink"
                      : "border-line bg-subtle/40 text-ink-secondary hover:border-line-strong hover:text-ink"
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
                      active ? "border-brand bg-brand text-white dark:text-slate-950" : "border-line-strong"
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
                    <Bar dataKey="maturityIndex" fill="#0f766e" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Side-by-Side Comparison Matrix */}
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead>
                  <tr className="border-b border-line bg-subtle/80">
                    <th className="w-44 p-4 font-semibold text-ink-muted">Dimension</th>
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
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Process Category</td>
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
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Technology Maturity</td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 text-ink">
                        {MATURITY_LABELS[r.maturity_level]}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Industrial vs. Lab Suitability</td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 capitalize text-ink">
                        {r.scale_suitability.replace(/_/g, " ")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Safety Classification</td>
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
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Output Products</td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 align-top text-ink-secondary">
                        {r.outputs.map((o) => (
                          <div key={o.id} className="mb-2 last:mb-0">
                            <div className="font-medium text-emerald-700 dark:text-emerald-300">{o.output_name}</div>
                            <div className="text-[11px] text-ink-muted">{o.quality_grade}</div>
                          </div>
                        ))}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Energy &amp; Environmental Notes</td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 align-top leading-relaxed text-ink-secondary">
                        <p>{r.energy_considerations}</p>
                        {r.environmental_metrics.map((em) => (
                          <div key={em.id} className="mt-1.5 text-[11px] text-ink-muted">
                            {em.is_verified_quantitative && em.value_numeric !== null && em.value_numeric !== undefined && (
                              <span className="mr-1.5 font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                                {em.value_numeric} {em.unit ?? ""} ·
                              </span>
                            )}
                            <span>{em.qualitative_assessment}</span>
                          </div>
                        ))}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Limitations</td>
                    {compared.map((r) => (
                      <td key={r.id} className="p-4 align-top leading-relaxed text-ink-secondary">
                        {r.limitations}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-ink-muted">Evidence Basis &amp; Quality</td>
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
                        <Badge>Quality: {r.evidence_quality}</Badge>
                        <p className="text-[11px] text-amber-800 dark:text-amber-300/90">{r.uncertainty_notes}</p>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Download, Filter, Link2, RefreshCw, Scale, ShieldAlert } from "lucide-react";
import { matterxApi } from "@/lib/api";
import { SAFETY_CLASS_META } from "@/lib/constants";
import type {
  EngineeringCompareResponse,
  EngineeringMaterialProfile,
  EngineeringPropertySlot,
  EngineeringSubstitutionResponse,
  MaterialCategory,
} from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  LoadingPanel,
  SafetyBanner,
  Tabs,
} from "@/components/ui";

function formatSlot(slot: EngineeringPropertySlot | null): string {
  if (!slot) return "—";
  const unit = slot.unit ? ` ${slot.unit}` : "";
  if (slot.is_range) {
    return `${slot.min}–${slot.max}${unit}`;
  }
  return `${slot.midpoint}${unit}`;
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function buildCompareMarkdown(cmp: EngineeringCompareResponse): string {
  const header = `| Property | ${cmp.materials.map((m) => m.name).join(" | ")} |`;
  const sep = `|---|${cmp.materials.map(() => "---").join("|")}|`;
  const rows = [
    `| Formula | ${cmp.materials.map((m) => m.chemical_formula || "—").join(" | ")} |`,
    `| CAS | ${cmp.materials.map((m) => m.cas_number || "—").join(" | ")} |`,
    `| Density | ${cmp.materials.map((m) => formatSlot(m.properties.density_g_cm3)).join(" | ")} |`,
    `| Melting / Softening | ${cmp.materials.map((m) => formatSlot(m.properties.melting_or_softening_c)).join(" | ")} |`,
    `| Glass Transition (Tg) | ${cmp.materials.map((m) => formatSlot(m.properties.glass_transition_c)).join(" | ")} |`,
    `| Evidence Quality | ${cmp.materials.map((m) => m.evidence_quality).join(" | ")} |`,
    `| Safety Tier | ${cmp.materials.map((m) => m.safety_classification).join(" | ")} |`,
    `| Transformation Routes | ${cmp.materials.map((m) => m.routes_count).join(" | ")} |`,
    `| Quantitative LCI | ${cmp.materials.map((m) => m.sustainability.quantitative_lci.length).join(" | ")} |`,
  ];
  return [
    "# MATTERX Engineering & Sustainability Comparison",
    "",
    `- Generated: ${new Date().toISOString()}`,
    `- Complete ISO 14040/14044 LCA: **No (partial LCI / qualitative data only)**`,
    "",
    header,
    sep,
    ...rows,
    "",
    "## Methodology Disclosure",
    cmp.methodology_disclosure,
    "",
    "## Assumptions",
    ...cmp.assumptions.map((a) => `- ${a}`),
  ].join("\n");
}

const VALID_TABS = new Set(["screen", "substitute", "compare"]);
const VALID_PRIORITIES = new Set(["balanced", "sustainability", "thermal", "lightweight"]);

function EngineeringWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "screen";
  const initialMaterialsParam = searchParams.get("materials");
  const initialTarget = searchParams.get("target") || "pet";
  const initialPriority = searchParams.get("priority") || "sustainability";

  const [activeTab, setActiveTab] = React.useState(
    VALID_TABS.has(initialTab) ? initialTab : "screen"
  );
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [categories, setCategories] = React.useState<MaterialCategory[]>([]);
  const [allProfiles, setAllProfiles] = React.useState<EngineeringMaterialProfile[]>([]);
  const [screenItems, setScreenItems] = React.useState<EngineeringMaterialProfile[]>([]);
  const [disclosure, setDisclosure] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Screening filters
  const [category, setCategory] = React.useState("");
  const [evidenceMin, setEvidenceMin] = React.useState("");
  const [lciOnly, setLciOnly] = React.useState(false);
  const [routesOnly, setRoutesOnly] = React.useState(false);
  const [densityMin, setDensityMin] = React.useState("");
  const [densityMax, setDensityMax] = React.useState("");
  const [meltingMin, setMeltingMin] = React.useState("");

  // Substitution state
  const [targetSlug, setTargetSlug] = React.useState(initialTarget);
  const [priority, setPriority] = React.useState(
    VALID_PRIORITIES.has(initialPriority) ? initialPriority : "sustainability"
  );
  const [subData, setSubData] = React.useState<EngineeringSubstitutionResponse | null>(null);
  const [subLoading, setSubLoading] = React.useState(false);

  // Compare state
  const [selectedSlugs, setSelectedSlugs] = React.useState<string[]>(() => {
    if (initialMaterialsParam) {
      const parsed = initialMaterialsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const unique = Array.from(new Set(parsed)).slice(0, 4);
      if (unique.length >= 2) return unique;
    }
    return ["pet", "hdpe", "pp"];
  });
  const [compareData, setCompareData] = React.useState<EngineeringCompareResponse | null>(null);
  const [compareLoading, setCompareLoading] = React.useState(false);

  const syncUrl = React.useCallback(
    (tab: string, slugs: string[], target: string, prio: string) => {
      const sp = new URLSearchParams();
      if (tab !== "screen") sp.set("tab", tab);
      if (tab === "compare" && slugs.length >= 2) {
        sp.set("materials", slugs.join(","));
      } else if (tab === "substitute") {
        if (target) sp.set("target", target);
        if (prio) sp.set("priority", prio);
      }
      const qs = sp.toString();
      router.replace(qs ? `/engineering?${qs}` : "/engineering", { scroll: false });
    },
    [router]
  );

  React.useEffect(() => {
    syncUrl(activeTab, selectedSlugs, targetSlug, priority);
  }, [activeTab, selectedSlugs, targetSlug, priority, syncUrl]);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const runScreen = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await matterxApi.screenEngineeringMaterials({
        category: category || undefined,
        min_evidence_quality: evidenceMin || undefined,
        has_quantitative_lci: lciOnly ? true : undefined,
        has_routes: routesOnly ? true : undefined,
        density_min: densityMin ? Number(densityMin) : undefined,
        density_max: densityMax ? Number(densityMax) : undefined,
        melting_min: meltingMin ? Number(meltingMin) : undefined,
      });
      setScreenItems(res.items);
      setDisclosure(res.methodology_disclosure);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to screen materials.");
    } finally {
      setLoading(false);
    }
  }, [category, evidenceMin, lciOnly, routesOnly, densityMin, densityMax, meltingMin]);

  React.useEffect(() => {
    Promise.all([
      matterxApi.listCategories().catch(() => []),
      matterxApi.screenEngineeringMaterials({}).catch(() => null),
    ]).then(([cats, scr]) => {
      setCategories(cats);
      if (scr) {
        setAllProfiles(scr.items);
        setScreenItems(scr.items);
        setDisclosure(scr.methodology_disclosure);
      }
      setLoading(false);
    });
  }, []);

  const loadSubstitutions = React.useCallback(async (slug: string, prio: string) => {
    if (!slug) return;
    setSubLoading(true);
    setError(null);
    try {
      const res = await matterxApi.getMaterialSubstitutions(slug, prio, 6);
      setSubData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load substitutions.");
    } finally {
      setSubLoading(false);
    }
  }, []);

  const loadCompare = React.useCallback(async (slugs: string[]) => {
    if (slugs.length < 2) {
      setCompareData(null);
      return;
    }
    setCompareLoading(true);
    setError(null);
    try {
      const res = await matterxApi.compareEngineeringMaterials(slugs);
      setCompareData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compare materials.");
    } finally {
      setCompareLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (activeTab === "substitute") loadSubstitutions(targetSlug, priority);
  }, [activeTab, targetSlug, priority, loadSubstitutions]);

  React.useEffect(() => {
    if (activeTab === "compare") loadCompare(selectedSlugs);
  }, [activeTab, selectedSlugs, loadCompare]);

  const toggleCompareSlug = (slug: string) => {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 4) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            07 / Decision Support
          </p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Engineering &amp; Sustainability <span className="font-serif font-normal italic text-ink-secondary">Intelligence</span>
          </h1>
          <p className="max-w-3xl text-xs leading-relaxed text-ink-muted sm:text-sm">
            Screen materials by real physical and thermal ranges, evaluate catalog alternatives with explicit trade-offs, and compare partial cradle-to-gate LCI benchmarks with system-boundary disclosures.
          </p>
        </div>
        <Badge variant="cyan">Sourced Properties Only</Badge>
      </div>

      {disclosure && (
        <SafetyBanner classification="general_educational" message={disclosure} />
      )}

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Engineering intelligence sections"
        items={[
          { id: "screen", label: "Property Screening", badge: screenItems.length },
          { id: "substitute", label: "Material Substitution" },
          { id: "compare", label: "Compare & Export", badge: selectedSlugs.length },
        ]}
      />

      {error && <ErrorState message={error} />}

      {/* TAB 1: PROPERTY SCREENING */}
      {activeTab === "screen" && (
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Filter className="h-4 w-4 text-brand-fg" /> Engineering Selection Filters
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Material Class</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    aria-label="Material class"
                    className="h-9 w-full rounded-[8px] border border-line-strong bg-canvas px-2.5 text-xs text-ink"
                  >
                    <option value="">All Classes</option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Min Evidence Quality</label>
                  <select
                    value={evidenceMin}
                    onChange={(e) => setEvidenceMin(e.target.value)}
                    aria-label="Minimum evidence quality"
                    className="h-9 w-full rounded-[8px] border border-line-strong bg-canvas px-2.5 text-xs text-ink"
                  >
                    <option value="">Any</option>
                    <option value="moderate">Moderate+</option>
                    <option value="high">High only</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Density Min / Max (g/cm³)</label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="Min"
                      value={densityMin}
                      onChange={(e) => setDensityMin(e.target.value)}
                    />
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="Max"
                      value={densityMax}
                      onChange={(e) => setDensityMax(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Min Melting / Softening (°C)</label>
                  <Input
                    type="number"
                    placeholder="e.g. 150"
                    value={meltingMin}
                    onChange={(e) => setMeltingMin(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap gap-4 text-xs text-ink-secondary">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={lciOnly}
                      onChange={(e) => setLciOnly(e.target.checked)}
                      className="accent-teal-600"
                    />
                    Quantitative LCI available only
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={routesOnly}
                      onChange={(e) => setRoutesOnly(e.target.checked)}
                      className="accent-teal-600"
                    />
                    Has transformation pathways
                  </label>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setCategory("");
                      setEvidenceMin("");
                      setLciOnly(false);
                      setRoutesOnly(false);
                      setDensityMin("");
                      setDensityMax("");
                      setMeltingMin("");
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Reset
                  </Button>
                  <Button type="button" size="sm" onClick={runScreen}>
                    Apply Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {loading ? (
            <LoadingPanel label="Screening curated materials..." />
          ) : screenItems.length === 0 ? (
            <EmptyState
              title="No materials match these property ranges"
              description="Materials lacking numeric measurements are excluded from range filters rather than interpolated. Broaden your bounds or reset filters."
            />
          ) : (
            <Card>
              <CardContent className="overflow-x-auto p-0">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b border-line bg-subtle/50 text-[11px] uppercase tracking-wider text-ink-muted">
                    <tr>
                      <th className="p-3">Material</th>
                      <th className="p-3">Density</th>
                      <th className="p-3">Tm / Softening</th>
                      <th className="p-3">Tg</th>
                      <th className="p-3">LCI Basis</th>
                      <th className="p-3">Routes</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {screenItems.map((m) => (
                      <tr key={m.id} className="hover:bg-subtle/30">
                        <td className="p-3">
                          <Link href={`/materials/${m.slug}`} className="font-semibold text-ink hover:text-brand-fg">
                            {m.name}
                          </Link>
                          <div className="text-[11px] text-ink-muted">{m.category_name}</div>
                        </td>
                        <td className="p-3 font-mono text-ink-secondary">{formatSlot(m.properties.density_g_cm3)}</td>
                        <td className="p-3 font-mono text-ink-secondary">{formatSlot(m.properties.melting_or_softening_c)}</td>
                        <td className="p-3 font-mono text-ink-secondary">{formatSlot(m.properties.glass_transition_c)}</td>
                        <td className="p-3">
                          <Badge variant={m.sustainability.has_quantitative_lci ? "teal" : "default"}>
                            {m.sustainability.has_quantitative_lci
                              ? `${m.sustainability.quantitative_lci.length} quant LCI`
                              : "Qualitative only"}
                          </Badge>
                        </td>
                        <td className="p-3 font-mono text-ink-secondary">{m.routes_count}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setTargetSlug(m.slug);
                                setActiveTab("substitute");
                              }}
                              className="rounded border border-line bg-surface px-2 py-1 text-[11px] text-ink hover:border-brand/50 hover:text-brand-fg"
                            >
                              Substitute
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCompareSlug(m.slug)}
                              className={`rounded border px-2 py-1 text-[11px] ${
                                selectedSlugs.includes(m.slug)
                                  ? "border-brand bg-brand-soft text-brand-fg"
                                  : "border-line bg-surface text-ink-secondary hover:border-brand/50"
                              }`}
                            >
                              {selectedSlugs.includes(m.slug) ? "Selected" : "+ Compare"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: MATERIAL SUBSTITUTION */}
      {activeTab === "substitute" && (
        <div className="space-y-5">
          <Card>
            <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-ink-muted">Baseline Material</label>
                <select
                  value={targetSlug}
                  onChange={(e) => setTargetSlug(e.target.value)}
                  aria-label="Baseline material"
                  className="h-9 w-full rounded-[8px] border border-line-strong bg-canvas px-2.5 text-xs text-ink"
                >
                  {allProfiles.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.name} ({m.category_name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-ink-muted">Optimization Priority (Transparent Heuristic)</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  aria-label="Optimization priority"
                  className="h-9 w-full rounded-[8px] border border-line-strong bg-canvas px-2.5 text-xs text-ink"
                >
                  <option value="balanced">Balanced</option>
                  <option value="sustainability">Quantitative LCI &amp; Recyclability</option>
                  <option value="thermal">Higher Melting / Softening Range</option>
                  <option value="lightweight">Lower Density</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {subLoading ? (
            <LoadingPanel label="Evaluating real catalog alternatives..." />
          ) : subData ? (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {subData.alternatives.map((alt) => (
                  <Card key={alt.material.id}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/materials/${alt.material.slug}`}
                            className="font-display text-base font-semibold text-ink hover:text-brand-fg"
                          >
                            {alt.material.name}
                          </Link>
                          <div className="text-[11px] text-ink-muted">{alt.material.category_name}</div>
                        </div>
                        <Badge variant="cyan">Rank pts: {alt.suitability_rank_points}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs">
                      <div className="grid grid-cols-3 gap-2 rounded-md border border-line bg-subtle/40 p-2.5 font-mono text-[11px]">
                        <div>
                          <div className="text-ink-muted">Δ Density</div>
                          <div className="text-ink">
                            {alt.property_deltas.density_g_cm3_delta !== null
                              ? `${alt.property_deltas.density_g_cm3_delta > 0 ? "+" : ""}${alt.property_deltas.density_g_cm3_delta} g/cm³`
                              : "—"}
                          </div>
                        </div>
                        <div>
                          <div className="text-ink-muted">Δ Tm</div>
                          <div className="text-ink">
                            {alt.property_deltas.melting_or_softening_c_delta !== null
                              ? `${alt.property_deltas.melting_or_softening_c_delta > 0 ? "+" : ""}${alt.property_deltas.melting_or_softening_c_delta} °C`
                              : "—"}
                          </div>
                        </div>
                        <div>
                          <div className="text-ink-muted">Δ Tg</div>
                          <div className="text-ink">
                            {alt.property_deltas.glass_transition_c_delta !== null
                              ? `${alt.property_deltas.glass_transition_c_delta > 0 ? "+" : ""}${alt.property_deltas.glass_transition_c_delta} °C`
                              : "—"}
                          </div>
                        </div>
                      </div>
                      <ul className="space-y-1 text-ink-secondary">
                        {alt.trade_offs.map((t, i) => (
                          <li key={i}>• {t}</li>
                        ))}
                      </ul>
                      {alt.data_completeness_warning && (
                        <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                          <ShieldAlert className="h-3.5 w-3.5" /> {alt.data_completeness_warning}
                        </div>
                      )}
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSelectedSlugs([subData.target.slug, alt.material.slug]);
                            setActiveTab("compare");
                          }}
                        >
                          <Scale className="h-3.5 w-3.5" /> Compare with {subData.target.name.split(" ")[0]}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <div className="rounded-md border border-line bg-subtle/40 p-3 text-[11px] text-ink-muted">
                <strong className="text-ink">Assumptions:</strong> {subData.assumptions.join(" ")}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* TAB 3: COMPARE & EXPORT */}
      {activeTab === "compare" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {selectedSlugs.map((slug) => (
                <Badge key={slug} variant="teal">
                  {slug}
                </Badge>
              ))}
              {selectedSlugs.length < 2 && (
                <span className="text-xs text-amber-600 dark:text-amber-400">
                  Select at least 2 materials from Property Screening to compare.
                </span>
              )}
            </div>
            {compareData && (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyShareLink}
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied Link
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" /> Share Comparison
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    downloadBlob(
                      `matterx-engineering-compare-${Date.now()}.md`,
                      buildCompareMarkdown(compareData),
                      "text/markdown;charset=utf-8"
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" /> Export MD
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    downloadBlob(
                      `matterx-engineering-compare-${Date.now()}.json`,
                      JSON.stringify(compareData, null, 2),
                      "application/json;charset=utf-8"
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" /> JSON
                </Button>
              </div>
            )}
          </div>

          {compareLoading ? (
            <LoadingPanel label="Loading engineering comparison matrix..." />
          ) : compareData ? (
            <div className="space-y-4">
              <Card>
                <CardContent className="overflow-x-auto p-0">
                  <table className="w-full min-w-[700px] text-left text-xs">
                    <thead className="border-b border-line bg-subtle/50">
                      <tr>
                        <th className="p-3 text-ink-muted">Attribute</th>
                        {compareData.materials.map((m) => (
                          <th key={m.id} className="p-3 font-display text-sm font-semibold text-ink">
                            {m.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      <tr>
                        <td className="p-3 text-ink-muted">Density</td>
                        {compareData.materials.map((m) => (
                          <td key={m.id} className="p-3 font-mono">{formatSlot(m.properties.density_g_cm3)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="p-3 text-ink-muted">Melting / Softening</td>
                        {compareData.materials.map((m) => (
                          <td key={m.id} className="p-3 font-mono">{formatSlot(m.properties.melting_or_softening_c)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="p-3 text-ink-muted">Glass Transition (Tg)</td>
                        {compareData.materials.map((m) => (
                          <td key={m.id} className="p-3 font-mono">{formatSlot(m.properties.glass_transition_c)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="p-3 text-ink-muted">Safety Classification</td>
                        {compareData.materials.map((m) => (
                          <td key={m.id}>
                            <Badge>{SAFETY_CLASS_META[m.safety_classification]?.label || m.safety_classification}</Badge>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="p-3 text-ink-muted">Recyclability Coverage</td>
                        {compareData.materials.map((m) => (
                          <td key={m.id} className="p-3 text-ink-secondary">
                            {m.routes_count} documented route{m.routes_count === 1 ? "" : "s"}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="p-3 align-top text-ink-muted">Verified Quantitative LCI</td>
                        {compareData.materials.map((m) => (
                          <td key={m.id} className="p-3 align-top space-y-2">
                            {m.sustainability.quantitative_lci.length === 0 ? (
                              <span className="text-ink-muted">Unavailable (qualitative only)</span>
                            ) : (
                              m.sustainability.quantitative_lci.map((em) => (
                                <div key={em.id} className="rounded border border-line bg-canvas p-2 text-[11px]">
                                  <div className="font-mono font-semibold text-brand-fg">
                                    {em.value_numeric} {em.unit}
                                  </div>
                                  <div className="text-ink-secondary">{em.metric_name}</div>
                                  <div className="text-[10px] text-ink-muted">
                                    {em.scope}
                                    {em.geographic_scope ? ` · ${em.geographic_scope}` : ""}
                                  </div>
                                </div>
                              ))
                            )}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </CardContent>
              </Card>
              <div className="rounded-md border border-line bg-subtle/40 p-3 text-[11px] text-ink-muted">
                <strong className="text-ink">System Boundary &amp; LCA Status:</strong>{" "}
                {compareData.assumptions.join(" ")} Quantitative entries: {compareData.summary.quantitative_lci_count}, Qualitative observations: {compareData.summary.qualitative_assessment_count}, Materials without numeric LCI: {compareData.summary.materials_without_quantitative_lci}.
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function EngineeringPage() {
  return (
    <React.Suspense fallback={<LoadingPanel label="Loading engineering intelligence workspace..." />}>
      <EngineeringWorkspace />
    </React.Suspense>
  );
}

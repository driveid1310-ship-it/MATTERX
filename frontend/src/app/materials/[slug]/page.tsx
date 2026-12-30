"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  ExternalLink,
  FlaskConical,
  GitBranch,
  MessageSquareText,
  Printer,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "@/components/layout/AuthProvider";
import { MaterialCompositionChart } from "@/components/materials/MaterialCompositionChart";
import { MaterialRelationshipGraph } from "@/components/materials/MaterialRelationshipGraph";
import { MaterialSpecimenVisual } from "@/components/materials/MaterialSpecimenVisual";
import { ScientificMetricCard } from "@/components/materials/ScientificMetricCard";
import { formatPropertyValue } from "@/lib/units";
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
  Tabs,
} from "@/components/ui";
import { matterxApi } from "@/lib/api";
import { EVIDENCE_BASIS_META, PROCESS_CATEGORY_META, SAFETY_CLASS_META } from "@/lib/constants";
import { pushLocalRecentMaterial } from "@/lib/recent";
import type { MaterialDetail, RelatedMaterialItem } from "@/lib/types";

export default function MaterialDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { user, openAuthModal } = useAuth();

  const [material, setMaterial] = React.useState<MaterialDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState("overview");
  const [saved, setSaved] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saveNotice, setSaveNotice] = React.useState<string | null>(null);
  const [copiedField, setCopiedField] = React.useState<"formula" | "cas" | null>(null);
  const [showStickySummary, setShowStickySummary] = React.useState(false);
  const [relatedMaterials, setRelatedMaterials] = React.useState<RelatedMaterialItem[]>([]);
  const heroSentinelRef = React.useRef<HTMLDivElement | null>(null);
  const [pubchemLoading, setPubchemLoading] = React.useState(false);

  const handleCopy = async (field: "formula" | "cas", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  React.useEffect(() => {
    const el = heroSentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickySummary(!entry.isIntersecting && entry.boundingClientRect.top < 64);
      },
      { rootMargin: "-64px 0px 0px 0px", threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [material]);
  const [pubchemData, setPubchemData] = React.useState<{
    ok: boolean;
    attribution?: string;
    records?: Array<{
      cid?: number;
      molecular_formula?: string;
      molecular_weight?: string;
      iupac_name?: string;
      url?: string;
    }>;
    error?: string | null;
  } | null>(null);

  const loadMaterial = React.useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const detail = await matterxApi.getMaterial(slug);
      setMaterial(detail);
      matterxApi
        .getRelatedMaterials(slug, 6)
        .then((res) => setRelatedMaterials(res.items || []))
        .catch(() => setRelatedMaterials([]));
      pushLocalRecentMaterial({
        slug: detail.slug,
        name: detail.name,
        category: detail.category,
        category_name: detail.category_name,
        chemical_formula: detail.chemical_formula,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load material profile.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  React.useEffect(() => {
    loadMaterial();
  }, [loadMaterial]);

  React.useEffect(() => {
    if (!user || !material) {
      setSaved(false);
      return;
    }
    matterxApi.recordRecentView(material.slug).catch(() => {});
    matterxApi
      .getDashboard()
      .then((d) => setSaved(d.saved_materials.some((s) => s.slug === material.slug)))
      .catch(() => {});
  }, [user, material]);

  const toggleSave = async () => {
    if (!material) return;
    if (!user) {
      openAuthModal();
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSaveNotice(null);
    try {
      if (saved) {
        await matterxApi.unsaveMaterial(material.slug);
        setSaved(false);
        setSaveNotice("Removed from saved materials.");
      } else {
        await matterxApi.saveMaterial(material.slug);
        setSaved(true);
        setSaveNotice("Saved to your Researcher Dashboard.");
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not update saved material state.");
    } finally {
      setSaving(false);
    }
  };

  const handlePubchemVerify = async () => {
    if (!material) return;
    setPubchemLoading(true);
    try {
      const res = await matterxApi.previewPubchem(material.slug);
      setPubchemData(res);
    } catch (err) {
      setPubchemData({
        ok: false,
        error: err instanceof Error ? err.message : "PubChem lookup failed",
      });
    } finally {
      setPubchemLoading(false);
    }
  };

  if (loading) return <LoadingPanel label="Loading material scientific dossier..." />;
  if (error || !material) {
    return (
      <div className="space-y-4">
        <Link href="/explorer" className="inline-flex items-center gap-1.5 text-xs text-teal-400 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Material Explorer
        </Link>
        <ErrorState message={error || "Material not found."} onRetry={loadMaterial} />
      </div>
    );
  }

  const safetyMeta =
    SAFETY_CLASS_META[material.safety_classification] || SAFETY_CLASS_META.general_educational;

  const tabs = [
    { id: "overview", label: "Composition & Identity" },
    { id: "properties", label: "Properties", badge: material.properties.length },
    { id: "pathways", label: "Processes & Routes", badge: material.routes.length },
    { id: "safety", label: "Safety & Environment", badge: material.hazards.length },
    { id: "evidence", label: "Evidence & Sources", badge: material.evidence.length },
  ];

  return (
    <div className="space-y-8">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/explorer"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-muted transition-colors hover:text-brand-fg"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Materials Index
          </Link>
          <span className="text-line-strong">/</span>
          <span className="font-mono text-[11px] uppercase tracking-wider text-brand-fg">
            Dossier · {material.slug.toUpperCase()}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/assistant?material=${encodeURIComponent(material.slug)}`}
            className="inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors duration-150 hover:border-brand/50 hover:text-brand-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
          >
            <MessageSquareText className="h-3.5 w-3.5" /> Ask Assistant
          </Link>
          {material.routes.length > 0 ? (
            <Link
              href={`/transformations?material=${encodeURIComponent(material.slug)}`}
              className="inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors duration-150 hover:border-brand/50 hover:text-brand-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
            >
              <GitBranch className="h-3.5 w-3.5" /> Explore Graph
            </Link>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setActiveTab("pathways")}
            >
              <GitBranch className="h-3.5 w-3.5" /> Process Overviews
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => window.print()}
            aria-label="Print or export dossier"
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Print</span>
          </Button>
          <Button
            variant={saved ? "secondary" : "primary"}
            size="sm"
            disabled={saving}
            onClick={toggleSave}
          >
            {saving ? (
              <>Saving...</>
            ) : saved ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5 text-brand-fg" /> Saved
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" /> Save Material
              </>
            )}
          </Button>
        </div>
      </div>

      {saveError && (
        <ErrorState
          title="Workspace Update Failed"
          message={saveError}
          onRetry={() => setSaveError(null)}
        />
      )}
      {saveNotice && (
        <div className="rounded-md border border-teal-300 bg-teal-50 px-4 py-2 text-xs text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/10 dark:text-teal-200">
          {saveNotice}
        </div>
      )}

      {/* Sticky Compact Summary Bar (visible when hero scrolls out of view) */}
      {showStickySummary && (
        <div
          aria-label="Material summary bar"
          className="sticky top-16 z-30 -mx-4 flex items-center justify-between gap-3 border-y border-line bg-surface/95 px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="truncate font-display text-sm font-semibold text-ink">
              {material.name}
            </span>
            {material.chemical_formula && (
              <span className="hidden shrink-0 rounded-[4px] border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-brand-fg sm:inline-block">
                {material.chemical_formula}
              </span>
            )}
            <span
              className={`hidden shrink-0 items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-medium md:inline-flex ${safetyMeta.colorClass}`}
            >
              {safetyMeta.label}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant={saved ? "secondary" : "primary"}
              size="sm"
              disabled={saving}
              onClick={toggleSave}
            >
              {saved ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5 text-brand-fg" /> Saved
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" /> Save
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Hero Summary Dossier */}
      <section className="overflow-hidden rounded-[8px] border border-line bg-surface shadow-panel">
        <MaterialSpecimenVisual
          categorySlug={material.category}
          formula={material.chemical_formula}
          className="h-36 sm:h-44"
        />
        <div className="flex flex-wrap items-start justify-between gap-6 p-5 sm:p-8">
          <div className="max-w-3xl flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">{material.category_name}</Badge>
              {material.resin_identification_code && (
                <Badge variant="cyan">{material.resin_identification_code}</Badge>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${safetyMeta.colorClass}`}
              >
                {material.safety_classification === "hazardous_restricted" && (
                  <ShieldAlert className="h-3 w-3" />
                )}
                {safetyMeta.label}
              </span>
              <Badge>
                Evidence:{" "}
                {material.evidence_quality.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
              </Badge>
              <Badge>
                Composition:{" "}
                {material.composition_completeness
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())}
              </Badge>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-[-0.045em] text-ink sm:text-4xl">
              {material.name}
            </h1>

            {material.aliases.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                <span>Aliases:</span>
                {material.aliases.map((a) => (
                  <span
                    key={a.id}
                    className="rounded border border-line bg-subtle/60 px-2 py-0.5 text-ink-secondary"
                  >
                    {a.alias}
                  </span>
                ))}
              </div>
            )}

            <p className="text-sm leading-relaxed text-ink-secondary">{material.summary}</p>
          </div>

          <div className="w-full rounded-[8px] border border-line bg-canvas p-4 lg:w-80">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Chemical Identity
            </div>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <dt className="shrink-0 text-ink-muted">Chemical Name</dt>
                <dd className="min-w-0 break-words text-ink sm:text-right">
                  {material.chemical_name || "Mixture / Variable"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="shrink-0 text-ink-muted">Formula</dt>
                <dd className="flex min-w-0 items-center gap-1.5 font-mono text-brand-fg">
                  <span className="truncate">{material.chemical_formula || "N/A (Composite/Blend)"}</span>
                  {material.chemical_formula && (
                    <button
                      type="button"
                      onClick={() => handleCopy("formula", material.chemical_formula!)}
                      aria-label="Copy chemical formula"
                      title={copiedField === "formula" ? "Copied!" : "Copy formula"}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-line bg-surface text-ink-muted transition-colors hover:border-brand/50 hover:text-brand-fg"
                    >
                      {copiedField === "formula" ? (
                        <Check className="h-3 w-3 text-brand-fg" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="shrink-0 text-ink-muted">CAS Registry</dt>
                <dd className="flex min-w-0 items-center gap-1.5 font-mono text-ink">
                  <span className="truncate">{material.cas_number || "Not single CAS"}</span>
                  {material.cas_number && (
                    <button
                      type="button"
                      onClick={() => handleCopy("cas", material.cas_number!)}
                      aria-label="Copy CAS registry number"
                      title={copiedField === "cas" ? "Copied!" : "Copy CAS number"}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-line bg-surface text-ink-muted transition-colors hover:border-brand/50 hover:text-brand-fg"
                    >
                      {copiedField === "cas" ? (
                        <Check className="h-3 w-3 text-brand-fg" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="shrink-0 text-ink-muted">PubChem CID</dt>
                <dd className="font-mono text-ink">
                  {material.pubchem_cid ? (
                    <a
                      href={`https://pubchem.ncbi.nlm.nih.gov/compound/${material.pubchem_cid}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-brand-fg hover:underline"
                    >
                      {material.pubchem_cid} <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    "Polymers/Mixtures vary"
                  )}
                </dd>
              </div>
            </dl>
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePubchemVerify}
              disabled={pubchemLoading}
              className="mt-3 w-full"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${pubchemLoading ? "animate-spin" : ""}`} />
              Live PubChem Check
            </Button>
            {pubchemData && (
              <div className="mt-2.5 rounded-md border border-line bg-surface p-2.5 text-[11px]">
                {pubchemData.ok && pubchemData.records && pubchemData.records.length > 0 ? (
                  <div className="space-y-1 text-ink-secondary">
                    <div className="font-medium text-brand-fg">PubChem Match Found</div>
                    <div>CID: {pubchemData.records[0].cid}</div>
                    <div>Formula: {pubchemData.records[0].molecular_formula}</div>
                    <div>MW: {pubchemData.records[0].molecular_weight} g/mol</div>
                  </div>
                ) : (
                  <div className="text-ink-muted">
                    {pubchemData.error || "No direct small-molecule PubChem record returned."}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
      <div ref={heroSentinelRef} aria-hidden="true" className="h-px w-full" />

      {material.safety_classification === "hazardous_restricted" && (
        <SafetyBanner
          classification={material.safety_classification}
          message="This material carries hazardous or restricted handling considerations (toxic off-gassing, heavy metals, corrosivity, or thermal runaway). Processes shown are educational summaries of industrial/permitted pathways — never operational DIY instructions."
        />
      )}

      <Tabs items={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: OVERVIEW & COMPOSITION */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Composition &amp; Known / Unknown Components</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-line text-ink-muted">
                        <th className="pb-2 font-medium">Component</th>
                        <th className="pb-2 font-medium">Role</th>
                        <th className="pb-2 font-medium">Share</th>
                        <th className="pb-2 font-medium">Characterization</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {material.compositions.map((comp) => (
                        <tr key={comp.id}>
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-ink">{comp.component_name}</div>
                            {comp.chemical_formula && (
                              <div className="font-mono text-[11px] text-ink-muted">{comp.chemical_formula}</div>
                            )}
                            {comp.uncertainty_note && (
                              <div className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-300/90">{comp.uncertainty_note}</div>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 capitalize text-ink-secondary">
                            {comp.component_role.replace(/_/g, " ")}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-ink">
                            {comp.percentage_min !== null || comp.percentage_max !== null
                              ? `${comp.percentage_min ?? "?"}–${comp.percentage_max ?? "?"} ${comp.unit}`
                              : "Variable"}
                          </td>
                          <td className="py-2.5">
                            <Badge variant={comp.is_known ? "emerald" : "amber"}>
                              {comp.is_known ? "Characterized" : "Partially Known / Variable"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <MaterialCompositionChart compositions={material.compositions} />
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Common Applications</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-xs text-ink-secondary">
                    {material.applications.map((appName, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                        <span>{appName}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Identification Limitations &amp; Contamination</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs leading-relaxed text-ink-secondary">
                  <div>
                    <div className="font-semibold text-amber-800 dark:text-amber-300">Identification Limits</div>
                    <p className="mt-1 text-ink-muted">{material.identification_limitations}</p>
                  </div>
                  {material.contamination_notes && (
                    <div className="border-t border-line pt-3">
                      <div className="font-semibold text-ink">Typical Stream Contamination</div>
                      <p className="mt-1 text-ink-muted">{material.contamination_notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROPERTIES */}
      {activeTab === "properties" && (
        <Card>
          <CardHeader>
            <CardTitle>Measured &amp; Curated Physicochemical Properties</CardTitle>
          </CardHeader>
          <CardContent>
            {material.properties.length === 0 ? (
              <EmptyState
                title="No fixed property constants recorded"
                description="This heterogeneous stream does not carry universal single-value constants; consult composition uncertainty notes."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-line text-ink-muted">
                      <th className="pb-2 font-medium">Group</th>
                      <th className="pb-2 font-medium">Property</th>
                      <th className="pb-2 font-medium">Value &amp; Unit</th>
                      <th className="pb-2 font-medium">Condition &amp; Uncertainty</th>
                      <th className="pb-2 font-medium">Confidence</th>
                      <th className="pb-2 font-medium">Origin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {material.properties.map((prop) => {
                      const valDisplay = formatPropertyValue(prop);
                      return (
                        <tr key={prop.id}>
                          <td className="py-3 pr-3 capitalize text-brand-fg">{prop.property_group}</td>
                          <td className="py-3 pr-3 font-medium text-ink">{prop.property_name}</td>
                          <td className="py-3 pr-3 font-mono text-ink">{valDisplay}</td>
                          <td className="py-3 pr-3 text-ink-muted">
                            {prop.test_condition && <div>Condition: {prop.test_condition}</div>}
                            {prop.uncertainty && <div>Uncertainty: {prop.uncertainty}</div>}
                            {!prop.test_condition && !prop.uncertainty && "Standard reference range"}
                          </td>
                          <td className="py-3 pr-3">
                            <Badge variant={prop.confidence_level === "high" ? "emerald" : "amber"}>
                              {prop.confidence_level}
                            </Badge>
                          </td>
                          <td className="py-3 font-mono text-[11px] text-ink-muted">
                            {prop.data_origin}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: PROCESSES & TRANSFORMATION PATHWAYS */}
      {activeTab === "pathways" && (
        <div className="space-y-6">
          {/* Practical Scale & Household vs. Industrial Guidance */}
          <div className="rounded-lg border border-line bg-subtle/50 p-4 text-xs">
            <div className="font-display text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              Practical Scale &amp; Household vs. Industrial Guidance
            </div>
            <div className="mt-2 grid gap-3 md:grid-cols-2">
              <div className="rounded-md border border-line bg-surface p-3">
                <div className="font-semibold text-ink">Household &amp; Citizen Scope</div>
                <p className="mt-1 leading-relaxed text-ink-muted">
                  {material.safety_classification === "hazardous_restricted"
                    ? "Do NOT open, heat, burn, or chemically treat at home. Keep intact and route through designated municipal hazardous-waste or certified take-back collection."
                    : "Limited to clean, dry physical sorting and municipal/curbside or drop-off collection (avoiding mixed food/chemical contamination). Never apply solvents or open heat at home."}
                </p>
              </div>
              <div className="rounded-md border border-line bg-surface p-3">
                <div className="font-semibold text-ink">Industrial &amp; Controlled Lab Scope</div>
                <p className="mt-1 leading-relaxed text-ink-muted">
                  Chemical transformation, solvolysis, thermal depolymerization, and smelting require permitted facilities with off-gas scrubbing, thermal controls, and verified feedstock purity.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Breakdown &amp; Degradation</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-ink-secondary">
                {material.breakdown_overview}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Dissolution &amp; Separation</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-ink-secondary">
                {material.dissolution_separation_overview}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Recycling Methods</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-ink-secondary">
                {material.recycling_overview}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Transformation &amp; Output Potential</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-ink-secondary">
                {material.transformation_overview}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Documented &amp; Illustrative Transformation Routes</CardTitle>
            </CardHeader>
            <CardContent>
              {material.routes.length === 0 ? (
                <EmptyState
                  title="No interactive transformation graph seeded for this material yet"
                  description="Scientific breakdown, dissolution, recycling, and transformation overviews are documented above. Browse existing transformation graphs across related materials or ask the Research Assistant."
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <Link href="/transformations">
                        <Button variant="secondary" size="sm">
                          <GitBranch className="h-3.5 w-3.5" /> Browse All Pathway Graphs
                        </Button>
                      </Link>
                      <Link href={`/assistant?material=${encodeURIComponent(material.slug)}`}>
                        <Button variant="primary" size="sm">
                          <MessageSquareText className="h-3.5 w-3.5" /> Ask Research Assistant
                        </Button>
                      </Link>
                    </div>
                  }
                />
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {material.routes.map((rt) => {
                    const pMeta = PROCESS_CATEGORY_META[rt.process_category];
                    const eMeta = EVIDENCE_BASIS_META[rt.evidence_basis];
                    return (
                      <Link
                        key={rt.id}
                        href={`/transformations?route=${encodeURIComponent(rt.slug)}`}
                        className="rounded-md border border-line bg-subtle/40 p-4 transition hover:border-brand"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          {pMeta && (
                            <span className={`rounded border px-2 py-0.5 text-[10px] font-medium ${pMeta.colorClass}`}>
                              {pMeta.label}
                            </span>
                          )}
                          {eMeta && (
                            <span className={`rounded border px-2 py-0.5 text-[10px] font-medium ${eMeta.colorClass}`}>
                              {eMeta.label}
                            </span>
                          )}
                          <Badge>{rt.maturity_level}</Badge>
                        </div>
                        <div className="mt-2 font-display text-sm font-semibold text-ink">
                          {rt.title}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{rt.summary}</p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: SAFETY & ENVIRONMENT */}
      {activeTab === "safety" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Safety Hazards &amp; Regulatory Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {material.hazards.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  No acute special hazard records logged beyond standard industrial dust/thermal hygiene; always verify unknown additives.
                </p>
              ) : (
                material.hazards.map((h) => (
                  <div key={h.id} className="rounded-md border border-rose-300 bg-rose-50 p-3.5 text-xs dark:border-rose-500/30 dark:bg-rose-950/20">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-rose-800 dark:text-rose-200">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" /> {h.title}
                      </span>
                      <Badge variant="rose">Severity: {h.severity}</Badge>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-rose-900 dark:text-slate-300">{h.description}</p>
                    {h.regulatory_flag && (
                      <div className="mt-1.5 font-mono text-[11px] text-rose-700 dark:text-rose-300/90">
                        Regulatory: {h.regulatory_flag}
                      </div>
                    )}
                  </div>
                ))
              )}

              {material.safety_controls.length > 0 && (
                <div className="space-y-2 border-t border-line pt-3">
                  <div className="text-xs font-semibold text-ink">Required Engineering &amp; Regulatory Controls</div>
                  {material.safety_controls.map((c) => (
                    <div key={c.id} className="rounded-md border border-line bg-subtle/40 p-3 text-xs">
                      <div className="font-medium text-brand-fg">{c.title}</div>
                      <p className="mt-1 text-ink-muted">{c.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Environmental Considerations &amp; Uncertainty</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {material.environmental_metrics.length === 0 ? (
                <div className="rounded-md border border-line bg-subtle/40 p-4 text-xs text-ink-muted">
                  No single-number environmental metric is fabricated for this material. Lifecycle outcomes depend on local collection sorting, contamination level, and facility energy source.
                </div>
              ) : (
                material.environmental_metrics.map((em) => (
                  <ScientificMetricCard key={em.id} metric={em} />
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: EVIDENCE & SOURCES */}
      {activeTab === "evidence" && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Evidence Quality &amp; Scientific Uncertainty</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-ink-secondary">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-brand-fg" />
                <span>Overall Evidence Rating: <strong className="uppercase text-ink">{material.evidence_quality}</strong></span>
              </div>
              <p className="text-ink-muted">{material.uncertainty_notes}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Attributed Scientific &amp; Regulatory Sources</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {material.evidence.map((ev) => (
                <div key={ev.id} className="rounded-md border border-line bg-subtle/40 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{ev.source.title}</span>
                    <div className="flex gap-1.5">
                      <Badge variant="cyan">{ev.source.external_system}</Badge>
                      <Badge>Confidence: {ev.confidence}</Badge>
                    </div>
                  </div>
                  <div className="mt-1 text-ink-muted">
                    {ev.source.authors_or_org} · {ev.source.publisher} ({ev.source.publication_date}) · Accessed {ev.source.access_date}
                  </div>
                  <p className="mt-2 text-ink-secondary">Claim: {ev.claim_summary}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-[11px] text-ink-muted">
                    <span>License: {ev.source.license_terms}</span>
                    {ev.source.url && (
                      <a
                        href={ev.source.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-brand-fg hover:underline"
                      >
                        {ev.source.doi ? `DOI: ${ev.source.doi}` : "Reference Link"}{" "}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {relatedMaterials.length > 0 && (
        <section className="space-y-3 border-t border-line pt-6 print:hidden" aria-label="Related materials">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-ink sm:text-lg">
                Related Materials
              </h2>
              <p className="text-xs text-ink-muted">
                Neighbors derived from verified catalog class, safety tier, and transformation coverage.
              </p>
            </div>
            <Link
              href={`/explorer?category=${encodeURIComponent(material.category)}`}
              className="text-xs font-medium text-brand-fg hover:underline"
            >
              Browse {material.category_name} →
            </Link>
          </div>
          <MaterialRelationshipGraph
            centerName={material.name}
            centerSlug={material.slug}
            related={relatedMaterials}
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedMaterials.map((rel) => (
              <Link
                key={rel.id}
                href={`/materials/${rel.slug}`}
                className="group rounded-lg border border-line bg-surface p-3.5 transition-colors hover:border-brand/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-ink group-hover:text-brand-fg">
                    {rel.name}
                  </span>
                  <Badge variant={rel.routes_count > 0 ? "cyan" : "default"}>
                    {rel.routes_count} {rel.routes_count === 1 ? "route" : "routes"}
                  </Badge>
                </div>
                {(rel.chemical_formula || rel.cas_number) && (
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-ink-muted">
                    {rel.chemical_formula && <span>{rel.chemical_formula}</span>}
                    {rel.cas_number && <span>CAS {rel.cas_number}</span>}
                  </div>
                )}
                <p className="mt-2 text-[11px] text-ink-muted">{rel.relationship_reason}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

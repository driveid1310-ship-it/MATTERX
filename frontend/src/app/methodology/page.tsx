"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpenCheck, Database, Layers, ShieldCheck } from "lucide-react";
import { ContributionDraftCard } from "@/components/methodology/ContributionDraftCard";
import { SourceRegistryCard } from "@/components/methodology/SourceRegistryCard";
import { matterxApi } from "@/lib/api";
import type { AdapterStatus, ProvenanceSummary } from "@/lib/types";
import { Badge, Card, CardContent, CardHeader, CardTitle, LoadingPanel, SafetyBanner } from "@/components/ui";

const EVIDENCE_TIERS = [
  {
    key: "peer_reviewed_experimental",
    label: "Tier 1 — Peer-Reviewed Experimental",
    description: "Published experimental studies, laboratory assays, and peer-reviewed journal data with DOI attribution.",
  },
  {
    key: "published_computational",
    label: "Tier 2 — Published Computational",
    description: "DFT and simulated material properties (e.g., Materials Project), explicitly tagged as computed rather than measured.",
  },
  {
    key: "institutional_dataset",
    label: "Tier 3 — Institutional & Government Datasets",
    description: "Public regulatory, chemical registry, and lifecycle datasets (e.g., PubChem, EPA, USDA LCA Commons).",
  },
  {
    key: "technical_documentation",
    label: "Tier 4 — Technical Documentation",
    description: "Standards bodies (ASTM, ISO), industry recycling specifications, and engineering reference sheets.",
  },
  {
    key: "secondary_reference",
    label: "Tier 5 — Secondary References",
    description: "Curated reviews, encyclopedic summaries, and consolidated literature syntheses.",
  },
  {
    key: "estimate_or_hypothesis",
    label: "Tier 6 — Estimates & Hypotheses",
    description: "Conceptual or exploratory indicators; never presented as experimentally verified facts.",
  },
];

export default function MethodologyPage() {
  const [summary, setSummary] = React.useState<ProvenanceSummary | null>(null);
  const [adapters, setAdapters] = React.useState<AdapterStatus[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    Promise.all([
      matterxApi.getProvenanceSummary().catch(() => null),
      matterxApi.listAdapters().catch(() => []),
    ]).then(([sum, adp]) => {
      setSummary(sum);
      setAdapters(adp);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            08 / Governance &amp; Transparency
          </p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Scientific Methodology &amp; <span className="font-serif font-normal italic text-ink-secondary">Provenance</span>
          </h1>
          <p className="max-w-3xl text-xs leading-relaxed text-ink-muted sm:text-sm">
            How MATTERX classifies scientific evidence, separates measured properties from estimates, handles missing data, and enforces non-operational safety boundaries.
          </p>
        </div>
        <Badge variant="cyan">Open &amp; Zero-Cost Stack</Badge>
      </div>

      <SafetyBanner
        classification="general_educational"
        message="MATTERX is an educational and research-discovery platform. It never invents scientific values, DOIs, yields, or LCA results, and does not provide actionable instructions for hazardous chemical or thermal processing."
      />

      {loading ? (
        <LoadingPanel label="Loading live catalog provenance metrics..." />
      ) : summary ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="font-mono text-2xl font-bold text-ink">{summary.materials_count}</div>
              <div className="mt-0.5 text-xs text-ink-muted">
                Curated Material Profiles
                {typeof summary.material_property_count === "number"
                  ? ` · ${summary.material_property_count} properties`
                  : ""}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="font-mono text-2xl font-bold text-ink">{summary.routes_count}</div>
              <div className="mt-0.5 text-xs text-ink-muted">
                Transformation Pathways
                {typeof summary.routed_materials_count === "number"
                  ? ` · ${summary.routed_materials_count}/${summary.materials_count} routed`
                  : ""}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="font-mono text-2xl font-bold text-brand-fg">{summary.total_sources}</div>
              <div className="mt-0.5 text-xs text-ink-muted">Attributed Sources</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="font-mono text-2xl font-bold text-ink">
                {summary.verified_quantitative_lci_count}
                <span className="text-sm font-normal text-ink-muted">
                  {" "}/ {summary.verified_quantitative_lci_count + summary.qualitative_observation_count}
                </span>
              </div>
              <div className="mt-0.5 text-xs text-ink-muted">Verified Quantitative LCI Entries</div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-brand-fg" /> 6-Tier Evidence Classification
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {EVIDENCE_TIERS.map((tier) => {
            const count = summary?.evidence_tier_counts?.[tier.key] ?? 0;
            return (
              <div
                key={tier.key}
                className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-line bg-subtle/40 p-3"
              >
                <div className="max-w-2xl">
                  <div className="font-semibold text-ink">{tier.label}</div>
                  <p className="mt-0.5 text-ink-muted">{tier.description}</p>
                </div>
                <Badge variant={count > 0 ? "teal" : "default"}>
                  {count} {count === 1 ? "source" : "sources"}
                </Badge>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-4 w-4 text-brand-fg" /> External Scientific Data Adapters
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {adapters.map((a) => (
            <div key={a.adapter_name} className="rounded-md border border-line bg-subtle/40 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">{a.display_name}</span>
                <Badge
                  variant={
                    a.status === "available"
                      ? "emerald"
                      : a.status === "requires_api_key"
                        ? "amber"
                        : "rose"
                  }
                >
                  {a.status.replace(/_/g, " ")}
                </Badge>
              </div>
              <p className="mt-1 text-ink-muted">{a.license_summary}</p>
              <p className="mt-1 text-[11px] text-ink-secondary">{a.notes}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4 text-brand-fg" /> Scientific Governance &amp; Contributions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs leading-relaxed text-ink-muted">
            <p>
              User corrections and source suggestions are never auto-promoted into verified records. Every property or pathway update requires primary source attribution, unit verification, and review gating.
            </p>
            <p>
              Conflicting measurements across sources are preserved rather than silently overwritten.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <BookOpenCheck className="h-4 w-4 text-brand-fg" /> Explore the Platform
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 text-xs">
            <Link
              href="/explorer"
              className="rounded-md border border-line bg-subtle/60 px-3 py-2 font-medium text-ink hover:border-brand/50 hover:text-brand-fg"
            >
              Browse Materials
            </Link>
            <Link
              href="/transformations"
              className="rounded-md border border-line bg-subtle/60 px-3 py-2 font-medium text-ink hover:border-brand/50 hover:text-brand-fg"
            >
              Transformation Pathways
            </Link>
            <Link
              href="/assistant"
              className="rounded-md border border-line bg-subtle/60 px-3 py-2 font-medium text-ink hover:border-brand/50 hover:text-brand-fg"
            >
              Research Assistant
            </Link>
          </CardContent>
        </Card>
      </div>

      <SourceRegistryCard />

      <ContributionDraftCard />
    </div>
  );
}

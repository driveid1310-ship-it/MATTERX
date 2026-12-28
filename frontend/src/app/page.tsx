"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Camera,
  Clock,
  FlaskConical,
  GitBranch,
  GitCompareArrows,
  Leaf,
  MessageSquareText,
  Microscope,
  Search,
  ShieldCheck,
} from "lucide-react";
import { matterxApi } from "@/lib/api";
import { PROCESS_CATEGORY_META } from "@/lib/constants";
import { getLocalRecentMaterials, type LocalRecentMaterial } from "@/lib/recent";
import type { MaterialCategory, MaterialSummary, ProcessCategory } from "@/lib/types";
import { CategoryIcon } from "@/components/materials/CategoryIcon";
import { MaterialCard } from "@/components/materials/MaterialCard";
import { MatterxEntryExperience } from "@/components/home/MatterxEntryExperience";
import { Badge, Button, ErrorState, Input, Skeleton } from "@/components/ui";

const PROCESS_TAXONOMY_ROWS: Array<{
  key: ProcessCategory;
  backboneFate: string;
  typicalSetting: string;
}> = [
  {
    key: "dissolution",
    backboneFate: "Polymer chains remain intact in selective solvent",
    typicalSetting: "Controlled industrial / lab solvent recovery",
  },
  {
    key: "separation",
    backboneFate: "Physical/mechanical fractionation without chemical reaction",
    typicalSetting: "MRF sorting, eddy-current, sink-float, magnetic",
  },
  {
    key: "recycling",
    backboneFate: "Re-melting, re-alloying, or cullet remelting",
    typicalSetting: "Commercial & municipal recovery facilities",
  },
  {
    key: "transformation",
    backboneFate: "Controlled solvolytic or catalytic depolymerization to monomers",
    typicalSetting: "Industrial chemical recycling / pilot reactors",
  },
  {
    key: "degradation",
    backboneFate: "Unintended molar-mass loss (UV, moisture, oxidation)",
    typicalSetting: "Environmental weathering / service-life aging",
  },
  {
    key: "decomposition",
    backboneFate: "Thermal/chemical cleavage into smaller molecules, char, or gases",
    typicalSetting: "Anaerobic pyrolysis, biogas, or hazardous thermal breakdown",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = React.useState("");
  const [categories, setCategories] = React.useState<MaterialCategory[]>([]);
  const [featured, setFeatured] = React.useState<MaterialSummary[]>([]);
  const [recentMaterials, setRecentMaterials] = React.useState<LocalRecentMaterial[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadDiscoverData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, mats] = await Promise.all([
        matterxApi.listCategories(),
        matterxApi.listMaterials({ featured: true, limit: 6 }),
      ]);
      setCategories(cats);
      setFeatured(mats.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load MATTERX catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadDiscoverData();
    setRecentMaterials(getLocalRecentMaterials());
  }, [loadDiscoverData]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/explorer?q=${encodeURIComponent(q)}` : "/explorer");
  };

  const totalCatalogCount = categories.reduce((sum, c) => sum + c.material_count, 0);

  return (
    <div className="space-y-16 pb-8">
      {/* 1. Welcome Hero */}
      <MatterxEntryExperience />

      {/* 2. Discover Materials & Search Console */}
      <section
        id="catalog-workbench"
        className="rounded-2xl border border-line bg-surface p-6 shadow-panel sm:p-8 lg:p-10"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">
                <Microscope className="h-3 w-3" /> Discover Materials
              </Badge>
              <Badge variant="cyan">Source-Attributed &amp; Safety-Gated</Badge>
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl lg:leading-[1.15]">
              Understand every material.{" "}
              <span className="text-brand-fg">Discover what it can become.</span>
            </h2>

            <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
              MATTERX maps chemical composition, physicochemical properties, hazards, and verified
              transformation pathways across polymers, metals, glass, elastomers, composites,
              textiles, organics, and e-waste — distinguishing scientific mechanisms rather than
              flattening them.
            </p>

            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2.5 pt-1 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  aria-label="Search materials by name, formula, or CAS"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search PET, C2H6O2, CAS 9002-86-2, vulcanized rubber, lithium-ion..."
                  className="h-10 pl-9"
                />
              </div>
              <Button type="submit" size="lg" className="shrink-0">
                Search Catalog <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>Quick lookups:</span>
              {["PET", "PVC", "Vulcanized rubber", "Lithium-ion battery", "C2H6O2"].map((term) => (
                <Link
                  key={term}
                  href={`/explorer?q=${encodeURIComponent(term)}`}
                  className="rounded border border-line bg-subtle/70 px-2 py-0.5 font-mono text-[11px] text-ink-secondary hover:border-brand hover:text-brand-fg"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>

          {/* Structured Workbench Directory */}
          <div className="rounded-xl border border-line bg-subtle/50 p-5 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between border-b border-line pb-2.5">
              <span className="font-display text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Platform Workbenches
              </span>
              <span className="font-mono text-[11px] text-ink-muted">
                {totalCatalogCount || 35} profiles · {categories.length || 11} classes
              </span>
            </div>

            <div className="divide-y divide-line">
              <Link
                href="/transformations"
                className="group flex items-center justify-between gap-3 py-3 text-xs hover:text-brand-fg"
              >
                <div className="flex items-center gap-3">
                  <GitBranch className="h-4 w-4 shrink-0 text-brand-fg" />
                  <div>
                    <div className="font-semibold text-ink group-hover:text-brand-fg">
                      Transformation Explorer
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      Interactive pathway graphs &amp; feedstock purity rules
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-brand-fg" />
              </Link>

              <Link
                href="/compare"
                className="group flex items-center justify-between gap-3 py-3 text-xs hover:text-brand-fg"
              >
                <div className="flex items-center gap-3">
                  <GitCompareArrows className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
                  <div>
                    <div className="font-semibold text-ink group-hover:text-brand-fg">
                      Compare Routes
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      Side-by-side maturity, LCI &amp; safety matrix
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-brand-fg" />
              </Link>

              <Link
                href="/assistant"
                className="group flex items-center justify-between gap-3 py-3 text-xs hover:text-brand-fg"
              >
                <div className="flex items-center gap-3">
                  <MessageSquareText className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <div>
                    <div className="font-semibold text-ink group-hover:text-brand-fg">
                      Research Assistant
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      Citation-grounded RAG with safety-gated Q&amp;A
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-brand-fg" />
              </Link>

              <Link
                href="/scanner"
                className="group flex items-center justify-between gap-3 py-3 text-xs hover:text-brand-fg"
              >
                <div className="flex items-center gap-3">
                  <Camera className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <div>
                    <div className="font-semibold text-ink group-hover:text-brand-fg">
                      Material Scanner
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      Validated image screening with epistemic limits
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-brand-fg" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {error && <ErrorState message={error} onRetry={loadDiscoverData} />}

      {/* 3. Featured Material Profiles */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
              Benchmark Profiles
            </p>
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
              Featured Material Profiles
            </h2>
            <p className="text-sm text-ink-muted">
              High-priority polymer, elastomer, metal, glass, composite, organic, and e-waste benchmarks.
            </p>
          </div>
          <Link href="/explorer" className="text-xs font-semibold text-brand-fg hover:underline">
            Explore all profiles →
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-52" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((mat) => (
              <MaterialCard key={mat.id} material={mat} />
            ))}
          </div>
        )}
      </section>

      {/* Recently Explored Materials (when present) */}
      {recentMaterials.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-brand-fg" />
            <h2 className="font-display text-base font-semibold text-ink">
              Recently Explored Materials
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentMaterials.map((item) => (
              <Link
                key={item.slug}
                href={`/materials/${item.slug}`}
                className="rounded-lg border border-line bg-surface p-3.5 transition-colors hover:border-brand"
              >
                <div className="text-[11px] font-medium text-brand-fg">{item.category_name}</div>
                <div className="mt-0.5 font-display text-sm font-semibold text-ink">{item.name}</div>
                {item.chemical_formula && (
                  <div className="mt-1 font-mono text-[11px] text-ink-muted">{item.chemical_formula}</div>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4. Explore Material Categories */}
      <section id="categories" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
              Taxonomy
            </p>
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
              Explore Material Categories
            </h2>
            <p className="text-sm text-ink-muted">
              11-class scientific taxonomy covering pure feedstocks, alloys, mixtures, and complex waste streams.
            </p>
          </div>
          <Link href="/explorer" className="text-xs font-semibold text-brand-fg hover:underline">
            Browse full catalog →
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-20" />
            ))}
          </div>
        ) : (
          <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/explorer?category=${encodeURIComponent(cat.slug)}`}
                className="group flex items-start justify-between gap-3 bg-surface p-5 transition-colors hover:bg-subtle/70"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <CategoryIcon name={cat.icon_name} className="h-4 w-4 shrink-0 text-brand-fg" />
                    <span className="truncate font-display text-sm font-semibold text-ink group-hover:text-brand-fg">
                      {cat.name}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {cat.description}
                  </p>
                </div>
                <span className="shrink-0 rounded border border-line bg-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
                  {cat.material_count}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 5. Understand Material Properties */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-panel sm:p-8 lg:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
              Physicochemical Intelligence
            </p>
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
              Understand Material Properties
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Every MATTERX material dossier structures chemical formulas, CAS identifiers,
              thermal transitions, mechanical behavior, and known degradation modes — connecting
              molecular structure to real-world performance and end-of-life behavior.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/materials/pet"
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white hover:bg-brand-hover"
              >
                Inspect PET Dossier <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/scanner"
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-medium text-ink hover:bg-subtle"
              >
                <Camera className="h-3.5 w-3.5 text-brand-fg" /> Screen with Material Scanner
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-subtle/50 p-5 lg:col-span-6">
            <div className="mb-3 flex items-center justify-between border-b border-line pb-2.5">
              <div>
                <div className="text-[11px] font-medium text-brand-fg">Reference Profile</div>
                <div className="font-display text-sm font-bold text-ink">
                  Polyethylene Terephthalate (PET)
                </div>
              </div>
              <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                (C₁₀H₈O₄)ₙ
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-lg border border-line bg-surface p-3">
                <dt className="text-[11px] text-ink-muted">CAS Registry</dt>
                <dd className="mt-1 font-mono font-semibold text-ink">25038-59-9</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface p-3">
                <dt className="text-[11px] text-ink-muted">Glass Transition (Tg)</dt>
                <dd className="mt-1 font-mono font-semibold text-ink">~70–80 °C</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface p-3">
                <dt className="text-[11px] text-ink-muted">Melting Point (Tm)</dt>
                <dd className="mt-1 font-mono font-semibold text-ink">~250–260 °C</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 6. Explore Transformation Pathways */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
              Mechanistic Classification
            </p>
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
              Explore Transformation Pathways
            </h2>
            <p className="text-sm text-ink-muted">
              MATTERX separates six mechanistically distinct pathways rather than conflating them under generic recycling.
            </p>
          </div>
          <Link
            href="/transformations"
            className="text-xs font-semibold text-brand-fg hover:underline"
          >
            Open Transformation Explorer →
          </Link>
        </div>

        <div className="overflow-x-auto rounded-xl border border-line bg-surface shadow-panel">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-subtle/80 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-3">Process Class</th>
                <th className="px-4 py-3">Mechanistic Definition</th>
                <th className="px-4 py-3">Molecular / Structural Fate</th>
                <th className="px-4 py-3">Typical Setting</th>
                <th className="px-4 py-3 text-right">Pathways</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PROCESS_TAXONOMY_ROWS.map((row) => {
                const meta = PROCESS_CATEGORY_META[row.key];
                return (
                  <tr key={row.key} className="hover:bg-subtle/40">
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${meta.colorClass}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top text-ink-secondary">{meta.shortDesc}</td>
                    <td className="px-4 py-3.5 align-top text-ink-muted">{row.backboneFate}</td>
                    <td className="px-4 py-3.5 align-top text-ink-muted">{row.typicalSetting}</td>
                    <td className="px-4 py-3.5 align-top text-right">
                      <Link
                        href={`/transformations?process_category=${row.key}`}
                        className="font-medium text-brand-fg hover:underline"
                      >
                        View routes →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 7. Compare Materials & Processes + MATTERX Scientific Assistant */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 shadow-panel sm:p-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-700 dark:text-sky-300">
              <GitCompareArrows className="h-3.5 w-3.5" />
              <span>Compare Materials &amp; Processes</span>
            </div>
            <h2 className="font-display text-xl font-bold text-ink">
              Evaluate transformation routes side by side
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Contrast technology readiness, feedstock purity constraints, energy demand (LCI),
              and safety profiles across competing routes — such as PET mechanical processing vs.
              chemical glycolysis, or tire crumb grinding vs. pyrolysis.
            </p>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
            <span className="font-mono text-xs text-ink-muted">
              Maturity · LCI · Safety Matrix
            </span>
            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-fg hover:underline"
            >
              Open Compare Matrix <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 shadow-panel sm:p-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <MessageSquareText className="h-3.5 w-3.5" />
              <span>MATTERX Scientific Assistant</span>
            </div>
            <h2 className="font-display text-xl font-bold text-ink">
              Citation-grounded retrieval with safety gating
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Ask scientific questions about polymer depolymerization, material properties, and
              process boundaries. Responses are grounded in curated references and automatically
              block hazardous or operational synthesis probes.
            </p>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
            <span className="font-mono text-xs text-ink-muted">
              Deterministic RAG · Non-Operational
            </span>
            <Link
              href="/assistant"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-fg hover:underline"
            >
              Launch Research Assistant <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8. Scientific Research, Environmental Impact & Safety (#about) */}
      <section id="about" className="space-y-6 rounded-2xl border border-line bg-surface p-6 shadow-panel sm:p-8 lg:p-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
            About MATTERX
          </p>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Scientific Research, Environmental Impact &amp; Safety
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Built for researchers, educators, and sustainability engineers who need transparent
            material intelligence backed by literature rather than unverified claims.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-line bg-subtle/40 p-5">
            <BookOpen className="mb-3 h-5 w-5 text-brand-fg" />
            <h3 className="font-display text-sm font-semibold text-ink">
              Scientific Research &amp; Evidence
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Material dossiers and transformation pathways cite peer-reviewed sources and clearly
              distinguish verified quantitative data from illustrative conceptual pathways.
            </p>
          </div>

          <div className="rounded-xl border border-line bg-subtle/40 p-5">
            <Leaf className="mb-3 h-5 w-5 text-brand-fg" />
            <h3 className="font-display text-sm font-semibold text-ink">
              Environmental Impact &amp; LCI
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Tracks life-cycle energy benchmarks (such as 14.8 MJ/kg PCR PET), feedstock
              contamination limits, and byproduct risks across recovery and disposal routes.
            </p>
          </div>

          <div className="rounded-xl border border-line bg-subtle/40 p-5">
            <ShieldCheck className="mb-3 h-5 w-5 text-brand-fg" />
            <h3 className="font-display text-sm font-semibold text-ink">
              Non-Operational Safety Architecture
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Educational and analytical intelligence only — hazardous chemical procedures and
              improvised synthesis queries are strictly gated across both API and UI.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-brand/25 bg-brand-soft/60 p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <FlaskConical className="h-5 w-5 shrink-0 text-brand-fg" />
            <div>
              <div className="font-display text-sm font-semibold text-ink">
                Ready to explore the complete MATTERX catalog?
              </div>
              <div className="text-xs text-ink-secondary">
                Filter 35 material profiles, inspect interactive pathway graphs, or query the assistant.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/explorer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white hover:bg-brand-hover"
            >
              Open Material Explorer <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-medium text-ink hover:bg-subtle"
            >
              Researcher Dashboard
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

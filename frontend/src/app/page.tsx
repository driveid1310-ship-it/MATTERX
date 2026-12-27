"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Clock,
  GitBranch,
  GitCompareArrows,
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
    <div className="space-y-10">
      {/* Creative ASCII & Particle Material-Science Entry Experience */}
      <MatterxEntryExperience />

      {/* Catalog Search & Platform Spec Console */}
      <section
        id="catalog-workbench"
        className="rounded-lg border border-line bg-surface p-6 shadow-panel lg:p-8"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">
                <Microscope className="h-3 w-3" /> Scientific Material Intelligence
              </Badge>
              <Badge variant="cyan">Source-Attributed &amp; Safety-Gated</Badge>
            </div>

            <h2 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl lg:text-3xl lg:leading-[1.15]">
              Understand every material.{" "}
              <span className="text-brand-fg">Discover what it can become.</span>
            </h2>

            <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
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

          {/* Right: Structured Workbench Directory & Telemetry */}
          <div className="rounded-md border border-line bg-subtle/50 p-4 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between border-b border-line pb-2">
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
                className="group flex items-center justify-between gap-3 py-2.5 text-xs hover:text-brand-fg"
              >
                <div className="flex items-center gap-2.5">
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
                className="group flex items-center justify-between gap-3 py-2.5 text-xs hover:text-brand-fg"
              >
                <div className="flex items-center gap-2.5">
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
                className="group flex items-center justify-between gap-3 py-2.5 text-xs hover:text-brand-fg"
              >
                <div className="flex items-center gap-2.5">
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
                className="group flex items-center justify-between gap-3 py-2.5 text-xs hover:text-brand-fg"
              >
                <div className="flex items-center gap-2.5">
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

      {/* Material Categories Directory */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
              Material Categories
            </h2>
            <p className="text-xs text-ink-muted">
              11-class scientific taxonomy covering pure feedstocks, alloys, mixtures, and complex waste streams.
            </p>
          </div>
          <Link href="/explorer" className="text-xs font-medium text-brand-fg hover:underline">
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
          <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/explorer?category=${encodeURIComponent(cat.slug)}`}
                className="group flex items-start justify-between gap-3 bg-surface p-4 transition-colors hover:bg-subtle/70"
              >
                <div className="min-w-0 space-y-1">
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

      {/* Featured Materials */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
              Featured Material Profiles
            </h2>
            <p className="text-xs text-ink-muted">
              High-priority polymer, elastomer, metal, glass, composite, organic, and e-waste benchmarks.
            </p>
          </div>
          <Link href="/explorer" className="text-xs font-medium text-brand-fg hover:underline">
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

      {/* Recently Explored Materials */}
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

      {/* Scientific Process Taxonomy Table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
              Scientific Process Distinction
            </h2>
            <p className="text-xs text-ink-muted">
              MATTERX separates six mechanistically distinct pathways rather than conflating them under generic recycling.
            </p>
          </div>
          <Badge variant="emerald">
            <ShieldCheck className="h-3 w-3" /> Non-Operational Safety Architecture
          </Badge>
        </div>

        <div className="overflow-x-auto rounded-lg border border-line bg-surface shadow-panel">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-subtle/80 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-2.5">Process Class</th>
                <th className="px-4 py-2.5">Mechanistic Definition</th>
                <th className="px-4 py-2.5">Molecular / Structural Fate</th>
                <th className="px-4 py-2.5">Typical Setting</th>
                <th className="px-4 py-2.5 text-right">Pathways</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PROCESS_TAXONOMY_ROWS.map((row) => {
                const meta = PROCESS_CATEGORY_META[row.key];
                return (
                  <tr key={row.key} className="hover:bg-subtle/40">
                    <td className="px-4 py-3 align-top">
                      <span className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${meta.colorClass}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top text-ink-secondary">{meta.shortDesc}</td>
                    <td className="px-4 py-3 align-top text-ink-muted">{row.backboneFate}</td>
                    <td className="px-4 py-3 align-top text-ink-muted">{row.typicalSetting}</td>
                    <td className="px-4 py-3 align-top text-right">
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
    </div>
  );
}

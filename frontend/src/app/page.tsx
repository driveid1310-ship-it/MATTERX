"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  FlaskConical,
  GitBranch,
  GitCompareArrows,
  Leaf,
  MessageSquareText,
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

const FAQ_ITEMS = [
  {
    q: "What does MATTERX help me discover?",
    a: "MATTERX maps 35 material profiles across 11 scientific classes — connecting chemical composition, physical and thermal properties, hazard flags, and verified transformation pathways in one structured platform.",
  },
  {
    q: "How does MATTERX distinguish dissolution, recycling, and transformation?",
    a: "Instead of lumping all end-of-life outcomes under generic recycling, MATTERX separates six mechanistic classes: dissolution (intact chains in solvent), separation (physical sorting), recycling (remelting/re-alloying), transformation (chemical depolymerization), degradation (unintended aging), and decomposition (thermal/chemical cleavage).",
  },
  {
    q: "Where do the scientific properties and LCI numbers come from?",
    a: "Material dossiers and routes are backed by curated, source-attributed literature and life-cycle inventory benchmarks (for example, 14.8 MJ/kg PCR PET). Routes explicitly distinguish verified quantitative data from illustrative conceptual pathways.",
  },
  {
    q: "What are the limitations of the Material Scanner?",
    a: "The Material Scanner validates uploaded PNG/JPEG images and performs visual screening when a vision provider is configured. It clearly states epistemic limits — visual inspection alone cannot establish exact chemical composition, polymer grade, or additive levels.",
  },
  {
    q: "Does MATTERX provide chemical synthesis or lab recipes?",
    a: "No. MATTERX is strictly an educational and analytical intelligence platform. Non-operational safety gating is enforced across the API and Research Assistant to block hazardous or improvised chemical procedures.",
  },
  {
    q: "Can I compare competing recovery or processing routes?",
    a: "Yes. The Compare workbench lets you evaluate routes side by side across process category, technology maturity, energy/LCI benchmarks, feedstock purity requirements, and safety notes.",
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
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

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
    <div className="space-y-20 pb-8">
      {/* Welcome Hero + Trust Strip */}
      <MatterxEntryExperience />

      {/* Section A — Scientific Material Discovery */}
      <section className="space-y-8">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
            Scientific Material Discovery
          </p>
          <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-ink sm:text-3xl lg:text-4xl lg:leading-[1.12]">
            Understand every material.{" "}
            <span className="text-ink-muted">Discover what it can become.</span>
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
            MATTERX connects molecular identity, material properties, environmental trade-offs, and
            process pathways into four integrated scientific workbenches.
          </p>
        </div>

        {/* MailStrike-inspired 4-column connected bento grid with 2px teal top rules */}
        <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/explorer",
              title: "Material Explorer",
              desc: "Search and filter 35 materials by name, chemical formula, CAS number, or class.",
              icon: Search,
            },
            {
              href: "/transformations",
              title: "Transformation Pathways",
              desc: "Inspect interactive pathway graphs, purity constraints, and mechanistic classifications.",
              icon: GitBranch,
            },
            {
              href: "/assistant",
              title: "Research Assistant",
              desc: "Query source-grounded scientific retrieval with built-in non-operational safety gating.",
              icon: MessageSquareText,
            },
            {
              href: "/compare",
              title: "Compare Routes",
              desc: "Evaluate competing processing pathways side by side on maturity, LCI, and safety.",
              icon: GitCompareArrows,
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Link
                key={pillar.title}
                href={pillar.href}
                className="group flex flex-col justify-between border-t-2 border-t-brand bg-surface p-6 transition-colors hover:bg-subtle/60"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Icon className="h-4 w-4 text-brand-fg" />
                    <ArrowRight className="h-3.5 w-3.5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-fg" />
                  </div>
                  <h3 className="font-display text-base font-bold text-ink group-hover:text-brand-fg">
                    {pillar.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-ink-muted">{pillar.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Section B — Material Explorer (Search, Categories & Featured Profiles) */}
      <section id="catalog-workbench" className="space-y-10">
        <div className="rounded-xl border border-line bg-surface p-6 shadow-panel sm:p-8">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-2 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
                Material Explorer
              </p>
              <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
                Search {totalCatalogCount || 35} verified profiles across {categories.length || 11} classes
              </h2>
              <p className="text-xs leading-relaxed text-ink-muted">
                Look up polymers, metals, glass, elastomers, composites, organics, and e-waste by
                common name, formula, or CAS registry number.
              </p>
            </div>

            <div className="space-y-3 lg:col-span-7">
              <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2.5 sm:flex-row">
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
          </div>
        </div>

        {error && <ErrorState message={error} onRetry={loadDiscoverData} />}

        {/* Material Categories Directory */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-ink sm:text-xl">
                Material Categories
              </h3>
              <p className="text-xs text-ink-muted">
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
        </div>

        {/* Featured Material Profiles */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-ink sm:text-xl">
                Featured Material Profiles
              </h3>
              <p className="text-xs text-ink-muted">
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
        </div>

        {recentMaterials.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand-fg" />
              <h3 className="font-display text-base font-semibold text-ink">
                Recently Explored Materials
              </h3>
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
          </div>
        )}
      </section>

      {/* Section C — Understand Material Properties */}
      <section className="rounded-xl border border-line bg-surface p-6 shadow-panel sm:p-8 lg:p-12">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
              Understand Material Properties
            </p>
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl">
              Composition, physical behavior, and evidence status in one dossier
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Each material dossier links chemical composition and CAS identifiers with thermal
              transitions, mechanical limits, degradation mechanisms, and source-attributed evidence
              tiers.
            </p>
            <div className="pt-1">
              <Link
                href="/materials/pet"
                className="inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
              >
                Inspect PET Reference Dossier <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-subtle/40 p-5 lg:col-span-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-fg">
                  Material Dossier Preview
                </div>
                <div className="font-display text-base font-bold text-ink">
                  Polyethylene Terephthalate (PET)
                </div>
              </div>
              <Badge variant="emerald">
                <CheckCircle2 className="h-3 w-3" /> Evidence: High
              </Badge>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-lg border border-line bg-surface p-3">
                <dt className="text-[11px] text-ink-muted">Repeat Unit</dt>
                <dd className="mt-1 font-mono font-semibold text-ink">(C₁₀H₈O₄)ₙ</dd>
              </div>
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
              <div className="rounded-lg border border-line bg-surface p-3">
                <dt className="text-[11px] text-ink-muted">Density</dt>
                <dd className="mt-1 font-mono font-semibold text-ink">1.33–1.40 g/cm³</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface p-3">
                <dt className="text-[11px] text-ink-muted">Documented Routes</dt>
                <dd className="mt-1 font-mono font-semibold text-brand-fg">Mechanical &amp; Glycolysis</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Section D — Transformation Intelligence */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
              Transformation Intelligence
            </p>
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl">
              Six distinct mechanisms, never flattened into generic recycling
            </h2>
            <p className="text-sm text-ink-secondary">
              MATTERX separates dissolution, separation, recycling, transformation, degradation,
              and decomposition by molecular fate and operating setting.
            </p>
          </div>
          <Link
            href="/transformations"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-fg hover:underline"
          >
            Open Interactive Pathway Graphs <ArrowRight className="h-3.5 w-3.5" />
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

      {/* Section E — Scientific Research & Assistant + Section F — Compare Materials & Pathways */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Section E: Scientific Research & Research Assistant */}
        <div className="flex flex-col justify-between rounded-xl border border-line bg-surface p-6 shadow-panel sm:p-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
              Scientific Research &amp; Assistant
            </p>
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
              Citation-grounded retrieval with deterministic safety checks
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Explore peer-reviewed references, evidence status, and deterministic RAG answers in
              the Research Assistant — engineered to cite sources and block unsafe operational probes.
            </p>

            <div className="rounded-lg border border-line bg-subtle/50 p-4 text-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold text-brand-fg">
                  Mode: Deterministic Retrieval
                </span>
                <span className="rounded border border-line bg-surface px-2 py-0.5 text-[10px] text-ink-muted">
                  Supporting References
                </span>
              </div>
              <p className="text-ink-secondary">
                &ldquo;How does PET chemical glycolysis differ from mechanical reprocessing?&rdquo;
              </p>
              <p className="text-[11px] text-ink-muted">
                Returns monomer-recovery vs. melt-reprocessing distinctions with curated citations.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
            <Link
              href="/assistant"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-fg hover:underline"
            >
              Open Research Assistant <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <BookOpen className="h-4 w-4 text-ink-muted" />
          </div>
        </div>

        {/* Section F: Compare Materials and Pathways */}
        <div className="flex flex-col justify-between rounded-xl border border-line bg-surface p-6 shadow-panel sm:p-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
              Compare Materials &amp; Pathways
            </p>
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
              Side-by-side maturity, LCI energy, and purity constraints
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Contrast competing recovery routes using stored engineering attributes — including
              PET mechanical processing vs. chemical glycolysis, and tire crumb grinding vs. pyrolysis.
            </p>

            <div className="overflow-hidden rounded-lg border border-line bg-surface text-xs">
              <div className="grid grid-cols-3 border-b border-line bg-subtle/70 px-3 py-2 text-[11px] font-semibold text-ink-muted">
                <span>Dimension</span>
                <span>Mechanical PET</span>
                <span>PET Glycolysis</span>
              </div>
              <div className="grid grid-cols-3 border-b border-line px-3 py-2 text-ink-secondary">
                <span className="font-medium text-ink">Process Class</span>
                <span>Recycling</span>
                <span>Transformation</span>
              </div>
              <div className="grid grid-cols-3 px-3 py-2 text-ink-secondary">
                <span className="font-medium text-ink">Chain Fate</span>
                <span>Melt re-forming</span>
                <span>BHET monomer</span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-fg hover:underline"
            >
              Open Compare Workbench <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <GitCompareArrows className="h-4 w-4 text-ink-muted" />
          </div>
        </div>
      </section>

      {/* Section G — Material Scanner + Section H — Safety & Environmental Impact */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Section G: Material Scanner */}
        <div className="flex flex-col justify-between rounded-xl border border-line bg-surface p-6 shadow-panel sm:p-8 lg:col-span-5">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              <Camera className="h-3.5 w-3.5" />
              <span>Material Scanner</span>
            </div>
            <h2 className="font-display text-xl font-bold text-ink">
              Honest image screening with explicit epistemic limits
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Upload PNG or JPEG material images for validated visual screening. When a vision
              provider is unavailable or visual cues are ambiguous, MATTERX explicitly reports that
              images alone cannot establish exact chemical composition.
            </p>
          </div>
          <div className="mt-6 border-t border-line pt-4">
            <Link
              href="/scanner"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-fg hover:underline"
            >
              Open Material Scanner <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Section H: Safety and Environmental Impact (#about / #safety) */}
        <div
          id="about"
          className="rounded-xl border border-line bg-surface p-6 shadow-panel sm:p-8 lg:col-span-7"
        >
          <div id="safety" className="space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
                Safety &amp; Environmental Impact
              </p>
              <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
                Built around hazard transparency, LCI data, and safety controls
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-line bg-subtle/40 p-4">
                <AlertTriangle className="mb-2.5 h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h3 className="font-display text-xs font-bold text-ink">Hazards &amp; Risks</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Documents thermal decomposition gases, monomer toxicity, and e-waste handling
                  risks per material profile.
                </p>
              </div>

              <div className="rounded-lg border border-line bg-subtle/40 p-4">
                <Leaf className="mb-2.5 h-4 w-4 text-brand-fg" />
                <h3 className="font-display text-xs font-bold text-ink">Environmental &amp; LCI</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Stores verified LCI benchmarks (such as 14.8 MJ/kg PCR PET) alongside feedstock
                  purity constraints.
                </p>
              </div>

              <div className="rounded-lg border border-line bg-subtle/40 p-4">
                <ShieldCheck className="mb-2.5 h-4 w-4 text-brand-fg" />
                <h3 className="font-display text-xs font-bold text-ink">Safety Controls</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Non-operational safety gating prevents unsafe chemical procedures across both the
                  API and Research Assistant.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section I — FAQ (MailStrike asymmetric 2-column accordion) */}
      <section id="faq" className="rounded-xl border border-line bg-surface p-6 shadow-panel sm:p-8 lg:p-12">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-fg">
              FAQ
            </p>
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl">
              Questions that come up most.
            </h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Clear answers about MATTERX&apos;s scientific scope, data attribution, and safety
              boundaries.
            </p>
            <div className="pt-2">
              <Link
                href="/assistant"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-fg hover:underline"
              >
                Ask the Research Assistant <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="divide-y divide-line border border-line lg:col-span-8">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="bg-surface">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-ink hover:bg-subtle/50"
                  >
                    <span>{item.q}</span>
                    <span className="shrink-0 font-mono text-xs text-brand-fg">
                      {isOpen ? "[-]" : "[+]"}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-line bg-subtle/30 px-5 py-4 text-xs leading-relaxed text-ink-secondary">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing Platform CTA */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-xl border border-brand/25 bg-brand-soft/60 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-3.5">
          <FlaskConical className="h-6 w-6 shrink-0 text-brand-fg" />
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Start exploring verified material intelligence
            </h2>
            <p className="text-xs text-ink-secondary">
              Browse 35 material profiles, inspect pathway graphs, or compare recovery routes.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/explorer"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            Open Material Explorer <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-surface px-4 text-xs font-semibold text-ink hover:bg-subtle"
          >
            Researcher Dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}

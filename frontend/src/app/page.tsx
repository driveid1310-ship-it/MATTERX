"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Clock, ShieldCheck } from "lucide-react";
import { matterxApi } from "@/lib/api";
import { PROCESS_CATEGORY_META } from "@/lib/constants";
import { getLocalRecentMaterials, type LocalRecentMaterial } from "@/lib/recent";
import type { MaterialCategory, MaterialSummary, ProcessCategory } from "@/lib/types";
import { CategoryIcon } from "@/components/materials/CategoryIcon";
import { MaterialCard } from "@/components/materials/MaterialCard";
import { MatterxEntryExperience } from "@/components/home/MatterxEntryExperience";
import { Badge, ErrorState, Skeleton } from "@/components/ui";

const PROCESS_TAXONOMY_ROWS: Array<{
  key: ProcessCategory;
  backboneFate: string;
  typicalSetting: string;
}> = [
  {
    key: "dissolution",
    backboneFate: "Polymer chains stay intact in selective solvent",
    typicalSetting: "Controlled solvent recovery",
  },
  {
    key: "separation",
    backboneFate: "Physical sorting without chemical reaction",
    typicalSetting: "Optical, eddy-current, sink-float, magnetic",
  },
  {
    key: "recycling",
    backboneFate: "Re-melting, re-alloying, or cullet remelting",
    typicalSetting: "Commercial & municipal recovery",
  },
  {
    key: "transformation",
    backboneFate: "Solvolytic or catalytic depolymerization to monomers",
    typicalSetting: "Industrial chemical recycling / pilot",
  },
  {
    key: "degradation",
    backboneFate: "Unintended molar-mass loss (UV, moisture, oxidation)",
    typicalSetting: "Environmental weathering / aging",
  },
  {
    key: "decomposition",
    backboneFate: "Thermal/chemical cleavage into smaller molecules or char",
    typicalSetting: "Pyrolysis, biogas, or thermal breakdown",
  },
];

const FAQ_ITEMS = [
  {
    q: "How does MATTERX separate dissolution, recycling, and transformation?",
    a: "Instead of labeling every outcome 'recycling', MATTERX distinguishes six mechanistic classes: dissolution (intact chains in solvent), separation (physical sorting), recycling (remelting/re-alloying), transformation (chemical depolymerization), degradation (unintended aging), and decomposition (thermal/chemical cleavage).",
  },
  {
    q: "Where do the scientific properties and LCI numbers come from?",
    a: "Dossiers and pathways are backed by curated, source-attributed literature and life-cycle inventory benchmarks. For example, the 14.8 MJ/kg PCR PET energy benchmark is from Franklin Associates / APR (2018), based on a U.S. cradle-to-gate life-cycle inventory with cut-off allocation; it is not a universal value.",
  },
  {
    q: "Does MATTERX provide chemical synthesis or lab recipes?",
    a: "No. MATTERX is strictly an educational and analytical platform. Non-operational safety gating is enforced across the API and Research Assistant to block hazardous or improvised chemical procedures.",
  },
  {
    q: "What are the limits of the Material Scanner?",
    a: "The scanner validates uploaded images and runs screening only when a vision provider is configured. Visual inspection alone cannot determine polymer additives, alloy grade, or exact chemical composition.",
  },
];

export default function HomePage() {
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

  return (
    <div className="space-y-12 pb-8 lg:space-y-16">
      {/* 1. Hero with integrated search bar and single primary CTA */}
      <MatterxEntryExperience />

      {/* 2. Featured Material Dossiers (1-click access) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-brand-fg">
              Featured Dossiers
            </p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Jump straight into a material profile
            </h2>
          </div>
          <Link
            href="/explorer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-fg transition-colors hover:text-brand-hover"
          >
            View all 35 materials <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {error && <ErrorState message={error} onRetry={loadDiscoverData} />}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-44 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((mat) => (
              <MaterialCard key={mat.id} material={mat} />
            ))}
          </div>
        )}

        {recentMaterials.length > 0 && (
          <div className="rounded-[8px] border border-line bg-surface p-4">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-medium text-ink-secondary">
              <Clock className="h-3.5 w-3.5 text-brand-fg" />
              <span>Recently viewed in this browser</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentMaterials.slice(0, 5).map((item) => (
                <Link
                  key={item.slug}
                  href={`/materials/${item.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-line bg-canvas px-2.5 py-1 text-xs text-ink-secondary transition-colors hover:border-brand/50 hover:text-ink"
                >
                  <span>{item.name}</span>
                  {item.chemical_formula && (
                    <span className="font-mono text-[10px] text-ink-muted">
                      {item.chemical_formula}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Browse by Scientific Class */}
      <section className="space-y-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-brand-fg">
            Taxonomy
          </p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Browse by scientific class
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }).map((_, idx) => (
                <Skeleton key={idx} className="h-16 w-full" />
              ))
            : categories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/explorer?category=${encodeURIComponent(cat.slug)}`}
                  className="group flex items-center justify-between gap-2 rounded-[8px] border border-line bg-surface px-4 py-3 transition-colors duration-150 hover:border-brand/50 hover:bg-subtle/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CategoryIcon
                      name={cat.icon_name || "Layers"}
                      className="h-4 w-4 shrink-0 text-brand-fg"
                    />
                    <span className="truncate text-xs font-medium text-ink group-hover:text-brand-fg">
                      {cat.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                    {cat.material_count}
                  </span>
                </Link>
              ))}
        </div>
      </section>

      {/* 4. Six Transformation Mechanisms (compact, mobile-safe) */}
      <section id="about" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-warning-fg">
              Process Discipline
            </p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Six distinct transformation mechanisms
            </h2>
          </div>
          <Link
            href="/transformations"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-fg transition-colors hover:text-brand-hover"
          >
            Open pathway graphs <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PROCESS_TAXONOMY_ROWS.map((row) => {
            const meta = PROCESS_CATEGORY_META[row.key];
            return (
              <Link
                key={row.key}
                href={`/transformations?process_category=${row.key}`}
                className="flex flex-col gap-2 rounded-[8px] border border-line bg-surface p-4 transition-colors duration-150 hover:border-brand/45"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge className={meta.colorClass}>{meta.label}</Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                </div>
                <p className="text-xs font-medium text-ink">{row.backboneFate}</p>
                <p className="text-[11px] text-ink-muted">{row.typicalSetting}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. Concise FAQ & Non-Operational Safety Scope */}
      <section id="faq" className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-brand-fg">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Scope &amp; Evidence</span>
          </div>
          <h2 className="font-display text-xl font-bold tracking-tight text-ink">
            Questions &amp; limits
          </h2>
          <p className="text-xs leading-relaxed text-ink-muted">
            MATTERX separates verified quantitative records from illustrative pathways and blocks
            unsafe procedural requests.
          </p>
        </div>

        <div className="divide-y divide-line overflow-hidden rounded-[8px] border border-line bg-surface lg:col-span-8">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="flex min-h-[48px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-sm font-medium text-ink transition-colors hover:bg-subtle/50"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ${
                      open ? "rotate-180 text-brand-fg" : ""
                    }`}
                  />
                </button>
                {open && (
                  <div className="px-5 pb-4 text-xs leading-relaxed text-ink-secondary">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

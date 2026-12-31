"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown, Clock, ShieldCheck } from "lucide-react";
import { matterxApi } from "@/lib/api";
import { PROCESS_CATEGORY_META } from "@/lib/constants";
import { getLocalRecentMaterials, type LocalRecentMaterial } from "@/lib/recent";
import type { MaterialCategory, MaterialSummary, ProcessCategory } from "@/lib/types";
import { CategoryIcon } from "@/components/materials/CategoryIcon";
import { MaterialCard } from "@/components/materials/MaterialCard";
import { MatterxCinematicIntro } from "@/components/home/MatterxCinematicIntro";
import { MatterxEntryExperience } from "@/components/home/MatterxEntryExperience";
import { ErrorState, Skeleton } from "@/components/ui";

const PROCESS_TAXONOMY_ROWS: Array<{
  num: string;
  key: ProcessCategory;
  backboneFate: string;
  typicalSetting: string;
}> = [
  {
    num: "01",
    key: "dissolution",
    backboneFate: "Polymer chains remain intact in selective solvent",
    typicalSetting: "Controlled solvent recovery",
  },
  {
    num: "02",
    key: "separation",
    backboneFate: "Physical sorting without chemical bond cleavage",
    typicalSetting: "Optical, eddy-current, sink-float, magnetic",
  },
  {
    num: "03",
    key: "recycling",
    backboneFate: "Re-melting, re-alloying, or cullet remelting",
    typicalSetting: "Commercial & municipal recovery",
  },
  {
    num: "04",
    key: "transformation",
    backboneFate: "Solvolytic or catalytic depolymerization to monomers",
    typicalSetting: "Industrial chemical recycling / pilot",
  },
  {
    num: "05",
    key: "degradation",
    backboneFate: "Unintended molar-mass loss (UV, moisture, oxidation)",
    typicalSetting: "Environmental weathering / aging",
  },
  {
    num: "06",
    key: "decomposition",
    backboneFate: "Thermal or chemical cleavage into smaller molecules or char",
    typicalSetting: "Pyrolysis, biogas, or thermal breakdown",
  },
];

const CAPABILITIES = [
  {
    num: "I",
    title: "Engineering Matrix",
    href: "/engineering",
    desc: "Screen materials by real density and thermal ranges, rank catalog substitutes with explicit deltas, and inspect cradle-to-gate LCI boundaries.",
  },
  {
    num: "II",
    title: "Pathway Graphs",
    href: "/transformations",
    desc: "Explore 28 documented transformation routes with interactive flow diagrams, mobile list views, and standalone SVG/PNG export.",
  },
  {
    num: "III",
    title: "Research Assistant",
    href: "/assistant",
    desc: "Query curated scientific records using deterministic retrieval, linked citations, missing-data reporting, and Markdown/JSON report export.",
  },
  {
    num: "IV",
    title: "Scientific Methodology",
    href: "/methodology",
    desc: "Inspect our 6-tier evidence classification, external data adapters, zero-cost policy, and review-gated correction draft builder.",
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
    <div className="bg-canvas text-ink">
      {/* E8 — Skippable, once-per-session, reduced-motion-safe faceted logo intro */}
      <MatterxCinematicIntro />

      {/* Full-Bleed Editorial Hero */}
      <MatterxEntryExperience />

      {/* Hairline Index Telemetry Strip — Zero Card Boxes */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 divide-x divide-line px-4 sm:grid-cols-4 sm:px-6 lg:px-10">
          {[
            { value: "45", label: "Curated Dossiers" },
            { value: "42", label: "Transformation Routes" },
            { value: "30", label: "Attributed Sources" },
            { value: "06", label: "Process Mechanisms" },
          ].map((stat) => (
            <div key={stat.label} className="px-4 py-6 first:pl-0 sm:px-6">
              <div className="font-mono text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {stat.value}
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 01 / Featured Dossiers */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
                01 / Featured Dossiers
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">
                Core materials <span className="font-serif font-normal italic text-ink-secondary">in focus</span>
              </h2>
            </div>
            <Link
              href="/explorer"
              className="inline-flex items-center gap-1.5 border-b border-brand pb-0.5 font-mono text-[11px] uppercase tracking-[0.1em] text-brand-fg transition-colors hover:text-brand-hover"
            >
              View all 45 materials <ArrowRight className="h-3 w-3" />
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
            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-muted">
                <Clock className="h-3.5 w-3.5 text-brand-fg" /> Recently viewed:
              </span>
              {recentMaterials.slice(0, 5).map((item) => (
                <Link
                  key={item.slug}
                  href={`/materials/${item.slug}`}
                  className="inline-flex items-center gap-1.5 border-b border-line-strong pb-0.5 text-xs text-ink-secondary hover:border-brand hover:text-brand-fg"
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
          )}
        </div>
      </section>

      {/* 02 / Scientific Taxonomy — Hairline Ledger Grid */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
              02 / Scientific Taxonomy
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">
              Browse by <span className="font-serif font-normal italic text-ink-secondary">material class</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 border-l border-t border-line sm:grid-cols-2 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 8 }).map((_, idx) => (
                  <div key={idx} className="border-b border-r border-line p-5">
                    <Skeleton className="h-6 w-full" />
                  </div>
                ))
              : categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/explorer?category=${encodeURIComponent(cat.slug)}`}
                    className="group flex items-center justify-between gap-3 border-b border-r border-line bg-surface px-5 py-4 transition-colors duration-150 hover:bg-subtle/60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryIcon
                        name={cat.icon_name || "Layers"}
                        className="h-4 w-4 shrink-0 text-brand-fg"
                      />
                      <span className="truncate text-xs font-medium text-ink group-hover:text-brand-fg">
                        {cat.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                      {String(cat.material_count).padStart(2, "0")}
                    </span>
                  </Link>
                ))}
          </div>
        </div>
      </section>

      {/* 03 / Process Discipline — Editorial Numbered Rows */}
      <section id="about" className="border-b border-line">
        <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-warning-fg">
                03 / Process Discipline
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">
                Six distinct <span className="font-serif font-normal italic text-ink-secondary">mechanistic classes</span>
              </h2>
            </div>
            <Link
              href="/transformations"
              className="inline-flex items-center gap-1.5 border-b border-line-strong pb-0.5 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-secondary transition-colors hover:border-brand hover:text-brand-fg"
            >
              Open pathway graphs <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="divide-y divide-line border-y border-line">
            {PROCESS_TAXONOMY_ROWS.map((row) => {
              const meta = PROCESS_CATEGORY_META[row.key];
              return (
                <Link
                  key={row.key}
                  href={`/transformations?process_category=${row.key}`}
                  className="group grid grid-cols-1 gap-2 py-4 transition-colors duration-150 hover:bg-surface/80 sm:grid-cols-12 sm:items-center sm:gap-4 sm:px-2"
                >
                  <span className="font-mono text-xs text-ink-muted sm:col-span-1">{row.num}</span>
                  <span className="font-display text-sm font-semibold text-ink group-hover:text-brand-fg sm:col-span-3">
                    {meta.label}
                  </span>
                  <span className="text-xs text-ink-secondary sm:col-span-5">{row.backboneFate}</span>
                  <span className="flex items-center justify-between gap-2 text-[11px] text-ink-muted sm:col-span-3 sm:justify-end">
                    <span className="truncate">{row.typicalSetting}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-brand-fg" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 04 / Platform Capabilities — Editorial 4-Column Band */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
              04 / Platform Capabilities
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">
              Research instruments <span className="font-serif font-normal italic text-ink-secondary">built on evidence</span>
            </h2>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((cap) => (
              <Link
                key={cap.href}
                href={cap.href}
                className="group flex flex-col justify-between border-t border-line-strong pt-5 transition-colors hover:border-brand"
              >
                <div className="space-y-2.5">
                  <div className="font-serif text-lg italic text-brand-fg">{cap.num}.</div>
                  <h3 className="font-display text-base font-semibold text-ink group-hover:text-brand-fg">
                    {cap.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-ink-muted">{cap.desc}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-secondary group-hover:text-brand-fg">
                  Open <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 05 / Scope, Evidence & FAQ */}
      <section id="faq" className="mx-auto grid max-w-[1400px] gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-10">
        <div className="space-y-3 lg:col-span-4">
          <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>05 / Scope &amp; Evidence</span>
          </div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-ink">
            Limits &amp; <span className="font-serif font-normal italic text-ink-secondary">methodology</span>
          </h2>
          <p className="text-xs leading-relaxed text-ink-muted">
            MATTERX separates verified quantitative records from illustrative pathways and blocks
            unsafe procedural requests.
          </p>
          <Link
            href="/methodology"
            className="inline-flex items-center gap-1.5 pt-2 font-mono text-[11px] uppercase tracking-[0.1em] text-brand-fg hover:underline"
          >
            Read full methodology <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="divide-y divide-line border-y border-line lg:col-span-8">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="flex min-h-[54px] w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium text-ink transition-colors hover:text-brand-fg"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ${
                      open ? "rotate-180 text-brand-fg" : ""
                    }`}
                  />
                </button>
                {open && (
                  <div className="max-w-2xl pb-5 text-xs leading-relaxed text-ink-secondary">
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

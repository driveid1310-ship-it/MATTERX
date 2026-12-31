"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Pause, Play, Search } from "lucide-react";
import {
  MOLECULAR_FAMILIES,
  MolecularCanvas,
  type MolecularFamilyId,
} from "@/components/home/MolecularCanvas";

const QUICK_JUMP_MATERIALS = [
  { label: "PET", slug: "pet", formula: "(C₁₀H₈O₄)ₙ" },
  { label: "Aluminium", slug: "aluminium", formula: "Al" },
  { label: "PVC", slug: "pvc", formula: "(C₂H₃Cl)ₙ" },
  { label: "HDPE", slug: "hdpe", formula: "(C₂H₄)ₙ" },
];

export function MatterxEntryExperience() {
  const router = useRouter();
  const [family, setFamily] = React.useState<MolecularFamilyId>("polymers");
  const [paused, setPaused] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const activeFamily =
    MOLECULAR_FAMILIES.find((f) => f.id === family) || MOLECULAR_FAMILIES[0];

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/explorer?q=${encodeURIComponent(q)}` : "/explorer");
  };

  return (
    <section
      aria-label="MATTERX Welcome Hero"
      className="relative flex min-h-[calc(100vh-4rem)] w-full flex-col justify-between overflow-hidden border-b border-line bg-canvas"
    >
      {/* Full-Viewport 3D Molecular Centerpiece (Pointer-Interactive, Zero WebGL Dependency) */}
      <div className="pointer-events-auto absolute inset-0 z-0 opacity-85 lg:opacity-100">
        <MolecularCanvas
          family={family}
          paused={paused}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Subtle directional scrim ensuring effortless WCAG AA legibility behind left typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-canvas/85 backdrop-blur-[2px] lg:bg-transparent lg:bg-gradient-to-r lg:from-canvas lg:via-canvas/45 lg:to-transparent lg:backdrop-blur-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-canvas via-canvas/75 to-transparent lg:h-32 lg:via-canvas/30"
      />

      {/* Top Editorial Overlay Metadata */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1400px] items-center justify-between px-4 pt-6 sm:px-6 lg:px-10 lg:pt-8">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-fg">
          MATTERX · Index 001–035
        </span>
        <span className="hidden font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted sm:inline">
          {activeFamily.motif} · Illustrative Only
        </span>
      </div>

      {/* Main Typography Composition */}
      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
        <div className="max-w-2xl space-y-6">
          <h1 className="font-display text-4xl font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-5xl lg:text-[4.25rem]">
            Understand materials.{" "}
            <span className="block font-serif text-[1.06em] font-normal italic tracking-[-0.01em] text-brand-fg">
              Discover what they can become.
            </span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-[15.5px]">
            An open material-science index connecting molecular identity, sourced engineering
            properties, lifecycle boundaries, and non-operational transformation pathways.
          </p>

          {/* Search Instrument */}
          <form onSubmit={handleHeroSearch} className="max-w-xl space-y-3 pt-2" role="search">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Search materials by name, formula, or CAS"
                  placeholder="Search name, formula, or CAS..."
                  className="h-12 w-full rounded-[4px] border border-line-strong bg-canvas/90 pl-10 pr-4 font-mono text-sm text-ink backdrop-blur-sm placeholder:font-sans placeholder:text-ink-muted transition-colors duration-150 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[4px] bg-brand px-6 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent-primary-contrast)] transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                Explore Materials <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-ink-muted">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono uppercase tracking-wider">Quick jump:</span>
                {QUICK_JUMP_MATERIALS.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/materials/${item.slug}`}
                    className="inline-flex items-center gap-1 border-b border-line-strong pb-0.5 font-medium text-ink-secondary transition-colors hover:border-brand hover:text-brand-fg"
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-[10px] text-ink-muted">{item.formula}</span>
                  </Link>
                ))}
              </div>
              <Link
                href="/assistant"
                className="font-mono text-[10.5px] uppercase tracking-wider text-brand-fg hover:underline"
              >
                Research Assistant →
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Bottom Hairline Material Family Switcher & Scientific Honesty Bar */}
      <div className="relative z-10 border-t border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Material family molecular motifs"
          >
            {MOLECULAR_FAMILIES.map((item) => {
              const active = item.id === family;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFamily(item.id)}
                  className={`rounded-[3px] border px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] transition-colors ${
                    active
                      ? "border-brand bg-brand-soft font-semibold text-brand-fg"
                      : "border-line bg-surface/60 text-ink-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-ink-muted">
            <span className="hidden md:inline">{activeFamily.subtitle}</span>
            <Link
              href={activeFamily.href}
              className="font-mono text-[10.5px] uppercase tracking-wider text-brand-fg hover:underline"
            >
              Browse {activeFamily.label} →
            </Link>
            {!reducedMotion && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Resume animation" : "Pause animation"}
                className="inline-flex items-center gap-1 rounded-[3px] border border-line bg-surface px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-ink-secondary hover:border-line-strong hover:text-ink"
              >
                {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                {paused ? "Play" : "Pause"}
              </button>
            )}
          </div>
        </div>
        <div className="mx-auto w-full max-w-[1400px] border-t border-line/60 px-4 py-1.5 text-[10px] text-ink-muted sm:px-6 lg:px-10">
          Visual note: Interactive 3D geometry is an illustrative conceptual motif — not an experimentally determined crystal or molecular structure.
        </div>
      </div>
    </section>
  );
}

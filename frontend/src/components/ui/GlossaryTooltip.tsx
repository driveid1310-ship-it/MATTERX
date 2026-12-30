"use client";

import * as React from "react";
import Link from "next/link";
import { HelpCircle } from "lucide-react";

export interface GlossaryEntry {
  term: string;
  simple: string;
  definition: string;
  href?: string;
  hrefLabel?: string;
}

export const GLOSSARY_ENTRIES: Record<string, GlossaryEntry> = {
  polymerization: {
    term: "Polymerization",
    simple: "Linking many small molecules into long chains.",
    definition:
      "A chemical reaction that joins monomer units into a high-molar-mass macromolecular chain or network.",
    href: "/explorer?category=plastics-polymers",
    hrefLabel: "Explore polymers",
  },
  depolymerization: {
    term: "Depolymerization",
    simple: "Breaking polymer chains back into smaller building blocks.",
    definition:
      "Controlled cleavage of covalent polymer backbones into monomers, oligomers, or precursor chemicals (distinct from melting or dissolution).",
    href: "/transformations?process_category=transformation",
    hrefLabel: "View transformation pathways",
  },
  "glass-transition": {
    term: "Glass Transition Temperature (Tg)",
    simple: "The temperature where a rigid plastic softens into a rubbery state.",
    definition:
      "Second-order thermal transition in amorphous polymer regions from a hard glassy state to a more flexible rubbery state without melting crystals.",
  },
  crystallinity: {
    term: "Crystallinity",
    simple: "How orderly and tightly packed a solid's molecules are.",
    definition:
      "Fraction of a material's structure exhibiting long-range periodic atomic or chain order, strongly affecting strength, barrier properties, and melting behavior.",
  },
  pyrolysis: {
    term: "Pyrolysis",
    simple: "Heating a material strongly without oxygen so it breaks apart.",
    definition:
      "Anaerobic thermal decomposition of organic materials into gases, condensable oils, and solid char.",
    href: "/transformations?process_category=decomposition",
    hrefLabel: "View decomposition pathways",
  },
  dissolution: {
    term: "Selective Dissolution",
    simple: "Dissolving a target polymer in solvent without breaking its chains.",
    definition:
      "Physical solvation of polymer chains that preserves covalent backbone integrity, enabling separation from additives or multilayer laminates.",
    href: "/transformations?process_category=dissolution",
    hrefLabel: "View dissolution pathways",
  },
  biodegradation: {
    term: "Biodegradation",
    simple: "Breakdown of material by microorganisms over time.",
    definition:
      "Enzymatic and microbial cleavage reducing molar mass into smaller compounds, biomass, CO₂/CH₄, and water under defined environmental conditions.",
    href: "/transformations?process_category=degradation",
    hrefLabel: "View degradation pathways",
  },
  "illustrative-pathway": {
    term: "Illustrative Pathway",
    simple: "A conceptual route shown for learning, not a proven factory process.",
    definition:
      "A conceptual or emerging transformation pathway included for scientific context where industrial-scale quantitative LCI data are not yet established.",
  },
};

export function GlossaryTooltip({
  entryKey,
  label,
}: {
  entryKey: keyof typeof GLOSSARY_ENTRIES;
  label?: string;
}) {
  const entry = GLOSSARY_ENTRIES[entryKey];
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!entry) return <span>{label || entryKey}</span>;

  return (
    <span
      className="relative inline-flex items-center gap-1"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 border-b border-dashed border-brand/60 text-left text-inherit hover:text-brand-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <span>{label || entry.term}</span>
        <HelpCircle className="h-3 w-3 shrink-0 text-ink-muted" aria-hidden="true" />
      </button>

      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-0 z-40 mb-2 w-64 rounded-[8px] border border-line-strong bg-surface p-3 text-left text-xs shadow-elevated"
        >
          <span className="block font-display text-xs font-semibold text-ink">{entry.term}</span>
          <span className="mt-1 block font-medium text-brand-fg">{entry.simple}</span>
          <span className="mt-1 block text-[11px] leading-relaxed text-ink-secondary">
            {entry.definition}
          </span>
          {entry.href && (
            <Link
              href={entry.href}
              className="mt-1.5 inline-block text-[11px] font-medium text-brand-fg hover:underline"
            >
              {entry.hrefLabel || "Learn more"} →
            </Link>
          )}
        </span>
      )}
    </span>
  );
}

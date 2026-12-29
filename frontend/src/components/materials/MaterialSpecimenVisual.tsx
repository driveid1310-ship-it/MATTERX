"use client";

import * as React from "react";

interface MaterialSpecimenVisualProps {
  categorySlug?: string;
  formula?: string | null;
  className?: string;
}

const SPECIMEN_META: Record<
  string,
  { bg: string; label: string }
> = {
  "plastics-polymers": {
    bg: "from-[#e9efe9] to-[#dce6df] dark:from-[#19231f] dark:to-[#131b18]",
    label: "Polymer Chain",
  },
  "metals-alloys": {
    bg: "from-[#eaeced] to-[#d9dde0] dark:from-[#1c2024] dark:to-[#14171a]",
    label: "Metallic Lattice",
  },
  "glass-ceramics": {
    bg: "from-[#eaf0f2] to-[#dae5e8] dark:from-[#182125] dark:to-[#12191c]",
    label: "Silicate Network",
  },
  "rubber-elastomers": {
    bg: "from-[#efeae4] to-[#e3dad0] dark:from-[#231f1b] dark:to-[#191613]",
    label: "Cross-Linked Elastomer",
  },
  composites: {
    bg: "from-[#e6e8ea] to-[#d6d9dc] dark:from-[#191c1f] dark:to-[#121417]",
    label: "Fibre-Matrix Weave",
  },
  "batteries-e-waste": {
    bg: "from-[#f3ebe4] to-[#e8dad0] dark:from-[#251d18] dark:to-[#1a1411]",
    label: "Electrochemical Cell",
  },
  "paper-cardboard": {
    bg: "from-[#f2ede4] to-[#e6ded0] dark:from-[#221f19] dark:to-[#181611]",
    label: "Cellulose Fibre Mat",
  },
  "wood-natural-fibres": {
    bg: "from-[#efe9df] to-[#e2d9c9] dark:from-[#211d16] dark:to-[#17140f]",
    label: "Lignocellulosic Grain",
  },
  textiles: {
    bg: "from-[#ecebe8] to-[#dedcd6] dark:from-[#1e1e1c] dark:to-[#151513]",
    label: "Woven Microstructure",
  },
  "organic-food-waste": {
    bg: "from-[#ebf0e8] to-[#dce5d7] dark:from-[#1a2118] dark:to-[#131811]",
    label: "Biogenic Matrix",
  },
  "chemicals-industrial": {
    bg: "from-[#eaeef0] to-[#dbe2e6] dark:from-[#191f23] dark:to-[#12171a]",
    label: "Molecular Reagent",
  },
};

export function MaterialSpecimenVisual({
  categorySlug = "plastics-polymers",
  formula,
  className = "",
}: MaterialSpecimenVisualProps) {
  const meta = SPECIMEN_META[categorySlug] ?? SPECIMEN_META["plastics-polymers"];

  return (
    <div
      className={`relative overflow-hidden border-b border-line bg-gradient-to-br ${meta.bg} ${className}`}
    >
      <svg
        viewBox="0 0 320 112"
        className="h-full w-full"
        fill="none"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Subtle scientific calibration grid */}
        <path
          d="M0 28H320M0 56H320M0 84H320M80 0V112M160 0V112M240 0V112"
          stroke="var(--text-primary)"
          strokeOpacity="0.08"
          strokeWidth="1"
        />

        {categorySlug === "metals-alloys" ? (
          <g className="text-brand-fg">
            {[60, 120, 180, 240].map((cx, i) => (
              <g key={cx}>
                <line x1={cx} y1={28} x2={cx + 30} y2={56} stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.4" />
                <line x1={cx + 30} y1={56} x2={cx} y2={84} stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.4" />
                <circle cx={cx} cy={28} r="5.5" fill="currentColor" fillOpacity="0.8" />
                <circle cx={cx + 30} cy={56} r={i === 1 ? "7" : "5.5"} fill={i === 1 ? "var(--accent-copper)" : "currentColor"} fillOpacity="0.85" />
                <circle cx={cx} cy={84} r="5.5" fill="currentColor" fillOpacity="0.7" />
              </g>
            ))}
          </g>
        ) : categorySlug === "composites" || categorySlug === "textiles" ? (
          <g>
            {[0, 1, 2, 3, 4].map((row) => (
              <line
                key={`r-${row}`}
                x1="24"
                y1={20 + row * 18}
                x2="296"
                y2={20 + row * 18}
                stroke="var(--text-primary)"
                strokeOpacity="0.18"
                strokeWidth="5"
                strokeDasharray="18 6"
              />
            ))}
            {[0, 1, 2, 3, 4, 5].map((col) => (
              <line
                key={`c-${col}`}
                x1={56 + col * 42}
                y1="8"
                x2={56 + col * 42}
                y2="104"
                stroke="var(--accent-primary)"
                strokeOpacity="0.45"
                strokeWidth="4.5"
              />
            ))}
          </g>
        ) : categorySlug === "glass-ceramics" ? (
          <g className="text-brand-fg">
            <polygon points="88,24 140,18 164,58 118,86 72,62" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" fill="currentColor" fillOpacity="0.08" />
            <polygon points="164,58 220,26 254,68 202,94" stroke="var(--accent-copper)" strokeOpacity="0.5" strokeWidth="1.5" fill="var(--accent-copper)" fillOpacity="0.08" />
            <circle cx="140" cy="18" r="4" fill="currentColor" />
            <circle cx="164" cy="58" r="5" fill="var(--accent-copper)" />
            <circle cx="220" cy="26" r="4" fill="currentColor" />
          </g>
        ) : categorySlug === "batteries-e-waste" ? (
          <g>
            <rect x="64" y="24" width="192" height="14" rx="2" fill="currentColor" className="text-brand-fg/30" />
            <rect x="64" y="48" width="192" height="10" rx="2" fill="var(--accent-copper)" fillOpacity="0.35" />
            <rect x="64" y="68" width="192" height="14" rx="2" fill="currentColor" className="text-ink/20" />
            <circle cx="110" cy="53" r="4" fill="var(--accent-copper)" />
            <circle cx="160" cy="53" r="4" fill="var(--accent-primary)" />
            <circle cx="210" cy="53" r="4" fill="var(--accent-copper)" />
          </g>
        ) : (
          /* Polymer / Elastomer / Biogenic molecular chain */
          <g className="text-brand-fg">
            <path
              d="M28 66 C 64 26, 98 92, 136 52 C 174 16, 212 88, 250 48 C 272 26, 286 42, 296 46"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeOpacity="0.65"
            />
            {[
              [60, 44, false],
              [104, 70, true],
              [148, 40, false],
              [194, 62, true],
              [238, 52, false],
              [278, 38, false],
            ].map(([x, y, accent], i) => (
              <circle
                key={i}
                cx={Number(x)}
                cy={Number(y)}
                r={accent ? 6.5 : 4.5}
                fill={accent ? "var(--accent-copper)" : "currentColor"}
                fillOpacity="0.9"
              />
            ))}
          </g>
        )}
      </svg>

      <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center justify-between gap-2">
        <span className="rounded bg-surface/85 px-2 py-0.5 text-[10px] font-medium text-ink-secondary backdrop-blur-sm">
          {meta.label}
        </span>
        {formula && (
          <span className="rounded bg-surface/85 px-2 py-0.5 font-mono text-[10px] text-ink backdrop-blur-sm">
            {formula}
          </span>
        )}
      </div>
    </div>
  );
}

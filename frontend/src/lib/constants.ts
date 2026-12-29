import type {
  EvidenceBasis,
  MaturityLevel,
  ProcessCategory,
  SafetyClassification,
} from "./types";

export const PROCESS_CATEGORY_META: Record<
  ProcessCategory,
  { label: string; shortDesc: string; colorClass: string }
> = {
  dissolution: {
    label: "Dissolution",
    shortDesc: "Selective solvent solvation preserving primary polymer chains without covalent backbone cleavage.",
    colorClass:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300",
  },
  degradation: {
    label: "Degradation",
    shortDesc: "Loss of molar mass and structural properties via UV, thermal oxidation, or moisture hydrolysis.",
    colorClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300",
  },
  decomposition: {
    label: "Decomposition",
    shortDesc: "Chemical or thermal cleavage into simpler molecules, biogas, oils, char, or acid gases.",
    colorClass:
      "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-500/40 dark:bg-orange-500/10 dark:text-orange-300",
  },
  separation: {
    label: "Separation",
    shortDesc: "Physical, mechanical, magnetic, optical, or selective-leach isolation of mixed fractions.",
    colorClass:
      "border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-500/40 dark:bg-indigo-500/10 dark:text-indigo-300",
  },
  recycling: {
    label: "Recycling",
    shortDesc: "Closed- or open-loop recovery into secondary raw materials, flakes, ingots, or cullet.",
    colorClass:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  transformation: {
    label: "Transformation",
    shortDesc: "Chemical, solvolytic, or catalytic conversion into distinct monomer or precursor feedstocks.",
    colorClass:
      "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-500/10 dark:text-teal-300",
  },
};

export const SAFETY_CLASS_META: Record<
  SafetyClassification,
  { label: string; colorClass: string }
> = {
  general_educational: {
    label: "General Educational",
    colorClass: "border-brand/35 bg-brand-soft text-brand-fg",
  },
  industrial_process: {
    label: "Industrial Facility Process",
    colorClass: "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  laboratory_process: {
    label: "Controlled Laboratory Process",
    colorClass: "border-warning/40 bg-warning-soft text-warning-fg",
  },
  hazardous_restricted: {
    label: "Hazardous / Restricted",
    colorClass: "border-hazard/45 bg-hazard-soft text-hazard-fg",
  },
  unknown_insufficient: {
    label: "Unknown / Insufficient Data",
    colorClass: "border-line-strong bg-subtle text-ink-secondary",
  },
};

export const EVIDENCE_BASIS_META: Record<
  EvidenceBasis,
  { label: string; colorClass: string }
> = {
  industrially_practiced: {
    label: "Industrially Practiced",
    colorClass: "border-brand/35 bg-brand-soft text-brand-fg",
  },
  experimentally_documented: {
    label: "Experimentally Documented",
    colorClass: "border-brand/30 bg-brand-soft/80 text-brand-fg",
  },
  literature_review: {
    label: "Literature Review",
    colorClass: "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  illustrative_pathway: {
    label: "Illustrative / Conceptual Pathway",
    colorClass: "border-warning/40 bg-warning-soft text-warning-fg",
  },
  insufficient_evidence: {
    label: "Insufficient Evidence",
    colorClass: "border-line-strong bg-subtle text-ink-secondary",
  },
};

export const MATURITY_LABELS: Record<MaturityLevel, string> = {
  commercial: "Commercial",
  industrial: "Industrial",
  laboratory: "Laboratory",
  emerging: "Emerging / Pilot",
  conceptual: "Conceptual",
};

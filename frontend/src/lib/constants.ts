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
    colorClass: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  },
  degradation: {
    label: "Degradation",
    shortDesc: "Loss of molar mass and structural properties via UV, thermal oxidation, or moisture hydrolysis.",
    colorClass: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  decomposition: {
    label: "Decomposition",
    shortDesc: "Chemical or thermal cleavage into simpler molecules, biogas, oils, char, or acid gases.",
    colorClass: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  },
  separation: {
    label: "Separation",
    shortDesc: "Physical, mechanical, magnetic, optical, or selective-leach isolation of mixed fractions.",
    colorClass: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  },
  recycling: {
    label: "Recycling",
    shortDesc: "Closed- or open-loop recovery into secondary raw materials, flakes, ingots, or cullet.",
    colorClass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  },
  transformation: {
    label: "Transformation",
    shortDesc: "Chemical, solvolytic, or catalytic conversion into distinct monomer or precursor feedstocks.",
    colorClass: "border-teal-500/40 bg-teal-500/10 text-teal-300",
  },
};

export const SAFETY_CLASS_META: Record<
  SafetyClassification,
  { label: string; colorClass: string }
> = {
  general_educational: {
    label: "General Educational",
    colorClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  industrial_process: {
    label: "Industrial Facility Process",
    colorClass: "border-sky-500/35 bg-sky-500/10 text-sky-300",
  },
  laboratory_process: {
    label: "Controlled Laboratory Process",
    colorClass: "border-amber-500/35 bg-amber-500/10 text-amber-300",
  },
  hazardous_restricted: {
    label: "Hazardous / Restricted",
    colorClass: "border-rose-500/45 bg-rose-500/15 text-rose-300",
  },
  unknown_insufficient: {
    label: "Unknown / Insufficient Data",
    colorClass: "border-slate-500/40 bg-slate-500/15 text-slate-300",
  },
};

export const EVIDENCE_BASIS_META: Record<
  EvidenceBasis,
  { label: string; colorClass: string }
> = {
  industrially_practiced: {
    label: "Industrially Practiced",
    colorClass: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
  },
  experimentally_documented: {
    label: "Experimentally Documented",
    colorClass: "border-teal-500/35 bg-teal-500/10 text-teal-300",
  },
  literature_review: {
    label: "Literature Review",
    colorClass: "border-sky-500/35 bg-sky-500/10 text-sky-300",
  },
  illustrative_pathway: {
    label: "Illustrative / Conceptual Pathway",
    colorClass: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  },
  insufficient_evidence: {
    label: "Insufficient Evidence",
    colorClass: "border-slate-500/40 bg-slate-500/10 text-slate-300",
  },
};

export const MATURITY_LABELS: Record<MaturityLevel, string> = {
  commercial: "Commercial",
  industrial: "Industrial",
  laboratory: "Laboratory",
  emerging: "Emerging / Pilot",
  conceptual: "Conceptual",
};

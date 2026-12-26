import Link from "next/link";
import { ArrowRight, GitBranch, ShieldAlert } from "lucide-react";
import { SAFETY_CLASS_META } from "@/lib/constants";
import type { MaterialSummary } from "@/lib/types";
import { Badge } from "@/components/ui";

export function MaterialCard({ material }: { material: MaterialSummary }) {
  const safety = SAFETY_CLASS_META[material.safety_classification] || SAFETY_CLASS_META.general_educational;

  return (
    <Link
      href={`/materials/${material.slug}`}
      className="group flex h-full flex-col justify-between rounded-lg border border-line bg-surface p-4 shadow-panel transition-colors hover:border-brand"
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-fg">
            {material.category_name}
          </span>
          {material.resin_identification_code && (
            <Badge variant="cyan">{material.resin_identification_code}</Badge>
          )}
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-ink group-hover:text-brand-fg sm:text-base">
            {material.name}
          </h3>
          {(material.chemical_formula || material.cas_number) && (
            <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-muted">
              {material.chemical_formula && <span>{material.chemical_formula}</span>}
              {material.cas_number && <span>CAS {material.cas_number}</span>}
            </div>
          )}
        </div>

        <p className="line-clamp-3 text-xs leading-relaxed text-ink-secondary">{material.summary}</p>
      </div>

      <div className="mt-4 space-y-2.5 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium ${safety.colorClass}`}
          >
            {material.safety_classification === "hazardous_restricted" && (
              <ShieldAlert className="h-3 w-3" />
            )}
            {safety.label}
          </span>
          <Badge>Evidence: {material.evidence_quality}</Badge>
        </div>

        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <GitBranch className="h-3.5 w-3.5 text-brand-fg" />
            {material.routes_count} documented {material.routes_count === 1 ? "route" : "routes"}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-brand-fg transition-transform group-hover:translate-x-0.5">
            Profile <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

import Link from "next/link";
import { ArrowRight, GitBranch, ShieldAlert } from "lucide-react";
import { SAFETY_CLASS_META } from "@/lib/constants";
import type { MaterialSummary } from "@/lib/types";
import { MaterialSpecimenVisual } from "@/components/materials/MaterialSpecimenVisual";
import { Badge } from "@/components/ui";

function formatLabel(raw: string): string {
  return raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function MaterialCard({ material }: { material: MaterialSummary }) {
  const safety = SAFETY_CLASS_META[material.safety_classification] || SAFETY_CLASS_META.general_educational;

  return (
    <Link
      href={`/materials/${material.slug}`}
      className="group flex h-full flex-col justify-between overflow-hidden rounded-[4px] border border-line bg-surface transition-colors duration-150 hover:border-brand/60"
    >
      <div>
        <MaterialSpecimenVisual
          categorySlug={material.category}
          formula={material.chemical_formula}
          className="h-32 transition-all duration-300 group-hover:saturate-[1.12] sm:h-36"
        />

        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.13em] text-brand-fg">
              {material.category_name}
            </span>
            {material.resin_identification_code && (
              <Badge variant="copper">{material.resin_identification_code}</Badge>
            )}
          </div>

          <div>
            <h3 className="font-display text-base font-semibold leading-snug tracking-tight text-ink transition-colors group-hover:text-brand-fg sm:text-lg">
              {material.name}
            </h3>
            {material.cas_number && (
              <div className="mt-1 font-mono text-[11px] text-ink-muted">
                CAS {material.cas_number}
              </div>
            )}
          </div>

          <p className="line-clamp-3 text-xs leading-relaxed text-ink-secondary sm:text-[13px]">{material.summary}</p>
        </div>
      </div>

      <div className="space-y-3 border-t border-line bg-canvas/50 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium ${safety.colorClass}`}
          >
            {material.safety_classification === "hazardous_restricted" && (
              <ShieldAlert className="h-3 w-3" />
            )}
            {safety.label}
          </span>
          <Badge>Evidence: {formatLabel(material.evidence_quality)}</Badge>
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

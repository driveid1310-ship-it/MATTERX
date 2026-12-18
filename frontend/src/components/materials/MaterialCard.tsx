import Link from "next/link";
import { ArrowRight, GitBranch, ShieldAlert } from "lucide-react";
import { SAFETY_CLASS_META } from "@/lib/constants";
import type { MaterialSummary } from "@/lib/types";
import { Badge, Card, CardContent } from "@/components/ui";

export function MaterialCard({ material }: { material: MaterialSummary }) {
  const safety = SAFETY_CLASS_META[material.safety_classification] || SAFETY_CLASS_META.general_educational;

  return (
    <Link href={`/materials/${material.slug}`} className="group block h-full">
      <Card className="flex h-full flex-col transition-all duration-150 hover:border-teal-500/45 hover:shadow-glow">
        <CardContent className="flex h-full flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-teal-400">
                {material.category_name}
              </span>
              {material.resin_identification_code && (
                <Badge variant="cyan">{material.resin_identification_code}</Badge>
              )}
            </div>

            <div>
              <h3 className="font-display text-base font-semibold text-slate-100 group-hover:text-teal-300">
                {material.name}
              </h3>
              {(material.chemical_formula || material.cas_number) && (
                <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                  {material.chemical_formula && <span>{material.chemical_formula}</span>}
                  {material.cas_number && <span>CAS {material.cas_number}</span>}
                </div>
              )}
            </div>

            <p className="line-clamp-3 text-xs leading-relaxed text-slate-400">{material.summary}</p>
          </div>

          <div className="space-y-2.5 border-t border-slate-800/80 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${safety.colorClass}`}
              >
                {material.safety_classification === "hazardous_restricted" && (
                  <ShieldAlert className="h-3 w-3" />
                )}
                {safety.label}
              </span>
              <Badge>Evidence: {material.evidence_quality}</Badge>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <GitBranch className="h-3.5 w-3.5 text-teal-400" />
                {material.routes_count} documented {material.routes_count === 1 ? "route" : "routes"}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-teal-400 group-hover:translate-x-0.5 transition-transform">
                Profile <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

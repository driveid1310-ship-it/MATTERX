import { formatUnit } from "@/lib/units";
import type { EnvironmentalMetric } from "@/lib/types";
import { Badge } from "@/components/ui";

export function ScientificMetricCard({ metric }: { metric: EnvironmentalMetric }) {
  const unitDisplay = formatUnit(metric.unit);

  return (
    <div className="rounded-lg border border-line bg-subtle/40 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-ink">{metric.metric_name}</span>
        <Badge variant={metric.is_verified_quantitative ? "emerald" : "teal"}>
          {metric.is_verified_quantitative
            ? "Verified Quantitative LCI"
            : "Qualitative / Bounds Unknown"}
        </Badge>
      </div>

      {metric.is_verified_quantitative &&
      metric.value_numeric !== null &&
      metric.value_numeric !== undefined ? (
        <div className="mt-2.5 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 font-mono text-sm font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/25 dark:text-emerald-300">
          {metric.value_numeric} {unitDisplay}
        </div>
      ) : (
        <div className="mt-2 text-[11px] font-medium text-ink-muted">
          Quantitative value unavailable under uniform system boundaries.
        </div>
      )}

      <div className="mt-2 text-[11px] text-ink-muted">
        Boundary / Scope: <span className="text-ink-secondary">{metric.scope}</span>
        {metric.geographic_scope ? ` · Geography: ${metric.geographic_scope}` : ""}
      </div>

      <p className="mt-2 leading-relaxed text-ink-secondary">{metric.qualitative_assessment}</p>
      <p className="mt-2 text-[11px] text-amber-800 dark:text-amber-300/90">
        Uncertainty: {metric.uncertainty_note}
      </p>
    </div>
  );
}

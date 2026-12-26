"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MaterialComposition } from "@/lib/types";

export function MaterialCompositionChart({
  compositions,
}: {
  compositions: MaterialComposition[];
}) {
  const chartData = compositions
    .filter((c) => c.percentage_min !== null || c.percentage_max !== null)
    .map((c) => {
      const min = c.percentage_min ?? 0;
      const max = c.percentage_max ?? min;
      return {
        name: c.component_name.length > 26 ? `${c.component_name.slice(0, 24)}…` : c.component_name,
        fullName: c.component_name,
        midpoint: Number(((min + max) / 2).toFixed(1)),
        rangeLabel: `${min}–${max} ${c.unit}`,
        isKnown: c.is_known,
      };
    });

  if (chartData.length === 0) return null;

  return (
    <div className="rounded-lg border border-line bg-subtle/40 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-ink-secondary">
          Reported Composition Share (Midpoint of Curated Range, % wt)
        </h4>
        <span className="text-[11px] text-ink-muted">
          Teal: characterized components · Amber: variable / additive fractions
        </span>
      </div>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} stroke="var(--text-muted)" fontSize={11} unit="%" />
            <YAxis type="category" dataKey="name" width={175} stroke="var(--text-secondary)" fontSize={11} />
            <Tooltip
              cursor={{ fill: "rgba(15, 118, 110, 0.08)" }}
              contentStyle={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-default)",
                borderRadius: "6px",
                fontSize: "12px",
                color: "var(--text-primary)",
              }}
              formatter={(_val, _name, item) => [
                item?.payload?.rangeLabel ?? "",
                item?.payload?.fullName ?? "Component",
              ]}
            />
            <Bar dataKey="midpoint" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, idx) => (
                <Cell key={idx} fill={entry.isKnown ? "#0f766e" : "#d97706"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

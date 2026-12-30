"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { RelatedMaterialItem } from "@/lib/types";

export function MaterialRelationshipGraph({
  centerName,
  centerSlug,
  related,
}: {
  centerName: string;
  centerSlug: string;
  related: RelatedMaterialItem[];
}) {
  const router = useRouter();
  if (related.length === 0) return null;

  const cx = 300;
  const cy = 140;
  const rx = 200;
  const ry = 95;
  const nodes = related.slice(0, 6);

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-canvas p-2">
      <svg
        viewBox="0 0 600 280"
        className="h-auto w-full max-h-[260px]"
        role="img"
        aria-label={`Relationship network for ${centerName}`}
      >
        {nodes.map((rel, idx) => {
          const angle = (idx / nodes.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(angle) * rx;
          const y = cy + Math.sin(angle) * ry;
          return (
            <line
              key={`edge-${rel.id}`}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="var(--border-strong)"
              strokeWidth={1.5}
              strokeDasharray={rel.routes_count > 0 ? undefined : "4 4"}
            />
          );
        })}

        {/* Center node */}
        <g>
          <rect
            x={cx - 72}
            y={cy - 22}
            width={144}
            height={44}
            rx={8}
            fill="var(--accent-primary)"
            fillOpacity={0.18}
            stroke="var(--accent-primary)"
            strokeWidth={2}
          />
          <text
            x={cx}
            y={cy - 2}
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize={11}
            fontWeight={700}
            className="font-display"
          >
            {centerName.length > 20 ? centerName.slice(0, 18) + "…" : centerName}
          </text>
          <text
            x={cx}
            y={cy + 13}
            textAnchor="middle"
            fill="var(--text-muted)"
            fontSize={9}
            className="font-mono"
          >
            {centerSlug.toUpperCase()}
          </text>
        </g>

        {/* Neighbor nodes */}
        {nodes.map((rel, idx) => {
          const angle = (idx / nodes.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(angle) * rx;
          const y = cy + Math.sin(angle) * ry;
          return (
            <g
              key={rel.id}
              onClick={() => router.push(`/materials/${rel.slug}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  router.push(`/materials/${rel.slug}`);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <rect
                x={x - 64}
                y={y - 20}
                width={128}
                height={40}
                rx={7}
                fill="var(--bg-surface)"
                stroke="var(--border-strong)"
                strokeWidth={1.25}
              />
              <text
                x={x}
                y={y - 2}
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize={10}
                fontWeight={600}
              >
                {rel.name.length > 18 ? rel.name.slice(0, 16) + "…" : rel.name}
              </text>
              <text
                x={x}
                y={y + 12}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize={8.5}
                className="font-mono"
              >
                {rel.routes_count} {rel.routes_count === 1 ? "route" : "routes"}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

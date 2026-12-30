"use client";

import * as React from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Download } from "lucide-react";
import { EVIDENCE_BASIS_META, PROCESS_CATEGORY_META } from "@/lib/constants";
import type { EvidenceBasis, ProcessCategory, TransformationRouteDetail } from "@/lib/types";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildStandalonePathwaySvg(route: TransformationRouteDetail): string {
  const nodes = route.graph_metadata?.nodes || [];
  const edges = route.graph_metadata?.edges || [];
  const boxW = 220;
  const boxH = 82;
  const padX = 56;
  const padTop = 76;
  const padBottom = 56;

  const positioned = nodes.map((n) => ({
    ...n,
    px: Math.round(n.x * 1.5),
    py: n.y,
  }));
  const maxX = positioned.length ? Math.max(...positioned.map((n) => n.px)) : 300;
  const maxY = positioned.length ? Math.max(...positioned.map((n) => n.py)) : 120;
  const width = Math.max(760, maxX + boxW + padX * 2);
  const height = Math.max(320, maxY + boxH + padTop + padBottom);
  const byId = new Map(positioned.map((n) => [n.id, n]));

  const nodeColors: Record<string, { fill: string; stroke: string; badge: string }> = {
    input: { fill: "#F0F9FF", stroke: "#0284C7", badge: "#0369A1" },
    process: { fill: "#ECFEFA", stroke: "#0D9488", badge: "#0F766E" },
    intermediate: { fill: "#FFFBEB", stroke: "#D97706", badge: "#B45309" },
    output: { fill: "#ECFDF5", stroke: "#059669", badge: "#047857" },
  };

  const edgeLines = edges
    .map((e) => {
      const s = byId.get(e.source);
      const t = byId.get(e.target);
      if (!s || !t) return "";
      const x1 = s.px + padX + boxW;
      const y1 = s.py + padTop + boxH / 2;
      const x2 = t.px + padX;
      const y2 = t.py + padTop + boxH / 2;
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2 - 8;
      const isIllustrative = e.evidence_basis === "illustrative_pathway";
      const stroke = isIllustrative ? "#B45309" : "#0D9488";
      const dash = isIllustrative ? ' stroke-dasharray="6 4"' : "";
      const marker = isIllustrative ? "url(#arrow-amber)" : "url(#arrow-teal)";
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="2"${dash} marker-end="${marker}" />` +
        `<rect x="${midX - 58}" y="${midY - 11}" width="116" height="16" rx="3" fill="#FFFFFF" fill-opacity="0.92" />` +
        `<text x="${midX}" y="${midY + 1}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="10" fill="#1E293B">${escapeXml((e.label || "").slice(0, 26))}</text>`;
    })
    .join("\n");

  const nodeRects = positioned
    .map((n) => {
      const c = nodeColors[n.type] || nodeColors.process;
      const x = n.px + padX;
      const y = n.py + padTop;
      return `<g>
  <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="8" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.5" />
  <text x="${x + 12}" y="${y + 20}" font-family="Inter,Arial,sans-serif" font-size="9" font-weight="700" fill="${c.badge}">${escapeXml(`${n.type.toUpperCase()} · ${n.category}`)}</text>
  <text x="${x + 12}" y="${y + 42}" font-family="Space Grotesk,Inter,Arial,sans-serif" font-size="12" font-weight="600" fill="#0F172A">${escapeXml(n.label.slice(0, 30))}</text>
  <text x="${x + 12}" y="${y + 62}" font-family="Inter,Arial,sans-serif" font-size="10.5" fill="#475569">${escapeXml((n.subtitle || "").slice(0, 34))}</text>
</g>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <marker id="arrow-teal" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
      <path d="M0,0 L0,6 L9,3 z" fill="#0D9488" />
    </marker>
    <marker id="arrow-amber" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
      <path d="M0,0 L0,6 L9,3 z" fill="#B45309" />
    </marker>
  </defs>
  <rect width="${width}" height="${height}" fill="#FFFFFF" />
  <text x="${padX}" y="30" font-family="Space Grotesk,Inter,Arial,sans-serif" font-size="16" font-weight="700" fill="#0F172A">${escapeXml(route.title)}</text>
  <text x="${padX}" y="49" font-family="Inter,Arial,sans-serif" font-size="11" fill="#475569">${escapeXml(`MATTERX Pathway Export · Evidence: ${route.evidence_basis} · Maturity: ${route.maturity_level}`)}</text>
  ${edgeLines}
  ${nodeRects}
  <text x="${padX}" y="${height - 20}" font-family="Inter,Arial,sans-serif" font-size="10" fill="#64748B">Non-operational scientific diagram exported from MATTERX (https://matterx.vercel.app). Solid = documented; dashed = illustrative.</text>
</svg>`;
}

interface PathwayNodePayload extends Record<string, unknown> {
  label: string;
  subtitle: string;
  kind: "input" | "process" | "intermediate" | "output";
  category: string;
}

function PathwayNode({ data, selected }: NodeProps<Node<PathwayNodePayload>>) {
  const accentMap = {
    input:
      "border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-500/50 dark:bg-sky-950/60 dark:text-sky-100",
    process:
      "border-brand/70 bg-brand-soft text-ink dark:border-brand/60 dark:bg-brand/15 dark:text-ink",
    intermediate:
      "border-copper/60 bg-copper-soft text-ink dark:border-copper/50 dark:bg-copper/15 dark:text-ink",
    output:
      "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-500/55 dark:bg-emerald-950/60 dark:text-emerald-100",
  };
  const style = accentMap[data.kind] || accentMap.process;

  return (
    <div
      className={`min-w-[190px] max-w-[220px] rounded-lg border px-3 py-2.5 shadow-panel transition-all ${style} ${
        selected ? "ring-2 ring-brand" : ""
      }`}
    >
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-brand" />
      <div className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
        {data.kind} · {data.category}
      </div>
      <div className="mt-1 font-display text-xs font-semibold leading-snug">
        {data.label}
      </div>
      <div className="mt-1 text-[11px] opacity-85">{data.subtitle}</div>
      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-brand" />
    </div>
  );
}

const NODE_TYPES = {
  pathwayNode: PathwayNode,
};

export interface SelectedGraphItem {
  kind: "node" | "edge";
  title: string;
  subtitle: string;
  processCategory?: ProcessCategory;
  evidenceBasis?: EvidenceBasis;
}

export function TransformationGraph({
  route,
  onSelectItem,
}: {
  route: TransformationRouteDetail;
  onSelectItem: (item: SelectedGraphItem) => void;
}) {
  const nodes: Node<PathwayNodePayload>[] = React.useMemo(
    () =>
      (route.graph_metadata?.nodes || []).map((n) => ({
        id: n.id,
        type: "pathwayNode",
        position: { x: Math.round(n.x * 1.5), y: n.y },
        data: {
          label: n.label,
          subtitle: n.subtitle,
          kind: n.type,
          category: n.category,
        },
      })),
    [route]
  );

  const edges: Edge[] = React.useMemo(
    () =>
      (route.graph_metadata?.edges || []).map((e) => {
        const isIllustrative = e.evidence_basis === "illustrative_pathway";
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label,
          animated: !isIllustrative,
          style: {
            stroke: isIllustrative ? "var(--accent-copper)" : "var(--accent-primary)",
            strokeWidth: 2,
            strokeDasharray: isIllustrative ? "6 4" : undefined,
          },
          labelStyle: { fill: "var(--text-primary)", fontSize: 10.5, fontWeight: 500 },
          labelBgStyle: { fill: "var(--bg-surface)", fillOpacity: 0.95 },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 4,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isIllustrative ? "var(--accent-copper)" : "var(--accent-primary)",
          },
          data: {
            processCategory: e.process_category,
            evidenceBasis: e.evidence_basis,
            edgeLabel: e.label,
          },
        };
      }),
    [route]
  );

  const handleExportSvg = React.useCallback(() => {
    const svg = buildStandalonePathwaySvg(route);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${route.slug}-pathway.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [route]);

  const handleExportPng = React.useCallback(() => {
    const svg = buildStandalonePathwaySvg(route);
    const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        const pngUrl = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = pngUrl;
        link.download = `${route.slug}-pathway.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  }, [route]);

  return (
    <div className="relative h-[340px] w-full overflow-hidden rounded-lg border border-line bg-canvas sm:h-[440px]">
      <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleExportSvg}
          className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface/95 px-2.5 py-1.5 text-[11px] font-medium text-ink shadow-sm transition-colors hover:border-brand/50 hover:text-brand-fg"
          title="Download standalone SVG diagram"
          aria-label="Download pathway diagram as SVG"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">SVG</span>
        </button>
        <button
          type="button"
          onClick={handleExportPng}
          className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface/95 px-2.5 py-1.5 text-[11px] font-medium text-ink shadow-sm transition-colors hover:border-brand/50 hover:text-brand-fg"
          title="Download high-resolution PNG diagram"
          aria-label="Download pathway diagram as PNG"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">PNG</span>
        </button>
      </div>
      <ReactFlow
        key={route.id}
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        minZoom={0.2}
        fitView
        fitViewOptions={{ padding: 0.16 }}
        onNodeClick={(_evt, node) => {
          onSelectItem({
            kind: "node",
            title: node.data.label,
            subtitle: `${node.data.kind.toUpperCase()} — ${node.data.subtitle}`,
          });
        }}
        onEdgeClick={(_evt, edge) => {
          const procCat = edge.data?.processCategory as ProcessCategory | undefined;
          const evBasis = edge.data?.evidenceBasis as EvidenceBasis | undefined;
          onSelectItem({
            kind: "edge",
            title: String(edge.data?.edgeLabel || edge.label || "Process Transition"),
            subtitle: `${procCat ? PROCESS_CATEGORY_META[procCat]?.label : "Transition"} (${
              evBasis ? EVIDENCE_BASIS_META[evBasis]?.label : ""
            })`,
            processCategory: procCat,
            evidenceBasis: evBasis,
          });
        }}
      >
        <Background color="var(--border-default)" gap={24} />
        <Controls />
        <MiniMap
          className="!hidden sm:!block"
          nodeColor="var(--accent-primary)"
          nodeStrokeColor="var(--accent-primary-hover)"
          maskColor="rgba(15, 23, 42, 0.12)"
        />
      </ReactFlow>
    </div>
  );
}

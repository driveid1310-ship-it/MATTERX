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
import { EVIDENCE_BASIS_META, PROCESS_CATEGORY_META } from "@/lib/constants";
import type { EvidenceBasis, ProcessCategory, TransformationRouteDetail } from "@/lib/types";

interface PathwayNodePayload extends Record<string, unknown> {
  label: string;
  subtitle: string;
  kind: "input" | "process" | "intermediate" | "output";
  category: string;
}

function PathwayNode({ data, selected }: NodeProps<Node<PathwayNodePayload>>) {
  const accentMap = {
    input: "border-sky-500/50 bg-sky-950/40 text-sky-200",
    process: "border-teal-500/60 bg-teal-950/40 text-teal-200",
    intermediate: "border-cyan-500/50 bg-cyan-950/35 text-cyan-200",
    output: "border-emerald-500/55 bg-emerald-950/40 text-emerald-200",
  };
  const style = accentMap[data.kind] || accentMap.process;

  return (
    <div
      className={`min-w-[190px] max-w-[215px] rounded-xl border px-3 py-2.5 shadow-lg transition-all ${style} ${
        selected ? "ring-2 ring-teal-400" : ""
      }`}
    >
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-teal-400" />
      <div className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
        {data.kind} · {data.category}
      </div>
      <div className="mt-1 font-display text-xs font-semibold leading-snug text-slate-100">
        {data.label}
      </div>
      <div className="mt-1 text-[11px] text-slate-300/85">{data.subtitle}</div>
      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-teal-400" />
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
            stroke: isIllustrative ? "#f59e0b" : "#14b8a6",
            strokeWidth: 2,
            strokeDasharray: isIllustrative ? "6 4" : undefined,
          },
          labelStyle: { fill: "#e2e8f0", fontSize: 10.5, fontWeight: 500 },
          labelBgStyle: { fill: "#0c1118", fillOpacity: 0.94 },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 4,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isIllustrative ? "#f59e0b" : "#14b8a6",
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

  return (
    <div className="h-[340px] w-full overflow-hidden rounded-xl border border-slate-800 bg-graphite-950 sm:h-[420px]">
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
        <Background color="rgba(148, 163, 184, 0.14)" gap={24} />
        <Controls />
        <MiniMap
          className="!hidden sm:!block !border !border-slate-700 !bg-graphite-900"
          nodeColor="#2dd4bf"
          nodeStrokeColor="#0f766e"
          maskColor="rgba(10, 14, 22, 0.72)"
        />
      </ReactFlow>
    </div>
  );
}

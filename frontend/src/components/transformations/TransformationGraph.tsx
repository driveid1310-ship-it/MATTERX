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

  return (
    <div className="h-[340px] w-full overflow-hidden rounded-lg border border-line bg-canvas sm:h-[440px]">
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

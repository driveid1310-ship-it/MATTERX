import * as React from "react";
import { AlertTriangle, FlaskConical, Info, Loader2, ShieldAlert } from "lucide-react";
import type { SafetyClassification } from "@/lib/types";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-800/70 ${className}`} />;
}

export function LoadingPanel({ label = "Loading scientific data..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-800 bg-graphite-900/60 px-6 py-14 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-teal-400" />
      <p className="text-sm text-slate-400">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-700/80 bg-graphite-900/50 px-6 py-12 text-center">
      <div className="rounded-full border border-slate-700 bg-slate-800/80 p-3 text-slate-400">
        <FlaskConical className="h-5 w-5" />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="font-display text-sm font-semibold text-slate-200">{title}</h3>
        <p className="text-xs leading-relaxed text-slate-400">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load requested data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-rose-500/35 bg-rose-950/20 p-5 text-sm">
      <div className="flex items-center gap-2 font-medium text-rose-300">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>{title}</span>
      </div>
      <p className="text-xs leading-relaxed text-rose-200/80">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/25"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function SafetyBanner({
  classification,
  message,
}: {
  classification?: SafetyClassification | string;
  message: string;
}) {
  const isHazardous = classification === "hazardous_restricted";
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 text-xs leading-relaxed ${
        isHazardous
          ? "border-rose-500/45 bg-rose-950/25 text-rose-200"
          : "border-amber-500/35 bg-amber-950/20 text-amber-100/90"
      }`}
    >
      {isHazardous ? (
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      )}
      <div>{message}</div>
    </div>
  );
}

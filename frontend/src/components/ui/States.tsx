import * as React from "react";
import { AlertTriangle, FlaskConical, Info, Loader2, ShieldAlert } from "lucide-react";
import type { SafetyClassification } from "@/lib/types";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-subtle ${className}`} />;
}

export function LoadingPanel({ label = "Loading scientific data..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-line bg-surface px-6 py-14 text-center">
      <Loader2 className="h-5 w-5 animate-spin text-brand-fg" />
      <p className="text-sm text-ink-muted">{label}</p>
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
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <div className="rounded-md border border-line bg-subtle p-2.5 text-ink-muted">
        <FlaskConical className="h-5 w-5" />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="font-display text-sm font-semibold text-ink">{title}</h3>
        <p className="text-xs leading-relaxed text-ink-muted">{description}</p>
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
    <div
      role="alert"
      className="flex flex-col items-start gap-2.5 rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm dark:border-rose-500/40 dark:bg-rose-950/30"
    >
      <div className="flex items-center gap-2 font-medium text-rose-800 dark:text-rose-300">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>{title}</span>
      </div>
      <p className="text-xs leading-relaxed text-rose-700 dark:text-rose-200/85">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-rose-300 bg-white px-3 py-1 text-xs font-medium text-rose-800 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25"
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
      role="note"
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-xs leading-relaxed ${
        isHazardous
          ? "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/45 dark:bg-rose-950/30 dark:text-rose-200"
          : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/25 dark:text-amber-100"
      }`}
    >
      {isHazardous ? (
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
      )}
      <div>{message}</div>
    </div>
  );
}

import * as React from "react";
import { AlertTriangle, FlaskConical, Info, Loader2, ShieldAlert } from "lucide-react";
import type { SafetyClassification } from "@/lib/types";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-[8px] bg-subtle ${className}`} />;
}

export function LoadingPanel({ label = "Loading scientific data..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[8px] border border-line bg-surface px-6 py-14 text-center">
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
    <div className="flex flex-col items-center justify-center gap-3 rounded-[8px] border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <div className="rounded-[8px] border border-line bg-subtle p-2.5 text-ink-muted">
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
      className="flex flex-col items-start gap-2.5 rounded-[8px] border border-hazard/40 bg-hazard-soft p-4 text-sm"
    >
      <div className="flex items-center gap-2 font-medium text-hazard-fg">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>{title}</span>
      </div>
      <p className="text-xs leading-relaxed text-ink-secondary">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-[8px] border border-hazard/40 bg-surface px-3 py-1.5 text-xs font-medium text-hazard-fg transition-colors duration-150 hover:bg-hazard/20"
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
      className={`flex items-start gap-3 rounded-[8px] border px-4 py-3 text-xs leading-relaxed ${
        isHazardous
          ? "border-hazard/45 bg-hazard-soft text-hazard-fg"
          : "border-warning/40 bg-warning-soft text-warning-fg"
      }`}
    >
      {isHazardous ? (
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-hazard" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
      )}
      <div className="text-ink">{message}</div>
    </div>
  );
}

import * as React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "teal"
    | "sage"
    | "copper"
    | "cyan"
    | "emerald"
    | "amber"
    | "warning"
    | "rose"
    | "hazard"
    | "sky";
}

const BADGE_CLASSES: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "border-line bg-subtle text-ink-secondary",
  teal: "border-brand/35 bg-brand-soft text-brand-fg",
  sage: "border-brand/35 bg-brand-soft text-brand-fg",
  copper: "border-warning/35 bg-warning-soft text-warning-fg",
  warning: "border-warning/35 bg-warning-soft text-warning-fg",
  cyan: "border-brand/35 bg-brand-soft text-brand-fg",
  emerald: "border-brand/35 bg-brand-soft text-brand-fg",
  amber: "border-warning/35 bg-warning-soft text-warning-fg",
  rose: "border-hazard/40 bg-hazard-soft text-hazard-fg",
  hazard: "border-hazard/40 bg-hazard-soft text-hazard-fg",
  sky: "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300",
};

export function Badge({ className = "", variant = "default", children, ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[11px] font-medium tracking-wide ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

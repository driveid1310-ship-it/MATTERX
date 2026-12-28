import * as React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "teal" | "sage" | "copper" | "cyan" | "emerald" | "amber" | "rose" | "sky";
}

const BADGE_CLASSES: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default:
    "border-line bg-subtle text-ink-secondary",
  teal:
    "border-brand/25 bg-brand-soft text-brand-fg",
  sage:
    "border-brand/25 bg-brand-soft text-brand-fg",
  copper:
    "border-copper/30 bg-copper-soft text-copper",
  cyan:
    "border-sky-300 bg-sky-50 text-sky-800 dark:border-cyan-500/35 dark:bg-cyan-500/10 dark:text-cyan-300",
  emerald:
    "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-300",
  amber:
    "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200",
  rose:
    "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300",
  sky:
    "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/35 dark:bg-sky-500/10 dark:text-sky-300",
};

export function Badge({ className = "", variant = "default", children, ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium tracking-wide ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

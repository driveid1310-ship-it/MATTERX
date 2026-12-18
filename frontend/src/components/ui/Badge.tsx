import * as React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "teal" | "cyan" | "emerald" | "amber" | "rose" | "sky";
}

const BADGE_CLASSES: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "border-slate-700/80 bg-slate-800/70 text-slate-300",
  teal: "border-teal-500/35 bg-teal-500/10 text-teal-300",
  cyan: "border-cyan-500/35 bg-cyan-500/10 text-cyan-300",
  emerald: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
  amber: "border-amber-500/40 bg-amber-500/12 text-amber-200",
  rose: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  sky: "border-sky-500/35 bg-sky-500/10 text-sky-300",
};

export function Badge({ className = "", variant = "default", children, ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

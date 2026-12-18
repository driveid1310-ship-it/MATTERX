import * as React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-teal-500 text-slate-950 font-medium hover:bg-teal-400 focus-visible:ring-2 focus-visible:ring-teal-400/70 disabled:bg-teal-500/40 disabled:text-slate-900/70",
  secondary:
    "border border-slate-700/80 bg-graphite-800/90 text-slate-100 hover:border-teal-500/50 hover:bg-graphite-700 focus-visible:ring-2 focus-visible:ring-teal-400/50",
  ghost:
    "text-slate-300 hover:bg-slate-800/70 hover:text-white focus-visible:ring-2 focus-visible:ring-teal-400/40",
  danger:
    "border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 focus-visible:ring-2 focus-visible:ring-rose-400/50",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs rounded-md gap-1.5",
  md: "h-10 px-4 text-sm rounded-lg gap-2",
  lg: "h-11 px-5 text-sm rounded-lg gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

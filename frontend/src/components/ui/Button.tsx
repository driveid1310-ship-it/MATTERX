import * as React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-brand text-[var(--accent-primary-contrast)] font-semibold shadow-sm hover:bg-brand-hover hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:bg-subtle disabled:text-ink-muted disabled:border disabled:border-line disabled:shadow-none",
  secondary:
    "border border-line-strong bg-surface text-ink font-medium hover:bg-subtle hover:border-brand/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:opacity-50",
  ghost:
    "text-ink-secondary font-medium hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:opacity-50",
  danger:
    "border border-hazard/40 bg-hazard-soft text-hazard-fg font-medium hover:border-hazard/70 hover:bg-hazard/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hazard/50 disabled:opacity-50",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs rounded-[8px] gap-1.5",
  md: "h-10 px-4 text-sm rounded-[8px] gap-2",
  lg: "h-11 px-5 text-sm rounded-[8px] gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex items-center justify-center whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-200 active:translate-y-0 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

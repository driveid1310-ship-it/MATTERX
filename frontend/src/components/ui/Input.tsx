import * as React from "react";
import { ChevronDown } from "lucide-react";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", ...props }, ref) => (
    <input
      ref={ref}
      className={`h-10 w-full rounded-[8px] border border-line-strong bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted transition-[border-color,box-shadow,background-color] duration-150 focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  )
);
Input.displayName = "Input";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className = "", children, style, ...props }, ref) => (
    <div className="relative w-full">
      <select
        ref={ref}
        style={{
          WebkitAppearance: "none",
          MozAppearance: "none",
          appearance: "none",
          ...style,
        }}
        className={`matterx-select h-10 w-full appearance-none rounded-[8px] border border-line-strong bg-canvas py-0 pl-3 pr-9 text-sm leading-none text-ink transition-[border-color,box-shadow,background-color] duration-150 focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
      />
    </div>
  )
);
Select.displayName = "Select";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = "", ...props }, ref) => (
    <textarea
      ref={ref}
      className={`w-full rounded-[8px] border border-line-strong bg-canvas p-3 text-sm text-ink placeholder:text-ink-muted transition-[border-color,box-shadow,background-color] duration-150 focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";

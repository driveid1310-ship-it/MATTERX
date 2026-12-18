import * as React from "react";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", ...props }, ref) => (
    <input
      ref={ref}
      className={`h-10 w-full rounded-lg border border-slate-700/80 bg-graphite-900/90 px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400/70 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-50 ${className}`}
      {...props}
    />
  )
);
Input.displayName = "Input";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className = "", children, ...props }, ref) => (
    <select
      ref={ref}
      className={`h-10 w-full rounded-lg border border-slate-700/80 bg-graphite-900/90 px-3 text-sm text-slate-100 focus:border-teal-400/70 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = "Select";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = "", ...props }, ref) => (
    <textarea
      ref={ref}
      className={`w-full rounded-lg border border-slate-700/80 bg-graphite-900/90 p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400/70 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-50 ${className}`}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";

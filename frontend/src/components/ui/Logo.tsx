import * as React from "react";

export interface LogoMarkProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

export function LogoMark({ size = 32, className = "", ...props }: LogoMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      {...props}
    >
      <path fill="#3DD6B5" transform="translate(0 -3)" d="M50 50 11.9 28 50 6 88.1 28Z" />
      <path fill="#2A9D8F" transform="translate(2.6 1.5)" d="M50 50 88.1 28 88.1 72 50 94Z" />
      <path fill="#1F6F68" transform="translate(-2.6 1.5)" d="M50 50 50 94 11.9 72 11.9 28Z" />
    </svg>
  );
}

export interface LogoProps {
  size?: number;
  subtitle?: string;
  className?: string;
  wordmarkClassName?: string;
}

export function Logo({
  size = 32,
  subtitle,
  className = "",
  wordmarkClassName = "",
}: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      <span className="leading-tight">
        <span
          className={`block font-display text-sm font-bold tracking-[0.12em] text-ink ${wordmarkClassName}`}
        >
          MATTERX
        </span>
        {subtitle && (
          <span className="hidden text-[11px] font-normal text-ink-muted sm:block">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

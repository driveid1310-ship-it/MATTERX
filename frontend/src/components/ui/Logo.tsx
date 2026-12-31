import * as React from "react";

export const MATTERX_BLADE_PATH =
  "M6 22 C6 9 16 4.5 28 7.5 C45 12 57.5 25.5 61 41.5 C53.5 34 42 32 30.5 36.5 C25 38.5 20.5 41.5 17 43.2 C10.5 41 6 33 6 22 Z";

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
      className={`shrink-0 text-brand-fg ${className}`}
      {...props}
    >
      <g fill="currentColor">
        <path d={MATTERX_BLADE_PATH} />
        <path transform="rotate(90 50 50)" d={MATTERX_BLADE_PATH} />
        <path transform="rotate(180 50 50)" d={MATTERX_BLADE_PATH} />
        <path transform="rotate(270 50 50)" d={MATTERX_BLADE_PATH} />
      </g>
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

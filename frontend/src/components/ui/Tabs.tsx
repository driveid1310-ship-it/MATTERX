"use client";

import * as React from "react";

export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
}

interface TabsProps {
  items: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}

export function Tabs({
  items,
  activeTab,
  onChange,
  ariaLabel = "Section tabs",
  className = "",
}: TabsProps) {
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const updateScrollHints = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    updateScrollHints();
    window.addEventListener("resize", updateScrollHints);
    return () => window.removeEventListener("resize", updateScrollHints);
  }, [items, updateScrollHints]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (items.length === 0) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % items.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + items.length) % items.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = items.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      onChange(items[nextIdx].id);
      const nextEl = tabRefs.current[nextIdx];
      nextEl?.focus();
      nextEl?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  };

  return (
    <div className={`relative min-w-0 ${className}`}>
      {canScrollLeft && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-canvas to-transparent"
        />
      )}
      {canScrollRight && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-canvas via-canvas/85 to-transparent"
        />
      )}

      <div
        ref={scrollRef}
        onScroll={updateScrollHints}
        role="tablist"
        aria-label={ariaLabel}
        className="flex min-w-0 snap-x gap-1 overflow-x-auto border-b border-line pb-px"
      >
        {items.map((item, idx) => {
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              role="tab"
              type="button"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={(e) => {
                onChange(item.id);
                e.currentTarget.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                  inline: "center",
                });
              }}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`inline-flex min-h-[44px] shrink-0 snap-start items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                active
                  ? "border-brand text-brand-fg"
                  : "border-transparent text-ink-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="rounded-[4px] border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {canScrollRight && (
        <p className="mt-1.5 text-right font-mono text-[10px] text-ink-muted sm:hidden">
          Swipe tabs →
        </p>
      )}
    </div>
  );
}

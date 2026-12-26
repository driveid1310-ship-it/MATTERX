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
  className?: string;
}

export function Tabs({ items, activeTab, onChange, className = "" }: TabsProps) {
  return (
    <div
      role="tablist"
      className={`flex flex-wrap gap-1 border-b border-line ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeTab;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors ${
              active
                ? "border-brand text-brand-fg"
                : "border-transparent text-ink-muted hover:border-line-strong hover:text-ink"
            }`}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

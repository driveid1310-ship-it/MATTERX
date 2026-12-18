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
      className={`flex flex-wrap gap-1.5 border-b border-slate-800 pb-2 ${className}`}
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
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "border border-teal-500/40 bg-teal-500/15 text-teal-300"
                : "border border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
            }`}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

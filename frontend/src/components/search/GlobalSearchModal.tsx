"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Camera,
  Compass,
  FlaskConical,
  GitBranch,
  GitCompareArrows,
  MessageSquareText,
  Search,
  X,
} from "lucide-react";
import { matterxApi } from "@/lib/api";
import type { MaterialSummary, TransformationRouteSummary } from "@/lib/types";

interface SearchResultItem {
  id: string;
  kind: "material" | "route" | "page";
  title: string;
  subtitle: string;
  href: string;
}

const PLATFORM_PAGES: SearchResultItem[] = [
  { id: "page-home", kind: "page", title: "Home", subtitle: "Search materials & overview", href: "/" },
  { id: "page-explorer", kind: "page", title: "Materials Explorer", subtitle: "Browse all curated material dossiers", href: "/explorer" },
  { id: "page-transformations", kind: "page", title: "Transformations", subtitle: "Pathway graphs & mechanisms", href: "/transformations" },
  { id: "page-compare", kind: "page", title: "Compare Pathways", subtitle: "Side-by-side route comparison", href: "/compare" },
  { id: "page-assistant", kind: "page", title: "Research Assistant", subtitle: "Source-grounded RAG Q&A", href: "/assistant" },
  { id: "page-scanner", kind: "page", title: "Material Scanner", subtitle: "Image validation & manual lookup", href: "/scanner" },
  { id: "page-dashboard", kind: "page", title: "Researcher Dashboard", subtitle: "Saved materials & history", href: "/dashboard" },
];

function highlightMatch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-[2px] bg-brand-soft px-0.5 text-brand-fg">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = React.useState("");
  const [materials, setMaterials] = React.useState<MaterialSummary[]>([]);
  const [routes, setRoutes] = React.useState<TransformationRouteSummary[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    window.setTimeout(() => inputRef.current?.focus(), 10);
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  React.useEffect(() => {
    if (!open) return;
    const q = query.trim();
    const timer = window.setTimeout(() => {
      setLoading(true);
      Promise.all([
        matterxApi.listMaterials({ q: q || undefined, limit: 6 }).catch(() => ({ items: [] })),
        matterxApi.listRoutes({ q: q || undefined, limit: 5 }).catch(() => ({ items: [] })),
      ])
        .then(([matRes, routeRes]) => {
          setMaterials(matRes.items || []);
          setRoutes(routeRes.items || []);
          setActiveIndex(0);
        })
        .finally(() => setLoading(false));
    }, 160);
    return () => window.clearTimeout(timer);
  }, [open, query]);

  const items: SearchResultItem[] = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const matItems: SearchResultItem[] = materials.map((m) => ({
      id: `mat-${m.id}`,
      kind: "material",
      title: m.name,
      subtitle: `${m.chemical_formula || m.category_name}${m.cas_number ? ` · CAS ${m.cas_number}` : ""}`,
      href: `/materials/${m.slug}`,
    }));
    const routeItems: SearchResultItem[] = routes.map((r) => ({
      id: `route-${r.id}`,
      kind: "route",
      title: r.title,
      subtitle: `${r.process_category} · ${r.primary_material_name}`,
      href: `/transformations?route=${encodeURIComponent(r.slug)}`,
    }));
    const pageItems = PLATFORM_PAGES.filter(
      (p) => !q || p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)
    );
    return [...matItems, ...routeItems, ...pageItems];
  }, [materials, routes, query]);

  const navigate = (item: SearchResultItem) => {
    onClose();
    router.push(item.href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (items.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === "Enter" && items[activeIndex]) {
      e.preventDefault();
      navigate(items[activeIndex]);
    }
  };

  if (!open) return null;

  const getIcon = (item: SearchResultItem) => {
    if (item.kind === "material") return <FlaskConical className="h-4 w-4 text-brand-fg" />;
    if (item.kind === "route") return <GitBranch className="h-4 w-4 text-warning" />;
    if (item.href === "/compare") return <GitCompareArrows className="h-4 w-4 text-ink-muted" />;
    if (item.href === "/assistant") return <MessageSquareText className="h-4 w-4 text-ink-muted" />;
    if (item.href === "/scanner") return <Camera className="h-4 w-4 text-ink-muted" />;
    if (item.href === "/dashboard") return <Bookmark className="h-4 w-4 text-ink-muted" />;
    return <Compass className="h-4 w-4 text-ink-muted" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0E1116]/75 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-[8px] border border-line bg-surface shadow-elevated">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search materials, formulas, CAS, pathways, or pages..."
            aria-label="Search MATTERX globally"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close global search"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-line bg-canvas text-ink-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {loading && items.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-ink-muted">Searching catalog...</div>
          ) : items.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-ink-muted">
              No matching materials, pathways, or pages found for &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <ul role="listbox" className="space-y-0.5">
              {items.map((item, idx) => {
                const active = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => navigate(item)}
                      className={`flex w-full items-center gap-3 rounded-[6px] px-3 py-2.5 text-left transition-colors ${
                        active ? "bg-brand-soft text-ink" : "text-ink-secondary hover:bg-subtle"
                      }`}
                    >
                      <span className="shrink-0">{getIcon(item)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium text-ink">
                          {highlightMatch(item.title, query)}
                        </div>
                        <div className="truncate font-mono text-[10px] text-ink-muted">
                          {highlightMatch(item.subtitle, query)}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-[4px] border border-line bg-canvas px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-ink-muted">
                        {item.kind}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line bg-canvas px-4 py-2 font-mono text-[10px] text-ink-muted">
          <span>↑↓ navigate · Enter open · Esc close</span>
          <span>Ctrl+K / Cmd+K</span>
        </div>
      </div>
    </div>
  );
}

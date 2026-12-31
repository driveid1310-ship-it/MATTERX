"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Filter,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { matterxApi } from "@/lib/api";
import { SAFETY_CLASS_META } from "@/lib/constants";
import type { MaterialCategory, MaterialSummary } from "@/lib/types";
import { MaterialCard } from "@/components/materials/MaterialCard";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Skeleton,
} from "@/components/ui";

function formatEvidenceLabel(raw: string): string {
  return raw
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ExplorerClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQ = searchParams.get("q") || "";
  const initialCat = searchParams.get("category") || "";
  const initialSafety = searchParams.get("safety") || "";
  const initialRoutes = searchParams.get("routes") || "";
  const initialSort = searchParams.get("sort") || "featured_name";

  const [query, setQuery] = React.useState(initialQ);
  const [debouncedQuery, setDebouncedQuery] = React.useState(initialQ);
  const [category, setCategory] = React.useState(initialCat);
  const [safety, setSafety] = React.useState(initialSafety);
  const [routesFilter, setRoutesFilter] = React.useState(initialRoutes);
  const [sortBy, setSortBy] = React.useState(initialSort);
  const [viewMode, setViewMode] = React.useState<"table" | "grid">("table");
  const [offset, setOffset] = React.useState(0);
  const limit = 18;

  React.useEffect(() => {
    setQuery(initialQ);
    setDebouncedQuery(initialQ);
    setCategory(initialCat);
    setSafety(initialSafety);
    setRoutesFilter(initialRoutes);
    setSortBy(initialSort);
    setOffset(0);
  }, [initialQ, initialCat, initialSafety, initialRoutes, initialSort]);

  React.useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 250);
    return () => window.clearTimeout(t);
  }, [query]);

  const [categories, setCategories] = React.useState<MaterialCategory[]>([]);
  const [materials, setMaterials] = React.useState<MaterialSummary[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    matterxApi.listCategories().then(setCategories).catch(() => {});
  }, []);

  const fetchMaterials = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await matterxApi.listMaterials({
        q: debouncedQuery.trim() || undefined,
        category: category || undefined,
        safety_classification: safety || undefined,
        has_routes: routesFilter === "with_routes" ? true : routesFilter === "unrouted" ? false : undefined,
        sort_by: sortBy,
        limit,
        offset,
      });
      setMaterials(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to query materials.");
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, category, safety, routesFilter, sortBy, offset]);

  React.useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  const syncUrl = (nextQ: string, nextCat: string, nextSafety: string, nextRoutes: string, nextSort: string) => {
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set("q", nextQ.trim());
    if (nextCat) sp.set("category", nextCat);
    if (nextSafety) sp.set("safety", nextSafety);
    if (nextRoutes) sp.set("routes", nextRoutes);
    if (nextSort && nextSort !== "featured_name") sp.set("sort", nextSort);
    const qs = sp.toString();
    router.replace(qs ? `/explorer?${qs}` : "/explorer", { scroll: false });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedQuery(query);
    setOffset(0);
    syncUrl(query, category, safety, routesFilter, sortBy);
  };

  const handleReset = () => {
    setQuery("");
    setDebouncedQuery("");
    setCategory("");
    setSafety("");
    setRoutesFilter("");
    setSortBy("featured_name");
    setOffset(0);
    router.replace("/explorer", { scroll: false });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            01 / Curated Catalog
          </p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Material <span className="font-serif font-normal italic text-ink-secondary">Explorer</span>
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-ink-muted sm:text-sm">
            Search {categories.reduce((acc, c) => acc + c.material_count, 0) || 45} source-attributed material profiles by common name, chemical identity, formula, CAS registry number, or resin code.
          </p>
        </div>

        <div className="hidden items-center gap-0.5 rounded-[4px] border border-line bg-surface p-0.5 md:inline-flex">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Table view"
            aria-pressed={viewMode === "table"}
            className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
              viewMode === "table" ? "bg-brand-soft font-semibold text-brand-fg" : "text-ink-muted hover:text-ink"
            }`}
          >
            <List className="h-3.5 w-3.5" /> Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Card grid view"
            aria-pressed={viewMode === "grid"}
            className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
              viewMode === "grid" ? "bg-brand-soft font-semibold text-brand-fg" : "text-ink-muted hover:text-ink"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Cards
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[4px] border border-line bg-surface p-4 sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              aria-label="Search query"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOffset(0);
              }}
              placeholder="Name, formula, CAS, or alias..."
              className="pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label="Filter by material category"
              value={category}
              onChange={(e) => {
                const val = e.target.value;
                setCategory(val);
                setOffset(0);
                syncUrl(query, val, safety, routesFilter, sortBy);
              }}
            >
              <option value="">
                All Categories ({categories.reduce((acc, c) => acc + c.material_count, 0) || 45})
              </option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name} ({cat.material_count})
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              aria-label="Filter by safety classification"
              value={safety}
              onChange={(e) => {
                const val = e.target.value;
                setSafety(val);
                setOffset(0);
                syncUrl(query, category, val, routesFilter, sortBy);
              }}
            >
              <option value="">All Safety Tiers</option>
              <option value="general_educational">General Educational</option>
              <option value="industrial_process">Industrial Process</option>
              <option value="laboratory_process">Laboratory Process</option>
              <option value="hazardous_restricted">Hazardous / Restricted</option>
            </Select>
          </div>

          <div className="md:col-span-3 flex gap-2">
            <Select
              aria-label="Sort results"
              value={sortBy}
              onChange={(e) => {
                const val = e.target.value;
                setSortBy(val);
                setOffset(0);
                syncUrl(query, category, safety, routesFilter, val);
              }}
            >
              <option value="featured_name">Featured First</option>
              <option value="name_asc">Name (A-Z)</option>
              <option value="name_desc">Name (Z-A)</option>
              <option value="category">Category</option>
              <option value="evidence">Evidence Quality</option>
            </Select>
          </div>
        </div>

        {/* Quick category chips */}
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Quick category filters">
            <button
              type="button"
              onClick={() => {
                setCategory("");
                setOffset(0);
                syncUrl(query, "", safety, routesFilter, sortBy);
              }}
              className={`rounded-[6px] border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ${
                !category
                  ? "border-brand/40 bg-brand-soft text-brand-fg"
                  : "border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink"
              }`}
            >
              All
            </button>
            {categories.slice(0, 6).map((cat) => {
              const active = category === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    const next = active ? "" : cat.slug;
                    setCategory(next);
                    setOffset(0);
                    syncUrl(query, next, safety, routesFilter, sortBy);
                  }}
                  className={`rounded-[6px] border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ${
                    active
                      ? "border-brand/40 bg-brand-soft text-brand-fg"
                      : "border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink"
                  }`}
                >
                  {cat.name}
                  <span className="ml-1.5 font-mono text-[10px] opacity-75">
                    {cat.material_count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted sm:flex-nowrap">
            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap">
              <Filter className="h-3.5 w-3.5 text-brand-fg" />
              Showing <strong className="font-mono text-ink">{materials.length}</strong> of{" "}
              <strong className="font-mono text-ink">{total}</strong> matching materials
            </span>
            <Select
              aria-label="Filter by transformation route availability"
              value={routesFilter}
              onChange={(e) => {
                const val = e.target.value;
                setRoutesFilter(val);
                setOffset(0);
                syncUrl(query, category, safety, val, sortBy);
              }}
              className="h-8 w-auto min-w-[170px] shrink-0 text-xs"
            >
              <option value="">All Pathway Coverage</option>
              <option value="with_routes">With Pathway Graphs</option>
              <option value="unrouted">Process Overviews Only</option>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            {(query || category || safety || routesFilter || sortBy !== "featured_name") && (
              <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset filters
              </Button>
            )}
            <Button type="submit" size="sm">
              Apply Search
            </Button>
          </div>
        </div>
      </form>

      {/* Active Filter Chips */}
      {(debouncedQuery.trim() || category || safety || routesFilter) && (
        <div className="flex flex-wrap items-center gap-2 text-xs" aria-label="Active filters">
          <span className="text-ink-muted">Active filters:</span>
          {debouncedQuery.trim() && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setDebouncedQuery("");
                setOffset(0);
                syncUrl("", category, safety, routesFilter, sortBy);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-brand/30 bg-brand-soft px-2.5 py-1 font-medium text-brand-fg hover:bg-brand/15"
            >
              Query: &ldquo;{debouncedQuery.trim()}&rdquo; <span aria-hidden="true">×</span>
            </button>
          )}
          {category && (
            <button
              type="button"
              onClick={() => {
                setCategory("");
                setOffset(0);
                syncUrl(query, "", safety, routesFilter, sortBy);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-brand/30 bg-brand-soft px-2.5 py-1 font-medium text-brand-fg hover:bg-brand/15"
            >
              Category: {categories.find((c) => c.slug === category)?.name || category}{" "}
              <span aria-hidden="true">×</span>
            </button>
          )}
          {safety && (
            <button
              type="button"
              onClick={() => {
                setSafety("");
                setOffset(0);
                syncUrl(query, category, "", routesFilter, sortBy);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-brand/30 bg-brand-soft px-2.5 py-1 font-medium text-brand-fg hover:bg-brand/15"
            >
              Safety: {SAFETY_CLASS_META[safety as keyof typeof SAFETY_CLASS_META]?.label || safety}{" "}
              <span aria-hidden="true">×</span>
            </button>
          )}
          {routesFilter && (
            <button
              type="button"
              onClick={() => {
                setRoutesFilter("");
                setOffset(0);
                syncUrl(query, category, safety, "", sortBy);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-brand/30 bg-brand-soft px-2.5 py-1 font-medium text-brand-fg hover:bg-brand/15"
            >
              {routesFilter === "with_routes" ? "With Pathway Graphs" : "Process Overviews Only"}{" "}
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
      )}

      {error && <ErrorState message={error} onRetry={fetchMaterials} />}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : materials.length === 0 ? (
        <EmptyState
          title="No matching materials found"
          description="Try broadening your search terms, clearing filters, or jumping to a common query below."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              {["PET", "Aluminium", "C2H6O2"].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setQuery(suggestion);
                    setDebouncedQuery(suggestion);
                    setCategory("");
                    setSafety("");
                    setRoutesFilter("");
                    setOffset(0);
                    syncUrl(suggestion, "", "", "", sortBy);
                  }}
                  className="rounded-[6px] border border-line bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink-secondary transition-colors hover:border-brand/50 hover:text-brand-fg"
                >
                  {suggestion}
                </button>
              ))}
              <Button variant="secondary" size="sm" onClick={handleReset}>
                Clear All Filters
              </Button>
            </div>
          }
        />
      ) : (
        <>
          {/* Desktop Specification Table */}
          {viewMode === "table" && (
            <div className="hidden overflow-x-auto rounded-lg border border-line bg-surface shadow-panel md:block">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-line bg-subtle/80 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-2.5">Material</th>
                    <th className="px-4 py-2.5">Formula / CAS</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Safety Tier</th>
                    <th className="px-4 py-2.5">Evidence</th>
                    <th className="px-4 py-2.5 text-right">Routes</th>
                    <th className="px-4 py-2.5 text-right">Dossier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {materials.map((m) => {
                    const safetyMeta =
                      SAFETY_CLASS_META[m.safety_classification] ||
                      SAFETY_CLASS_META.general_educational;
                    return (
                      <tr key={m.id} className="transition-colors hover:bg-brand-soft/45">
                        <td className="max-w-[280px] px-4 py-3 align-top">
                          <Link
                            href={`/materials/${m.slug}`}
                            className="font-display text-sm font-semibold text-ink hover:text-brand-fg"
                          >
                            {m.name}
                          </Link>
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-ink-muted">{m.summary}</p>
                        </td>
                        <td className="px-4 py-3 align-top font-mono text-[11px] text-ink-secondary">
                          <div>{m.chemical_formula || "—"}</div>
                          {m.cas_number && <div className="text-ink-muted">CAS {m.cas_number}</div>}
                          {m.resin_identification_code && (
                            <Badge variant="copper" className="mt-1">
                              {m.resin_identification_code}
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 align-top text-ink-secondary">
                          {m.category_name}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium ${safetyMeta.colorClass}`}
                          >
                            {m.safety_classification === "hazardous_restricted" && (
                              <ShieldAlert className="h-3 w-3" />
                            )}
                            {safetyMeta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <Badge>{formatEvidenceLabel(m.evidence_quality)}</Badge>
                        </td>
                        <td className="px-4 py-3 align-top text-right font-mono text-ink-secondary">
                          {m.routes_count}
                        </td>
                        <td className="px-4 py-3 align-top text-right">
                          <Link
                            href={`/materials/${m.slug}`}
                            className="inline-flex items-center gap-1 font-medium text-brand-fg hover:underline"
                          >
                            Open <ArrowRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Mobile Cards (or Desktop when Grid View is selected) */}
          <div
            className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${
              viewMode === "table" ? "md:hidden" : ""
            }`}
          >
            {materials.map((m) => (
              <MaterialCard key={m.id} material={m} />
            ))}
          </div>

          {total > limit && (
            <div className="flex items-center justify-between border-t border-line pt-4 text-xs text-ink-muted">
              <span>
                Page {Math.floor(offset / limit) + 1} of {Math.ceil(total / limit)}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - limit))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={offset + limit >= total}
                  onClick={() => setOffset(offset + limit)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

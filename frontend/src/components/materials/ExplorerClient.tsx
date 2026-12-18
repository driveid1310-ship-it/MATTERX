"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, RotateCcw, Search } from "lucide-react";
import { matterxApi } from "@/lib/api";
import type { MaterialCategory, MaterialSummary } from "@/lib/types";
import { MaterialCard } from "@/components/materials/MaterialCard";
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Skeleton,
} from "@/components/ui";

export function ExplorerClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQ = searchParams.get("q") || "";
  const initialCat = searchParams.get("category") || "";
  const initialSafety = searchParams.get("safety") || "";
  const initialSort = searchParams.get("sort") || "featured_name";

  const [query, setQuery] = React.useState(initialQ);
  const [category, setCategory] = React.useState(initialCat);
  const [safety, setSafety] = React.useState(initialSafety);
  const [sortBy, setSortBy] = React.useState(initialSort);
  const [offset, setOffset] = React.useState(0);
  const limit = 18;

  React.useEffect(() => {
    setQuery(initialQ);
    setCategory(initialCat);
    setSafety(initialSafety);
    setSortBy(initialSort);
    setOffset(0);
  }, [initialQ, initialCat, initialSafety, initialSort]);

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
        q: query.trim() || undefined,
        category: category || undefined,
        safety_classification: safety || undefined,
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
  }, [query, category, safety, sortBy, offset]);

  React.useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  const syncUrl = (nextQ: string, nextCat: string, nextSafety: string, nextSort: string) => {
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set("q", nextQ.trim());
    if (nextCat) sp.set("category", nextCat);
    if (nextSafety) sp.set("safety", nextSafety);
    if (nextSort && nextSort !== "featured_name") sp.set("sort", nextSort);
    const qs = sp.toString();
    router.replace(qs ? `/explorer?${qs}` : "/explorer", { scroll: false });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0);
    syncUrl(query, category, safety, sortBy);
  };

  const handleReset = () => {
    setQuery("");
    setCategory("");
    setSafety("");
    setSortBy("featured_name");
    setOffset(0);
    router.replace("/explorer", { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          Material Explorer
        </h1>
        <p className="text-xs text-slate-400 sm:text-sm">
          Search across curated material profiles by common name, chemical identity, formula, CAS number, or resin code.
        </p>
      </div>

      {/* Filter Toolbar */}
      <form
        onSubmit={handleSubmit}
        className="glass-panel grid gap-3 rounded-xl p-4 md:grid-cols-12"
      >
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            aria-label="Search query"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOffset(0);
            }}
            placeholder="Name, formula (C2H6O2), CAS, or alias..."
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
              syncUrl(query, val, safety, sortBy);
            }}
          >
            <option value="">All Categories ({categories.reduce((acc, c) => acc + c.material_count, 0) || 35})</option>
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
              syncUrl(query, category, val, sortBy);
            }}
          >
            <option value="">All Safety Tiers</option>
            <option value="general_educational">General Educational</option>
            <option value="industrial_process">Industrial Process</option>
            <option value="laboratory_process">Laboratory Process</option>
            <option value="hazardous_restricted">Hazardous / Restricted</option>
          </Select>
        </div>

        <div className="md:col-span-2">
          <Select
            aria-label="Sort results"
            value={sortBy}
            onChange={(e) => {
              const val = e.target.value;
              setSortBy(val);
              setOffset(0);
              syncUrl(query, category, safety, val);
            }}
          >
            <option value="featured_name">Featured First</option>
            <option value="name_asc">Name (A-Z)</option>
            <option value="name_desc">Name (Z-A)</option>
            <option value="category">Category</option>
            <option value="evidence">Evidence Quality</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 md:col-span-12">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Filter className="h-3.5 w-3.5 text-teal-400" />
            <span>
              Showing <strong className="text-slate-200">{materials.length}</strong> of{" "}
              <strong className="text-slate-200">{total}</strong> matching materials
            </span>
          </div>
          <div className="flex items-center gap-2">
            {(query || category || safety || sortBy !== "featured_name") && (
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

      {error && <ErrorState message={error} onRetry={fetchMaterials} />}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : materials.length === 0 ? (
        <EmptyState
          title="No matching materials found"
          description="Try broadening your search terms, clearing category/safety filters, or querying by chemical symbol."
          action={
            <Button variant="secondary" size="sm" onClick={handleReset}>
              Clear All Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {materials.map((m) => (
              <MaterialCard key={m.id} material={m} />
            ))}
          </div>

          {total > limit && (
            <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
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

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Clock,
  GitBranch,
  GitCompareArrows,
  MessageSquareText,
  Microscope,
  Search,
  ShieldCheck,
} from "lucide-react";
import { matterxApi } from "@/lib/api";
import { PROCESS_CATEGORY_META } from "@/lib/constants";
import { getLocalRecentMaterials, type LocalRecentMaterial } from "@/lib/recent";
import type { MaterialCategory, MaterialSummary, ProcessCategory } from "@/lib/types";
import { CategoryIcon } from "@/components/materials/CategoryIcon";
import { MaterialCard } from "@/components/materials/MaterialCard";
import { Badge, Button, Card, CardContent, ErrorState, Input, Skeleton } from "@/components/ui";

const PROCESS_ORDER: ProcessCategory[] = [
  "dissolution",
  "separation",
  "recycling",
  "transformation",
  "degradation",
  "decomposition",
];

export default function HomePage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = React.useState("");
  const [categories, setCategories] = React.useState<MaterialCategory[]>([]);
  const [featured, setFeatured] = React.useState<MaterialSummary[]>([]);
  const [recentMaterials, setRecentMaterials] = React.useState<LocalRecentMaterial[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadDiscoverData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, mats] = await Promise.all([
        matterxApi.listCategories(),
        matterxApi.listMaterials({ featured: true, limit: 6 }),
      ]);
      setCategories(cats);
      setFeatured(mats.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load MATTERX catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadDiscoverData();
    setRecentMaterials(getLocalRecentMaterials());
  }, [loadDiscoverData]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/explorer?q=${encodeURIComponent(q)}` : "/explorer");
  };

  return (
    <div className="space-y-12">
      {/* Hero & Search */}
      <section className="glass-panel relative overflow-hidden rounded-2xl p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="relative max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="teal">
              <Microscope className="h-3 w-3" /> Scientific Material Intelligence
            </Badge>
            <Badge variant="cyan">Source-Attributed &amp; Safety-Gated</Badge>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
            Understand every material.{" "}
            <span className="text-teal-400">Discover what it can become.</span>
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            MATTERX maps composition, physicochemical properties, hazards, and verified transformation
            pathways across polymers, metals, glass, elastomers, composites, textiles, organics, and
            e-waste — distinguishing scientific mechanisms rather than flattening them.
          </p>

          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <Input
                aria-label="Search materials by name, formula, or CAS"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search PET, C2H6O2, CAS 9002-86-2, vulcanized rubber, lithium-ion..."
                className="h-11 pl-10 text-sm"
              />
            </div>
            <Button type="submit" size="lg" className="shrink-0">
              Search Catalog <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Quick lookups:</span>
            {["PET", "PVC", "Vulcanized rubber", "Lithium-ion battery", "C2H6O2"].map((term) => (
              <Link
                key={term}
                href={`/explorer?q=${encodeURIComponent(term)}`}
                className="rounded-md border border-slate-700/80 bg-graphite-900/90 px-2.5 py-1 text-slate-300 hover:border-teal-500/50 hover:text-teal-300"
              >
                {term}
              </Link>
            ))}
          </div>
        </div>

        {/* Core Entry Points */}
        <div className="mt-8 grid gap-3 border-t border-slate-800/80 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/transformations"
            className="group flex items-start gap-3 rounded-xl border border-slate-800 bg-graphite-900/75 p-4 transition hover:border-teal-500/50"
          >
            <div className="rounded-lg border border-teal-500/30 bg-teal-500/10 p-2 text-teal-400">
              <GitBranch className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-semibold text-slate-100 group-hover:text-teal-300">
                Transformation Explorer
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Interactive pathway graphs with node and edge inspection.
              </p>
            </div>
          </Link>

          <Link
            href="/scanner"
            className="group flex items-start gap-3 rounded-xl border border-slate-800 bg-graphite-900/75 p-4 transition hover:border-cyan-500/50"
          >
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-2 text-cyan-400">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-semibold text-slate-100 group-hover:text-cyan-300">
                Material Scanner
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Validated image upload with explicit epistemic limits.
              </p>
            </div>
          </Link>

          <Link
            href="/compare"
            className="group flex items-start gap-3 rounded-xl border border-slate-800 bg-graphite-900/75 p-4 transition hover:border-teal-500/50"
          >
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-2 text-sky-400">
              <GitCompareArrows className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-semibold text-slate-100 group-hover:text-sky-300">
                Compare Routes
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Side-by-side maturity, purity, scale, and hazard matrices.
              </p>
            </div>
          </Link>

          <Link
            href="/assistant"
            className="group flex items-start gap-3 rounded-xl border border-slate-800 bg-graphite-900/75 p-4 transition hover:border-teal-500/50"
          >
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 text-emerald-400">
              <MessageSquareText className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-semibold text-slate-100 group-hover:text-emerald-300">
                Research Assistant
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Source-grounded RAG and deterministic retrieval Q&amp;A.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {error && <ErrorState message={error} onRetry={loadDiscoverData} />}

      {/* Material Category Shortcuts */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-100">Material Categories</h2>
            <p className="text-xs text-slate-400">
              Extensible 11-class taxonomy supporting pure feedstocks, alloys, mixtures, and complex waste streams.
            </p>
          </div>
          <Link href="/explorer" className="text-xs font-medium text-teal-400 hover:underline">
            Browse full catalog
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <Skeleton key={idx} className="h-24" />
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/explorer?category=${encodeURIComponent(cat.slug)}`}
                className="group rounded-xl border border-slate-800/90 bg-graphite-900/75 p-4 transition hover:border-teal-500/45 hover:bg-graphite-850"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-teal-400">
                    <CategoryIcon name={cat.icon_name} className="h-4 w-4" />
                    <span className="font-display text-sm font-semibold text-slate-100 group-hover:text-teal-300">
                      {cat.name}
                    </span>
                  </div>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">
                    {cat.material_count}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
                  {cat.description}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Materials */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-100">Featured Material Profiles</h2>
            <p className="text-xs text-slate-400">
              High-priority polymer, elastomer, metal, glass, composite, organic, and e-waste benchmarks.
            </p>
          </div>
          <Link href="/explorer" className="text-xs font-medium text-teal-400 hover:underline">
            Explore all profiles
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-56" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((mat) => (
              <MaterialCard key={mat.id} material={mat} />
            ))}
          </div>
        )}
      </section>

      {/* Recently Explored Materials */}
      {recentMaterials.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-teal-400" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Recently Explored Materials
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentMaterials.map((item) => (
              <Link
                key={item.slug}
                href={`/materials/${item.slug}`}
                className="rounded-xl border border-slate-800 bg-graphite-900/75 p-3.5 transition hover:border-teal-500/45"
              >
                <div className="text-[11px] text-teal-400">{item.category_name}</div>
                <div className="mt-0.5 font-display text-sm font-semibold text-slate-100">{item.name}</div>
                {item.chemical_formula && (
                  <div className="mt-1 font-mono text-[11px] text-slate-400">{item.chemical_formula}</div>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Scientific Taxonomy Explanation */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-100">
              Scientific Process Distinction
            </h2>
            <p className="text-xs text-slate-400">
              MATTERX separates six mechanistically distinct material pathways rather than conflating them under generic recycling.
            </p>
          </div>
          <Badge variant="emerald">
            <ShieldCheck className="h-3 w-3" /> Non-Operational Safety Architecture
          </Badge>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {PROCESS_ORDER.map((procKey) => {
            const meta = PROCESS_CATEGORY_META[procKey];
            return (
              <Card key={procKey} className="bg-graphite-900/70">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${meta.colorClass}`}>
                      {meta.label}
                    </span>
                    <Link
                      href={`/transformations?process_category=${procKey}`}
                      className="text-[11px] text-slate-400 hover:text-teal-300"
                    >
                      View routes
                    </Link>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">{meta.shortDesc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}

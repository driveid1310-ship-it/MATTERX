"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  Clock,
  GitBranch,
  History,
  LogIn,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "@/components/layout/AuthProvider";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingPanel,
} from "@/components/ui";
import { matterxApi } from "@/lib/api";
import { getLocalRecentMaterials, type LocalRecentMaterial } from "@/lib/recent";
import type { DashboardSummary } from "@/lib/types";

export default function DashboardPage() {
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const [data, setData] = React.useState<DashboardSummary | null>(null);
  const [localRecents, setLocalRecents] = React.useState<LocalRecentMaterial[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadDashboard = React.useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const summary = await matterxApi.getDashboard();
      setData(summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard workspace.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    setLocalRecents(getLocalRecentMaterials());
    if (user) {
      loadDashboard();
    } else {
      setData(null);
    }
  }, [user, loadDashboard]);

  const handleRemoveMaterial = async (slug: string) => {
    await matterxApi.unsaveMaterial(slug);
    loadDashboard();
  };

  const handleRemoveRoute = async (slug: string) => {
    await matterxApi.unsaveRoute(slug);
    loadDashboard();
  };

  if (authLoading) return <LoadingPanel label="Checking researcher session..." />;

  if (!user) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Researcher Dashboard
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Sign in to persist saved materials, saved transformation pathways, search history, and cross-session recently viewed materials.
          </p>
        </div>

        <Card className="glass-panel">
          <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Sign in or create an account
              </h2>
              <p className="text-xs text-slate-400">
                You can register a new researcher account or click the one-click Demo Researcher button inside the sign-in modal.
              </p>
            </div>
            <Button onClick={openAuthModal}>
              <LogIn className="h-4 w-4" /> Sign In / Demo Account
            </Button>
          </CardContent>
        </Card>

        {localRecents.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-teal-400" /> Local Browser Recently Viewed Materials
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {localRecents.map((item) => (
                <Link
                  key={item.slug}
                  href={`/materials/${item.slug}`}
                  className="rounded-xl border border-slate-800 bg-graphite-950/75 p-3.5 hover:border-teal-500/45"
                >
                  <div className="text-[11px] text-teal-400">{item.category_name}</div>
                  <div className="mt-1 font-display text-sm font-semibold text-slate-100">{item.name}</div>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Researcher Dashboard
          </h1>
          <p className="text-xs text-slate-400 sm:text-sm">
            Saved materials, transformation pathways, recent investigations, and search history.
          </p>
        </div>
      </div>

      {/* User Profile Card */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-teal-500/40 bg-teal-500/15 text-teal-300">
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-semibold text-slate-100">{user.full_name}</div>
              <div className="text-xs text-slate-400">
                {user.email} {user.organization ? `· ${user.organization}` : ""}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Badge variant="teal">Role: {user.role}</Badge>
            <Badge variant="emerald">Active Session</Badge>
          </div>
        </CardContent>
      </Card>

      {error && <ErrorState message={error} onRetry={loadDashboard} />}

      {loading || !data ? (
        <LoadingPanel label="Loading saved researcher workspace..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Saved Materials */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-teal-400" /> Saved Materials ({data.saved_materials.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {data.saved_materials.length === 0 ? (
                <EmptyState
                  title="No saved materials yet"
                  description="Open any material dossier in the Explorer and click Save Material."
                  action={
                    <Link href="/explorer">
                      <Button variant="secondary" size="sm">Browse Materials</Button>
                    </Link>
                  }
                />
              ) : (
                data.saved_materials.map((sm) => (
                  <div
                    key={sm.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-graphite-950/70 p-3"
                  >
                    <div>
                      <Link
                        href={`/materials/${sm.slug}`}
                        className="font-display text-sm font-semibold text-slate-100 hover:text-teal-300"
                      >
                        {sm.name}
                      </Link>
                      <div className="text-slate-400">{sm.category.replace(/-/g, " ")}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMaterial(sm.slug)}
                      aria-label={`Remove ${sm.name}`}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Saved Routes */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-teal-400" /> Saved Transformation Routes ({data.saved_routes.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {data.saved_routes.length === 0 ? (
                <EmptyState
                  title="No saved transformation routes"
                  description="Save pathways in the Transformation Explorer to revisit and compare them."
                  action={
                    <Link href="/transformations">
                      <Button variant="secondary" size="sm">Open Transformation Explorer</Button>
                    </Link>
                  }
                />
              ) : (
                data.saved_routes.map((sr) => (
                  <div
                    key={sr.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-graphite-950/70 p-3"
                  >
                    <div>
                      <Link
                        href={`/transformations?route=${encodeURIComponent(sr.slug)}`}
                        className="font-display text-sm font-semibold text-slate-100 hover:text-teal-300"
                      >
                        {sr.title}
                      </Link>
                      <div className="mt-0.5 flex gap-1.5 text-[11px] text-slate-400">
                        <span>{sr.process_category}</span>
                        <span>·</span>
                        <span>{sr.maturity_level}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveRoute(sr.slug)}
                      aria-label={`Remove ${sr.title}`}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Recently Viewed */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-teal-400" /> Recently Viewed Materials ({data.recent_views.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {data.recent_views.length === 0 ? (
                <p className="text-slate-400">Materials you open while signed in appear here automatically.</p>
              ) : (
                data.recent_views.map((rv) => (
                  <Link
                    key={rv.id}
                    href={`/materials/${rv.slug}`}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-graphite-950/70 p-3 hover:border-teal-500/45"
                  >
                    <span className="font-medium text-slate-100">{rv.name}</span>
                    <span className="text-slate-400">{new Date(rv.viewed_at).toLocaleDateString()}</span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          {/* Search History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-4 w-4 text-teal-400" /> Search History ({data.search_history.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {data.search_history.length === 0 ? (
                <p className="text-slate-400">Explorer search queries executed while signed in are logged here.</p>
              ) : (
                data.search_history.map((sh) => (
                  <Link
                    key={sh.id}
                    href={`/explorer?q=${encodeURIComponent(sh.query_text)}`}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-graphite-950/70 p-3 hover:border-teal-500/45"
                  >
                    <div>
                      <span className="font-mono text-teal-300">{sh.query_text}</span>
                      {sh.category_filter && (
                        <span className="ml-2 text-slate-400">({sh.category_filter})</span>
                      )}
                    </div>
                    <Badge>{sh.results_count} hits</Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

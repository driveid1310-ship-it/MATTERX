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
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { ResearchCollectionsPanel } from "@/components/dashboard/ResearchCollectionsPanel";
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
  const {
    user,
    loading: authLoading,
    demoEnabled,
    googleAuthEnabled,
    openAuthModal,
    logoutAll,
    refreshUser,
  } = useAuth();
  const [linkPassword, setLinkPassword] = React.useState("");
  const [linkingGoogle, setLinkingGoogle] = React.useState(false);
  const [data, setData] = React.useState<DashboardSummary | null>(null);
  const [localRecents, setLocalRecents] = React.useState<LocalRecentMaterial[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionNotice, setActionNotice] = React.useState<string | null>(null);
  const [busyKey, setBusyKey] = React.useState<string | null>(null);
  const [resetToken, setResetToken] = React.useState<string | null>(null);
  const [newPassword, setNewPassword] = React.useState("");

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const vToken = params.get("verify_token");
    const rToken = params.get("reset_token");
    if (vToken) {
      matterxApi
        .verifyEmail(vToken)
        .then(async (res) => {
          setActionNotice(res.message);
          await refreshUser();
        })
        .catch((err) => setActionError(err instanceof Error ? err.message : "Email verification failed."));
    }
    if (rToken) {
      setResetToken(rToken);
    }
  }, [refreshUser]);

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetToken) return;
    setBusyKey("reset");
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await matterxApi.resetPassword(resetToken, newPassword);
      setActionNotice(res.message);
      setResetToken(null);
      setNewPassword("");
      await refreshUser();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Password reset failed.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setBusyKey("resend-verify");
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await matterxApi.resendVerification(user.email);
      setActionNotice(res.message);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to resend verification email.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleLogoutAll = async () => {
    setBusyKey("logout-all");
    setActionError(null);
    try {
      await logoutAll();
      setActionNotice("All active sessions have been signed out.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to revoke all sessions.");
    } finally {
      setBusyKey(null);
    }
  };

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
    setBusyKey(`mat:${slug}`);
    setActionError(null);
    setActionNotice(null);
    try {
      await matterxApi.unsaveMaterial(slug);
      setActionNotice("Removed material from saved list.");
      await loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to remove saved material.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleRemoveRoute = async (slug: string) => {
    setBusyKey(`route:${slug}`);
    setActionError(null);
    setActionNotice(null);
    try {
      await matterxApi.unsaveRoute(slug);
      setActionNotice("Removed transformation route from saved list.");
      await loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to remove saved route.");
    } finally {
      setBusyKey(null);
    }
  };

  if (authLoading) return <LoadingPanel label="Checking researcher session..." />;

  if (!user) {
    return (
      <div className="space-y-8">
        <div className="space-y-2 border-b border-line pb-6">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            06 / Research Workspace
          </p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Researcher <span className="font-serif font-normal italic text-ink-secondary">Dashboard</span>
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-muted sm:text-sm">
            Sign in to persist saved materials, saved transformation pathways, search history, and cross-session recently viewed materials.
          </p>
        </div>

        {actionError && <ErrorState title="Workspace Action Failed" message={actionError} />}
        {actionNotice && (
          <div className="rounded-md border border-teal-300 bg-teal-50 px-4 py-2 text-xs text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/10 dark:text-teal-200">
            {actionNotice}
          </div>
        )}

        {resetToken && (
          <Card>
            <CardHeader>
              <CardTitle>Complete Password Reset</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCompleteReset} className="flex flex-wrap items-center gap-3">
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="h-9 min-w-[240px] rounded-md border border-line-strong bg-surface px-3 text-xs text-ink focus:border-brand focus:outline-none"
                />
                <Button type="submit" size="sm" disabled={busyKey === "reset"}>
                  Update Password
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-ink">
                Sign in or create an account
              </h2>
              <p className="text-xs text-ink-muted">
                {demoEnabled
                  ? "You can register a new researcher account or click the Demo Researcher option inside the sign-in dialog."
                  : "Sign in with your researcher credentials or register a new account to persist saved items."}
              </p>
            </div>
            <Button onClick={openAuthModal}>
              <LogIn className="h-4 w-4" /> {demoEnabled ? "Sign In / Demo Account" : "Sign In / Register"}
            </Button>
          </CardContent>
        </Card>

        {localRecents.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand-fg" /> Local Browser Recently Viewed Materials
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {localRecents.map((item) => (
                <Link
                  key={item.slug}
                  href={`/materials/${item.slug}`}
                  className="rounded-md border border-line bg-subtle/40 p-3.5 hover:border-brand"
                >
                  <div className="text-[11px] font-medium text-brand-fg">{item.category_name}</div>
                  <div className="mt-1 font-display text-sm font-semibold text-ink">{item.name}</div>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}

        <ResearchCollectionsPanel suggestedSlugs={localRecents.map((r) => r.slug)} />
      </div>
    );
  }

  const handleLinkGoogle = async (credential: string) => {
    setActionError(null);
    setActionNotice(null);
    if (!linkPassword.trim()) {
      setActionError("Enter your current password before linking Google.");
      return;
    }
    setLinkingGoogle(true);
    try {
      await matterxApi.linkGoogleAccount(credential, linkPassword);
      setLinkPassword("");
      setActionNotice("Google account linked successfully. You can now sign in with Google.");
      await refreshUser();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to link Google account.");
    } finally {
      setLinkingGoogle(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            06 / Research Workspace
          </p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Researcher <span className="font-serif font-normal italic text-ink-secondary">Dashboard</span>
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-ink-muted sm:text-sm">
            Saved materials, transformation pathways, local research collections, recent investigations, and search history.
          </p>
        </div>
      </div>

      {/* User Profile Card */}
      <Card className="premium-card">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-brand/30 bg-brand-soft text-brand-fg">
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-semibold text-ink">{user.full_name}</div>
              <div className="text-xs text-ink-muted">
                {user.email} {user.organization ? `· ${user.organization}` : ""}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="teal">Role: {user.role}</Badge>
            <Badge variant={user.email_verified ? "emerald" : "amber"}>
              {user.email_verified ? "Email Verified" : "Email Unverified"}
            </Badge>
            {user.has_google && <Badge variant="teal">Google Linked</Badge>}
            {!user.email_verified && (
              <Button
                variant="secondary"
                size="sm"
                disabled={busyKey === "resend-verify"}
                onClick={handleResendVerification}
              >
                Resend Verification
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              disabled={busyKey === "logout-all"}
              onClick={handleLogoutAll}
            >
              Sign Out All Sessions
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Link Google Account (for existing password accounts) */}
      {googleAuthEnabled && user.has_password && !user.has_google && (
        <Card>
          <CardHeader>
            <CardTitle>Link Google Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs leading-relaxed text-ink-muted">
              Confirm your current password, then sign in with the Google account matching{" "}
              <span className="font-mono text-ink-secondary">{user.email}</span> to enable Google
              Sign-In on this profile.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="password"
                value={linkPassword}
                onChange={(e) => setLinkPassword(e.target.value)}
                placeholder="Current password"
                aria-label="Current password to link Google account"
                className="h-10 min-w-[220px] rounded-[8px] border border-line-strong bg-canvas px-3 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
              />
              <div className={linkingGoogle ? "pointer-events-none opacity-50" : ""}>
                <GoogleSignInButton
                  text="continue_with"
                  onCredential={handleLinkGoogle}
                  onError={(msg) => setActionError(msg)}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {resetToken && (
        <Card>
          <CardHeader>
            <CardTitle>Complete Password Reset</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCompleteReset} className="flex flex-wrap items-center gap-3">
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className="h-9 min-w-[240px] rounded-md border border-line-strong bg-surface px-3 text-xs text-ink focus:border-brand focus:outline-none"
              />
              <Button type="submit" size="sm" disabled={busyKey === "reset"}>
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {error && <ErrorState message={error} onRetry={loadDashboard} />}
      {actionError && <ErrorState title="Workspace Action Failed" message={actionError} />}
      {actionNotice && (
        <div className="rounded-md border border-teal-300 bg-teal-50 px-4 py-2 text-xs text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/10 dark:text-teal-200">
          {actionNotice}
        </div>
      )}

      {loading || !data ? (
        <LoadingPanel label="Loading saved researcher workspace..." />
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Workspace summary">
            {[
              {
                label: "Saved materials",
                value: data.saved_materials.length,
                detail: "Curated material dossiers",
                icon: Bookmark,
                tone: "text-brand-fg",
              },
              {
                label: "Saved pathways",
                value: data.saved_routes.length,
                detail: "Transformation routes",
                icon: GitBranch,
                tone: "text-copper",
              },
              {
                label: "Recent views",
                value: data.recent_views.length,
                detail: "Latest material research",
                icon: Clock,
                tone: "text-sky-700 dark:text-sky-300",
              },
              {
                label: "Searches",
                value: data.search_history.length,
                detail: "Catalog investigations",
                icon: History,
                tone: "text-violet-700 dark:text-violet-300",
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <Card key={stat.label} className="premium-card">
                  <CardContent className="flex items-start justify-between gap-3 p-4">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        {stat.label}
                      </div>
                      <div className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
                        {stat.value}
                      </div>
                      <div className="mt-1 text-[11px] text-ink-muted">{stat.detail}</div>
                    </div>
                    <span className={`rounded-xl border border-line bg-subtle/60 p-2.5 ${stat.tone}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                  </CardContent>
                </Card>
              );
            })}
          </section>
          <div className="grid gap-6 lg:grid-cols-2">
          {/* Saved Materials */}
            <Card className="premium-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-brand-fg" /> Saved Materials ({data.saved_materials.length})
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
                    className="flex items-center justify-between gap-2 rounded-md border border-line bg-subtle/40 p-3"
                  >
                    <div>
                      <Link
                        href={`/materials/${sm.slug}`}
                        className="font-display text-sm font-semibold text-ink hover:text-brand-fg"
                      >
                        {sm.name}
                      </Link>
                      <div className="text-ink-muted">{sm.category.replace(/-/g, " ")}</div>
                      {sm.notes && <p className="mt-1 text-[11px] text-ink-secondary">{sm.notes}</p>}
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === `mat:${sm.slug}`}
                      onClick={() => handleRemoveMaterial(sm.slug)}
                      aria-label={`Remove ${sm.name}`}
                      className="rounded p-1.5 text-ink-muted hover:bg-subtle hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Saved Routes */}
            <Card className="premium-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-brand-fg" /> Saved Transformation Routes ({data.saved_routes.length})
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
                    className="flex items-center justify-between gap-2 rounded-md border border-line bg-subtle/40 p-3"
                  >
                    <div>
                      <Link
                        href={`/transformations?route=${encodeURIComponent(sr.slug)}`}
                        className="font-display text-sm font-semibold text-ink hover:text-brand-fg"
                      >
                        {sr.title}
                      </Link>
                      <div className="mt-0.5 flex gap-1.5 text-[11px] text-ink-muted">
                        <span>{sr.process_category}</span>
                        <span>·</span>
                        <span>{sr.maturity_level}</span>
                      </div>
                      {sr.notes && <p className="mt-1 text-[11px] text-ink-secondary">{sr.notes}</p>}
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === `route:${sr.slug}`}
                      onClick={() => handleRemoveRoute(sr.slug)}
                      aria-label={`Remove ${sr.title}`}
                      className="rounded p-1.5 text-ink-muted hover:bg-subtle hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Recently Viewed */}
            <Card className="premium-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand-fg" /> Recently Viewed Materials ({data.recent_views.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {data.recent_views.length === 0 ? (
                <p className="text-ink-muted">Materials you open while signed in appear here automatically.</p>
              ) : (
                data.recent_views.map((rv) => (
                  <Link
                    key={rv.id}
                    href={`/materials/${rv.slug}`}
                    className="flex items-center justify-between rounded-md border border-line bg-subtle/40 p-3 hover:border-brand"
                  >
                    <span className="font-medium text-ink">{rv.name}</span>
                    <span className="text-ink-muted">{new Date(rv.viewed_at).toLocaleDateString()}</span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          {/* Search History */}
            <Card className="premium-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-4 w-4 text-brand-fg" /> Search History ({data.search_history.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {data.search_history.length === 0 ? (
                <p className="text-ink-muted">Explorer search queries executed while signed in are logged here.</p>
              ) : (
                data.search_history.map((sh) => (
                  <Link
                    key={sh.id}
                    href={`/explorer?q=${encodeURIComponent(sh.query_text)}`}
                    className="flex items-center justify-between rounded-md border border-line bg-subtle/40 p-3 hover:border-brand"
                  >
                    <div>
                      <span className="font-mono text-brand-fg">{sh.query_text}</span>
                      {sh.category_filter && (
                        <span className="ml-2 text-ink-muted">({sh.category_filter})</span>
                      )}
                    </div>
                    <Badge>{sh.results_count} hits</Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
          </div>

          <ResearchCollectionsPanel
            suggestedSlugs={data.saved_materials.map((m) => m.slug)}
          />
        </>
      )}
    </div>
  );
}

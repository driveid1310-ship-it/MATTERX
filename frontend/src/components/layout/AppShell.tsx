"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Atom,
  Bookmark,
  Camera,
  Compass,
  GitBranch,
  GitCompareArrows,
  LogOut,
  Menu,
  MessageSquareText,
  Search,
  User,
  X,
} from "lucide-react";
import { useAuth } from "./AuthProvider";

const NAV_ITEMS = [
  { href: "/", label: "Discover", icon: Compass },
  { href: "/explorer", label: "Explorer", icon: Search },
  { href: "/transformations", label: "Transformations", icon: GitBranch },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/assistant", label: "Assistant", icon: MessageSquareText },
  { href: "/scanner", label: "Scanner", icon: Camera },
  { href: "/dashboard", label: "Dashboard", icon: Bookmark },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, openAuthModal } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="matterx-grid-bg flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-graphite-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-teal-500/40 bg-teal-500/10 text-teal-400 shadow-glow">
              <Atom className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold tracking-[0.12em] text-slate-100">
                MATTERX
              </div>
              <div className="hidden text-[10px] tracking-wide text-slate-400 sm:block">
                Material Transformation Intelligence
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border border-teal-500/40 bg-teal-500/15 text-teal-300"
                      : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-graphite-900 px-3 py-1.5 text-xs text-slate-200 hover:border-teal-500/50"
                >
                  <User className="h-3.5 w-3.5 text-teal-400" />
                  <span className="max-w-[140px] truncate">{user.full_name}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:border-slate-700 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="hidden rounded-lg border border-teal-500/40 bg-teal-500/10 px-3 py-1.5 text-xs font-medium text-teal-300 hover:bg-teal-500/20 sm:inline-flex"
              >
                Researcher Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-graphite-900 p-2 text-slate-300 hover:text-white lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-800 bg-graphite-950 px-4 py-3 lg:hidden">
            <nav className="grid grid-cols-2 gap-1.5" aria-label="Mobile Navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                      active
                        ? "border border-teal-500/40 bg-teal-500/15 text-teal-300"
                        : "text-slate-300 hover:bg-slate-800/70"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="mt-3 border-t border-slate-800 pt-3">
              {user ? (
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Signed in as {user.full_name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="text-rose-300 hover:underline"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal();
                  }}
                  className="w-full rounded-lg border border-teal-500/40 bg-teal-500/15 py-2 text-xs font-medium text-teal-300"
                >
                  Sign In / Demo Researcher
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>

      <footer className="border-t border-slate-800/80 bg-graphite-950/90 py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <span className="font-display font-semibold text-slate-300">MATTERX</span> — Understand every material. Discover what it can become.
          </div>
          <div className="flex flex-wrap gap-4">
            <span>Educational &amp; scientific intelligence only — never an operational chemical recipe guide.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

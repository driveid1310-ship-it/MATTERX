"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  BookOpenCheck,
  Camera,
  Compass,
  GitBranch,
  GitCompareArrows,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Scale,
  Search,
  ShieldCheck,
  Sun,
  User,
  X,
} from "lucide-react";
import { GlobalSearchModal } from "@/components/search/GlobalSearchModal";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "./AuthProvider";
import { useTheme } from "./ThemeProvider";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefixes?: string[];
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Catalog & Screening",
    items: [
      { href: "/", label: "Home", icon: Compass },
      {
        href: "/explorer",
        label: "Materials",
        icon: Search,
        matchPrefixes: ["/explorer", "/materials"],
      },
      { href: "/scanner", label: "Scanner", icon: Camera },
    ],
  },
  {
    title: "Pathways & Analysis",
    items: [
      { href: "/transformations", label: "Transformations", icon: GitBranch },
      { href: "/compare", label: "Compare", icon: GitCompareArrows },
      { href: "/engineering", label: "Engineering", icon: Scale },
    ],
  },
  {
    title: "Research & Workspace",
    items: [
      { href: "/assistant", label: "Assistant", icon: MessageSquareText },
      { href: "/dashboard", label: "Dashboard", icon: Bookmark },
      { href: "/methodology", label: "Methodology", icon: BookOpenCheck },
    ],
  },
];

const TOP_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: Compass },
  {
    href: "/explorer",
    label: "Materials",
    icon: Search,
    matchPrefixes: ["/explorer", "/materials"],
  },
  { href: "/transformations", label: "Transformations", icon: GitBranch },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/assistant", label: "Assistant", icon: MessageSquareText },
  { href: "/scanner", label: "Scanner", icon: Camera },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, openAuthModal } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [headerQuery, setHeaderQuery] = React.useState("");
  const [globalSearchOpen, setGlobalSearchOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isLanding = pathname === "/";

  const isActive = (item: NavItem) => {
    if (item.href === "/") return pathname === "/";
    if (item.matchPrefixes) {
      return item.matchPrefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      );
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    router.push(q ? `/explorer?q=${encodeURIComponent(q)}` : "/explorer");
  };

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-[8px] focus:bg-brand focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--accent-primary-contrast)] focus:outline-none focus:ring-2 focus:ring-brand"
      >
        Skip to main content
      </a>

      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <Logo
              size={30}
              subtitle={isLanding ? "Material Science & Transformation Intelligence" : undefined}
            />
          </Link>

          {isLanding ? (
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
              {TOP_NAV_ITEMS.map((item) => {
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`whitespace-nowrap rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? "border-brand/35 bg-brand-soft font-semibold text-brand-fg"
                        : "border-transparent text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          ) : (
            <form
              onSubmit={handleHeaderSearch}
              className="hidden max-w-md flex-1 items-center lg:flex"
              role="search"
            >
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={headerQuery}
                  onChange={(e) => setHeaderQuery(e.target.value)}
                  placeholder="Quick lookup: PET, C2H6O2, CAS 9002-86-2..."
                  aria-label="Quick material lookup"
                  className="h-9 w-full rounded-[8px] border border-line-strong bg-canvas pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted transition-[border-color,background-color,box-shadow] duration-150 focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
                />
              </div>
            </form>
          )}

          {/* Right Utility Controls */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              aria-label="Open global search (Ctrl+K)"
              title="Search materials, pathways, and pages (Ctrl+K)"
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-line bg-canvas px-2.5 text-xs text-ink-muted transition-colors duration-150 hover:border-brand/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="hidden rounded-[4px] border border-line bg-surface px-1 py-0.5 font-mono text-[10px] text-ink-muted sm:inline-block">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-line bg-surface text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/dashboard"
                  className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors duration-150 hover:border-brand/50 hover:bg-subtle"
                >
                  <User className="h-3.5 w-3.5 text-brand-fg" />
                  <span className="max-w-[130px] truncate">{user.full_name}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-line bg-surface text-ink-muted transition-colors duration-150 hover:bg-subtle hover:text-ink"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="hidden h-9 items-center whitespace-nowrap rounded-[8px] border border-brand/40 bg-brand-soft px-3.5 text-xs font-medium text-brand-fg transition-colors duration-150 hover:bg-brand hover:text-[var(--accent-primary-contrast)] sm:inline-flex"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-line bg-surface text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Unified Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-line bg-surface px-4 py-4 lg:hidden">
            <div className="mb-3 flex items-center justify-between border-b border-line pb-3">
              <Logo size={24} wordmarkClassName="text-xs" />
              <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Navigation
              </span>
            </div>

            <nav className="grid grid-cols-1 gap-1 sm:grid-cols-2" aria-label="Mobile Navigation">
              {NAV_GROUPS.flatMap((g) => g.items).map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-h-[44px] items-center gap-2.5 rounded-[8px] border px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                      active
                        ? "border-brand/35 bg-brand-soft text-brand-fg"
                        : "border-transparent text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? "text-brand-fg" : "text-ink-muted"}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-line pt-3">
              {user ? (
                <div className="flex items-center justify-between gap-3 text-xs text-ink-secondary">
                  <span className="truncate">Signed in as {user.full_name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="min-h-[36px] shrink-0 rounded-[8px] border border-hazard/40 bg-hazard-soft px-3 text-xs font-medium text-hazard-fg"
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
                  className="min-h-[44px] w-full rounded-[8px] border border-brand/40 bg-brand-soft px-4 text-sm font-medium text-brand-fg transition-colors duration-150 hover:bg-brand hover:text-[var(--accent-primary-contrast)]"
                >
                  Sign In / Demo Researcher
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Split Layout: Left Navigation Rail (Inner Pages) + Content */}
      <div className="flex flex-1">
        {!isLanding && (
          <aside
            className="hidden w-60 shrink-0 flex-col justify-between border-r border-line bg-surface/80 lg:flex"
            aria-label="Sidebar Navigation"
          >
            <div className="sticky top-16 space-y-6 p-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <Logo size={20} wordmarkClassName="text-xs" />
                <span className="rounded-[4px] border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                  v1
                </span>
              </div>

              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-1.5">
                  <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {group.title}
                  </div>
                  <nav className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center gap-2.5 rounded-[8px] border px-2.5 py-2 text-xs font-medium transition-colors duration-150 ${
                            active
                              ? "border-brand/35 bg-brand-soft font-semibold text-brand-fg"
                              : "border-transparent text-ink-secondary hover:bg-subtle hover:text-ink"
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${active ? "text-brand-fg" : "text-ink-muted"}`}
                          />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </nav>
                </div>
              ))}
            </div>

            <div className="border-t border-line p-4">
              <div className="rounded-[8px] border border-line bg-canvas p-3 text-[11px] leading-relaxed text-ink-muted">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-ink-secondary">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-fg" />
                  <span>Safety Gate Active</span>
                </div>
                Educational &amp; analytical intelligence only. Non-operational limits enforced.
              </div>
            </div>
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <main
            id="main-content"
            className={`app-main mx-auto w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${
              isLanding ? "max-w-[1280px]" : "max-w-[1360px]"
            }`}
          >
            {children}
          </main>

          <footer className="border-t border-line bg-surface py-8">
            <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="space-y-1.5">
                  <Link href="/" className="inline-flex items-center">
                    <Logo size={24} wordmarkClassName="text-xs" />
                  </Link>
                  <p className="text-xs text-ink-muted">
                    Source-attributed material science &amp; transformation intelligence.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted">
                  <Link href="/explorer" className="transition-colors hover:text-brand-fg">
                    Materials
                  </Link>
                  <Link href="/transformations" className="transition-colors hover:text-brand-fg">
                    Transformations
                  </Link>
                  <Link href="/compare" className="transition-colors hover:text-brand-fg">
                    Compare
                  </Link>
                  <Link href="/assistant" className="transition-colors hover:text-brand-fg">
                    Assistant
                  </Link>
                  <Link href="/scanner" className="transition-colors hover:text-brand-fg">
                    Scanner
                  </Link>
                  <Link href="/dashboard" className="transition-colors hover:text-brand-fg">
                    Dashboard
                  </Link>
                </div>
              </div>

              <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-line pt-4 text-[11px] text-ink-muted sm:flex-row sm:items-center">
                <span>Educational &amp; analytical use only — non-operational safety gating active.</span>
                <span className="font-mono">MATTERX · v1.0</span>
              </div>
            </div>
          </footer>
        </div>
      </div>

      <GlobalSearchModal
        open={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
      />
    </div>
  );
}

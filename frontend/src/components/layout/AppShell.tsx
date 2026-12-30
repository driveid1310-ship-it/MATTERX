"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

const PRIMARY_NAV: NavItem[] = [
  {
    href: "/explorer",
    label: "Materials",
    icon: Search,
    matchPrefixes: ["/explorer", "/materials"],
  },
  { href: "/transformations", label: "Transformations", icon: GitBranch },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/engineering", label: "Engineering", icon: Scale },
  { href: "/assistant", label: "Assistant", icon: MessageSquareText },
  { href: "/scanner", label: "Scanner", icon: Camera },
  { href: "/methodology", label: "Methodology", icon: BookOpenCheck },
];

const MOBILE_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Compass },
  ...PRIMARY_NAV,
  { href: "/dashboard", label: "Workspace", icon: Bookmark },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, openAuthModal } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = React.useState(false);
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

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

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

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-[4px] focus:bg-brand focus:px-3 py-2 text-xs font-semibold text-[var(--accent-primary-contrast)] focus:outline-none focus:ring-2 focus:ring-brand"
      >
        Skip to main content
      </a>

      {/* Editorial Top Bar — Full Width, Hairline Rule, Zero Admin Sidebar */}
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-8">
            <Link
              href="/"
              className="flex shrink-0 items-center rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Logo size={28} />
            </Link>

            <nav className="hidden h-16 items-center gap-1 lg:flex" aria-label="Primary Navigation">
              {PRIMARY_NAV.map((item) => {
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-full items-center whitespace-nowrap px-2.5 text-[12.5px] tracking-[-0.01em] transition-colors duration-150 ${
                      active
                        ? "font-semibold text-ink"
                        : "font-medium text-ink-muted hover:text-ink"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2.5 bottom-0 h-[2px] bg-brand"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Utility Strip */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              aria-label="Open global search (Ctrl+K)"
              title="Search materials, pathways, and pages (Ctrl+K)"
              className="inline-flex h-8 items-center gap-2 rounded-[4px] border border-line bg-surface px-2.5 text-[11.5px] text-ink-muted transition-colors duration-150 hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">Index</span>
              <kbd className="hidden rounded-[2px] border border-line bg-canvas px-1 font-mono text-[10px] text-ink-muted sm:inline-block">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-line bg-surface text-ink-secondary transition-colors duration-150 hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <Link
              href="/dashboard"
              className="hidden h-8 items-center gap-1.5 rounded-[4px] border border-line bg-surface px-2.5 text-[11.5px] font-medium text-ink-secondary transition-colors duration-150 hover:border-line-strong hover:text-ink lg:inline-flex"
            >
              <Bookmark className="h-3 w-3 text-brand-fg" />
              <span className="hidden xl:inline">Workspace</span>
            </Link>

            {user ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  href="/dashboard"
                  className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-brand/35 bg-brand-soft px-2.5 text-[11.5px] font-medium text-brand-fg transition-colors duration-150 hover:border-brand"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-[110px] truncate">{user.full_name}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-line bg-surface text-ink-muted transition-colors duration-150 hover:border-line-strong hover:text-ink"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="hidden h-8 items-center whitespace-nowrap rounded-[4px] bg-brand px-3 text-[11.5px] font-semibold text-[var(--accent-primary-contrast)] transition-colors duration-150 hover:bg-brand-hover sm:inline-flex"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-line bg-surface text-ink-secondary transition-colors duration-150 hover:border-line-strong hover:text-ink lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-line bg-surface px-4 py-4 lg:hidden">
            <nav className="grid grid-cols-1 gap-1 sm:grid-cols-2" aria-label="Mobile Navigation">
              {MOBILE_NAV.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-h-[44px] items-center gap-2.5 rounded-[4px] border px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "border-brand/40 bg-brand-soft text-brand-fg"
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
                    className="min-h-[36px] shrink-0 rounded-[4px] border border-hazard/40 bg-hazard-soft px-3 text-xs font-medium text-hazard-fg"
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
                  className="min-h-[44px] w-full rounded-[4px] bg-brand px-4 text-sm font-semibold text-[var(--accent-primary-contrast)]"
                >
                  Sign In / Register
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Editorial Canvas */}
      <main
        id="main-content"
        className={
          isLanding
            ? "app-main w-full flex-1"
            : "app-main mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-10"
        }
      >
        {children}
      </main>

      {/* Architectural 4-Column Monograph Footer */}
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="space-y-3 md:col-span-5">
              <Link href="/" className="inline-flex items-center">
                <Logo size={26} wordmarkClassName="text-xs" />
              </Link>
              <p className="max-w-sm text-xs leading-relaxed text-ink-muted">
                An open, source-attributed material science and transformation intelligence index built with scientific honesty and non-operational safety gating.
              </p>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-brand-fg">
                <ShieldCheck className="h-3.5 w-3.5" />
                Zero Fabricated Data · Non-Operational
              </div>
            </div>

            <div className="space-y-2.5 md:col-span-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                Catalog
              </div>
              <ul className="space-y-2 text-xs text-ink-secondary">
                <li><Link href="/explorer" className="hover:text-brand-fg">Materials Index</Link></li>
                <li><Link href="/transformations" className="hover:text-brand-fg">Transformations</Link></li>
                <li><Link href="/scanner" className="hover:text-brand-fg">Material Scanner</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5 md:col-span-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                Intelligence
              </div>
              <ul className="space-y-2 text-xs text-ink-secondary">
                <li><Link href="/engineering" className="hover:text-brand-fg">Engineering Matrix</Link></li>
                <li><Link href="/compare" className="hover:text-brand-fg">Pathway Compare</Link></li>
                <li><Link href="/assistant" className="hover:text-brand-fg">Research Assistant</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5 md:col-span-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                Governance &amp; Workspace
              </div>
              <ul className="space-y-2 text-xs text-ink-secondary">
                <li><Link href="/methodology" className="hover:text-brand-fg">Methodology &amp; Sources</Link></li>
                <li><Link href="/dashboard" className="hover:text-brand-fg">Research Workspace</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-line pt-6 text-[11px] text-ink-muted sm:flex-row sm:items-center">
            <span>Educational &amp; analytical use only — no actionable hazardous chemical or thermal recipes.</span>
            <span className="font-mono tracking-wider">MATTERX · MONOGRAPH EDITION</span>
          </div>
        </div>
      </footer>

      <GlobalSearchModal
        open={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
      />
    </div>
  );
}

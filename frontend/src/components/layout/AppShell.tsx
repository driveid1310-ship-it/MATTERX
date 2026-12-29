"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  Camera,
  Compass,
  GitBranch,
  GitCompareArrows,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User,
  X,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { useTheme } from "./ThemeProvider";

const NAV_GROUPS = [
  {
    title: "Catalog & Screening",
    items: [
      { href: "/", label: "Overview", icon: Compass },
      { href: "/explorer", label: "Material Explorer", icon: Search },
      { href: "/scanner", label: "Material Scanner", icon: Camera },
    ],
  },
  {
    title: "Pathways & Analysis",
    items: [
      { href: "/transformations", label: "Transformations", icon: GitBranch },
      { href: "/compare", label: "Compare Routes", icon: GitCompareArrows },
    ],
  },
  {
    title: "Research & Workspace",
    items: [
      { href: "/assistant", label: "Research Assistant", icon: MessageSquareText },
      { href: "/dashboard", label: "Dashboard", icon: Bookmark },
    ],
  },
];

function MatterxMark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className="h-8 w-8 shrink-0"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#171C23" stroke="#3DD6B5" strokeWidth="1.5" />
      <path
        d="M16 5.5L25 10.75V21.25L16 26.5L7 21.25V10.75L16 5.5Z"
        stroke="#E8ECF1"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="2.8" fill="#3DD6B5" />
      <path
        d="M16 5.5V13.2M25 10.75L18.5 14.5M7 10.75L13.5 14.5M16 18.8V26.5"
        stroke="#3DD6B5"
        strokeWidth="1.4"
      />
    </svg>
  );
}

const LANDING_NAV = [
  { href: "/", label: "Home" },
  { href: "/explorer", label: "Materials" },
  { href: "/transformations", label: "Transformation" },
  { href: "/assistant", label: "Research" },
  { href: "/compare", label: "Compare" },
  { href: "/#about", label: "About" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, openAuthModal } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [headerQuery, setHeaderQuery] = React.useState("");

  const isLanding = pathname === "/";

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    router.push(q ? `/explorer?q=${encodeURIComponent(q)}` : "/explorer");
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-[8px] focus:bg-brand focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--accent-primary-contrast)] focus:outline-none focus:ring-2 focus:ring-brand"
      >
        Skip to main content
      </a>
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/90 shadow-sm backdrop-blur-xl">
        <div
          className={`flex h-16 items-center justify-between gap-4 px-4 sm:px-6 ${
            isLanding ? "mx-auto max-w-[1280px] lg:px-8" : ""
          }`}
        >
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <MatterxMark />
              <div className="leading-tight">
                <div className="font-display text-sm font-bold tracking-[0.1em] text-ink">
                  MATTERX
                </div>
                <div className="hidden text-[11px] text-ink-muted sm:block">
                  Material Science &amp; Transformation Intelligence
                </div>
              </div>
            </Link>
          </div>

          {isLanding ? (
            /* Landing Navigation Links */
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Homepage Navigation">
              {LANDING_NAV.map((item) => {
                const active = item.href === "/" && pathname === "/";
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "relative bg-brand-soft text-brand-fg font-semibold shadow-sm ring-1 ring-brand/10 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-brand"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          ) : (
            /* Desktop Global Search on Workbench Routes */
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
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-line bg-surface text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isLanding && (
              <Link
                href="/explorer"
                aria-label="Open Material Explorer"
                className="hidden h-9 items-center whitespace-nowrap rounded-[8px] bg-brand px-4 text-xs font-semibold text-[var(--accent-primary-contrast)] transition-colors duration-150 hover:bg-brand-hover sm:inline-flex"
              >
                Explore Materials
              </Link>
            )}

            {user ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  href="/dashboard"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink hover:border-brand"
                >
                  <User className="h-3.5 w-3.5 text-brand-fg" />
                  <span className="max-w-[140px] truncate">{user.full_name}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface text-ink-muted hover:bg-subtle hover:text-ink"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="hidden h-9 items-center whitespace-nowrap rounded-[8px] border border-brand/40 bg-brand-soft px-3 text-xs font-medium text-brand-fg transition-colors duration-150 hover:bg-brand hover:text-[var(--accent-primary-contrast)] sm:inline-flex"
              >
                {isLanding ? "Sign in" : "Researcher Sign In"}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-line bg-surface px-4 py-3 lg:hidden">
            {isLanding ? (
              <nav className="grid grid-cols-2 gap-1.5" aria-label="Mobile Navigation">
                {LANDING_NAV.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center rounded-md px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            ) : (
              <nav className="grid grid-cols-2 gap-1.5" aria-label="Mobile Navigation">
                {NAV_GROUPS.flatMap((g) => g.items).map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium ${
                        active
                          ? "border border-brand/30 bg-brand-soft text-brand-fg"
                          : "text-ink-secondary hover:bg-subtle hover:text-ink"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}
            <div className="mt-3 border-t border-line pt-3">
              {user ? (
                <div className="flex items-center justify-between text-xs text-ink-secondary">
                  <span>Signed in as {user.full_name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="font-medium text-rose-600 hover:underline dark:text-rose-400"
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
                  className="w-full rounded-md border border-brand/40 bg-brand-soft py-2 text-xs font-medium text-brand-fg"
                >
                  Sign In / Demo Researcher
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Desktop Split Workspace: Left Navigation Rail (Inner Pages) + Main Canvas */}
      <div className="flex flex-1">
        {!isLanding && (
          <aside
            className="hidden w-60 shrink-0 flex-col justify-between border-r border-line bg-surface/70 backdrop-blur-sm lg:flex"
            aria-label="Primary Navigation"
          >
          <div className="sticky top-14 space-y-6 p-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1.5">
                <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                  {group.title}
                </div>
                <nav className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                          active
                            ? "bg-brand-soft text-brand-fg font-semibold"
                            : "text-ink-secondary hover:bg-subtle hover:text-ink"
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${active ? "text-brand-fg" : "text-ink-muted"}`} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>

          <div className="border-t border-line p-4">
            <div className="rounded-md border border-line bg-subtle/70 p-3 text-[11px] leading-relaxed text-ink-muted">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-ink-secondary">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-fg" />
                <span>Safety Architecture</span>
              </div>
              Educational &amp; scientific intelligence only. Non-operational safety gating active.
            </div>
          </div>
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <main
            id="main-content"
            className={`app-main mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-9 ${
              isLanding ? "max-w-[1320px]" : ""
            }`}
          >
            {children}
          </main>

          {isLanding ? (
            <footer className="border-t border-line bg-surface py-12">
              <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
                <div className="grid gap-10 md:grid-cols-12">
                  <div className="space-y-3 md:col-span-4">
                    <Link href="/" className="inline-flex items-center gap-2.5">
                      <MatterxMark />
                      <span className="font-display text-sm font-bold tracking-[0.1em] text-ink">
                        MATTERX
                      </span>
                    </Link>
                    <p className="max-w-xs text-xs leading-relaxed text-ink-muted">
                      Scientific material intelligence platform mapping composition, properties,
                      hazards, and transformation pathways across everyday materials.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 md:col-span-8">
                    <div className="space-y-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink">
                        Platform
                      </div>
                      <ul className="space-y-2 text-xs text-ink-muted">
                        <li><Link href="/explorer" className="hover:text-brand-fg">Material Explorer</Link></li>
                        <li><Link href="/transformations" className="hover:text-brand-fg">Transformations</Link></li>
                        <li><Link href="/compare" className="hover:text-brand-fg">Compare Routes</Link></li>
                        <li><Link href="/scanner" className="hover:text-brand-fg">Material Scanner</Link></li>
                      </ul>
                    </div>

                    <div className="space-y-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink">
                        Materials
                      </div>
                      <ul className="space-y-2 text-xs text-ink-muted">
                        <li><Link href="/materials/pet" className="hover:text-brand-fg">PET Polymer</Link></li>
                        <li><Link href="/explorer?category=plastics-polymers" className="hover:text-brand-fg">Plastics &amp; Polymers</Link></li>
                        <li><Link href="/explorer?category=metals-alloys" className="hover:text-brand-fg">Metals &amp; Alloys</Link></li>
                        <li><Link href="/explorer?category=glass-ceramics" className="hover:text-brand-fg">Glass &amp; Ceramics</Link></li>
                      </ul>
                    </div>

                    <div className="space-y-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink">
                        Research
                      </div>
                      <ul className="space-y-2 text-xs text-ink-muted">
                        <li><Link href="/assistant" className="hover:text-brand-fg">Research Assistant</Link></li>
                        <li><Link href="/dashboard" className="hover:text-brand-fg">Researcher Dashboard</Link></li>
                        <li><Link href="/#about" className="hover:text-brand-fg">Evidence &amp; LCI</Link></li>
                        <li><Link href="/#faq" className="hover:text-brand-fg">FAQ</Link></li>
                      </ul>
                    </div>

                    <div className="space-y-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink">
                        Safety &amp; Scope
                      </div>
                      <ul className="space-y-2 text-xs text-ink-muted">
                        <li><Link href="/#safety" className="hover:text-brand-fg">Safety Architecture</Link></li>
                        <li><Link href="/#about" className="hover:text-brand-fg">Epistemic Limits</Link></li>
                        <li><span className="text-ink-muted">Non-Operational Only</span></li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-line pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
                  <div>
                    <span className="font-display font-semibold text-ink">MATTERX</span> — Material Science &amp; Transformation Intelligence
                  </div>
                  <div>
                    Source-attributed scientific intelligence · Educational &amp; analytical use only.
                  </div>
                </div>
              </div>
            </footer>
          ) : (
            <footer className="border-t border-line bg-surface py-5">
              <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-2 px-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
                <div>
                  <span className="font-display font-semibold text-ink">MATTERX</span> — Material Science &amp; Transformation Intelligence Platform
                </div>
                <div>
                  Source-attributed scientific profiles · Never an operational chemical recipe guide.
                </div>
              </div>
            </footer>
          )}
        </div>
      </div>
    </div>
  );
}

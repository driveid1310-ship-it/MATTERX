"use client";

import * as React from "react";
import { createPortal } from "react-dom";

const INTRO_SESSION_KEY = "matterx_intro_seen_v1";
const INTRO_FADE_START_MS = 2650;
const INTRO_DONE_MS = 3250;

export function MatterxCinematicIntro() {
  const [visible, setVisible] = React.useState(false);
  const [exiting, setExiting] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const dismiss = React.useCallback(() => {
    setExiting(true);
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // sessionStorage unavailable
    }
    window.setTimeout(() => setVisible(false), 420);
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    // Never block or distract users preferring reduced motion
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) {
      try {
        window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
      } catch {
        // ignore
      }
      return;
    }

    // Play once per browser session — never replay on route navigation
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
    } catch {
      seen = true;
    }
    if (seen) return;

    setVisible(true);

    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
      try {
        window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
      } catch {
        // ignore
      }
    }, INTRO_FADE_START_MS);

    const doneTimer = window.setTimeout(() => {
      setVisible(false);
    }, INTRO_DONE_MS);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dismiss]);

  if (!visible || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-label="MATTERX Introduction"
      aria-modal="false"
      data-testid="matterx-cinematic-intro"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-canvas px-6 text-center transition-opacity duration-500 ease-out ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Scene 1 — Restrained architectural hairline lattice */}
      <div
        aria-hidden="true"
        className="matterx-intro-grid pointer-events-none absolute inset-0 opacity-40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(44,229,184,0.09)_0%,transparent_62%)]"
      />

      {/* Skip control — always immediately accessible */}
      <button
        type="button"
        onClick={dismiss}
        className="absolute right-5 top-5 z-10 rounded-[4px] border border-line-strong bg-surface/85 px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-secondary backdrop-blur-sm transition-colors hover:border-brand hover:text-brand-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:right-8 sm:top-7"
      >
        Skip Intro →
      </button>

      {/* Scene 2 — Canonical 4-fold woven knot emblem assembly */}
      <div className="relative z-10 flex flex-col items-center gap-6">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 100 100"
          width={88}
          height={88}
          role="img"
          aria-label="MATTERX emblem"
          className="h-20 w-20 overflow-visible text-brand-fg sm:h-[92px] sm:w-[92px]"
        >
          <g fill="currentColor">
            <g className="matterx-blade-tl">
              <path d="M6 22 C6 9 16 4.5 28 7.5 C45 12 57.5 25.5 61 41.5 C53.5 34 42 32 30.5 36.5 C25 38.5 20.5 41.5 17 43.2 C10.5 41 6 33 6 22 Z" />
            </g>
            <g className="matterx-blade-tr">
              <path
                transform="rotate(90 50 50)"
                d="M6 22 C6 9 16 4.5 28 7.5 C45 12 57.5 25.5 61 41.5 C53.5 34 42 32 30.5 36.5 C25 38.5 20.5 41.5 17 43.2 C10.5 41 6 33 6 22 Z"
              />
            </g>
            <g className="matterx-blade-br">
              <path
                transform="rotate(180 50 50)"
                d="M6 22 C6 9 16 4.5 28 7.5 C45 12 57.5 25.5 61 41.5 C53.5 34 42 32 30.5 36.5 C25 38.5 20.5 41.5 17 43.2 C10.5 41 6 33 6 22 Z"
              />
            </g>
            <g className="matterx-blade-bl">
              <path
                transform="rotate(270 50 50)"
                d="M6 22 C6 9 16 4.5 28 7.5 C45 12 57.5 25.5 61 41.5 C53.5 34 42 32 30.5 36.5 C25 38.5 20.5 41.5 17 43.2 C10.5 41 6 33 6 22 Z"
              />
            </g>
          </g>
        </svg>

        <div className="matterx-intro-wordmark font-display text-2xl font-bold tracking-[0.26em] text-ink sm:text-3xl">
          MATTERX
        </div>

        {/* Scene 3 — Concise editorial identity statement */}
        <div className="matterx-intro-copy space-y-2 pt-1">
          <p className="font-serif text-xl italic tracking-[-0.01em] text-ink-secondary sm:text-2xl">
            Explore the science of materials.
          </p>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-brand-fg sm:text-[11px]">
            Discover. Understand. Transform.
          </p>
        </div>
      </div>

      {/* Subtle index footer stamp */}
      <div
        aria-hidden="true"
        className="matterx-intro-copy absolute bottom-7 font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted"
      >
        Material Science &amp; Transformation Intelligence
      </div>
    </div>,
    document.body
  );
}

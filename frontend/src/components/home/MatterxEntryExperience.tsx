"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  GitBranch,
  Layers,
  Microscope,
  ShieldCheck,
} from "lucide-react";

type VisualMode = "polymer" | "lattice" | "metals-glass" | "transformation";

interface ModeSpec {
  id: VisualMode;
  tabLabel: string;
  title: string;
  formula: string;
  caption: string;
}

const MODES: ModeSpec[] = [
  {
    id: "polymer",
    tabLabel: "Polymers",
    title: "Polymer Structures",
    formula: "(C₁₀H₈O₄)ₙ",
    caption: "Macromolecular ester chains & aromatic ring stacking",
  },
  {
    id: "lattice",
    tabLabel: "Lattices",
    title: "Crystal Lattices",
    formula: "FCC // a = 4.05 Å",
    caption: "Periodic metallic & ceramic 3D atomic coordination",
  },
  {
    id: "metals-glass",
    tabLabel: "Metals & Glass",
    title: "Crystalline vs. Amorphous",
    formula: "Al · SiO₂",
    caption: "Ordered metallic grains contrasted with silicate networks",
  },
  {
    id: "transformation",
    tabLabel: "Transform",
    title: "Material Transformation",
    formula: "ΔG · Pathway",
    caption: "Intact solvent recovery vs. thermal depolymerization",
  },
];

interface Node3D {
  x: number;
  y: number;
  z: number;
  r: number;
  tone: "teal" | "sky" | "amber" | "slate";
}

interface Bond3D {
  a: number;
  b: number;
  tone: "teal" | "amber" | "slate";
}

function buildScene(mode: VisualMode, time: number): { nodes: Node3D[]; bonds: Bond3D[] } {
  const nodes: Node3D[] = [];
  const bonds: Bond3D[] = [];

  if (mode === "polymer") {
    const count = 24;
    for (let strand = 0; strand < 2; strand++) {
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const angle = u * Math.PI * 3.0 + strand * Math.PI + time * 0.2;
        const rad = 0.42 + 0.05 * Math.sin(u * Math.PI * 2);
        const idx = nodes.length;
        const isRing = i % 5 === 2;
        nodes.push({
          x: Math.cos(angle) * rad,
          y: (u - 0.5) * 1.5,
          z: Math.sin(angle) * rad,
          r: isRing ? 10 : 6.5,
          tone: isRing ? "amber" : strand === 0 ? "teal" : "sky",
        });
        if (i > 0) {
          bonds.push({ a: idx - 1, b: idx, tone: strand === 0 ? "teal" : "slate" });
        }
        if (strand === 1 && i % 4 === 0) {
          bonds.push({ a: i, b: idx, tone: "slate" });
        }
      }
    }
  } else if (mode === "lattice") {
    const step = 0.5;
    const indexMap = new Map<string, number>();
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const isCenter = ix === 0 && iy === 0 && iz === 0;
          const isCorner = Math.abs(ix) + Math.abs(iy) + Math.abs(iz) === 3;
          const idx = nodes.length;
          indexMap.set(`${ix},${iy},${iz}`, idx);
          nodes.push({
            x: ix * step,
            y: iy * step,
            z: iz * step,
            r: isCenter ? 13 : isCorner ? 8.5 : 6.2,
            tone: isCenter ? "amber" : isCorner ? "teal" : "sky",
          });
        }
      }
    }
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const a = indexMap.get(`${ix},${iy},${iz}`)!;
          if (ix < 1) bonds.push({ a, b: indexMap.get(`${ix + 1},${iy},${iz}`)!, tone: "slate" });
          if (iy < 1) bonds.push({ a, b: indexMap.get(`${ix},${iy + 1},${iz}`)!, tone: "slate" });
          if (iz < 1) bonds.push({ a, b: indexMap.get(`${ix},${iy},${iz + 1}`)!, tone: "slate" });
        }
      }
    }
  } else if (mode === "metals-glass") {
    // Left half: ordered metallic close-packed cluster; Right half: disordered amorphous silicate network
    for (let ix = 0; ix < 3; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          if (Math.abs(iy) + Math.abs(iz) === 2) continue;
          nodes.push({
            x: -0.78 + ix * 0.25,
            y: iy * 0.34,
            z: iz * 0.34,
            r: 8,
            tone: "sky",
          });
        }
      }
    }
    // Amorphous SiO2 ring network on the right
    const glassStart = nodes.length;
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + time * 0.12;
      const r = 0.26 + 0.14 * Math.sin(k * 2.3);
      const idx = nodes.length;
      nodes.push({
        x: 0.48 + Math.cos(a) * r,
        y: Math.sin(a) * r * 1.15 + Math.cos(k * 1.7) * 0.12,
        z: Math.sin(k * 2.1) * 0.28,
        r: k % 2 === 0 ? 8.5 : 5.5,
        tone: k % 2 === 0 ? "teal" : "amber",
      });
      if (k > 0) bonds.push({ a: idx - 1, b: idx, tone: "teal" });
      if (k === 13) bonds.push({ a: idx, b: glassStart, tone: "teal" });
    }
  } else {
    // Transformation: ordered feedstock chain diverging into intact recovery & monomer fragments
    for (let i = 0; i < 11; i++) {
      const u = i / 10;
      const idx = nodes.length;
      nodes.push({
        x: -0.76 + u * 0.54,
        y: Math.sin(u * Math.PI * 2 + time * 0.35) * 0.07,
        z: Math.cos(u * Math.PI * 2) * 0.1,
        r: 7.5,
        tone: "teal",
      });
      if (i > 0) bonds.push({ a: idx - 1, b: idx, tone: "teal" });
    }
    const junction = nodes.length - 1;
    for (let i = 1; i <= 9; i++) {
      const u = i / 9;
      const idx = nodes.length;
      nodes.push({
        x: -0.22 + u * 0.92,
        y: -Math.pow(u, 0.85) * 0.5,
        z: Math.sin(u * 3 + time * 0.3) * 0.16,
        r: i % 3 === 0 ? 9 : 6.5,
        tone: "teal",
      });
      bonds.push({ a: i === 1 ? junction : idx - 1, b: idx, tone: "teal" });
    }
    for (let i = 1; i <= 12; i++) {
      const u = i / 12;
      const idx = nodes.length;
      nodes.push({
        x: -0.18 + u * 0.88,
        y: 0.14 + Math.pow(u, 0.9) * 0.5 + Math.sin(i * 1.9 + time * 0.5) * 0.07,
        z: Math.cos(i * 2.1 + time * 0.35) * 0.24,
        r: 5 + (1 - u) * 3,
        tone: "amber",
      });
      if (i <= 4) bonds.push({ a: i === 1 ? junction : idx - 1, b: idx, tone: "amber" });
    }
  }

  return { nodes, bonds };
}

export function MatterxEntryExperience() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = React.useState<VisualMode>("polymer");
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = (nowMs: number, staticOnly: boolean) => {
      const isDark = document.documentElement.classList.contains("dark");
      const timeSec = staticOnly ? 1.0 : nowMs * 0.001;
      ctx.clearRect(0, 0, width, height);

      const { nodes, bonds } = buildScene(mode, timeSec);
      const yaw = staticOnly ? 0.5 : timeSec * 0.24;
      const pitch = 0.26 + Math.sin(timeSec * 0.3) * 0.05;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosX = Math.cos(pitch);
      const sinX = Math.sin(pitch);

      const scale = Math.min(width, height) * 0.42;
      const cx = width * 0.5;
      const cy = height * 0.5;

      const projected = nodes.map((n, idx) => {
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.x * sinY + n.z * cosY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = n.y * sinX + z1 * cosX;
        const persp = 2.8 / Math.max(1, 2.8 - z2);
        return {
          idx,
          sx: cx + x1 * scale * persp,
          sy: cy + y2 * scale * persp,
          sz: z2,
          r: n.r * persp,
          tone: n.tone,
        };
      });

      for (const bond of bonds) {
        const a = projected[bond.a];
        const b = projected[bond.b];
        if (!a || !b) continue;
        const avgDepth = (a.sz + b.sz) * 0.5;
        const alpha = Math.max(0.18, Math.min(0.65, 0.38 + avgDepth * 0.2));
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        if (bond.tone === "teal") {
          ctx.strokeStyle = isDark
            ? `rgba(45, 212, 191, ${alpha})`
            : `rgba(15, 118, 110, ${alpha})`;
        } else if (bond.tone === "amber") {
          ctx.strokeStyle = isDark
            ? `rgba(251, 191, 36, ${alpha})`
            : `rgba(217, 119, 6, ${alpha})`;
        } else {
          ctx.strokeStyle = isDark
            ? `rgba(148, 163, 184, ${alpha * 0.7})`
            : `rgba(100, 116, 139, ${alpha * 0.6})`;
        }
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      const sorted = [...projected].sort((a, b) => a.sz - b.sz);
      for (const p of sorted) {
        const depthAlpha = Math.max(0.5, Math.min(1, 0.78 + p.sz * 0.22));
        const grad = ctx.createRadialGradient(
          p.sx - p.r * 0.32,
          p.sy - p.r * 0.32,
          p.r * 0.1,
          p.sx,
          p.sy,
          p.r
        );
        if (p.tone === "teal") {
          grad.addColorStop(0, isDark ? "#99f6e4" : "#5eead4");
          grad.addColorStop(0.55, isDark ? "#14b8a6" : "#0f766e");
          grad.addColorStop(1, isDark ? "#064e3b" : "#115e59");
        } else if (p.tone === "sky") {
          grad.addColorStop(0, isDark ? "#bae6fd" : "#7dd3fc");
          grad.addColorStop(0.6, isDark ? "#0ea5e9" : "#0284c7");
          grad.addColorStop(1, isDark ? "#0c4a6e" : "#075985");
        } else {
          grad.addColorStop(0, isDark ? "#fde68a" : "#fcd34d");
          grad.addColorStop(0.6, isDark ? "#f59e0b" : "#d97706");
          grad.addColorStop(1, isDark ? "#78350f" : "#92400e");
        }
        ctx.save();
        ctx.globalAlpha = depthAlpha;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }

      if (!staticOnly) {
        rafId = window.requestAnimationFrame((t) => draw(t, false));
      }
    };

    if (reducedMotion) {
      draw(0, true);
    } else {
      rafId = window.requestAnimationFrame((t) => draw(t, false));
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mode, reducedMotion]);

  const activeMode = MODES.find((m) => m.id === mode) ?? MODES[0];

  return (
    <section
      aria-label="MATTERX Welcome Hero"
      className="overflow-hidden rounded-xl border border-line bg-surface shadow-panel"
    >
      <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">
        {/* Left: Editorial Welcome Copy & CTAs */}
        <div className="min-w-0 space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-md border border-brand/25 bg-brand-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-fg">
            <Microscope className="h-3.5 w-3.5" />
            <span>Scientific Material Intelligence</span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl lg:text-[3rem] lg:leading-[1.06]">
            Every material has a story.{" "}
            <span className="text-brand-fg">Discover what it can become.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-ink-secondary">
            Understand the composition, properties, risks and transformation pathways of everyday
            materials through one scientific intelligence platform.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/explorer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Explore Materials <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/transformations"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Discover Transformation Pathways <GitBranch className="h-4 w-4 text-brand-fg" />
            </Link>
          </div>
        </div>

        {/* Right: Clean Material-Science Composition */}
        <div className="min-w-0 lg:col-span-6">
          <div className="overflow-hidden rounded-lg border border-line bg-subtle/40">
            <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
                <span className="font-display text-xs font-semibold text-ink">
                  {activeMode.title}
                </span>
              </div>
              <span className="rounded border border-line bg-subtle px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                {activeMode.formula}
              </span>
            </div>

            <div className="relative h-[260px] w-full bg-[radial-gradient(circle_at_center,rgba(15,118,110,0.07),transparent_72%)] sm:h-[310px]">
              <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />
            </div>

            <div className="flex flex-col gap-2.5 border-t border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-ink-muted">{activeMode.caption}</p>
              <div
                className="flex shrink-0 flex-wrap items-center gap-1"
                role="group"
                aria-label="Material science concept view"
              >
                {MODES.map((m) => {
                  const active = m.id === mode;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      aria-pressed={active}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? "bg-brand text-white"
                          : "border border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
                      }`}
                    >
                      {m.tabLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MailStrike-style Trust & Scope Strip */}
      <div className="grid grid-cols-2 divide-y divide-line border-t border-line bg-subtle/40 text-xs text-ink-secondary sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
        <div className="flex items-center gap-2 px-5 py-3.5">
          <Layers className="h-3.5 w-3.5 shrink-0 text-brand-fg" />
          <span className="font-medium">35 Material Profiles</span>
        </div>
        <div className="flex items-center gap-2 px-5 py-3.5">
          <Microscope className="h-3.5 w-3.5 shrink-0 text-brand-fg" />
          <span className="font-medium">11 Scientific Classes</span>
        </div>
        <div className="flex items-center gap-2 px-5 py-3.5">
          <GitBranch className="h-3.5 w-3.5 shrink-0 text-brand-fg" />
          <span className="font-medium">6 Process Mechanisms</span>
        </div>
        <div className="flex items-center gap-2 px-5 py-3.5">
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-brand-fg" />
          <span className="font-medium">Source-Attributed LCI</span>
        </div>
        <div className="col-span-2 flex items-center gap-2 px-5 py-3.5 sm:col-span-1">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brand-fg" />
          <span className="font-medium">Safety-Gated Platform</span>
        </div>
      </div>
    </section>
  );
}

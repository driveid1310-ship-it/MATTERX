"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  GitBranch,
  GitCompareArrows,
  MessageSquareText,
  Microscope,
  Pause,
  Play,
  Search,
} from "lucide-react";

interface StageSpec {
  id: string;
  code: string;
  label: string;
  caption: string;
  formula: string;
}

const STAGES: StageSpec[] = [
  {
    id: "polymer",
    code: "01",
    label: "Polymer Assembly",
    caption: "Monomer units organizing into aromatic ester chains",
    formula: "(C₁₀H₈O₄)ₙ",
  },
  {
    id: "lattice",
    code: "02",
    label: "Crystal Lattice",
    caption: "3D metallic & ceramic coordination under thermal stress",
    formula: "FCC // a = 4.05 Å",
  },
  {
    id: "pathways",
    code: "03",
    label: "Pathway Split",
    caption: "Intact chain recovery vs. irreversible thermal cleavage",
    formula: "ΔG ≠ uniform",
  },
  {
    id: "matterx",
    code: "04",
    label: "MATTERX Core",
    caption: "Unified composition, property & transformation intelligence",
    formula: "HEX_CORE // V1",
  },
];

interface TargetNode {
  nx: number; // 0..1 normalized x in visual stage
  ny: number; // 0..1 normalized y in visual stage
  ch: string;
  tone: "teal" | "cyan" | "amber" | "slate";
  intensity: number; // 0.3..1
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ch: string;
  tone: "teal" | "cyan" | "amber" | "slate";
  intensity: number;
}

const AMBIENT_CHARS = ["·", "∶", "C", "H", "O", "N", "+", "─", "╱", "╲", "⬡", "◈"];

function buildPolymerTargets(): TargetNode[] {
  const nodes: TargetNode[] = [];
  // Two undulating polymer chains with hexagonal aromatic rings
  for (let strand = 0; strand < 2; strand++) {
    const baseY = strand === 0 ? 0.36 : 0.66;
    const count = 46;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const nx = 0.1 + t * 0.82;
      const ny = baseY + Math.sin(t * Math.PI * 3.2 + strand * 1.4) * 0.085;
      const isRing = i % 7 === 3;
      if (isRing) {
        // Hexagonal aromatic ring cluster
        const r = 0.036;
        const ringChars = ["⬡", "C", "C", "◈", "C", "C"];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          nodes.push({
            nx: nx + Math.cos(a) * r,
            ny: ny + Math.sin(a) * r * 1.25,
            ch: ringChars[k],
            tone: k === 0 || k === 3 ? "teal" : "cyan",
            intensity: 0.95,
          });
        }
      } else {
        const ch = i % 4 === 0 ? "O" : i % 2 === 0 ? "─" : "═";
        nodes.push({
          nx,
          ny,
          ch,
          tone: i % 4 === 0 ? "amber" : "teal",
          intensity: 0.82,
        });
      }
    }
  }
  return nodes;
}

function buildLatticeTargets(angle: number): TargetNode[] {
  const nodes: TargetNode[] = [];
  const cosY = Math.cos(angle);
  const sinY = Math.sin(angle);
  const cosX = Math.cos(angle * 0.45 + 0.35);
  const sinX = Math.sin(angle * 0.45 + 0.35);

  const project = (x: number, y: number, z: number) => {
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    const depth = 1 / (2.7 - z2 * 0.55);
    return {
      nx: 0.52 + x1 * depth * 0.46,
      ny: 0.5 + y2 * depth * 0.52,
      z: z2,
    };
  };

  // 3x3x3 cubic lattice vertices + edge midpoints
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        const p = project(ix * 0.52, iy * 0.52, iz * 0.52);
        const isCenter = ix === 0 && iy === 0 && iz === 0;
        const depthNorm = Math.max(0.25, Math.min(1, (p.z + 1.1) / 2.2));
        const ch = isCenter
          ? "⬢"
          : depthNorm > 0.72
            ? "◈"
            : depthNorm > 0.48
              ? "+"
              : "·";
        nodes.push({
          nx: p.nx,
          ny: p.ny,
          ch,
          tone: isCenter ? "amber" : depthNorm > 0.6 ? "teal" : "cyan",
          intensity: 0.35 + depthNorm * 0.65,
        });
      }
    }
  }

  // Add subtle structural bond struts between outer corners
  const corners = [-0.52, 0.52];
  for (const cx of corners) {
    for (const cy of corners) {
      for (let s = -3; s <= 3; s++) {
        if (s === 0) continue;
        const p = project(cx, cy, (s / 4) * 0.52);
        nodes.push({
          nx: p.nx,
          ny: p.ny,
          ch: "∶",
          tone: "slate",
          intensity: 0.45,
        });
      }
    }
  }
  return nodes;
}

function buildPathwaySplitTargets(phase: number): TargetNode[] {
  const nodes: TargetNode[] = [];
  // Incoming feedstock stream (left)
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    nodes.push({
      nx: 0.08 + t * 0.28,
      ny: 0.5 + Math.sin(t * 6 + phase * 2) * 0.025,
      ch: i % 3 === 0 ? "⬡" : "═",
      tone: "cyan",
      intensity: 0.85,
    });
  }
  // Upper organized branch: intact chain / selective recovery
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    nodes.push({
      nx: 0.38 + t * 0.54,
      ny: 0.48 - Math.pow(t, 0.8) * 0.24,
      ch: i % 4 === 0 ? "⬢" : "─",
      tone: "teal",
      intensity: 0.95,
    });
    if (i % 4 === 2) {
      nodes.push({
        nx: 0.38 + t * 0.54,
        ny: 0.48 - Math.pow(t, 0.8) * 0.24 - 0.045,
        ch: "H",
        tone: "teal",
        intensity: 0.65,
      });
    }
  }
  // Lower divergent branch: cleavage / thermal decomposition into small fragments
  const fragChars = ["C", "O", "*", "·", "∶", "H", "◈"];
  for (let i = 0; i < 38; i++) {
    const t = i / 37;
    const scatter = Math.sin(i * 2.7 + phase) * (0.03 + t * 0.14);
    nodes.push({
      nx: 0.38 + t * 0.52,
      ny: 0.53 + Math.pow(t, 0.9) * 0.25 + scatter,
      ch: fragChars[i % fragChars.length],
      tone: "amber",
      intensity: Math.max(0.35, 0.95 - t * 0.45),
    });
  }
  return nodes;
}

function buildMatterxCoreTargets(): TargetNode[] {
  const nodes: TargetNode[] = [];
  const cx = 0.52;
  const cy = 0.5;

  // Outer hexagonal ring
  const outerR = 0.3;
  for (let edge = 0; edge < 6; edge++) {
    const a1 = (edge / 6) * Math.PI * 2 - Math.PI / 2;
    const a2 = ((edge + 1) / 6) * Math.PI * 2 - Math.PI / 2;
    for (let s = 0; s < 8; s++) {
      const f = s / 8;
      const nx = cx + (Math.cos(a1) * (1 - f) + Math.cos(a2) * f) * outerR * 0.85;
      const ny = cy + (Math.sin(a1) * (1 - f) + Math.sin(a2) * f) * outerR;
      nodes.push({
        nx,
        ny,
        ch: s === 0 ? "⬢" : edge % 2 === 0 ? "─" : "╱",
        tone: "teal",
        intensity: s === 0 ? 1 : 0.85,
      });
    }
  }

  // Inner hexagon + radial spokes
  const innerR = 0.15;
  for (let edge = 0; edge < 6; edge++) {
    const a = (edge / 6) * Math.PI * 2 - Math.PI / 2;
    for (let rStep = 1; rStep <= 4; rStep++) {
      const f = rStep / 4;
      nodes.push({
        nx: cx + Math.cos(a) * innerR * 1.4 * f,
        ny: cy + Math.sin(a) * innerR * 1.6 * f,
        ch: rStep === 4 ? "◈" : "∶",
        tone: "cyan",
        intensity: 0.78,
      });
    }
  }

  // Core MATTERX wordmark points
  const letters = ["M", "A", "T", "T", "E", "R", "X"];
  letters.forEach((ch, idx) => {
    nodes.push({
      nx: cx - 0.12 + idx * 0.04,
      ny: cy,
      ch,
      tone: idx === 6 ? "amber" : "teal",
      intensity: 1,
    });
  });

  return nodes;
}

const PARTICLE_COUNT = 96;

export function MatterxEntryExperience() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const pointerRef = React.useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const [stageIndex, setStageIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  React.useEffect(() => {
    if (paused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % STAGES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      x: 0.5 + (Math.sin(i * 1.7) * 0.35),
      y: 0.5 + (Math.cos(i * 2.3) * 0.35),
      vx: 0,
      vy: 0,
      ch: AMBIENT_CHARS[i % AMBIENT_CHARS.length],
      tone: "teal",
      intensity: 0.8,
    }));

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

    const toneColor = (tone: Particle["tone"], alpha: number) => {
      if (tone === "teal") return `rgba(45, 212, 191, ${alpha})`;
      if (tone === "cyan") return `rgba(103, 232, 249, ${alpha})`;
      if (tone === "amber") return `rgba(251, 191, 36, ${alpha})`;
      return `rgba(148, 163, 184, ${alpha})`;
    };

    const drawFrame = (nowMs: number, staticOnly: boolean) => {
      const timeSec = nowMs * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Visual stage occupies right ~56% on wide screens, full canvas on mobile
      const isWide = width >= 900;
      const stageLeft = isWide ? width * 0.42 : width * 0.04;
      const stageWidth = isWide ? width * 0.56 : width * 0.92;
      const stageTop = height * 0.06;
      const stageHeight = height * 0.84;

      // 1. Ambient ASCII matrix field
      const stepX = isWide ? 24 : 26;
      const stepY = 24;
      ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const ptr = pointerRef.current;

      for (let gx = stepX / 2; gx < width; gx += stepX) {
        for (let gy = stepY / 2; gy < height; gy += stepY) {
          const idx = Math.floor(gx * 0.13 + gy * 0.37);
          const wave = staticOnly
            ? 0.5
            : 0.5 + 0.5 * Math.sin(gx * 0.015 + gy * 0.012 - timeSec * 1.1);
          let alpha = 0.045 + wave * 0.055;
          let color = `rgba(148, 163, 184, ${alpha})`;
          let charIdx = idx;

          if (ptr.active) {
            const dx = gx - ptr.x;
            const dy = gy - ptr.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 130) {
              const boost = 1 - dist / 130;
              alpha = Math.min(0.85, alpha + boost * 0.55);
              color = `rgba(45, 212, 191, ${alpha})`;
              charIdx = idx + Math.floor(boost * 5);
            }
          }

          ctx.fillStyle = color;
          ctx.fillText(AMBIENT_CHARS[Math.abs(charIdx) % AMBIENT_CHARS.length], gx, gy);
        }
      }

      // 2. Compute target nodes for current stage
      let targets: TargetNode[];
      if (stageIndex === 0) {
        targets = buildPolymerTargets();
      } else if (stageIndex === 1) {
        targets = buildLatticeTargets(staticOnly ? 0.5 : timeSec * 0.55);
      } else if (stageIndex === 2) {
        targets = buildPathwaySplitTargets(staticOnly ? 0 : timeSec * 1.2);
      } else {
        targets = buildMatterxCoreTargets();
      }

      // 3. Update & render structural ASCII particles
      ctx.font = isWide
        ? '600 14px "JetBrains Mono", ui-monospace, monospace'
        : '600 12px "JetBrains Mono", ui-monospace, monospace';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const target = targets[i % targets.length];
        const tx = stageLeft + target.nx * stageWidth;
        const ty = stageTop + target.ny * stageHeight;

        if (staticOnly) {
          p.x = tx;
          p.y = ty;
          p.ch = target.ch;
          p.tone = target.tone;
          p.intensity = target.intensity;
        } else {
          // Smooth spring interpolation
          p.x += (tx - p.x) * 0.085;
          p.y += (ty - p.y) * 0.085;
          p.ch = target.ch;
          p.tone = target.tone;
          p.intensity = target.intensity;

          // Subtle pointer probe repulsion
          if (ptr.active) {
            const dx = p.x - ptr.x;
            const dy = p.y - ptr.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < 110) {
              const force = ((110 - dist) / 110) * 14;
              p.x += (dx / dist) * force * 0.25;
              p.y += (dy / dist) * force * 0.25;
            }
          }
        }

        const pulse = staticOnly ? 1 : 0.85 + 0.15 * Math.sin(timeSec * 2.2 + i * 0.4);
        const alpha = Math.min(1, p.intensity * pulse * (isWide ? 0.95 : 0.55));
        ctx.fillStyle = toneColor(p.tone, alpha);
        ctx.fillText(p.ch, p.x, p.y);
      }

      if (!staticOnly) {
        rafId = window.requestAnimationFrame((t) => drawFrame(t, false));
      }
    };

    if (reducedMotion) {
      drawFrame(0, true);
    } else {
      rafId = window.requestAnimationFrame((t) => drawFrame(t, false));
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [stageIndex, reducedMotion]);

  const activeStage = STAGES[stageIndex];

  return (
    <section
      aria-label="MATTERX Interactive Material Science Entry"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      className="relative overflow-hidden rounded-lg border border-slate-800 bg-[#070b0f] text-slate-100 shadow-elevated"
    >
      {/* Generative ASCII / Particle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Directional contrast scrim so typography remains crisp over canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070b0f] via-[#070b0f]/90 to-[#070b0f]/35 lg:via-[#070b0f]/82"
      />

      {/* Foreground Editorial & Interactive Layer */}
      <div className="relative z-10 flex flex-col justify-between gap-8 p-6 sm:p-8 lg:min-h-[460px] lg:p-10">
        {/* Top Telemetry & Sequence Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded border border-teal-500/30 bg-teal-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-teal-300">
              <Microscope className="h-3 w-3" />
              MATTERX // {activeStage.formula}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              STATE {activeStage.code}: {activeStage.caption}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {STAGES.map((stage, idx) => {
              const active = idx === stageIndex;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setStageIndex(idx)}
                  aria-label={`Show animation stage ${stage.code}: ${stage.label}`}
                  aria-pressed={active}
                  className={`min-h-[34px] min-w-[34px] rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                    active
                      ? "border-teal-400 bg-teal-500/15 text-teal-300"
                      : "border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                  }`}
                >
                  {stage.code}
                </button>
              );
            })}
            {!reducedMotion && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Play animation" : "Pause animation"}
                aria-pressed={paused}
                className="inline-flex h-[34px] w-[34px] items-center justify-center rounded border border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-slate-200"
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        </div>

        {/* Main Headline & Entry Actions */}
        <div className="max-w-2xl space-y-5">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-teal-400">
            Understand materials · Explore properties · Discover transformations
          </p>

          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            Materials are more than what they appear to be.
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Explore the science, composition, properties, risks and transformation pathways behind
            everyday materials — from intact polymer dissolution to industrial recycling and
            irreversible thermal decomposition.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/explorer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-teal-600 px-5 text-sm font-medium text-white transition-colors hover:bg-teal-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            >
              Explore Materials <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/transformations"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-700 bg-slate-900/80 px-5 text-sm font-medium text-slate-100 transition-colors hover:border-teal-500/60 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            >
              Discover Transformation Pathways <GitBranch className="h-4 w-4 text-teal-400" />
            </Link>
            <a
              href="#catalog-workbench"
              className="inline-flex h-10 items-center gap-1.5 px-2 text-xs font-medium text-slate-400 hover:text-teal-300"
            >
              Skip to catalog <ArrowDown className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Bottom Direct Platform Access Strip */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-4">
          {[
            { href: "/explorer", label: "Material Explorer", icon: Search },
            { href: "/transformations", label: "Transformation Pathways", icon: GitBranch },
            { href: "/materials/pet", label: "Material Research", icon: Microscope },
            { href: "/compare", label: "Material Comparison", icon: GitCompareArrows },
            { href: "/assistant", label: "Scientific Assistant", icon: MessageSquareText },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className="group inline-flex items-center gap-2 rounded border border-slate-800/90 bg-slate-900/50 px-3 py-2 text-xs text-slate-300 transition-colors hover:border-teal-500/50 hover:bg-slate-900 hover:text-white"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                <span className="whitespace-nowrap font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

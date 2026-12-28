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

interface TelemetryRow {
  key: string;
  value: string;
  active?: boolean;
}

interface StageSpec {
  id: string;
  code: string;
  label: string;
  statusText: string;
  formula: string;
  caption: string;
  telemetryRows: TelemetryRow[];
}

const TOTAL_FRAMES = 450;
const GLYPH_COUNT = 1950;
const FRAMES_PER_STAGE = TOTAL_FRAMES / 4; // 112.5 frames per stage

const STAGES: StageSpec[] = [
  {
    id: "polymer",
    code: "01",
    label: "Polymer Assembly",
    statusText: "assembling chains",
    formula: "(C₁₀H₈O₄)ₙ",
    caption: "Aromatic ester monomers organizing into 3D helical chains",
    telemetryRows: [
      { key: "material_class", value: "Semi-crystalline polyester (PET)" },
      { key: "morphology", value: "Twin helical chains + aromatic rings", active: true },
      { key: "bonding", value: "Covalent ester backbone · π-stacking" },
    ],
  },
  {
    id: "lattice",
    code: "02",
    label: "Crystal Lattice",
    statusText: "crystallizing",
    formula: "FCC // a = 4.05 Å",
    caption: "3D metallic & ceramic coordination shells under directional light",
    telemetryRows: [
      { key: "symmetry", value: "Face-centered cubic · Fm3̄m" },
      { key: "coordination", value: "12-neighbor metallic & oxide shells", active: true },
      { key: "lattice_energy", value: "Cohesive crystalline equilibrium" },
    ],
  },
  {
    id: "pathways",
    code: "03",
    label: "Dissolution & Cleavage",
    statusText: "dissolving & cleaving",
    formula: "ΔG ≠ uniform",
    caption: "Intact solvent recovery vs. thermal cleavage & curl-noise drift",
    telemetryRows: [
      { key: "pathway_a", value: "Selective dissolution -> intact chains" },
      { key: "pathway_b", value: "Thermal cleavage -> volatile fragments", active: true },
      { key: "selectivity", value: "Solvent polarity vs. activation barrier" },
    ],
  },
  {
    id: "matterx",
    code: "04",
    label: "MATTERX Core",
    statusText: "core resolved",
    formula: "HEX_CORE // V1",
    caption: "Recombination into unified material-science intelligence",
    telemetryRows: [
      { key: "coverage", value: "35 material profiles · 11 classes" },
      { key: "synthesis", value: "Composition, LCI, hazards & routes", active: true },
      { key: "verification", value: "Source-attributed & safety-gated" },
    ],
  },
];

type PaletteTone = "emerald" | "cyan" | "amber" | "crimson" | "ice";

interface TargetPoint {
  x: number; // -1.2 .. 1.2
  y: number; // -1.2 .. 1.2
  z: number; // -1.2 .. 1.2
  nx: number; // surface normal x
  ny: number; // surface normal y
  nz: number; // surface normal z
  tone: PaletteTone;
  ch?: string;
  spark?: boolean;
  priority: number; // 0..1 for progressive growth reveal
}

interface GlyphParticle {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  tone: PaletteTone;
  ch?: string;
  spark: boolean;
  seed: number;
}

const SHADOW_CHARS = [".", ":", "-", "·"];
const MID_CHARS = ["c", "h", "o", "+", "=", "╱", "╲"];
const LIT_CHARS = ["C", "H", "O", "N", "⬡", "◈", "⬢", "#"];
const SPECULAR_CHARS = ["*", "✦", "◈", "⬢", "M", "X"];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Stage 01: Twin 3D helical polymer strands studded with aromatic hexagonal rings.
 */
function buildPolymerSculpture(count: number, time: number): TargetPoint[] {
  const pts: TargetPoint[] = [];
  const ringCount = 6;
  const ringPoints = ringCount * 54; // 324 points for 3D aromatic rings
  const backboneCount = count - ringPoints;

  for (let i = 0; i < backboneCount; i++) {
    const strand = i % 2;
    const u = Math.floor(i / 2) / Math.max(1, Math.floor(backboneCount / 2) - 1);
    const angle = u * Math.PI * 3.4 + strand * Math.PI + time * 0.25;
    // Give the backbone volumetric ribbon thickness using golden-angle tube sampling
    const tubeAngle = (i * 2.39996) % (Math.PI * 2);
    const tubeR = 0.085 + 0.025 * Math.sin(u * 12);
    const baseR = 0.42 + 0.06 * Math.sin(u * Math.PI * 2);

    const cx = Math.cos(angle) * baseR;
    const cy = (u - 0.5) * 1.65;
    const cz = Math.sin(angle) * baseR;

    const nx = Math.cos(angle) * Math.cos(tubeAngle);
    const ny = Math.sin(tubeAngle);
    const nz = Math.sin(angle) * Math.cos(tubeAngle);

    pts.push({
      x: cx + nx * tubeR,
      y: cy + ny * tubeR,
      z: cz + nz * tubeR,
      nx,
      ny,
      nz,
      tone: strand === 0 ? "emerald" : "cyan",
      priority: u * 0.85,
    });
  }

  // 6 volumetric aromatic hexagonal rings along the polymer spine
  for (let r = 0; r < ringCount; r++) {
    const u = (r + 0.5) / ringCount;
    const strand = r % 2;
    const angle = u * Math.PI * 3.4 + strand * Math.PI + time * 0.25;
    const centerR = 0.45;
    const rcx = Math.cos(angle) * centerR;
    const rcy = (u - 0.5) * 1.5;
    const rcz = Math.sin(angle) * centerR;

    for (let k = 0; k < 54; k++) {
      const edge = Math.floor(k / 9);
      const frac = (k % 9) / 9;
      const a1 = (edge / 6) * Math.PI * 2;
      const a2 = ((edge + 1) / 6) * Math.PI * 2;
      const lx = (Math.cos(a1) * (1 - frac) + Math.cos(a2) * frac) * 0.21;
      const ly = (Math.sin(a1) * (1 - frac) + Math.sin(a2) * frac) * 0.21;
      const jitter = ((k % 3) - 1) * 0.02;

      const x = rcx + lx * Math.cos(angle) - jitter * Math.sin(angle);
      const y = rcy + ly;
      const z = rcz + lx * Math.sin(angle) + jitter * Math.cos(angle);
      const len = Math.hypot(lx, ly, jitter) || 1;

      pts.push({
        x,
        y,
        z,
        nx: lx / len,
        ny: ly / len,
        nz: Math.cos(angle) * 0.5,
        tone: k % 9 === 0 ? "amber" : "ice",
        ch: k % 9 === 0 ? "⬡" : undefined,
        priority: 0.15 + u * 0.75,
      });
    }
  }

  return pts;
}

/**
 * Stage 02: 3D Face-Centered Cubic (FCC) atomic crystal lattice with coordination spheres & bond struts.
 */
function buildLatticeSculpture(count: number, time: number): TargetPoint[] {
  const pts: TargetPoint[] = [];
  const sites: Array<{ x: number; y: number; z: number; core: boolean }> = [];

  // 3x3x3 simple cubic + face centers for rich FCC coordination
  const step = 0.56;
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        sites.push({
          x: ix * step,
          y: iy * step,
          z: iz * step,
          core: ix === 0 && iy === 0 && iz === 0,
        });
      }
    }
  }
  // Add 6 face-centered interstitials
  const faces = [
    [step * 0.5, 0, 0],
    [-step * 0.5, 0, 0],
    [0, step * 0.5, 0],
    [0, -step * 0.5, 0],
    [0, 0, step * 0.5],
    [0, 0, -step * 0.5],
  ];
  for (const [fx, fy, fz] of faces) {
    sites.push({ x: fx, y: fy, z: fz, core: false });
  }

  const spherePtsTotal = Math.floor(count * 0.68);
  const ptsPerSite = Math.max(12, Math.floor(spherePtsTotal / sites.length));

  // Fibonacci sphere sampling around each atomic site
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let sIdx = 0; sIdx < sites.length; sIdx++) {
    const site = sites[sIdx];
    const radius = site.core ? 0.2 : 0.105;
    for (let j = 0; j < ptsPerSite; j++) {
      const y = 1 - (j / Math.max(1, ptsPerSite - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * j + time * 0.15;
      const nx = Math.cos(theta) * r;
      const ny = y;
      const nz = Math.sin(theta) * r;
      pts.push({
        x: site.x + nx * radius,
        y: site.y + ny * radius,
        z: site.z + nz * radius,
        nx,
        ny,
        nz,
        tone: site.core ? "amber" : (sIdx % 3 === 0 ? "ice" : "cyan"),
        priority: site.core ? 0.1 : 0.2 + (sIdx / sites.length) * 0.7,
      });
    }
  }

  // Remaining points form volumetric bond struts along principal axes
  const remaining = count - pts.length;
  for (let i = 0; i < remaining; i++) {
    const axis = i % 3;
    const lineIdx = Math.floor(i / 3) % 9;
    const u = ((lineIdx % 3) - 1) * step;
    const v = (Math.floor(lineIdx / 3) - 1) * step;
    const t = ((i * 0.6180339) % 1) * 2 - 1;
    const pos = t * step;
    const x = axis === 0 ? pos : u;
    const y = axis === 1 ? pos : axis === 0 ? u : v;
    const z = axis === 2 ? pos : v;
    const len = Math.hypot(x, y, z) || 1;
    pts.push({
      x,
      y,
      z,
      nx: x / len,
      ny: y / len,
      nz: z / len,
      tone: "emerald",
      priority: 0.4 + Math.abs(t) * 0.5,
    });
  }

  return pts;
}

/**
 * Stage 03: Dissolution & Thermal Cleavage — intact cool-teal chain vs. ember-like curl-noise drift.
 */
function buildTransformSculpture(count: number, time: number): TargetPoint[] {
  const pts: TargetPoint[] = [];
  const intactCount = Math.floor(count * 0.46);

  // Left/upper intact helical polymer ribbon (selective dissolution)
  for (let i = 0; i < intactCount; i++) {
    const u = i / Math.max(1, intactCount - 1);
    const angle = u * Math.PI * 3.0 + time * 0.4;
    const tubeA = (i * 2.39996) % (Math.PI * 2);
    const tubeR = 0.09;
    const cx = -0.36 + Math.cos(angle) * 0.24 - u * 0.14;
    const cy = (u - 0.5) * 1.45 - 0.08;
    const cz = Math.sin(angle) * 0.24;
    const nx = Math.cos(angle) * Math.cos(tubeA);
    const ny = Math.sin(tubeA);
    const nz = Math.sin(angle) * Math.cos(tubeA);

    pts.push({
      x: cx + nx * tubeR,
      y: cy + ny * tubeR,
      z: cz + nz * tubeR,
      nx,
      ny,
      nz,
      tone: u > 0.7 ? "ice" : "emerald",
      priority: u * 0.6,
    });
  }

  // Right/lower thermal cleavage & upward curl-noise particle drift
  const cleaveCount = count - intactCount;
  for (let i = 0; i < cleaveCount; i++) {
    const u = i / Math.max(1, cleaveCount - 1);
    const seed = i * 1.371;
    const driftPhase = (time * 0.45 + u * 1.6) % 1;
    const curlX = Math.sin(seed * 2.1 + time * 1.3) * (0.14 + driftPhase * 0.32);
    const curlZ = Math.cos(seed * 1.7 + time * 1.1) * (0.14 + driftPhase * 0.28);

    const x = 0.12 + u * 0.45 + curlX;
    const y = 0.45 - driftPhase * 1.35 + Math.sin(seed) * 0.18;
    const z = Math.sin(u * 8 + seed) * 0.25 + curlZ;

    pts.push({
      x,
      y,
      z,
      nx: Math.cos(seed + time),
      ny: 0.7,
      nz: Math.sin(seed + time),
      tone: driftPhase > 0.55 ? "crimson" : "amber",
      spark: driftPhase > 0.35,
      priority: 0.2 + u * 0.75,
    });
  }

  return pts;
}

/**
 * Stage 04: Sculpted 3D Hexagonal MATTERX Core Torus + Luminous Wordmark Center.
 */
function buildMatterxCoreSculpture(count: number, time: number): TargetPoint[] {
  const pts: TargetPoint[] = [];
  const wordmark = ["M", "A", "T", "T", "E", "R", "X"];
  const wordmarkPts = wordmark.length * 10; // 70 high-intensity glyphs in center
  const torusCount = count - wordmarkPts;

  const breath = 1 + 0.035 * Math.sin(time * 1.8);
  const majorR = 0.64 * breath;
  const minorR = 0.21 * breath;

  for (let i = 0; i < torusCount; i++) {
    // Quantize major angle slightly toward 6 hexagonal facets for architectural crystalline look
    const rawU = (i / torusCount) * Math.PI * 2;
    const hexSector = Math.floor((rawU / (Math.PI * 2)) * 6);
    const sectorFrac = ((rawU / (Math.PI * 2)) * 6) % 1;
    const a1 = (hexSector / 6) * Math.PI * 2 - Math.PI / 2;
    const a2 = ((hexSector + 1) / 6) * Math.PI * 2 - Math.PI / 2;

    const cx = (Math.cos(a1) * (1 - sectorFrac) + Math.cos(a2) * sectorFrac) * majorR;
    const cy = (Math.sin(a1) * (1 - sectorFrac) + Math.sin(a2) * sectorFrac) * majorR;

    const v = ((i * 2.39996) % (Math.PI * 2));
    const radialDirX = Math.cos((a1 + a2) * 0.5);
    const radialDirY = Math.sin((a1 + a2) * 0.5);

    const nx = radialDirX * Math.cos(v);
    const ny = radialDirY * Math.cos(v);
    const nz = Math.sin(v);

    const isSpark = i % 19 === 0;
    const sparkLift = isSpark ? 0.14 * (0.5 + 0.5 * Math.sin(time * 2 + i)) : 0;

    pts.push({
      x: cx + nx * (minorR + sparkLift),
      y: cy + ny * (minorR + sparkLift),
      z: nz * (minorR + sparkLift),
      nx,
      ny,
      nz,
      tone: isSpark ? "amber" : i % 5 === 0 ? "ice" : "emerald",
      spark: isSpark,
      priority: (i % 97) / 97,
    });
  }

  // Central MATTERX wordmark cluster
  for (let l = 0; l < wordmark.length; l++) {
    const ch = wordmark[l];
    const lx = (l - 3) * 0.125;
    for (let k = 0; k < 10; k++) {
      const jitterX = ((k % 3) - 1) * 0.012;
      const jitterY = (Math.floor(k / 3) - 1) * 0.016;
      pts.push({
        x: lx + jitterX,
        y: jitterY,
        z: 0.12 + (k % 2) * 0.03,
        nx: 0,
        ny: 0.3,
        nz: 0.95,
        tone: l === 6 ? "amber" : "ice",
        ch,
        priority: 0.1 + (l / wordmark.length) * 0.4,
      });
    }
  }

  return pts;
}

function getToneRgb(tone: PaletteTone, lum: number): [number, number, number] {
  // Map directional luminance (0..1) into deep shadow -> rich midtone -> bright specular highlight
  if (tone === "emerald") {
    return [
      Math.round(6 + lum * 130),
      Math.round(78 + lum * 172),
      Math.round(64 + lum * 155),
    ];
  }
  if (tone === "cyan") {
    return [
      Math.round(10 + lum * 140),
      Math.round(85 + lum * 155),
      Math.round(125 + lum * 130),
    ];
  }
  if (tone === "amber") {
    return [
      Math.round(145 + lum * 110),
      Math.round(72 + lum * 158),
      Math.round(12 + lum * 115),
    ];
  }
  if (tone === "crimson") {
    return [
      Math.round(125 + lum * 125),
      Math.round(24 + lum * 85),
      Math.round(48 + lum * 80),
    ];
  }
  // "ice"
  return [
    Math.round(110 + lum * 142),
    Math.round(170 + lum * 82),
    Math.round(205 + lum * 50),
  ];
}

function pickGlyphForLuminance(lum: number, seed: number, explicit?: string): string {
  if (explicit) return explicit;
  if (lum > 0.84) return SPECULAR_CHARS[seed % SPECULAR_CHARS.length];
  if (lum > 0.56) return LIT_CHARS[seed % LIT_CHARS.length];
  if (lum > 0.28) return MID_CHARS[seed % MID_CHARS.length];
  return SHADOW_CHARS[seed % SHADOW_CHARS.length];
}

function formatAsciiBar(progress: number, width = 20): string {
  const filled = Math.round(clamp01(progress) * width);
  return `[${"#".repeat(filled)}${"-".repeat(Math.max(0, width - filled))}]`;
}

export function MatterxEntryExperience() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const pointerRef = React.useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });

  const [stageIndex, setStageIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [telemetry, setTelemetry] = React.useState({
    frame: 1,
    activeGlyphs: GLYPH_COUNT,
  });

  const stageRef = React.useRef(stageIndex);
  stageRef.current = stageIndex;
  const pausedRef = React.useRef(paused);
  pausedRef.current = paused;
  const virtualFrameRef = React.useRef(1);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Main 60fps 3D volumetric glyph renderer
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Offscreen glow canvas for subtle optical bloom (just like Reel's bloom + composite)
    const glowCanvas = document.createElement("canvas");
    const glowCtx = glowCanvas.getContext("2d");

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = performance.now();
    let lastTelemetryPush = 0;

    // Pre-allocate particles with initial seeded positions
    const particles: GlyphParticle[] = Array.from({ length: GLYPH_COUNT }, (_, i) => ({
      x: Math.sin(i * 1.7) * 0.6,
      y: Math.cos(i * 2.3) * 0.6,
      z: Math.sin(i * 0.9) * 0.4,
      nx: 0,
      ny: 0,
      nz: 1,
      tone: "emerald",
      spark: false,
      seed: i,
    }));

    // Reusable projection buffer for Z-sorting without GC churn
    const projected = Array.from({ length: GLYPH_COUNT }, () => ({
      sx: 0,
      sy: 0,
      sz: 0,
      lum: 0,
      alpha: 0,
      fontSize: 10,
      ch: "·",
      rgb: [0, 0, 0] as [number, number, number],
      visible: false,
    }));
    const sortIndices = Array.from({ length: GLYPH_COUNT }, (_, i) => i);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Quarter-res bloom buffer for fast, soft optical glow
      glowCanvas.width = Math.max(1, Math.floor(width * 0.35));
      glowCanvas.height = Math.max(1, Math.floor(height * 0.35));
    };

    resize();
    window.addEventListener("resize", resize);

    const renderFrame = (now: number, staticOnly: boolean) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      if (!staticOnly && !pausedRef.current) {
        virtualFrameRef.current += dt * 30; // 30 fps timeline matching 450-frame cadence
        if (virtualFrameRef.current > TOTAL_FRAMES) {
          virtualFrameRef.current = 1;
        }
        const computedStage = Math.min(3, Math.floor((virtualFrameRef.current - 1) / FRAMES_PER_STAGE));
        if (computedStage !== stageRef.current) {
          stageRef.current = computedStage;
          setStageIndex(computedStage);
        }
      }

      const activeStageIdx = stageRef.current;
      const vf = virtualFrameRef.current;
      const stageLocalProgress = staticOnly
        ? 1
        : clamp01(((vf - 1) % FRAMES_PER_STAGE) / (FRAMES_PER_STAGE * 0.55));
      const revealThreshold = staticOnly ? 1 : 0.12 + 0.88 * smoothstep(0, 1, stageLocalProgress);

      const timeSec = staticOnly ? 2.4 : vf / 30;

      // Build 3D targets for active stage
      let targets: TargetPoint[];
      if (activeStageIdx === 0) {
        targets = buildPolymerSculpture(GLYPH_COUNT, timeSec);
      } else if (activeStageIdx === 1) {
        targets = buildLatticeSculpture(GLYPH_COUNT, timeSec);
      } else if (activeStageIdx === 2) {
        targets = buildTransformSculpture(GLYPH_COUNT, timeSec);
      } else {
        targets = buildMatterxCoreSculpture(GLYPH_COUNT, timeSec);
      }

      // Camera orbit + subtle pointer parallax
      const ptr = pointerRef.current;
      const ptrYaw = ptr.active ? (ptr.x - 0.5) * 0.55 : 0;
      const ptrPitch = ptr.active ? (ptr.y - 0.5) * 0.35 : 0;
      const yaw = (staticOnly ? 0.45 : timeSec * 0.42) + ptrYaw;
      const pitch = 0.24 + Math.sin(timeSec * 0.35) * 0.12 + ptrPitch;

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosX = Math.cos(pitch);
      const sinX = Math.sin(pitch);

      // Key light direction (upper-right-front) + rim light
      const lx = 0.52;
      const ly = -0.62;
      const lz = 0.58;

      const minDim = Math.min(width, height);
      const scale = minDim * 0.44;
      const cx = width * 0.5;
      const cy = height * 0.5;

      let activeCount = 0;

      for (let i = 0; i < GLYPH_COUNT; i++) {
        const p = particles[i];
        const tgt = targets[i];

        if (staticOnly) {
          p.x = tgt.x;
          p.y = tgt.y;
          p.z = tgt.z;
          p.nx = tgt.nx;
          p.ny = tgt.ny;
          p.nz = tgt.nz;
          p.tone = tgt.tone;
          p.ch = tgt.ch;
          p.spark = Boolean(tgt.spark);
        } else {
          const lerpRate = 1 - Math.exp(-dt * 6.8);
          p.x += (tgt.x - p.x) * lerpRate;
          p.y += (tgt.y - p.y) * lerpRate;
          p.z += (tgt.z - p.z) * lerpRate;
          p.nx += (tgt.nx - p.nx) * lerpRate;
          p.ny += (tgt.ny - p.ny) * lerpRate;
          p.nz += (tgt.nz - p.nz) * lerpRate;
          p.tone = tgt.tone;
          p.ch = tgt.ch;
          p.spark = Boolean(tgt.spark);
        }

        const isVisible = tgt.priority <= revealThreshold;
        const proj = projected[i];
        if (!isVisible) {
          proj.visible = false;
          continue;
        }
        activeCount++;

        // 3D rotation (camera orbit)
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        // Rotate normal for directional shading
        const nx1 = p.nx * cosY - p.nz * sinY;
        const nz1 = p.nx * sinY + p.nz * cosY;
        const ny2 = p.ny * cosX - nz1 * sinX;
        const nz2 = p.ny * sinX + nz1 * cosX;

        const perspective = 2.6 / Math.max(0.8, 2.6 - z2);
        proj.sx = cx + x1 * scale * perspective;
        proj.sy = cy + y2 * scale * perspective;
        proj.sz = z2;

        // Directional diffuse + specular + rim lighting
        const diffuse = Math.max(0, nx1 * lx + ny2 * ly + nz2 * lz);
        const rim = Math.pow(1 - Math.abs(nz2), 2) * 0.35;
        const depthFade = clamp01((z2 + 1.2) / 2.4);
        const lum = clamp01(0.14 + diffuse * 0.72 + rim + depthFade * 0.16);

        proj.lum = lum;
        proj.alpha = clamp01((0.28 + lum * 0.72) * (p.spark ? 0.95 : 1));
        proj.fontSize = Math.round((p.ch ? 13 : 8.5 + lum * 4.5) * Math.min(1.15, Math.max(0.82, perspective)));
        proj.ch = pickGlyphForLuminance(lum, p.seed, p.ch);
        proj.rgb = getToneRgb(p.tone, lum);
        proj.visible = true;
      }

      // Painter's algorithm Z-sort back-to-front
      sortIndices.sort((a, b) => projected[a].sz - projected[b].sz);

      // Pure black void background (matching Form//Flux Reel)
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      if (glowCtx) {
        glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
        glowCtx.textAlign = "center";
        glowCtx.textBaseline = "middle";
      }

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      let currentFontSize = -1;
      for (let idx = 0; idx < GLYPH_COUNT; idx++) {
        const p = projected[sortIndices[idx]];
        if (!p.visible) continue;

        if (p.fontSize !== currentFontSize) {
          currentFontSize = p.fontSize;
          ctx.font = `600 ${currentFontSize}px "JetBrains Mono", ui-monospace, monospace`;
        }

        const [r, g, b] = p.rgb;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.alpha.toFixed(2)})`;
        ctx.fillText(p.ch, p.sx, p.sy);

        // Feed bright highlights into the bloom buffer
        if (glowCtx && p.lum > 0.68) {
          const gx = (p.sx / width) * glowCanvas.width;
          const gy = (p.sy / height) * glowCanvas.height;
          glowCtx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.55)`;
          glowCtx.fillRect(gx - 2, gy - 2, 4, 4);
        }
      }

      // Composite optical bloom softly over the glyph sculpture
      if (glowCtx) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.filter = "blur(10px)";
        ctx.globalAlpha = 0.42;
        ctx.drawImage(glowCanvas, 0, 0, width, height);
        ctx.restore();
      }

      if (!staticOnly && now - lastTelemetryPush > 90) {
        lastTelemetryPush = now;
        setTelemetry({
          frame: Math.max(1, Math.min(TOTAL_FRAMES, Math.round(virtualFrameRef.current))),
          activeGlyphs: activeCount,
        });
      }

      if (!staticOnly) {
        rafId = window.requestAnimationFrame((t) => renderFrame(t, false));
      }
    };

    if (reducedMotion) {
      renderFrame(performance.now(), true);
    } else {
      rafId = window.requestAnimationFrame((t) => renderFrame(t, false));
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const handleStageSelect = (idx: number) => {
    const targetFrame = Math.round(idx * FRAMES_PER_STAGE + 1);
    virtualFrameRef.current = targetFrame;
    stageRef.current = idx;
    setStageIndex(idx);
    setTelemetry({
      frame: targetFrame,
      activeGlyphs: GLYPH_COUNT,
    });
  };

  const activeStage = STAGES[stageIndex];
  const progressRatio = telemetry.frame / TOTAL_FRAMES;

  return (
    <section
      aria-label="MATTERX Interactive Material Science Entry"
      className="relative overflow-hidden rounded-lg border border-slate-800/90 bg-[#020406] text-slate-100 shadow-elevated"
    >
      <div className="grid lg:grid-cols-12">
        {/* Left Column: Editorial Identity, Narrative & Platform Entry Actions */}
        <div className="order-2 flex min-w-0 flex-col justify-between gap-6 border-t border-slate-800/80 p-6 sm:p-8 lg:order-1 lg:col-span-5 lg:border-r lg:border-t-0 lg:p-9">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-teal-500/35 bg-teal-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-teal-300">
                <Microscope className="h-3 w-3" />
                MATTERX // {activeStage.formula}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                OBJECT_{activeStage.code}
              </span>
            </div>

            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-teal-400">
              Understand materials · Explore properties · Discover transformations
            </p>

            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.5rem] lg:leading-[1.08]">
              Materials are more than what they appear to be.
            </h1>

            <p className="text-sm leading-relaxed text-slate-300">
              Explore the science, composition, properties, risks and transformation pathways behind
              everyday materials — from intact polymer dissolution to industrial recycling and
              irreversible thermal decomposition.
            </p>

            <p className="border-l-2 border-teal-500/50 pl-3 font-mono text-xs text-slate-400">
              {activeStage.caption}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/explorer"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-medium text-white transition-colors hover:bg-teal-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                Explore Materials <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/transformations"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-700 bg-slate-900/90 px-4 text-sm font-medium text-slate-100 transition-colors hover:border-teal-500/60 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                Discover Transformation Pathways <GitBranch className="h-4 w-4 text-teal-400" />
              </Link>
              <a
                href="#catalog-workbench"
                className="inline-flex h-9 items-center gap-1.5 px-1 text-xs font-medium text-slate-400 hover:text-teal-300"
              >
                Skip to catalog <ArrowDown className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Direct Platform Access Strip */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-4">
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
                  className="inline-flex items-center gap-1.5 rounded border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:border-teal-500/50 hover:bg-slate-900 hover:text-white"
                >
                  <Icon className="h-3 w-3 shrink-0 text-teal-400" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right Column: Pure Black 3D Glyph Sculpture Stage + Material Telemetry Readout */}
        <div className="order-1 flex min-w-0 flex-col bg-black lg:order-2 lg:col-span-7">
          {/* Upper ~68%: Pure Void 3D Glyph Sculpture Canvas */}
          <div
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              pointerRef.current = {
                x: (e.clientX - rect.left) / Math.max(1, rect.width),
                y: (e.clientY - rect.top) / Math.max(1, rect.height),
                active: true,
              };
            }}
            onPointerLeave={() => {
              pointerRef.current.active = false;
            }}
            className="relative h-[240px] w-full flex-1 overflow-hidden bg-black sm:h-[320px] lg:min-h-[380px]"
          >
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="block h-full w-full"
            />

            {/* Floating Stage & Pause/Play Controls in top-right of viewport */}
            <div className="absolute right-3 top-3 flex items-center gap-1">
              {STAGES.map((stage, idx) => {
                const active = idx === stageIndex;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => handleStageSelect(idx)}
                    aria-label={`Show animation stage ${stage.code}: ${stage.label}`}
                    aria-pressed={active}
                    className={`min-h-[30px] min-w-[30px] rounded border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                      active
                        ? "border-teal-400/80 bg-teal-500/20 text-teal-300"
                        : "border-slate-800 bg-black/80 text-slate-400 hover:border-slate-600 hover:text-slate-200"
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
                  className="inline-flex h-[30px] w-[30px] items-center justify-center rounded border border-slate-800 bg-black/80 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                >
                  {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                </button>
              )}
            </div>
          </div>

          {/* Lower ~32%: Synchronized Material-Science Telemetry Readout */}
          <div className="min-w-0 border-t border-slate-800/90 bg-[#050709] px-4 py-3 font-mono text-[11px]">
            {/* State Header + Glowing Status Dot */}
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
              <div className="min-w-0 truncate text-slate-300">
                <span className="text-slate-500">STATE_{activeStage.code}</span>
                <span className="mx-1.5 text-slate-600">{"//"}</span>
                <span className="text-teal-300">{activeStage.label}</span>
              </div>
              <div className="inline-flex shrink-0 items-center gap-1.5 text-emerald-300">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] ${
                    paused || reducedMotion ? "opacity-60" : "animate-pulse"
                  }`}
                />
                <span>{paused ? "paused" : activeStage.statusText}</span>
              </div>
            </div>

            {/* Scientific Telemetry Rows */}
            <div className="space-y-1 text-[11px] leading-relaxed">
              {activeStage.telemetryRows.map((row) => (
                <div
                  key={row.key}
                  className={`flex min-w-0 items-center gap-2 rounded-sm px-2 py-0.5 ${
                    row.active
                      ? "bg-emerald-500/12 text-slate-100 ring-1 ring-emerald-500/25"
                      : "text-slate-400"
                  }`}
                >
                  <span className="w-28 shrink-0 truncate text-slate-500">{row.key}</span>
                  <span className="min-w-0 truncate">{row.value}</span>
                </div>
              ))}
            </div>

            {/* Footer Cycle & Active Glyph Counter */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2 text-[10px] text-slate-400">
              <span>
                stage {activeStage.code}/04 · {activeStage.formula}
              </span>
              <span className="hidden tracking-tight text-teal-400/90 sm:inline">
                {formatAsciiBar(progressRatio, 22)}
              </span>
              <span>
                {telemetry.activeGlyphs.toLocaleString()} / {GLYPH_COUNT.toLocaleString()} glyphs
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

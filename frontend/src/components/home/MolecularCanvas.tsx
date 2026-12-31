"use client";

import * as React from "react";

export type MolecularFamilyId =
  | "polymers"
  | "metals"
  | "ceramics"
  | "glass"
  | "natural"
  | "composites";

export interface MolecularFamilySpec {
  id: MolecularFamilyId;
  label: string;
  motif: string;
  subtitle: string;
  href: string;
  accentHex: string;
}

export const MOLECULAR_FAMILIES: MolecularFamilySpec[] = [
  {
    id: "polymers",
    label: "Polymers",
    motif: "Helical Chain Motif",
    subtitle: "Repeating macromolecular segments & aromatic ring nodes",
    href: "/explorer?category=plastics-polymers",
    accentHex: "#2ce5b8",
  },
  {
    id: "metals",
    label: "Metals",
    motif: "Periodic Lattice Motif",
    subtitle: "Ordered 3D coordination representative of metallic alloys",
    href: "/explorer?category=metals-alloys",
    accentHex: "#60a5fa",
  },
  {
    id: "ceramics",
    label: "Ceramics",
    motif: "Crystalline Oxide Motif",
    subtitle: "Rigid alternating octahedral/tetrahedral ion geometry",
    href: "/explorer?category=glass-ceramics",
    accentHex: "#eab308",
  },
  {
    id: "glass",
    label: "Glass",
    motif: "Amorphous Network Motif",
    subtitle: "Disordered silicate-like rings without long-range order",
    href: "/explorer?category=glass-ceramics",
    accentHex: "#2ce5b8",
  },
  {
    id: "natural",
    label: "Natural",
    motif: "Fibrous Chain Motif",
    subtitle: "Branched biopolymer strands inspired by lignocellulose",
    href: "/explorer?category=paper-cardboard",
    accentHex: "#34d399",
  },
  {
    id: "composites",
    label: "Composites",
    motif: "Layered Matrix Motif",
    subtitle: "Aligned reinforcement planes suspended in matrix nodes",
    href: "/explorer?category=composites",
    accentHex: "#eab308",
  },
];

interface AtomNode {
  x: number;
  y: number;
  z: number;
  r: number;
  tone: "verdigris" | "copper" | "silver" | "slate";
}

interface BondEdge {
  a: number;
  b: number;
  tone: "verdigris" | "copper" | "muted";
}

function buildFamilyGeometry(family: MolecularFamilyId, t: number): { nodes: AtomNode[]; bonds: BondEdge[] } {
  const nodes: AtomNode[] = [];
  const bonds: BondEdge[] = [];

  if (family === "polymers") {
    const count = 26;
    for (let strand = 0; strand < 2; strand++) {
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const angle = u * Math.PI * 3.4 + strand * Math.PI + t * 0.08;
        const rad = 0.44 + 0.07 * Math.sin(u * Math.PI * 2);
        const idx = nodes.length;
        const isRing = i % 5 === 2;
        nodes.push({
          x: Math.cos(angle) * rad,
          y: (u - 0.5) * 1.85,
          z: Math.sin(angle) * rad,
          r: isRing ? 12.5 : 7.2,
          tone: isRing ? "copper" : strand === 0 ? "verdigris" : "silver",
        });
        if (i > 0) bonds.push({ a: idx - 1, b: idx, tone: strand === 0 ? "verdigris" : "muted" });
        if (strand === 1 && i % 4 === 0) bonds.push({ a: i, b: idx, tone: "copper" });
      }
    }
  } else if (family === "metals") {
    const step = 0.48;
    const map = new Map<string, number>();
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const isCenter = ix === 0 && iy === 0 && iz === 0;
          const isCorner = Math.abs(ix) + Math.abs(iy) + Math.abs(iz) === 3;
          const idx = nodes.length;
          map.set(`${ix},${iy},${iz}`, idx);
          nodes.push({
            x: ix * step,
            y: iy * step,
            z: iz * step,
            r: isCenter ? 15 : isCorner ? 10 : 7.2,
            tone: isCenter ? "copper" : isCorner ? "verdigris" : "silver",
          });
        }
      }
    }
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const a = map.get(`${ix},${iy},${iz}`)!;
          if (ix < 1) bonds.push({ a, b: map.get(`${ix + 1},${iy},${iz}`)!, tone: "muted" });
          if (iy < 1) bonds.push({ a, b: map.get(`${ix},${iy + 1},${iz}`)!, tone: "verdigris" });
          if (iz < 1) bonds.push({ a, b: map.get(`${ix},${iy},${iz + 1}`)!, tone: "muted" });
        }
      }
    }
  } else if (family === "ceramics") {
    // Alternating two-species crystalline cluster
    const step = 0.46;
    const map = new Map<string, number>();
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const parity = (ix + iy + iz + 6) % 2;
          const idx = nodes.length;
          map.set(`${ix},${iy},${iz}`, idx);
          nodes.push({
            x: ix * step,
            y: iy * step,
            z: iz * step,
            r: parity === 0 ? 11.5 : 7,
            tone: parity === 0 ? "copper" : "verdigris",
          });
        }
      }
    }
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const a = map.get(`${ix},${iy},${iz}`)!;
          if (ix < 1) bonds.push({ a, b: map.get(`${ix + 1},${iy},${iz}`)!, tone: "copper" });
          if (iy < 1) bonds.push({ a, b: map.get(`${ix},${iy + 1},${iz}`)!, tone: "muted" });
          if (iz < 1) bonds.push({ a, b: map.get(`${ix},${iy},${iz + 1}`)!, tone: "verdigris" });
        }
      }
    }
  } else if (family === "glass") {
    // Disordered amorphous ring network
    const count = 28;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const layer = i % 3;
      const r = 0.36 + 0.32 * Math.abs(Math.sin(i * 1.9 + 0.4));
      const z = (layer - 1) * 0.32 + Math.cos(i * 2.1) * 0.16;
      const idx = nodes.length;
      nodes.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r * 0.92 + Math.sin(i * 1.3) * 0.12,
        z,
        r: layer === 1 ? 10.5 : 6.8,
        tone: layer === 1 ? "verdigris" : layer === 0 ? "silver" : "copper",
      });
      if (i > 0) bonds.push({ a: idx - 1, b: idx, tone: layer === 1 ? "verdigris" : "muted" });
      if (i >= 5 && i % 4 === 0) bonds.push({ a: idx - 5, b: idx, tone: "muted" });
    }
    bonds.push({ a: count - 1, b: 0, tone: "verdigris" });
  } else if (family === "natural") {
    // Branched fibrous biopolymer motif
    const main = 18;
    for (let i = 0; i < main; i++) {
      const u = i / (main - 1);
      const x = (u - 0.5) * 1.75;
      const y = Math.sin(u * Math.PI * 2.2) * 0.28;
      const z = Math.cos(u * Math.PI * 1.6) * 0.22;
      const idx = nodes.length;
      nodes.push({
        x,
        y,
        z,
        r: i % 3 === 0 ? 10 : 7,
        tone: i % 3 === 0 ? "verdigris" : "silver",
      });
      if (i > 0) bonds.push({ a: idx - 1, b: idx, tone: "verdigris" });
      if (i % 3 === 1 && i > 1 && i < main - 2) {
        const dir = i % 2 === 0 ? 1 : -1;
        const b1 = nodes.length;
        nodes.push({ x: x + 0.08, y: y + dir * 0.34, z: z + dir * 0.16, r: 8.5, tone: "copper" });
        bonds.push({ a: idx, b: b1, tone: "copper" });
        const b2 = nodes.length;
        nodes.push({ x: x + 0.22, y: y + dir * 0.58, z: z + dir * 0.26, r: 6.2, tone: "verdigris" });
        bonds.push({ a: b1, b: b2, tone: "muted" });
      }
    }
  } else {
    // Layered composite reinforcement planes
    for (let layer = -1; layer <= 1; layer++) {
      const y = layer * 0.44;
      const isFiber = layer !== 0;
      const cols = isFiber ? 5 : 4;
      const rows = 3;
      const start = nodes.length;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = (c / (cols - 1) - 0.5) * 1.5;
          const z = (r / (rows - 1) - 0.5) * 0.9;
          const idx = nodes.length;
          nodes.push({
            x,
            y: y + Math.sin(c * 0.8 + layer) * 0.03,
            z,
            r: isFiber ? 7.5 : 10,
            tone: isFiber ? "verdigris" : "copper",
          });
          if (c > 0) bonds.push({ a: idx - 1, b: idx, tone: isFiber ? "verdigris" : "copper" });
          if (r > 0 && isFiber) bonds.push({ a: idx - cols, b: idx, tone: "muted" });
          if (layer === 0 && c === 1 && r === 1) {
            bonds.push({ a: start, b: idx, tone: "copper" });
          }
        }
      }
    }
  }

  return { nodes, bonds };
}

export function MolecularCanvas({
  family,
  paused,
  reducedMotion,
}: {
  family: MolecularFamilyId;
  paused: boolean;
  reducedMotion: boolean;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const pointerRef = React.useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const angleRef = React.useRef(0.35);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let lastTs = performance.now();

    const draw = (ts: number, staticOnly: boolean) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      if (!paused && !staticOnly) {
        angleRef.current += dt * 0.22;
      }

      const ptr = pointerRef.current;
      ptr.x += (ptr.tx - ptr.x) * 0.08;
      ptr.y += (ptr.ty - ptr.y) * 0.08;

      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      const isDark = !document.documentElement.classList.contains("light");

      ctx.clearRect(0, 0, w, h);

      // Center slightly right on wide viewports so editorial typography stays unobstructed
      const isComposites = family === "composites";
      const centerX = w >= 1024 ? w * (isComposites ? 0.72 : 0.69) : w * 0.5;
      const centerY = w >= 1024 ? h * (isComposites ? 0.49 : 0.48) : h * 0.52;
      const baseScale = Math.min(w >= 1024 ? w * 0.24 : w * 0.36, h * 0.38);
      const scale = w >= 1024 && isComposites ? baseScale * 0.84 : baseScale;

      // Subtle atmospheric halo directly behind molecule
      const halo = ctx.createRadialGradient(centerX, centerY, scale * 0.08, centerX, centerY, scale * 1.45);
      if (isDark) {
        halo.addColorStop(0, "rgba(44, 229, 184, 0.14)");
        halo.addColorStop(0.45, "rgba(234, 179, 8, 0.04)");
        halo.addColorStop(1, "rgba(9, 11, 14, 0)");
      } else {
        halo.addColorStop(0, "rgba(11, 122, 104, 0.10)");
        halo.addColorStop(0.5, "rgba(146, 96, 10, 0.03)");
        halo.addColorStop(1, "rgba(247, 246, 242, 0)");
      }
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      const { nodes, bonds } = buildFamilyGeometry(family, angleRef.current);
      const rotY = angleRef.current + ptr.x * 0.55;
      const rotX = 0.26 + ptr.y * 0.35;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected = nodes.map((n) => {
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.x * sinY + n.z * cosY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = n.y * sinX + z1 * cosX;
        const persp = 3.2 / (3.2 - z2);
        return {
          sx: centerX + x1 * scale * persp,
          sy: centerY + y2 * scale * persp,
          sz: z2,
          r: Math.max(2.6, n.r * persp * (w < 640 ? 0.72 : 1.05)),
          tone: n.tone,
        };
      });

      // Draw bonds with depth opacity
      for (const bond of bonds) {
        const a = projected[bond.a];
        const b = projected[bond.b];
        if (!a || !b) continue;
        const avgZ = (a.sz + b.sz) * 0.5;
        const alpha = Math.max(0.14, Math.min(0.82, 0.44 + avgZ * 0.32));
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        if (bond.tone === "verdigris") {
          ctx.strokeStyle = isDark ? `rgba(44, 229, 184, ${alpha})` : `rgba(11, 122, 104, ${alpha})`;
          ctx.lineWidth = 1.9;
        } else if (bond.tone === "copper") {
          ctx.strokeStyle = isDark ? `rgba(234, 179, 8, ${alpha * 0.9})` : `rgba(146, 96, 10, ${alpha * 0.9})`;
          ctx.lineWidth = 1.6;
        } else {
          ctx.strokeStyle = isDark ? `rgba(148, 163, 184, ${alpha * 0.55})` : `rgba(71, 85, 105, ${alpha * 0.48})`;
          ctx.lineWidth = 1.2;
        }
        ctx.stroke();
      }

      // Depth-sorted specular spheres
      const sorted = [...projected].sort((a, b) => a.sz - b.sz);
      for (const p of sorted) {
        const depthAlpha = Math.max(0.32, Math.min(1, 0.72 + p.sz * 0.28));
        const g = ctx.createRadialGradient(p.sx - p.r * 0.35, p.sy - p.r * 0.35, p.r * 0.08, p.sx, p.sy, p.r);
        if (p.tone === "verdigris") {
          g.addColorStop(0, isDark ? "#b8ffea" : "#6ee7cf");
          g.addColorStop(0.5, isDark ? "#2ce5b8" : "#0b7a68");
          g.addColorStop(1, isDark ? "#083c32" : "#064037");
        } else if (p.tone === "copper") {
          g.addColorStop(0, isDark ? "#fef08a" : "#fcd34d");
          g.addColorStop(0.5, isDark ? "#d99b1e" : "#92600a");
          g.addColorStop(1, isDark ? "#4a2f04" : "#4d3205");
        } else {
          g.addColorStop(0, isDark ? "#f1f5f9" : "#cbd5e1");
          g.addColorStop(0.55, isDark ? "#64748b" : "#475569");
          g.addColorStop(1, isDark ? "#1e293b" : "#1e293b");
        }
        ctx.save();
        ctx.globalAlpha = depthAlpha;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.r, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
      }

      if (!staticOnly) {
        raf = window.requestAnimationFrame((nextTs) => draw(nextTs, false));
      }
    };

    if (reducedMotion) {
      draw(performance.now(), true);
    } else {
      raf = window.requestAnimationFrame((nextTs) => draw(nextTs, false));
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [family, paused, reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    pointerRef.current.tx = nx;
    pointerRef.current.ty = ny;
  };

  const handlePointerLeave = () => {
    pointerRef.current.tx = 0;
    pointerRef.current.ty = 0;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden="true"
      className="h-full w-full touch-none"
    />
  );
}

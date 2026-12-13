"use client";
/** @registry name="thinking-indicator-matrix" type="ui" title="Thinking Indicator Matrix" description="A glowing pixel-matrix thinking pill: 12 deterministic patterns on a high-DPR canvas with a phosphor trail that blends pattern switches, a shimmering label, four tones and a dark hardware or adaptive surface. Pauses when inactive, off-screen, hidden or under reduced motion." */

import { useEffect, useRef } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type MatrixPattern = "ring" | "pulse" | "scan" | "sparkle" | "snake" | "ripple" | "rain" | "breathe" | "chase" | "diagonal" | "heartbeat" | "typing";
export type MatrixTone = "amber" | "accent" | "emerald" | "sky";

export interface ThinkingIndicatorMatrixProps {
  /** One of 12 deterministic pixel patterns. Switching mid-run blends through the live trail. */
  variant?: MatrixPattern;
  /** Status text beside the matrix, also the status region's name. */
  label?: string;
  /** Runs the animation and the label shimmer; false stops at once and shows a still matrix. */
  active?: boolean;
  /** Warm amber, the accent (--su-accent), emerald or sky. */
  tone?: MatrixTone;
  /** Obsidian keeps a dark hardware pill on light and dark pages; adaptive follows the page. */
  surface?: "obsidian" | "adaptive";
  /** 5×5 or 6×6 cells. */
  grid?: 5 | 6;
  /** Pill height: md 44px, sm 36px. */
  size?: "sm" | "md";
  /** A tinted light band sweeps the label while active. */
  shimmer?: boolean;
  className?: string;
}

/** Each pattern in words, in the order the picker lists them. */
export const MATRIX_PATTERNS: { value: MatrixPattern; title: string; description: string }[] = [
  { value: "ring", title: "Ring", description: "Rotating perimeter comet" },
  { value: "pulse", title: "Pulse", description: "Radiant center pulse" },
  { value: "scan", title: "Scan", description: "Sweeping scanner beam" },
  { value: "sparkle", title: "Sparkle", description: "Deterministic micro-bursts" },
  { value: "snake", title: "Snake", description: "Serpentine matrix traversal" },
  { value: "ripple", title: "Ripple", description: "Expanding radial wave" },
  { value: "rain", title: "Rain", description: "Cascading pixel droplets" },
  { value: "breathe", title: "Breathe", description: "Concentric breathing frame" },
  { value: "chase", title: "Chase", description: "Dual corner chasers" },
  { value: "diagonal", title: "Diagonal", description: "Diagonal light wipe" },
  { value: "heartbeat", title: "Heartbeat", description: "Double-beat cardiac cadence" },
  { value: "typing", title: "Typing", description: "Staggered token bursts" },
];

const TONE: Record<Exclude<MatrixTone, "accent">, string> = { amber: "#ffb547", emerald: "#34d399", sky: "#38bdf8" };
/** The trail keeps this much of a cell per 60fps frame, whatever the real frame rate. */
const TRAIL = 0.85;

/** A stable 0..1 hash of three integers. */
function hash(a: number, b: number, c: number) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
/** Perimeter cells clockwise from the top-left. */
function perimeter(n: number) {
  const out: [number, number][] = [];
  for (let x = 0; x < n; x++) out.push([x, 0]);
  for (let y = 1; y < n; y++) out.push([n - 1, y]);
  for (let x = n - 2; x >= 0; x--) out.push([x, n - 1]);
  for (let y = n - 2; y > 0; y--) out.push([0, y]);
  return out;
}
const pingPong = (t: number, n: number) => {
  const p = t % (2 * (n - 1));
  return p < n - 1 ? p : 2 * (n - 1) - p;
};

/** Writes the pattern at time t (seconds) into `out` (0..1 per cell, row-major); the trail keeps the max of both. */
function drawPattern(pattern: MatrixPattern, t: number, n: number, out: Float32Array) {
  const c = (n - 1) / 2;
  const set = (x: number, y: number, v: number) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    const i = y * n + x;
    out[i] = Math.max(out[i]!, v);
  };
  switch (pattern) {
    case "ring":
    case "chase": {
      const ring = perimeter(n);
      const head = Math.floor(t * (pattern === "ring" ? 14 : 11)) % ring.length;
      const [x, y] = ring[head]!;
      set(x, y, 1);
      if (pattern === "chase") {
        const [x2, y2] = ring[(head + ring.length / 2) % ring.length]!;
        set(x2, y2, 1);
      }
      break;
    }
    case "pulse": {
      const beat = 0.5 - 0.5 * Math.cos(t * Math.PI * 1.4);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) set(x, y, Math.max(0, 1 - Math.hypot(x - c, y - c) / (0.6 + beat * c * 1.4)) * (0.35 + 0.65 * beat));
      break;
    }
    case "scan": {
      const col = Math.round(pingPong(t * 7, n));
      for (let y = 0; y < n; y++) set(col, y, 1);
      break;
    }
    case "sparkle": {
      const tick = Math.floor(t * 9);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (hash(x, y, tick) > 0.88) set(x, y, 1);
      break;
    }
    case "snake": {
      const k = Math.floor(t * 16) % (n * n);
      const y = Math.floor(k / n);
      const x = y % 2 === 0 ? k % n : n - 1 - (k % n);
      set(x, y, 1);
      break;
    }
    case "ripple": {
      const r = ((t * 3.2) % (c * 1.6 + 1.5)) - 0.4;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) set(x, y, Math.max(0, 1 - Math.abs(Math.hypot(x - c, y - c) - r) * 1.6));
      break;
    }
    case "rain": {
      for (let x = 0; x < n; x++) {
        const speed = 5 + hash(x, 7, 3) * 5;
        const span = n + 3;
        const y = Math.floor((t * speed + hash(x, 1, 9) * span) % span);
        set(x, y, 1);
      }
      break;
    }
    case "breathe": {
      const rings = Math.ceil(n / 2);
      const k = Math.round(pingPong(t * 3, rings));
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Math.round(Math.max(Math.abs(x - c), Math.abs(y - c)) - (n % 2 ? 0 : 0.5)) === rings - 1 - k) set(x, y, 0.95);
      break;
    }
    case "diagonal": {
      const d = Math.floor((t * 9) % (2 * n + 2));
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (x + y === d) set(x, y, 1);
      break;
    }
    case "heartbeat": {
      const p = t % 1.15;
      const env = Math.exp(-p * 14) + 0.75 * Math.exp(-Math.max(0, p - 0.22) * 14) * (p > 0.22 ? 1 : 0);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) set(x, y, Math.min(1, env) * Math.max(0, 1 - Math.hypot(x - c, y - c) / (c * 1.5 + 0.5)));
      break;
    }
    case "typing": {
      const total = n * n + 8;
      const k = Math.floor(t * 12) % total;
      const burst = Math.floor(t * 12 / total);
      for (let i = 0; i < Math.min(k, n * n); i++) if (hash(i, burst, 5) > 0.22) set(i % n, Math.floor(i / n), i >= k - 3 ? 1 : 0.55);
      break;
    }
  }
}

function readTone(el: HTMLElement, tone: MatrixTone) {
  if (tone !== "accent") return TONE[tone];
  const v = getComputedStyle(el).getPropertyValue("--su-accent").trim();
  return v || "#818cf8";
}

/**
 * A thinking pill with a glowing pixel matrix. The canvas keeps a phosphor trail: each frame every cell keeps 0.85 of its
 * light (per 60fps frame) and the pattern adds on top, so a pattern switch blends through what is already lit.
 */
export function ThinkingIndicatorMatrix({ variant = "ring", label = "Thinking", active = true, tone = "amber", surface = "obsidian", grid = 5, size = "md", shimmer = true, className }: ThinkingIndicatorMatrixProps) {
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ variant, grid });
  live.current = { variant, grid };
  const px = size === "sm" ? 26 : 32;
  /** A still matrix redraws when its pattern changes; a running one blends into the new pattern instead. */
  const stillKey = active ? "" : variant;

  useEffect(() => {
    const cv = canvas.current;
    const host = root.current;
    if (!cv || !host) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(px * dpr);
    cv.height = Math.round(px * dpr);
    const color = readTone(host, tone);
    const adaptive = surface === "adaptive";
    let buf = new Float32Array(grid * grid);
    let n = grid;
    let raf = 0;
    let last = 0;
    let visible = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = performance.now();

    const paint = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, px, px);
      const gap = px * 0.085;
      const cell = (px - gap * (n - 1)) / n;
      const r = cell * 0.3;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const v = buf[y * n + x]!;
          const cx = x * (cell + gap);
          const cy = y * (cell + gap);
          ctx.shadowBlur = 0;
          ctx.globalAlpha = adaptive ? 0.16 : 0.14;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.roundRect(cx, cy, cell, cell, r);
          ctx.fill();
          if (v > 0.02) {
            ctx.globalAlpha = Math.min(1, v);
            ctx.shadowColor = color;
            ctx.shadowBlur = 6 * v;
            ctx.beginPath();
            ctx.roundRect(cx, cy, cell, cell, r);
            ctx.fill();
            if (v > 0.7) {
              ctx.shadowBlur = 0;
              ctx.globalAlpha = (v - 0.7) * 1.6;
              ctx.fillStyle = "#fff7e6";
              ctx.beginPath();
              ctx.roundRect(cx + cell * 0.2, cy + cell * 0.2, cell * 0.6, cell * 0.6, r * 0.6);
              ctx.fill();
            }
          }
        }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    };
    /** Advances the trail by dt seconds and draws the pattern at t. */
    const step = (t: number, dt: number) => {
      if (live.current.grid !== n) {
        n = live.current.grid;
        buf = new Float32Array(n * n);
      }
      const keep = Math.pow(TRAIL, dt * 60);
      for (let i = 0; i < buf.length; i++) buf[i]! *= keep;
      drawPattern(live.current.variant, t, n, buf);
      paint();
    };
    const still = () => {
      buf = new Float32Array(n * n);
      for (let k = 0; k < 8; k++) step(0.62 + k / 60, 1 / 60);
    };
    const loop = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      step(Math.max(0, now - start) / 1000, dt);
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      const run = active && visible && !document.hidden && !reduced.matches;
      host.dataset.paused = String(!run);
      if (run && !raf) {
        last = 0;
        raf = requestAnimationFrame(loop);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    still();
    const io = new IntersectionObserver(([e]) => {
      visible = e?.isIntersecting ?? true;
      sync();
    });
    io.observe(host);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    sync();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, [active, tone, surface, grid, px, stillKey]);

  const obsidian = surface === "obsidian";
  const glow = shimmer && active;
  return (
    <span
      ref={root}
      role="status"
      aria-live="polite"
      aria-label={label}
      data-slot="thinking-indicator-matrix"
      data-variant={variant}
      data-tone={tone}
      data-surface={surface}
      data-active={active}
      className={cn(
        "relative inline-flex items-center rounded-full font-medium tracking-[-0.01em] select-none",
        size === "sm" ? "h-9 gap-2.5 pr-4 pl-2.5 text-[13px]" : "h-11 gap-3 pr-5 pl-3 text-[14px]",
        obsidian
          ? "bg-[#0b0b0d] text-[#a59f96] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.09),0_8px_20px_-10px_rgb(0_0_0/0.55)]"
          : "bg-card text-muted-foreground shadow-[inset_0_0_0_1px_var(--border),0_6px_16px_-10px_rgb(0_0_0/0.25)]",
        className,
      )}
      style={{ ["--su-tim-tone" as string]: tone === "accent" ? "var(--su-accent, #818cf8)" : TONE[tone], ["--su-tim-ink" as string]: obsidian ? "#a59f96" : "var(--muted-foreground)" }}
    >
      <style>{`@keyframes su-tim-shimmer{from{background-position:120% 0}to{background-position:-20% 0}}`}</style>
      <canvas aria-hidden ref={canvas} className="block flex-none" style={{ width: px, height: px }} />
      <span
        className={cn("relative block min-w-0 truncate leading-none", glow && "bg-clip-text text-transparent motion-reduce:bg-none motion-reduce:text-current")}
        style={
          glow
            ? {
                backgroundImage: `linear-gradient(90deg, var(--su-tim-ink) 0%, var(--su-tim-ink) 38%, var(--su-tim-tone) 50%, color-mix(in srgb, var(--su-tim-tone) 70%, white) 54%, var(--su-tim-ink) 66%, var(--su-tim-ink) 100%)`,
                backgroundSize: "250% 100%",
                animation: "su-tim-shimmer 2.2s linear infinite",
                WebkitBackgroundClip: "text",
              }
            : undefined
        }
      >
        {label}
      </span>
    </span>
  );
}

export default ThinkingIndicatorMatrix;

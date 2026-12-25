"use client";
/**
 * A conversion funnel drawn as one stream: a cubic-Bezier envelope that tapers from stage to stage, with particles
 * that speed up through the narrow stages (a Venturi flow) and fade where people drop off, or the same envelope as
 * ordered Bayer 8x8 halftone cells with grid-snapped pixel sparks. Stage headers carry the count and the share of the
 * start, pills under each seam carry the drop-off, and a hidden table reads every number.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prepareCanvas, resolveColors, useBoxSize, useThemeTick } from "../dither/dither-core";

export interface StreamFunnelStage {
  /** Unique key. Default: the label. */
  key?: string;
  label: string;
  count: number;
  /** A line under the count instead of the share of start. */
  detail?: string;
}

export type StreamFunnelPalette = "coral" | "cobalt" | "editorial" | "emerald" | "mono";

export interface StreamFunnelProps {
  /** Ordered stages, entry on the left to conversion on the right. Shares and drop-offs are computed. */
  stages: StreamFunnelStage[];
  /** "smooth": luminous bands with glowing particles. "dither": Bayer 8x8 halftone with pixel sparks. Default "smooth". */
  surface?: "smooth" | "dither";
  /** Light and dark presets. Default "coral". */
  palette?: StreamFunnelPalette;
  /** Particles streaming inside the envelope. Default true. */
  particles?: boolean;
  /** Freeze the flow on a deterministic steady-state constellation. Default false. */
  paused?: boolean;
  /** Particles in the stream, 0 to 360. Default 160. */
  particleCount?: number;
  /** The drop-off pills under each seam. Default true. */
  showDropOff?: boolean;
  /** The figure's accessible name and the data table caption. Default "Conversion stream funnel". */
  label?: string;
  /** A count as text. Default one decimal with K and M (12.4K). */
  format?: (n: number) => string;
  /** Called when a stage is clicked or chosen with Enter. */
  onStageSelect?: (stage: StreamFunnelStage, index: number) => void;
  className?: string;
}

interface Tones {
  /** Band gradient from the entry to the exit. */
  from: string;
  to: string;
  /** Particle core and glow. */
  spark: string;
  glow: string;
  /** Dither ink and paper at the entry and the exit. */
  inkA: string;
  inkB: string;
  paperA: string;
  paperB: string;
}

const PALETTES: Record<StreamFunnelPalette, { light: Tones; dark: Tones }> = {
  coral: {
    light: { from: "oklch(0.84 0.07 40)", to: "oklch(0.64 0.22 33)", spark: "#fff", glow: "oklch(0.98 0.03 60)", inkA: "oklch(0.62 0.12 35)", inkB: "oklch(0.5 0.2 33)", paperA: "oklch(0.9 0.05 40)", paperB: "oklch(0.68 0.2 35)" },
    dark: { from: "oklch(0.36 0.1 36)", to: "oklch(0.62 0.22 36)", spark: "oklch(0.97 0.05 85)", glow: "oklch(0.84 0.14 70)", inkA: "oklch(0.42 0.1 35)", inkB: "oklch(0.55 0.2 34)", paperA: "oklch(0.58 0.08 40)", paperB: "oklch(0.7 0.19 38)" },
  },
  editorial: {
    light: { from: "oklch(0.9 0.04 70)", to: "oklch(0.56 0.17 42)", spark: "#fff", glow: "oklch(0.97 0.03 80)", inkA: "oklch(0.52 0.08 55)", inkB: "oklch(0.45 0.15 40)", paperA: "oklch(0.9 0.04 70)", paperB: "oklch(0.64 0.18 44)" },
    dark: { from: "oklch(0.4 0.05 60)", to: "oklch(0.62 0.17 44)", spark: "oklch(0.97 0.04 85)", glow: "oklch(0.86 0.1 70)", inkA: "oklch(0.4 0.05 55)", inkB: "oklch(0.5 0.15 40)", paperA: "oklch(0.78 0.05 70)", paperB: "oklch(0.68 0.17 46)" },
  },
  cobalt: {
    light: { from: "oklch(0.88 0.05 245)", to: "oklch(0.5 0.21 262)", spark: "#fff", glow: "oklch(0.97 0.03 245)", inkA: "oklch(0.55 0.1 250)", inkB: "oklch(0.4 0.2 264)", paperA: "oklch(0.9 0.04 245)", paperB: "oklch(0.6 0.19 262)" },
    dark: { from: "oklch(0.34 0.08 258)", to: "oklch(0.6 0.2 262)", spark: "oklch(0.97 0.03 240)", glow: "oklch(0.82 0.1 245)", inkA: "oklch(0.38 0.08 258)", inkB: "oklch(0.5 0.2 264)", paperA: "oklch(0.72 0.07 245)", paperB: "oklch(0.66 0.18 262)" },
  },
  emerald: {
    light: { from: "oklch(0.9 0.06 160)", to: "oklch(0.56 0.15 160)", spark: "#fff", glow: "oklch(0.97 0.04 150)", inkA: "oklch(0.55 0.08 160)", inkB: "oklch(0.42 0.12 162)", paperA: "oklch(0.91 0.05 160)", paperB: "oklch(0.64 0.15 160)" },
    dark: { from: "oklch(0.34 0.06 165)", to: "oklch(0.64 0.15 160)", spark: "oklch(0.97 0.04 150)", glow: "oklch(0.84 0.12 155)", inkA: "oklch(0.36 0.06 165)", inkB: "oklch(0.48 0.12 162)", paperA: "oklch(0.72 0.07 160)", paperB: "oklch(0.68 0.14 160)" },
  },
  mono: {
    light: { from: "oklch(0.88 0 0)", to: "oklch(0.3 0 0)", spark: "#fff", glow: "oklch(0.98 0 0)", inkA: "oklch(0.55 0 0)", inkB: "oklch(0.22 0 0)", paperA: "oklch(0.92 0 0)", paperB: "oklch(0.45 0 0)" },
    dark: { from: "oklch(0.32 0 0)", to: "oklch(0.86 0 0)", spark: "oklch(0.99 0 0)", glow: "oklch(0.9 0 0)", inkA: "oklch(0.34 0 0)", inkB: "oklch(0.62 0 0)", paperA: "oklch(0.55 0 0)", paperB: "oklch(0.9 0 0)" },
  },
};

/** The 8x8 Bayer thresholds, row-major, 0..1. */
const BAYER8 = (() => {
  let m = [[0]];
  while (m.length < 8) {
    const s = m.length;
    const n: number[][] = Array.from({ length: s * 2 }, () => Array<number>(s * 2).fill(0));
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const v = (m[y]?.[x] ?? 0) * 4;
        n[y]![x] = v;
        n[y]![x + s] = v + 2;
        n[y + s]![x] = v + 3;
        n[y + s]![x + s] = v + 1;
      }
    m = n;
  }
  return m.flat().map((v) => (v + 0.5) / 64);
})();

const PLOT_H = 210;
const MAX_HALF = 86;
const PITCH = 4;
const SAMPLES = 120;

/** 12.4K, 1.5M, 940. */
const shortCount = (n: number) => {
  const a = Math.abs(n);
  const [d, s] = a >= 1e6 ? [1e6, "M"] : a >= 1e3 ? [1e3, "K"] : [1, ""];
  return `${Number((n / d).toFixed(d === 1 ? 0 : 1))}${s}`;
};

/** A tiny deterministic random source, so the still constellation is the same on every render. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/** The envelope: half height at x for stage half heights `h` across width `w`. Each stage holds, then eases to the next. */
function halfAt(x: number, w: number, h: number[]): number {
  const n = h.length;
  if (!n || w <= 0) return 0;
  const seg = w / n;
  const i = Math.max(0, Math.min(n - 1, Math.floor(x / seg)));
  const t = (x - i * seg) / seg;
  const a = h[i] ?? 0;
  const b = i < n - 1 ? (h[i + 1] ?? a) : a * 0.72;
  // A cubic smoothstep over the last three quarters of the stage: a long, soft taper into the seam.
  const k = Math.max(0, Math.min(1, (t - 0.22) / 0.78));
  return a + (b - a) * k * k * (3 - 2 * k);
}

const isDark = () => document.documentElement.classList.contains("dark");
function subscribeDark(on: () => void) {
  const mo = new MutationObserver(on);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const isReduced = () => window.matchMedia(REDUCED_QUERY).matches;
function subscribeReduced(on: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
}

const onServer = () => false;

interface Particle {
  x: number;
  lane: number;
  speed: number;
  size: number;
  /** 1 alive, below 1 fading out after dropping off at a seam. */
  life: number;
  fading: boolean;
}

export function StreamFunnel({
  stages,
  surface = "smooth",
  palette = "coral",
  particles = true,
  paused = false,
  particleCount = 160,
  showDropOff = true,
  label = "Conversion stream funnel",
  format = shortCount,
  onStageSelect,
  className,
}: StreamFunnelProps) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const plate = useRef<HTMLCanvasElement | null>(null);
  const heads = useRef<(HTMLButtonElement | null)[]>([]);
  const { w } = useBoxSize(plot);
  const theme = useThemeTick();
  const dark = useSyncExternalStore(subscribeDark, isDark, onServer);
  const reduced = useSyncExternalStore(subscribeReduced, isReduced, onServer);
  const [active, setActive] = useState<number | null>(null);
  const tones = PALETTES[palette][dark ? "dark" : "light"];
  const dither = surface === "dither";

  const n = stages.length;
  const counts = stages.map((s) => Math.max(0, s.count));
  const start = counts[0] ?? 0;
  const share = (i: number) => (start > 0 ? (counts[i] ?? 0) / start : 0);
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const drop = (i: number) => ((counts[i - 1] ?? 0) > 0 ? 1 - (counts[i] ?? 0) / (counts[i - 1] ?? 1) : 0);
  const sig = counts.join(",");
  const halves = useMemo(() => sig.split(",").map((_, i, all) => {
    const s0 = Number(all[0]) || 0;
    const v = s0 > 0 ? Number(all[i]) / s0 : 0;
    return Math.max(3.5, MAX_HALF * Math.pow(Math.max(0, v), 0.72));
  }), [sig]);
  const seg = n ? w / n : 0;
  const cy = PLOT_H / 2;

  const envelope = useMemo(() => {
    if (w <= 0 || !n) return "";
    const top: string[] = [];
    const bot: string[] = [];
    for (let k = 0; k <= SAMPLES; k++) {
      const x = (k / SAMPLES) * w;
      const hh = halfAt(x, w, halves);
      top.push(`${x.toFixed(2)} ${(cy - hh).toFixed(2)}`);
      bot.unshift(`${x.toFixed(2)} ${(cy + hh).toFixed(2)}`);
    }
    // Rounded entry and exit corners.
    const r0 = Math.min(6, halves[0] ?? 0);
    return `M0 ${cy - (halves[0] ?? 0) + r0}Q0 ${cy - (halves[0] ?? 0)} ${r0} ${cy - (halves[0] ?? 0)}L${top.slice(1).join("L")}L${bot.slice(0, -1).join("L")}L${r0} ${cy + (halves[0] ?? 0)}Q0 ${cy + (halves[0] ?? 0)} 0 ${cy + (halves[0] ?? 0) - r0}Z`;
  }, [w, n, halves, cy]);

  // The dither plate: Bayer 8x8 cells inside the envelope, ink over paper, each stage its own pair, cached per size,
  // data, palette and theme. Seams leave a dotted column of paper.
  useLayoutEffect(() => {
    if (!dither || w <= 0 || !n || !root.current) {
      plate.current = null;
      return;
    }
    const c = plate.current ?? document.createElement("canvas");
    const s = prepareCanvas(c, w, PLOT_H, PITCH);
    if (!s) return;
    const pairs: string[] = [];
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      const m = Math.round(t * 100);
      pairs.push(`color-mix(in oklab, ${tones.inkB} ${m}%, ${tones.inkA})`, `color-mix(in oklab, ${tones.paperB} ${m}%, ${tones.paperA})`);
    }
    const col = resolveColors(root.current, pairs);
    const { ctx, p, dpr } = s;
    const cols = Math.ceil(s.W / p);
    const rows = Math.ceil(s.H / p);
    for (let c2 = 0; c2 < cols; c2++) {
      const x = ((c2 + 0.5) * p) / dpr;
      const hh = halfAt(x, w, halves);
      const i = Math.max(0, Math.min(n - 1, Math.floor(x / seg)));
      const within = (x - i * seg) / seg;
      const density = 0.28 + 0.42 * (n > 1 ? i / (n - 1) : 0) + 0.12 * within;
      const seamCol = i > 0 && Math.abs(x - i * seg) < p / dpr / 2;
      for (let r = 0; r < rows; r++) {
        const y = ((r + 0.5) * p) / dpr;
        if (Math.abs(y - cy) > hh) continue;
        if (seamCol && r % 2 === 0) continue;
        const th = BAYER8[(r % 8) * 8 + (c2 % 8)] ?? 0.5;
        ctx.fillStyle = density > th ? (col[i * 2] ?? "#000") : (col[i * 2 + 1] ?? "#fff");
        ctx.fillRect(c2 * p, r * p, p, p);
      }
    }
    plate.current = c;
  }, [dither, w, n, halves, seg, cy, tones, theme]);

  const flow = particles && particleCount > 0;
  const count = Math.max(0, Math.min(360, Math.round(particleCount)));
  const parts = useRef<Particle[]>([]);
  const still = !flow || paused || reduced || w <= 0;

  const spawn = useCallback(
    (r: () => number, x: number): Particle => ({ x, lane: (r() * 2 - 1) * 0.9, speed: 0.6 + r() * 0.7, size: 0.6 + r() * r() * 1.4, life: 1, fading: false }),
    [],
  );

  // A steady-state constellation: particles placed along the stream as many as the stage keeps, from a fixed seed.
  const seed = useCallback(() => {
    const r = rng(7 + n * 31);
    const weights = halves.map((h) => Math.pow(h / MAX_HALF, 0.9));
    const sum = weights.reduce((a, b) => a + b, 0) || 1;
    const out: Particle[] = [];
    weights.forEach((wt, i) => {
      const k = Math.round((wt / sum) * count);
      for (let j = 0; j < k; j++) out.push(spawn(r, (i + r()) * seg));
    });
    parts.current = out;
  }, [halves, count, seg, n, spawn]);

  const draw = useCallback(() => {
    const el = canvas.current;
    if (!el || w <= 0) return;
    const s = prepareCanvas(el, w, PLOT_H, PITCH);
    if (!s) return;
    const { ctx, dpr, p } = s;
    if (dither && plate.current) ctx.drawImage(plate.current, 0, 0);
    if (!flow) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const q of parts.current) {
      const hh = halfAt(q.x, w, halves);
      const y = cy + q.lane * hh * 0.86;
      const stage = Math.max(0, Math.min(n - 1, Math.floor(q.x / seg)));
      const dim = active === null || active === stage ? 1 : 0.25;
      ctx.globalAlpha = q.life * dim;
      if (dither) {
        // Sparks snap to the cell grid: a single paper-bright cell.
        const cell = p / dpr;
        ctx.fillStyle = tones.spark;
        ctx.fillRect(Math.floor(q.x / cell) * cell, Math.floor(y / cell) * cell, cell, cell);
        continue;
      }
      const rad = q.size * (hh < 10 ? 0.8 : 1);
      ctx.fillStyle = tones.glow;
      ctx.globalAlpha = q.life * dim * 0.22;
      ctx.beginPath();
      ctx.arc(q.x, y, rad * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = q.life * dim;
      ctx.fillStyle = tones.spark;
      ctx.beginPath();
      ctx.arc(q.x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [w, dither, flow, halves, cy, n, seg, active, tones]);

  // Re-seed when the shape changes, then paint once.
  useLayoutEffect(() => {
    seed();
  }, [seed]);
  useLayoutEffect(() => {
    draw();
  }, [draw, theme]);

  // The live loop: only when visible, the tab is shown, not paused and motion is allowed.
  useEffect(() => {
    const el = plot.current;
    if (!el || still) return;
    let raf = 0;
    let seen = true;
    let last = 0;
    const r = rng(Date.now());
    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const base = w / 7;
      for (let k = 0; k < parts.current.length; k++) {
        const q = parts.current[k]!;
        const before = Math.floor(q.x / seg);
        const hh = halfAt(q.x, w, halves);
        // Venturi: narrower envelope, faster flow.
        q.x += base * q.speed * Math.min(3.2, Math.sqrt(MAX_HALF / Math.max(4, hh))) * dt;
        const after = Math.floor(q.x / seg);
        if (after > before && after < n && !q.fading) {
          const keep = (counts[after - 1] ?? 0) > 0 ? (counts[after] ?? 0) / (counts[after - 1] ?? 1) : 0;
          if (r() > keep) q.fading = true;
        }
        if (q.fading) q.life -= dt * 2.6;
        if (q.x > w || q.life <= 0) parts.current[k] = spawn(r, 0);
      }
      draw();
      schedule();
    };
    const schedule = () => {
      if (!raf && seen && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };
    const io = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting;
      if (seen) schedule();
      else stop();
    });
    io.observe(el);
    const onVis = () => (document.hidden ? stop() : schedule());
    document.addEventListener("visibilitychange", onVis);
    schedule();
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [still, w, seg, halves, n, sig, draw, seed, spawn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pausing or reduced motion settles on the deterministic constellation.
  const settle = paused || reduced;
  useEffect(() => {
    if (!settle) return;
    seed();
    draw();
  }, [settle, seed, draw]);

  const choose = (i: number | null, focus = false) => {
    setActive(i);
    if (focus && i !== null) heads.current[i]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLElement>, from: number | null, focus: boolean) => {
    if (!n) return;
    const next = e.key === "ArrowRight" ? Math.min(n - 1, (from ?? -1) + 1) : e.key === "ArrowLeft" ? Math.max(0, (from ?? n) - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : undefined;
    if (next !== undefined) {
      e.preventDefault();
      choose(next, focus);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setActive(null);
    } else if (e.key === "Enter" && from !== null && !focus) {
      e.preventDefault();
      const st = stages[from];
      if (st) onStageSelect?.(st, from);
    }
  };

  const swatch = (i: number) => {
    const m = n > 1 ? Math.round((i / (n - 1)) * 100) : 0;
    const ink = `color-mix(in oklab, ${tones.inkB} ${m}%, ${tones.inkA})`;
    const paper = `color-mix(in oklab, ${tones.paperB} ${m}%, ${tones.paperA})`;
    return { background: `repeating-conic-gradient(${ink} 0 25%, ${paper} 0 50%) 0 0 / 4px 4px` };
  };
  const cur = active === null ? null : stages[active];
  const gid = `${id}-grad`.replace(/:/g, "");

  return (
    <figure ref={root} aria-label={label} className={cn("min-w-0 @container", className)}>
      <style>{`@container (min-width: 520px){[data-su-stream="${gid}"]{grid-template-columns:repeat(${Math.max(1, n)},minmax(0,1fr))}}`}</style>
      <div role="group" aria-label="Stages" data-su-stream={gid} className="grid grid-cols-2 gap-x-4 gap-y-4">
          {stages.map((s, i) => (
            <button
              key={s.key ?? s.label}
              ref={(el) => {
                heads.current[i] = el;
              }}
              type="button"
              aria-pressed={active === i}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => onStageSelect?.(s, i)}
              onKeyDown={(e) => onKey(e, i, true)}
              className={cn(
                "min-w-0 rounded-md py-1 pr-2 text-left transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)",
                active !== null && active !== i && "opacity-45",
                focusRing,
              )}
            >
              <span className="flex items-center gap-1.5 truncate text-[13.5px] text-foreground/80">
                {dither && <span aria-hidden="true" className="size-3 flex-none rounded-[2px]" style={swatch(i)} />}
                <span className="truncate">{s.label}</span>
              </span>
              <span className="mt-0.5 block text-[24px] font-semibold leading-tight tracking-tight text-foreground tabular-nums @[520px]:text-[26px]">{format(s.count)}</span>
              <span className="block truncate text-[12.5px] text-muted-foreground tabular-nums">{s.detail ?? (i === 0 ? "Start" : `${pct(share(i))} of start`)}</span>
            </button>
          ))}
      </div>

      <div
        ref={plot}
        tabIndex={0}
        role="img"
        aria-label={`${label}: ${stages.map((s, i) => `${s.label} ${format(s.count)}${i ? `, ${pct(share(i))} of start` : ""}`).join("; ")}. Arrow keys spotlight a stage; the data table follows.`}
        aria-describedby={`${id}-live`}
        onKeyDown={(e) => onKey(e, active, false)}
        onBlur={() => setActive(null)}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - b.left;
          const y = e.clientY - b.top;
          const inside = Math.abs(y - cy) <= halfAt(x, w, halves) + 6;
          setActive(inside && seg > 0 ? Math.max(0, Math.min(n - 1, Math.floor(x / seg))) : null);
        }}
        onPointerLeave={() => setActive(null)}
        onClick={() => {
          const st = active === null ? undefined : stages[active];
          if (st && active !== null) onStageSelect?.(st, active);
        }}
        data-still={still || undefined}
        className={cn("relative mt-8 rounded-lg", focusRing)}
        style={{ height: PLOT_H }}
      >
        {w > 0 && !dither && (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible" width={w} height={PLOT_H} viewBox={`0 0 ${w} ${PLOT_H}`}>
            <defs>
              <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor={tones.from} />
                <stop offset="1" stopColor={tones.to} />
              </linearGradient>
              <filter id={`${gid}-blur`} x="-10%" y="-40%" width="120%" height="180%">
                <feGaussianBlur stdDeviation="10" />
              </filter>
              {stages.map((_, i) => (
                <clipPath key={i} id={`${gid}-c${i}`}>
                  <rect x={i * seg - (i ? 0 : 20)} y={-40} width={seg + (i === n - 1 ? 20 : 0) + (i ? 0 : 20)} height={PLOT_H + 80} />
                </clipPath>
              ))}
            </defs>
            <path d={envelope} fill={`url(#${gid})`} opacity={dark ? 0.55 : 0.45} filter={`url(#${gid}-blur)`} />
            {stages.map((_, i) => (
              <g key={i} clipPath={`url(#${gid}-c${i})`} className="transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)" opacity={active === null || active === i ? 1 : 0.4}>
                <path d={envelope} fill={`url(#${gid})`} />
              </g>
            ))}
            {stages.slice(1).map((_, k) => {
              const x = (k + 1) * seg;
              const hh = halfAt(x, w, halves);
              return <line key={k} x1={x} x2={x} y1={cy - hh} y2={cy + hh} stroke="white" strokeOpacity={dark ? 0.22 : 0.45} strokeWidth={1} />;
            })}
          </svg>
        )}
        <canvas ref={canvas} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 block", dither && "[image-rendering:pixelated]")} />
        {w > 0 && dither && (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible" width={w} height={PLOT_H}>
            {stages.slice(1).map((_, k) => {
              const x = (k + 1) * seg;
              const hh = halfAt(x, w, halves);
              return (
                <g key={k} stroke={tones.inkB} strokeOpacity={0.7} strokeWidth={1}>
                  <path d={`M${x - 3} ${cy - hh - 12}h6M${x} ${cy - hh - 15}v6`} />
                  <path d={`M${x - 3} ${cy + hh + 12}h6M${x} ${cy + hh + 9}v6`} />
                </g>
              );
            })}
          </svg>
        )}
        {w > 0 && dither && active !== null && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 right-0 flex">
            {stages.map((_, i) => (
              <div key={i} className={cn("h-full flex-1 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", active !== i && "bg-[color-mix(in_oklab,var(--card)_55%,transparent)]")} />
            ))}
          </div>
        )}
      </div>

      {showDropOff && n > 1 && (
        <div aria-hidden="true" className="relative mt-3 h-7">
          {stages.slice(1).map((s, k) => {
            const on = active === k + 1;
            return (
              <span
                key={s.key ?? s.label}
                className={cn(
                  "absolute top-0 inline-flex h-6 -translate-x-1/2 items-center gap-1 rounded-full px-2.5 text-[12px] whitespace-nowrap tabular-nums transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                  on ? "bg-foreground text-background" : "bg-muted text-muted-foreground",
                )}
                style={{ left: (k + 1) * seg }}
              >
                ↓ {pct(drop(k + 1))}
              </span>
            );
          })}
        </div>
      )}

      <div id={`${id}-live`} className="sr-only" aria-live="polite">
        {cur && active !== null && `${cur.label}: ${format(cur.count)}, ${pct(share(active))} of start${active > 0 ? `, ${pct(1 - drop(active))} kept from ${stages[active - 1]?.label}` : ""}`}
      </div>

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Stage</th>
              <th scope="col">Count</th>
              <th scope="col">Share of start</th>
              <th scope="col">Drop-off</th>
            </tr>
          </thead>
          <tbody>
            {stages.map((s, i) => (
              <tr key={s.key ?? s.label}>
                <th scope="row">{s.label}</th>
                <td>{s.count.toLocaleString("en-US")}</td>
                <td>{pct(share(i))}</td>
                <td>{i === 0 ? "Start" : pct(drop(i))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default StreamFunnel;

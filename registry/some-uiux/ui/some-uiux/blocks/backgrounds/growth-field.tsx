"use client";
/** @registry name="growth-field" type="block" title="Growth Field" description="A background that grows: a coral-like pattern takes root at the edges of the box, spreads for a few seconds, stops short of your words and rests. The pointer plants more along its path. A real reaction simulated on the GPU, and nothing runs once it is still." */

import { useEffect, useLayoutEffect, useRef } from "react";
import { cn, onPaper } from "@/lib/some-uiux/utils";
import { useLive, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { BackgroundFrame } from "./background-frame";
import { contentRects, resolveRgba, watchContent, watchTheme, type BgClear } from "./bg-canvas";
import { holeFieldRects, intensityScale, mulberry32, speedScale, tokenColor, withAlpha, type BackgroundProps } from "./bg-utils";
import { createGrowthSim, type GrowthLook, type GrowthPattern, type GrowthSim } from "./growth-field-sim";

export type { GrowthPattern } from "./growth-field-sim";
export type GrowthRoots = "corners" | "bottom" | "edges" | "everywhere";

export interface GrowthFieldProps extends Omit<BackgroundProps, "density" | "focus"> {
  /** `coral`: a branching maze. `worms`: loose strands. `spots`: dividing cells. Default "coral". */
  pattern?: GrowthPattern;
  /** Where it takes root and how far it may spread. Default "corners": bottom left and top right. */
  roots?: GrowthRoots;
  /** Size of the pattern, 0.6 to 3. Default 1. */
  scale?: number;
  /** Keeps the pattern off your content: `true` (default) measures the words and controls, a box in fractions fixes one, `false` lets it grow everywhere. */
  clear?: BgClear;
  /** The pointer plants more along its path. Default true. */
  interactive?: boolean;
  /** Where the first seeds fall. The same number always starts the same way. Default 7. */
  seed?: number;
}

/** Simulation steps per second at speed 1, and how many it takes to grow up and to settle after a stroke. */
const RATE = 660;
const GROW_STEPS = 6000;
const STROKE_STEPS = 3000;
/** Worked out before the first picture, a slice per frame, so the field opens with something in it. */
const HEAD_START = 2000;
const SLICE = 250;
const CELL = 2.1;
const MAX_CELLS = 220_000;
const MAX_STEPS = 18;
const SOIL_CELL = 8;
/** Highest opacity of the pattern on a light and on a dark page, so words that do meet it stay readable. */
const CAP = [0.36, 0.4] as const;

const step01 = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How fertile the ground is at (x, y), 0 to 1 of the box with y down. `wide` is the box's width over its height. */
function fertility(roots: GrowthRoots, x: number, y: number, wide: number): number {
  // An uneven border, so the growth does not stop on a line.
  const wave = Math.sin(x * wide * 7.1 + y * 3.3) * 0.05 + Math.sin(x * wide * 15.7 - y * 11.9) * 0.03 + Math.sin(y * 9.7 + 1.3) * 0.05;
  if (roots === "everywhere") return 1;
  if (roots === "bottom") return 1 - step01(0.3, 0.46, 1 - y + wave);
  if (roots === "edges") return 1 - step01(0.14, 0.26, Math.min(x * wide, (1 - x) * wide, y, 1 - y) + wave);
  const reach = Math.max(0.55, Math.min(0.95, wide * 0.42));
  const low = Math.hypot(x * wide, 1 - y);
  const high = Math.hypot((1 - x) * wide, y);
  return 1 - step01(reach * 0.82, reach, Math.min(low, high * 1.12) + wave * 1.6);
}

/**
 * GrowthField: a soil map (measured content, plus where the roots may reach) is written once per layout; the simulation
 * then runs a set number of steps, fast at first and slowing down, and stops for good. A stroke, a new pattern or a new
 * layout gives it more steps. With reduced motion the grown pattern is worked out unseen and shown once.
 */
export function GrowthField({
  pattern = "coral",
  roots = "corners",
  scale = 1,
  color = "var(--su-brand, var(--chart-1))",
  clear = true,
  interactive = true,
  seed = 7,
  speed,
  mask = "none",
  intensity,
  paused,
  className,
  style,
  children,
}: GrowthFieldProps) {
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const { live } = useLive(root, paused);
  const reduced = useReducedMotion();
  const s = speedScale(speed);
  const css = tokenColor(color, "chart-1");
  const cell = CELL * Math.min(3, Math.max(0.6, Number.isFinite(scale) ? scale : 1));
  const strength = intensityScale(intensity);
  const box = typeof clear === "object" ? [clear.x, clear.y, clear.w, clear.h].join() : String(clear);
  const opts = useRef({ live, reduced, s, pattern, strength, interactive, clear, css });
  useLayoutEffect(() => {
    opts.current = { live, reduced, s, pattern, strength, interactive, clear, css };
  });
  const api = useRef({ wake: () => {}, feed: () => {}, paint: () => {}, layout: () => {} });

  useEffect(() => {
    const el = root.current;
    const host = layer.current;
    if (!el || !host) return;
    // Made here, not in JSX: a canvas whose context was given back cannot be used again.
    const cv = document.createElement("canvas");
    cv.className = "absolute inset-0 size-full opacity-0 transition-opacity duration-700 motion-reduce:transition-none print:object-cover";
    let sim: GrowthSim | null = createGrowthSim(cv);
    if (!sim) return;
    host.appendChild(cv);

    let raf = 0;
    let timer = 0;
    let last = 0;
    let owed = 0;
    let left = 0;
    let total = 1;
    let grid = cell;
    let planted = false;
    let hidden = 0;
    let look: GrowthLook = { color: [0.5, 0.5, 0.5], alpha: CAP[0], dark: 0 };
    let hand: { x: number; y: number } | null = null;

    const recolor = () => {
      const c = resolveRgba(host, opts.current.css);
      const page = resolveRgba(host, "var(--background)");
      const dark = page[0] + page[1] + page[2] < 384 ? 1 : 0;
      look = { color: [c[0] / 255, c[1] / 255, c[2] / 255], alpha: CAP[dark] * opts.current.strength, dark };
    };
    const paint = () => sim?.draw(look);
    let ground = "";
    /** Writes the map again; false when it is the one already there. */
    const soil = (): boolean => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const cols = Math.max(2, Math.ceil(w / SOIL_CELL));
      const rows = Math.max(2, Math.ceil(h / SOIL_CELL));
      const boxes = contentRects(el, opts.current.clear, undefined, [18, 12]).map((r) => r.map((v) => v / SOIL_CELL) as [number, number, number, number]);
      const next = `${w} ${h} ${boxes.map((b) => b.map((v) => v.toFixed(1)).join(" ")).join()}`;
      if (next === ground) return false;
      ground = next;
      const free = boxes.length ? holeFieldRects(cols, rows, boxes, 5, { round: 3, smooth: 4 }) : null;
      const data = new Uint8Array(cols * rows * 2);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          // Textures count rows from the bottom.
          const i = ((rows - 1 - y) * cols + x) * 2;
          data[i] = Math.round((free ? (free[y * cols + x] ?? 1) : 1) * 255);
          data[i + 1] = Math.round(fertility(roots, (x + 0.5) / cols, (y + 0.5) / rows, w / h) * 255);
        }
      }
      sim?.soil(data, cols, rows);
      return true;
    };
    const plant = () => {
      if (!sim) return;
      const rnd = mulberry32(seed);
      const { width: w, height: h } = sim;
      const wide = w / h;
      const points: [number, number, number][] = [];
      // Seeds only fall on fertile ground, nearest the outside first.
      for (let tries = 0; points.length < (opts.current.pattern === "coral" ? 10 : 24) && tries < 400; tries++) {
        const x = rnd();
        const y = rnd();
        const near = roots === "everywhere" || Math.min(x * wide, (1 - x) * wide, y, 1 - y) < 0.16;
        if (near && fertility(roots, x, y, wide) > 0.8) points.push([x * w, (1 - y) * h, 3.5 + rnd() * 4]);
      }
      sim.seed(points);
      hidden = HEAD_START;
      planted = true;
    };
    const feed = (steps: number) => {
      left = Math.max(left, steps);
      total = left;
    };

    const tick = (now: number) => {
      raf = 0;
      const o = opts.current;
      if (!sim) return;
      // Out of sight first, a slice at a time. With reduced motion that is all there is, shown once.
      if (hidden > 0 || o.reduced) {
        const n = Math.min(SLICE, hidden + (o.reduced ? left : 0));
        sim.step(n, o.pattern);
        left -= Math.max(0, n - hidden);
        hidden = Math.max(0, hidden - n);
        last = now;
        if (hidden + (o.reduced ? left : 0) > 0) {
          raf = requestAnimationFrame(tick);
          return;
        }
        paint();
        cv.style.opacity = "1";
        if (o.reduced) return;
      }
      const dt = Math.min(50, Math.max(0, now - last)) / 1000;
      last = now;
      // Slows down towards the end, so it comes to rest instead of stopping.
      owed += dt * RATE * o.s * (0.12 + 0.88 * Math.min(1, (left / total) * 2.2));
      const n = Math.min(MAX_STEPS, left, Math.floor(owed));
      owed = Math.min(1, owed - n);
      if (n > 0) {
        sim.step(n, o.pattern);
        left -= n;
        paint();
      }
      if (left > 0 && o.live && o.s > 0) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      const o = opts.current;
      if (raf || !sim || left + hidden <= 0 || (!o.reduced && (!o.live || o.s <= 0))) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const fit = () => {
      if (!sim) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const next = Math.max(cell, Math.sqrt((w * h) / MAX_CELLS));
      const dpr = Math.min(1.75, devicePixelRatio || 1);
      sim.resize(Math.round(w * dpr), Math.round(h * dpr), Math.max(16, Math.round(w / next)), Math.max(16, Math.round(h / next)), next / grid);
      grid = next;
      const changed = soil();
      if (!planted) {
        plant();
        feed(opts.current.reduced ? 1500 : GROW_STEPS);
      } else if (changed) feed(STROKE_STEPS);
      if (!opts.current.reduced && !hidden) paint();
      wake();
    };
    const settle = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(fit, 150);
    };

    const move = (e: PointerEvent) => {
      const o = opts.current;
      if (!o.interactive || !o.live || o.reduced || o.s <= 0 || !sim || hidden) return;
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * sim.width;
      const y = (1 - (e.clientY - r.top) / r.height) * sim.height;
      if (hand) {
        // Short moves are gathered, so a resting hand does not dig in one place.
        if (Math.hypot(x - hand.x, y - hand.y) < 5) return;
        sim.stroke(hand.x, hand.y, x, y, 2.6);
        feed(STROKE_STEPS);
        wake();
      }
      hand = { x, y };
    };
    const leave = () => {
      hand = null;
    };

    recolor();
    fit();
    api.current = {
      wake,
      feed: () => feed(STROKE_STEPS),
      paint: () => {
        recolor();
        if (!hidden && (!opts.current.reduced || left <= 0)) paint();
      },
      layout: () => {
        soil();
        feed(STROKE_STEPS);
        wake();
      },
    };
    const ro = new ResizeObserver(settle);
    ro.observe(el);
    // What grew is not fitted to the paper, which would cut it for good: its middle is printed.
    const offPaper = onPaper(
      () => hidden || paint(),
      () => (sim ? cv : null),
    );
    const unwatch = watchContent(el, settle);
    // New words in a box that keeps its size, and fonts that come late.
    const words = new MutationObserver((records) => {
      if (records.some((m) => !host.contains(m.target))) settle();
    });
    words.observe(el, { childList: true, characterData: true, subtree: true });
    const fonts = document.fonts as FontFaceSet | undefined;
    fonts?.addEventListener("loadingdone", settle);
    const untheme = watchTheme(() => api.current.paint());
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
      sim = null;
      cv.style.opacity = "0";
    };
    const onRestored = () => {
      sim = createGrowthSim(cv);
      planted = false;
      ground = "";
      left = 0;
      grid = cell;
      fit();
    };
    cv.addEventListener("webglcontextlost", onLost);
    cv.addEventListener("webglcontextrestored", onRestored);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave, { passive: true });
    el.addEventListener("pointercancel", leave, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ro.disconnect();
      offPaper();
      unwatch();
      words.disconnect();
      fonts?.removeEventListener("loadingdone", settle);
      untheme();
      cv.removeEventListener("webglcontextlost", onLost);
      cv.removeEventListener("webglcontextrestored", onRestored);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
      sim?.dispose();
      sim = null;
      cv.remove();
      api.current = { wake: () => {}, feed: () => {}, paint: () => {}, layout: () => {} };
    };
  }, [cell, roots, seed, reduced]);

  useEffect(() => api.current.wake(), [live, s]);
  useEffect(() => api.current.paint(), [css, strength]);
  // A new pattern grows out of the old one.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    api.current.feed();
    api.current.layout();
  }, [pattern, box]);

  return (
    <BackgroundFrame
      ref={root}
      name="growth-field"
      live={live}
      mask={mask}
      className={cn("touch-pan-y", className)}
      style={style}
      layer={
        <div ref={layer} className="absolute inset-0" style={{ background: `radial-gradient(60% 90% at 0% 100%, ${withAlpha(css, 0.07 * strength)}, transparent), radial-gradient(60% 90% at 100% 0%, ${withAlpha(css, 0.07 * strength)}, transparent)` }} />
      }
    >
      {children}
    </BackgroundFrame>
  );
}

"use client";
/** @registry name="ink-fluid" type="block" title="Ink Fluid" description="A live fluid simulation behind your content: the pointer stirs soft ink that curls into wisps, drifts, and fades within a few seconds. Fresh ink carries a tint that greys as it spreads, and a slow stir keeps it breathing when nobody is touching it. WebGL2, a still composed frame under reduced motion, and a plain background where WebGL2 is missing." */

import { useEffect, useLayoutEffect, useRef } from "react";
import { cn, onPaper } from "@/lib/some-uiux/utils";
import { useLive, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { BackgroundFrame } from "./background-frame";
import { resolveRgba, watchTheme } from "./bg-canvas";
import { densityScale, intensityScale, speedScale, tokenColor, type BackgroundProps } from "./bg-utils";
import { createInkSim, type InkColors, type InkSim } from "./ink-fluid-sim";

export interface InkFluidProps extends BackgroundProps {
  /** Colour fresh ink starts in: a theme token, a CSS variable or any CSS colour. Default the theme's `--su-brand`, else "chart-1". */
  tint?: string;
  /** Share of fresh ink that carries the tint, 0 to 1; it greys as it spreads. Default 0.7. */
  tintShare?: number;
  /** How hard the pointer stirs, 0 to 1. Default 0.6. */
  force?: number;
  /** A slow stir while nobody interacts, from 1.5s after the last pointer move. Default true. */
  ambient?: boolean;
  /** The pointer stirs the ink. Default true. */
  interactive?: boolean;
}

/** Simulation cells on the short side at density 1; the ink grid is three times finer. */
const GRID = 112;
const DPR_CAP = 1.25;
const IDLE_MS = 1500;
/** Highest ink opacity, so copy over it keeps its contrast. */
const CAP = 0.42;

/**
 * The frame loop steps the solver and draws while the field is live (on screen, visible tab, not paused, no reduced
 * motion) and speed is above 0; otherwise it holds the last frame. Pointer moves anywhere over the root (content
 * included) push the fluid with the pointer's speed and drop ink in proportion, so slow moves leave faint trails and
 * flicks bloom. Reduced motion runs a few seeded swirls once off screen and shows that frame. Resizes rebuild the grids
 * after a short debounce. Touch stirs only while the finger moves inside before the page takes over (touch-action:
 * pan-y keeps vertical scrolling).
 */
export function InkFluid({
  density,
  speed,
  color = "foreground",
  mask = "none",
  focus,
  intensity,
  paused,
  tint = "var(--su-brand, var(--chart-1))",
  tintShare = 0.7,
  force = 0.6,
  ambient = true,
  interactive = true,
  className,
  style,
  children,
}: InkFluidProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { live } = useLive(root, paused);
  const reduced = useReducedMotion();
  const s = speedScale(speed);
  const k = intensityScale(intensity);
  const grid = Math.round(GRID * Math.sqrt(densityScale(density)));
  const inkCss = tokenColor(color);
  const tintCss = tokenColor(tint, "chart-1");
  const opts = useRef({ live, reduced, s, k, share: 0.7, force: 0.6, ambient, interactive });
  useLayoutEffect(() => {
    opts.current = { live, reduced, s, k, share: Math.min(1, Math.max(0, tintShare)), force: Math.min(1, Math.max(0, force)), ambient, interactive };
  });
  const api = useRef<{ wake: () => void }>({ wake: () => {} });

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    let sim: InkSim | null = null;
    try {
      sim = createInkSim(cv);
    } catch {
      sim = null;
    }
    if (!sim) {
      cv.style.display = "none";
      return;
    }
    // Replaced when a lost context comes back: the old programs and textures died with it.
    let fluid = sim;
    let lost = false;
    let colors: InkColors = { ink: [0.1, 0.1, 0.1], tint: [0.4, 0.4, 0.9] };
    let raf = 0;
    let last = 0;
    let lastInput = -Infinity;
    let clock = 0;
    let stirPrev: [number, number] | null = null;
    let prev: { x: number; y: number; t: number } | null = null;
    let resizeTimer = 0;

    const recolor = () => {
      const a = resolveRgba(el, inkCss);
      const b = resolveRgba(el, tintCss);
      colors = { ink: [a[0] / 255, a[1] / 255, a[2] / 255], tint: [b[0] / 255, b[1] / 255, b[2] / 255] };
    };
    const draw = () => {
      if (!lost) fluid.render(colors, 1.7 * opts.current.k, CAP);
    };

    /**
     * A composed still: three slow strokes along curves through the lower half, as if a hand had stirred a moment ago,
     * stepped forward off screen so they curl, then shown once.
     */
    const compose = () => {
      fluid.clear();
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      const strokes: { from: [number, number]; bend: number; dir: number }[] = [
        { from: [0.08, 0.78], bend: -0.16, dir: 1 },
        { from: [0.62, 0.92], bend: 0.12, dir: 1 },
        { from: [0.96, 0.6], bend: 0.18, dir: -1 },
      ];
      for (const { from, bend, dir } of strokes) {
        let prev: [number, number] | null = null;
        for (let i = 0; i <= 10; i++) {
          const u = i / 10;
          const x = from[0] + dir * u * 0.34;
          const y = from[1] - u * 0.2 + Math.sin(u * Math.PI) * bend;
          if (prev) fluid.splat(x, y, ((x - prev[0]) * w) / 0.016, ((y - prev[1]) * h) / 0.016, 0.09, opts.current.share);
          prev = [x, y];
          fluid.step(1 / 60);
        }
      }
      for (let i = 0; i < 50; i++) fluid.step(1 / 60);
      draw();
    };

    const fit = () => {
      if (lost) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      const dpr = Math.min(DPR_CAP, window.devicePixelRatio || 1);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      fluid.resize(Math.round(w * dpr), Math.round(h * dpr), grid);
      if (opts.current.reduced) compose();
      else draw();
    };

    const tick = (now: number) => {
      const o = opts.current;
      const dt = Math.min(64, last ? now - last : 16) / 1000;
      last = now;
      clock += dt * o.s;
      // Ambient stir: a slow loop through the lower half, only once the pointer has been quiet for a while.
      if (o.ambient && now - lastInput > IDLE_MS) {
        const x = 0.5 + 0.34 * Math.sin(clock * 0.31);
        const y = 0.62 + 0.2 * Math.sin(clock * 0.47 + 1.1);
        if (stirPrev) {
          const w = el.clientWidth;
          const h = el.clientHeight;
          const vx = ((x - stirPrev[0]) * w) / Math.max(dt, 0.001);
          const vy = ((y - stirPrev[1]) * h) / Math.max(dt, 0.001);
          fluid.splat(x, y, vx * 1.6, vy * 1.6, 0.012 * o.s, o.share);
        }
        stirPrev = [x, y];
      } else stirPrev = null;
      fluid.step(dt * o.s);
      draw();
      // Without the ambient stir, sleep once the last ink has long faded.
      const idle = !o.ambient && now - lastInput > 8000;
      raf = o.live && o.s > 0 && !idle ? requestAnimationFrame(tick) : 0;
      if (!raf) last = 0;
    };
    const wake = () => {
      const o = opts.current;
      if (lost) return;
      if (o.reduced) {
        cancelAnimationFrame(raf);
        raf = 0;
        compose();
        return;
      }
      if (!o.live || o.s <= 0) {
        draw();
        return;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const handle = api.current;
    handle.wake = wake;

    const move = (e: PointerEvent) => {
      const o = opts.current;
      if (!o.interactive || !o.live || o.reduced || lost) return;
      const r = el.getBoundingClientRect();
      const z = el.offsetWidth ? r.width / el.offsetWidth : 1;
      const x = (e.clientX - r.left) / z;
      const y = (e.clientY - r.top) / z;
      const t = e.timeStamp;
      if (prev && t > prev.t) {
        const dt = Math.max(8, t - prev.t) / 1000;
        const vx = (x - prev.x) / dt;
        const vy = (y - prev.y) / dt;
        const sp = Math.hypot(vx, vy);
        const amount = Math.min(0.5, 0.015 + sp / 9000);
        const gain = 0.6 + o.force * 1.4;
        fluid.splat(x / el.offsetWidth, y / el.offsetHeight, vx * gain, vy * gain, amount, o.share);
      }
      prev = { x, y, t };
      lastInput = performance.now();
      wake();
    };
    const leave = () => {
      prev = null;
    };

    recolor();
    fit();
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(fit, 150);
    });
    ro.observe(el);
    // The ink is not fitted to the paper, which would wash it away: the middle of it is printed.
    const offPaper = onPaper(draw, () => (lost ? null : cv));
    const unwatch = watchTheme(() => {
      recolor();
      draw();
    });
    // A lost context (GPU reset, too many contexts) stops the loop; once the browser restores it, the solver is rebuilt
    // from scratch and the field starts empty. If it cannot be rebuilt, the canvas goes away like a missing WebGL2.
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      prev = null;
    };
    const onRestored = () => {
      let next: InkSim | null = null;
      try {
        next = createInkSim(cv);
      } catch {
        next = null;
      }
      if (!next) {
        cv.style.display = "none";
        return;
      }
      fluid = next;
      lost = false;
      fit();
      wake();
    };
    cv.addEventListener("webglcontextlost", onLost);
    cv.addEventListener("webglcontextrestored", onRestored);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave, { passive: true });
    el.addEventListener("pointercancel", leave, { passive: true });
    wake();
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      window.clearTimeout(resizeTimer);
      handle.wake = () => {};
      ro.disconnect();
      offPaper();
      unwatch();
      cv.removeEventListener("webglcontextlost", onLost);
      cv.removeEventListener("webglcontextrestored", onRestored);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
      if (!lost) fluid.dispose();
    };
  }, [grid, inkCss, tintCss]);

  useEffect(() => {
    api.current.wake();
  }, [live, reduced, s, k, ambient]);

  return (
    <BackgroundFrame
      ref={root}
      name="ink-fluid"
      live={live}
      mask={mask}
      focus={focus}
      className={cn("touch-pan-y", className)}
      style={style}
      layer={<canvas ref={canvas} className="absolute inset-0 size-full print:size-full! print:object-cover" />}
    >
      {children}
    </BackgroundFrame>
  );
}

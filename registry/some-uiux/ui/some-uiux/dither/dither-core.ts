"use client";
/**
 * The shared painter of the dither charts: an ordered (Bayer 4x4) dither on a canvas grid whose cell is a whole number
 * of device pixels, the colour reading from CSS (theme tokens, variables, any colour), a 280ms in-out tween between
 * data and the hooks that redraw only when the data, the size or the theme changes.
 */

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { bezierOf } from "@/components/ui/some-uiux/chart/chart-utils";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { onPaper } from "@/lib/some-uiux/utils";

/** The 4x4 Bayer matrix, the same step as Dither field. */
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The threshold (0 to 1) of the cell at grid column `c`, row `r`: the cell is lit when its density is above it. */
export const bayerAt = (c: number, r: number) => ((BAYER4[((r & 3) << 2) | (c & 3)] ?? 0) + 0.5) / 16;

/** True when a cell at `c`, `r` is lit at `density` (0 nothing, 1 every cell). */
export const lit = (c: number, r: number, density: number) => density > bayerAt(c, r);

const EASE_INOUT = bezierOf(EASE.inOut);

/** CSS size of an element, kept current by a ResizeObserver. */
export function useBoxSize(ref: RefObject<HTMLElement | null>): { w: number; h: number } {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      setSize((p) => (p.w === Math.round(r.width) && p.h === Math.round(r.height) ? p : { w: Math.round(r.width), h: Math.round(r.height) }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const offPaper = onPaper(
      () => flushSync(read),
      () => el.querySelectorAll("canvas"),
    );
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, [ref]);
  return size;
}

/** A number that changes when the theme may have changed: a class, style or data attribute on <html> or <body>, or the colour scheme. */
export function useThemeTick(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    const mo = new MutationObserver(bump);
    const opts = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode"] };
    mo.observe(document.documentElement, opts);
    mo.observe(document.body, opts);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", bump);
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", bump);
    };
  }, []);
  return tick;
}

/** Each CSS colour (a token like var(--chart-1), a variable or any colour) as the computed colour, read inside `root` so scoped variables apply. */
export function resolveColors(root: HTMLElement, colors: string[]): string[] {
  const probe = document.createElement("span");
  probe.style.display = "none";
  root.appendChild(probe);
  const out = colors.map((c) => {
    probe.style.color = "";
    probe.style.color = c;
    return getComputedStyle(probe).color || c;
  });
  probe.remove();
  return out;
}

/**
 * `target` eased from what is on screen: 280ms with the in-out curve on a change, instant on the first render and with
 * reduced motion. NaN marks a missing value: it jumps. Arrays of another length start from 0 for the new entries.
 */
export function useEased(target: number[]): number[] {
  const [shown, setShown] = useState(target);
  const cur = useRef(target);
  const first = useRef(true);
  const sig = target.join(",");
  useEffect(() => {
    // The first render already shows its target.
    if (first.current) {
      first.current = false;
      return;
    }
    const from = cur.current;
    const still = prefersReducedMotion();
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = still ? 1 : Math.min(1, (now - t0) / MOTION.slow);
      const e = EASE_INOUT(p);
      const v = target.map((to, i) => {
        const a = from[i] ?? 0;
        return Number.isNaN(to) || Number.isNaN(a) ? to : a + (to - a) * e;
      });
      cur.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return shown.length === target.length ? shown : target;
}

/** A canvas sized to `w` x `h` CSS px at the device ratio, cleared, plus the cell size `p` in device px (a whole number, at least 1). */
export interface DitherSurface {
  ctx: CanvasRenderingContext2D;
  /** Device pixels per CSS px. */
  dpr: number;
  /** Cell size in device px. */
  p: number;
  /** Width and height in device px. */
  W: number;
  H: number;
}

export function prepareCanvas(canvas: HTMLCanvasElement, w: number, h: number, pitch: number): DitherSurface | null {
  const dpr = window.devicePixelRatio || 1;
  const W = Math.max(1, Math.round(w * dpr));
  const H = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  return { ctx, dpr, p: Math.max(1, Math.round(pitch * dpr)), W, H };
}

/** Style for the DOM tooltip of the dither charts: a 120ms fade in. */
export const DITHER_STYLE = `
@keyframes su-dither-in{from{opacity:0}}
.su-dither-tip{animation:su-dither-in var(--su-dur-fast, ${MOTION.fast}ms) var(--su-ease-out, ${EASE.out}) both}
@media (prefers-reduced-motion: reduce){.su-dither-tip{animation:none}}
`;

/** The accent: the first series and the heatmap default. */
export const ACCENT = "var(--su-accent, var(--chart-1, oklch(0.585 0.2 277)))";

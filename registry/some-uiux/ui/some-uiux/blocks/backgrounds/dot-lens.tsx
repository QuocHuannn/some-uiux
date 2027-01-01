"use client";
/** @registry name="dot-lens" type="block" title="Dot Lens" description="A dot grid that swells away from the pointer like a magnifier, each dot on its own soft spring so it wobbles back into line, and a ring that rolls out from every click or tap. Dots inside the lens and under a ring grow and take the accent colour. Canvas; sleeps when nothing moves." */

import { useEffect, useLayoutEffect, useRef } from "react";
import { useLive, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { onPaper } from "@/lib/some-uiux/utils";
import { BackgroundFrame } from "./background-frame";
import { fitCanvas, resolveRgba, watchTheme } from "./bg-canvas";
import { densityScale, intensityScale, speedScale, tokenColor, type BackgroundProps } from "./bg-utils";
import { capPitch } from "./field-utils";

export interface DotLensProps extends BackgroundProps {
  /** Dot pitch in CSS px before density. Default 20. */
  cell?: number;
  /** Dot radius at rest in CSS px. Default 1.3. */
  dot?: number;
  /** Reach of the lens around the pointer in CSS px. Default 140. */
  radius?: number;
  /** Largest push of a dot inside the lens, in CSS px. Default 14. */
  strength?: number;
  /** Clicks and taps roll a ring through the grid. Default true. */
  ripple?: boolean;
  /** Colour dots take inside the lens and under a ring: a theme token, a CSS variable or any CSS colour. Default the theme's `--su-brand`, else "chart-1". */
  activeColor?: string;
}

const TAU = Math.PI * 2;
const MAX_DOTS = 6_000;
/** Tint steps: active dots are drawn in this many batches, one path and one fill each. */
const STEPS = 6;
/** Dot springs: soft and a little loose, so a fast sweep leaves a wobble behind it. */
const K = 210;
const C = 15;
/** Rings: px per second, seconds of life, how many at once and their width in px. */
const RING_SPEED = 520;
const RING_LIFE = 1.3;
const MAX_RINGS = 5;
const RING_BAND = 46;

/** Push of the lens at u = distance / radius: 0 at the centre and the rim, strongest a little inside halfway. */
const lensProfile = (u: number) => (u >= 1 ? 0 : Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 - u * 0.35));

/**
 * A field of dots that bulge outward around the pointer, as if seen through a magnifier, and ring outward from each
 * click. Every dot rides its own damped spring toward the offset the lens and the rings ask for, so the field wobbles
 * as it settles. Dot positions live in typed arrays and the frame loop sleeps once the pointer has left and every dot is
 * still. Offscreen, in a hidden tab, paused or at speed 0 it holds still. With reduced motion dots never move: the lens
 * only tints the dots near the pointer and clicks send no ring. Touch shows the lens only while a finger rests, and the
 * page keeps scrolling.
 */
export function DotLens({
  density,
  speed,
  color,
  mask = "radial",
  focus,
  intensity,
  paused,
  cell = 20,
  dot = 1.3,
  radius = 140,
  strength = 14,
  ripple = true,
  activeColor = "var(--su-brand, var(--chart-1))",
  className,
  style,
  children,
}: DotLensProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { live } = useLive(root, paused);
  const reduced = useReducedMotion();
  const s = speedScale(speed);
  const k = intensityScale(intensity);
  const pitch = Math.max(8, cell / Math.sqrt(densityScale(density)));
  const base = tokenColor(color);
  const hot = tokenColor(activeColor, "chart-1");
  const reach = Math.max(40, radius);
  const push = Math.max(0, strength);
  const r0 = Math.max(0.5, dot);
  // The loop reads these through a ref, so a prop change never rebuilds the grid or drops the springs.
  const opts = useRef({ live, reduced, paused, s, k, reach, push, r0, ripple });
  useLayoutEffect(() => {
    opts.current = { live, reduced, paused, s, k, reach, push, r0, ripple };
  });
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let n = 0;
    let bx = new Float32Array(0);
    let by = new Float32Array(0);
    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let heat = new Float32Array(0);
    let rest = [128, 128, 128, 255];
    let tint = [99, 102, 241];
    const lens = { x: 0, y: 0, tx: 0, ty: 0, amp: 0, on: false, placed: false };
    const rings: { x: number; y: number; age: number }[] = [];
    const paths: Path2D[] = [];
    let raf = 0;
    let last = 0;

    const grid = () => {
      const p = capPitch(w, h, pitch, MAX_DOTS);
      const cols = Math.max(1, Math.ceil(w / p));
      const rows = Math.max(1, Math.ceil(h / p));
      const x0 = (w - (cols - 1) * p) / 2;
      const y0 = (h - (rows - 1) * p) / 2;
      n = cols * rows;
      bx = new Float32Array(n);
      by = new Float32Array(n);
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      heat = new Float32Array(n);
      for (let j = 0, i = 0; j < rows; j++) {
        for (let c = 0; c < cols; c++, i++) {
          bx[i] = x0 + c * p;
          by[i] = y0 + j * p;
        }
      }
    };
    const recolor = () => {
      rest = resolveRgba(el, base);
      const [hr, hg, hb] = resolveRgba(el, hot);
      tint = [hr, hg, hb];
    };

    /** Advance the springs by dt seconds. Returns true while anything still moves. */
    const step = (dt: number) => {
      const o = opts.current;
      const still = o.reduced;
      const want = lens.on ? 1 : 0;
      lens.amp = still ? want : lens.amp + (want - lens.amp) * (1 - Math.exp(-dt * (lens.on ? 9 : 5)));
      if (Math.abs(want - lens.amp) < 0.004) lens.amp = want;
      const follow = still ? 1 : 1 - Math.exp(-dt * 16);
      lens.x += (lens.tx - lens.x) * follow;
      lens.y += (lens.ty - lens.y) * follow;
      for (const g of rings) g.age += dt;
      while (rings.length && rings[0]!.age > RING_LIFE) rings.shift();
      const R = o.reach;
      if (Math.abs(lens.tx - lens.x) + Math.abs(lens.ty - lens.y) < 0.05) {
        lens.x = lens.tx;
        lens.y = lens.ty;
      }
      // A lens resting under a still pointer is not motion: once every dot settles the loop sleeps until the next move.
      let moving = lens.amp !== want || rings.length > 0 || lens.x !== lens.tx || lens.y !== lens.ty;
      const sub = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h1 = dt / sub;
      for (let i = 0; i < n; i++) {
        const x = bx[i]!;
        const y = by[i]!;
        let tx = 0;
        let ty = 0;
        let lit = 0;
        if (lens.amp > 0) {
          const dx = x - lens.x;
          const dy = y - lens.y;
          const d = Math.hypot(dx, dy);
          if (d < R) {
            const u = d / R;
            const f = lensProfile(u) * lens.amp;
            if (d > 0.001) {
              tx += (dx / d) * f * o.push;
              ty += (dy / d) * f * o.push;
            }
            lit = Math.max(lit, (1 - u) * (1 - u) * lens.amp);
          }
        }
        for (const g of rings) {
          const dx = x - g.x;
          const dy = y - g.y;
          const d = Math.hypot(dx, dy) || 0.001;
          const q = (d - g.age * RING_SPEED) / RING_BAND;
          if (q > -2.5 && q < 2.5) {
            const fade = (1 - g.age / RING_LIFE) ** 2;
            const wv = Math.exp(-q * q) * fade;
            tx += (dx / d) * wv * o.push * 0.8;
            ty += (dy / d) * wv * o.push * 0.8;
            lit = Math.max(lit, wv);
          }
        }
        heat[i] = lit;
        if (still) {
          ox[i] = 0;
          oy[i] = 0;
          continue;
        }
        let px = ox[i]!;
        let py = oy[i]!;
        let qx = vx[i]!;
        let qy = vy[i]!;
        for (let t = 0; t < sub; t++) {
          qx += (K * (tx - px) - C * qx) * h1;
          qy += (K * (ty - py) - C * qy) * h1;
          px += qx * h1;
          py += qy * h1;
        }
        if (Math.abs(px - tx) + Math.abs(py - ty) < 0.02 && Math.abs(qx) + Math.abs(qy) < 0.05) {
          px = tx;
          py = ty;
          qx = 0;
          qy = 0;
        } else moving = true;
        ox[i] = px;
        oy[i] = py;
        vx[i] = qx;
        vy[i] = qy;
      }
      return moving;
    };

    const draw = () => {
      const o = opts.current;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      const calm = new Path2D();
      for (let b = 0; b < STEPS; b++) paths[b] = new Path2D();
      const r = o.r0 * dpr;
      for (let i = 0; i < n; i++) {
        const x = (bx[i]! + ox[i]!) * dpr;
        const y = (by[i]! + oy[i]!) * dpr;
        const l = heat[i]!;
        if (l < 0.04) {
          calm.moveTo(x + r, y);
          calm.arc(x, y, r, 0, TAU);
          continue;
        }
        const b = Math.min(STEPS - 1, Math.floor(l * STEPS));
        const rr = r * (1 + 0.9 * ((b + 0.5) / STEPS));
        paths[b]!.moveTo(x + rr, y);
        paths[b]!.arc(x, y, rr, 0, TAU);
      }
      const [cr, cg, cb, ca] = rest;
      ctx.fillStyle = `rgb(${cr} ${cg} ${cb} / ${Math.min(1, (ca! / 255) * 0.34 * o.k).toFixed(3)})`;
      ctx.fill(calm);
      const [tr, tg, tb] = tint;
      for (let b = 0; b < STEPS; b++) {
        ctx.fillStyle = `rgb(${tr} ${tg} ${tb} / ${Math.min(1, (0.35 + (0.6 * (b + 0.5)) / STEPS) * o.k).toFixed(3)})`;
        ctx.fill(paths[b]!);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(64, last ? now - last : 16) / 1000;
      last = now;
      const o = opts.current;
      const moving = step(dt * Math.max(0.25, o.s));
      draw();
      raf = moving && o.live && o.s > 0 ? requestAnimationFrame(tick) : 0;
      if (!raf) last = 0;
    };
    const start = () => {
      const o = opts.current;
      // Still: reduced motion keeps answering the pointer with a tint (one frame per move); paused, offscreen, a hidden
      // tab and speed 0 hold the picture.
      if (!o.live || o.s <= 0) {
        if (o.reduced && !o.paused) {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => {
            raf = 0;
            step(1);
            draw();
          });
        }
        return;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    wake.current = () => {
      draw();
      start();
    };

    const local = (e: { clientX: number; clientY: number }) => {
      const b = el.getBoundingClientRect();
      const z = el.offsetWidth ? b.width / el.offsetWidth : 1;
      return [(e.clientX - b.left) / z, (e.clientY - b.top) / z] as const;
    };
    const aim = (e: PointerEvent) => {
      const [x, y] = local(e);
      lens.tx = x;
      lens.ty = y;
      // The first move after entering jumps there, so the lens never sweeps in from where it last left.
      if (!lens.placed) {
        lens.x = x;
        lens.y = y;
        lens.placed = true;
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" && !lens.on) return;
      aim(e);
      lens.on = true;
      start();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      lens.placed = false;
      aim(e);
      lens.on = true;
      start();
    };
    const off = (e: PointerEvent) => {
      if (e.type !== "pointerleave" && e.pointerType !== "touch") return;
      lens.on = false;
      lens.placed = false;
      start();
    };
    // A click or tap (not a keyboard press, which has no point) starts a ring. Click, not pointerdown, so a swipe that
    // scrolls the page starts nothing; the listener is passive and never stops the click.
    const click = (e: MouseEvent) => {
      const o = opts.current;
      if (e.detail === 0 || !o.ripple || o.reduced || !o.live) return;
      const [x, y] = local(e);
      if (rings.length >= MAX_RINGS) rings.shift();
      rings.push({ x, y, age: 0 });
      start();
    };

    const fit = () => {
      const f = fitCanvas(cv, el, 2);
      w = f.w;
      h = f.h;
      dpr = f.dpr;
      grid();
      step(0);
      draw();
    };
    recolor();
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const offPaper = onPaper(fit, () => cv);
    const unwatch = watchTheme(() => {
      recolor();
      draw();
    });
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerdown", down, { passive: true });
    el.addEventListener("pointerleave", off, { passive: true });
    el.addEventListener("pointerup", off, { passive: true });
    el.addEventListener("pointercancel", off, { passive: true });
    el.addEventListener("click", click, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      wake.current = () => {};
      ro.disconnect();
      offPaper();
      unwatch();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerleave", off);
      el.removeEventListener("pointerup", off);
      el.removeEventListener("pointercancel", off);
      el.removeEventListener("click", click);
    };
  }, [pitch, base, hot]);

  // Coming back on screen, into a visible tab or out of pause: let anything still in flight finish. A new intensity
  // repaints even while still.
  useEffect(() => {
    wake.current();
  }, [live, s, k]);

  return (
    <BackgroundFrame ref={root} name="dot-lens" live={live} mask={mask} focus={focus} className={className} style={style} layer={<canvas ref={canvas} className="absolute inset-0" />}>
      {children}
    </BackgroundFrame>
  );
}

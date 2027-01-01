"use client";
/** @registry name="pixel-trail" type="block" title="Pixel Trail" description="A grid of square or round pixels that light up under the pointer or a dragging finger and fade behind it, leaving a short trail. Fast strokes leave an unbroken line. Canvas, and no frame loop once the trail has faded." */
/* Adapted from danielpetho/fancy (MIT, © 2024 Daniel Petho) src/fancy/components/background/pixel-trail.tsx @adde0de. */

import { useEffect, useRef } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { onPaper } from "@/lib/some-uiux/utils";
import { BackgroundFrame } from "./background-frame";
import { fitCanvas, resolveRgba, watchTheme } from "./bg-canvas";
import { densityScale, intensityScale, speedScale, tokenColor, withAlpha, type BackgroundProps } from "./bg-utils";

export interface PixelTrailProps extends BackgroundProps {
  /** Pixel size in px before density. Default 24. */
  size?: number;
  /** Ms a pixel takes to fade after the pointer leaves it, before speed. Default 650. */
  fade?: number;
  /** Square pixels with a hairline gap, or round dots. Default "square". */
  shape?: "square" | "round";
  /** A faint resting grid, so the field reads as pixels before anyone moves. Default false. */
  grid?: boolean;
}

/**
 * Pixels that light under the pointer and fade behind it. The pointer's path between two events is filled in cell
 * by cell, so a quick stroke leaves an unbroken line instead of dotted gaps. Only lit pixels are kept and drawn; the
 * frame loop runs while any of them is fading and stops when the field is dark. A finger dragging across the field
 * draws too. Reduced motion lights pixels at full strength and turns them off whole when their time is up, with no
 * fade; `paused`, speed 0, offscreen and hidden tabs draw nothing.
 */
export function PixelTrail({
  density,
  speed,
  color = "primary",
  mask = "none",
  focus,
  intensity,
  paused,
  size = 24,
  fade = 650,
  shape = "square",
  grid = false,
  className,
  style,
  children,
}: PixelTrailProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { live, reduced } = useLive(root, paused);
  const s = speedScale(speed);
  // Reduced motion keeps the trail (it answers the pointer and never moves by itself) but drops the fade.
  const on = (live || (reduced && !paused)) && s > 0;
  const cell = Math.max(6, (Number.isFinite(size) ? size : 24) / densityScale(density));
  const life = Math.max(60, (Number.isFinite(fade) ? fade : 650) / Math.max(0.1, s));
  const k = intensityScale(intensity);
  const css = tokenColor(color);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx || !on) return;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let ink = "rgb(128 128 128)";
    /** Lit pixels: cell index → time left in ms. */
    const lit = new Map<number, number>();
    let raf = 0;
    let last = 0;
    let prev: { x: number; y: number } | null = null;

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (!lit.size) return;
      ctx.fillStyle = ink;
      const px = cell * dpr;
      const inset = shape === "round" ? px * 0.18 : Math.max(1, dpr);
      for (const [i, t] of lit) {
        const a = reduced ? 1 : t / life;
        ctx.globalAlpha = Math.min(1, a * a * 0.9 * k);
        const x = (i % cols) * px + inset / 2;
        const y = Math.floor(i / cols) * px + inset / 2;
        const d = px - inset;
        if (shape === "round") {
          ctx.beginPath();
          ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
          ctx.fill();
        } else ctx.fillRect(x, y, d, d);
      }
      ctx.globalAlpha = 1;
    };
    /** New pixels lit since the last frame. Pointer events only mark the field; the frame draws it once. */
    let dirty = false;
    const tick = (now: number) => {
      const dt = Math.min(64, now - (last || now));
      last = now;
      let changed = dirty;
      dirty = false;
      for (const [i, t] of lit) {
        const next = t - dt;
        if (next <= 0) {
          lit.delete(i);
          changed = true;
        } else lit.set(i, next);
      }
      // Under reduced motion a lit pixel looks the same until it switches off, so only a change is drawn.
      if (changed || !reduced) draw();
      if (lit.size) raf = requestAnimationFrame(tick);
      else {
        raf = 0;
        last = 0;
      }
    };
    const light = (x: number, y: number) => {
      const c = Math.floor(x / cell);
      const r = Math.floor(y / cell);
      if (c < 0 || r < 0 || c >= cols || r >= rows) return;
      lit.set(r * cols + c, life);
    };
    const stroke = (to: { x: number; y: number }) => {
      // Fill the gap from the last event in half-cell steps, so a fast stroke is one line.
      const from = prev ?? to;
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const steps = Math.min(400, Math.ceil(dist / (cell / 2)));
      for (let j = 1; j <= steps; j++) light(from.x + ((to.x - from.x) * j) / steps, from.y + ((to.y - from.y) * j) / steps);
      light(to.x, to.y);
      prev = to;
      dirty = true;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      // Screen px to the field's own CSS px (a zoomed docs preview draws it smaller than its layout).
      const z = el.offsetWidth ? r.width / el.offsetWidth : 1;
      return { x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z };
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" && e.buttons === 0) return;
      stroke(local(e));
    };
    const down = (e: PointerEvent) => {
      prev = null;
      stroke(local(e));
    };
    const leave = () => {
      prev = null;
    };
    const fit = () => {
      const m = fitCanvas(cv, el, Math.min(window.devicePixelRatio || 1, 2));
      if (m.w === w && m.h === h && m.dpr === dpr) return;
      w = m.w;
      h = m.h;
      dpr = m.dpr;
      cols = Math.ceil(w / cell);
      rows = Math.ceil(h / cell);
      lit.clear();
      draw();
    };
    const recolor = () => {
      const [r, g, b] = resolveRgba(el, css);
      ink = `rgb(${r} ${g} ${b})`;
      draw();
    };
    recolor();
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const offPaper = onPaper(fit, () => cv);
    window.addEventListener("resize", fit);
    const unwatch = watchTheme(recolor);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerdown", down, { passive: true });
    el.addEventListener("pointerleave", leave, { passive: true });
    el.addEventListener("pointercancel", leave, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      offPaper();
      window.removeEventListener("resize", fit);
      unwatch();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
    };
  }, [on, reduced, cell, life, shape, k, css]);

  const line = withAlpha(css, 0.09 * k);
  return (
    <BackgroundFrame
      ref={root}
      name="pixel-trail"
      live={live}
      mask={mask}
      focus={focus}
      className={className}
      style={style}
      layer={
        <>
          {grid && (
            <div
              className="absolute inset-0"
              style={{ backgroundImage: `linear-gradient(to right, ${line} 1px, transparent 1px), linear-gradient(to bottom, ${line} 1px, transparent 1px)`, backgroundSize: `${cell}px ${cell}px` }}
            />
          )}
          <canvas ref={canvas} className="absolute inset-0" />
        </>
      }
    >
      {children}
    </BackgroundFrame>
  );
}

export default PixelTrail;

"use client";
/** @registry name="led-matrix" type="ui" title="LED Matrix" description="A dot-matrix display on a crisp canvas: still patterns, frame animations, scrolling text and a level meter, with phosphor fade, a soft glow, and a still frame offscreen and under reduced motion." */
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/matrix.tsx @1909af6. */

import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { fitFrame, vuFrame, type Frame } from "./led-matrix-frames";

export * from "./led-matrix-frames";

export interface LedMatrixProps extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  rows: number;
  cols: number;
  /** One still frame. Smaller frames are centred, bigger ones cropped. */
  pattern?: Frame;
  /** An animation, one frame per step. Ignored while `pattern` or `levels` is set. */
  frames?: Frame[];
  /** Frames per second. Default 12. */
  fps?: number;
  /** Start again after the last frame. Default true; false stops on the last frame. */
  loop?: boolean;
  /** Hold the animation on its current frame. It also holds offscreen and in a hidden tab. */
  paused?: boolean;
  /** Level meter: one column per level (0..1), lit from the bottom. Takes over from `pattern` and `frames`. */
  levels?: readonly number[];
  /** The frame shown under reduced motion (a complete, still picture). Default 0. */
  stillFrame?: number;
  /** Cell size in px. Default 8. */
  size?: number;
  /** Space between cells in px. Default 2. */
  gap?: number;
  shape?: "circle" | "square";
  /** Colour of a lit cell. Default the text colour: set it with a `text-*` class. */
  color?: string;
  /** How visible an unlit cell is, 0..1. Default 0.12. */
  offOpacity?: number;
  /** Multiplies every cell, 0..1. Default 1. */
  brightness?: number;
  /** A soft halo round lit cells. "auto" (default) glows only a light ink (on a dark panel), where a halo reads as light; a dark ink on a light page stays sharp. */
  glow?: boolean | "auto";
  /** How long a cell takes to fade out after it goes dark, in ms (it lights at once). 0 switches off instantly. Default 90. */
  persistence?: number;
  /** Called with the index of each frame shown. */
  onFrame?: (index: number) => void;
  /** What the display shows, for assistive tech (role="img"). Update it when the meaning changes (a new number, a new word). */
  label: string;
}

/**
 * A grid of LEDs. Give it one `pattern`, an animation in `frames`, or `levels` for a meter. Lit cells come on at once and
 * fade out over `persistence` ms, like a phosphor. One rAF loop runs only while something moves on screen; offscreen, in a
 * hidden tab or when paused it holds the frame, and under reduced motion it shows `stillFrame` without fading.
 */
export function LedMatrix({
  rows,
  cols,
  pattern,
  frames,
  fps = 12,
  loop = true,
  paused,
  levels,
  stillFrame = 0,
  size = 8,
  gap = 2,
  shape = "circle",
  color = "currentColor",
  offOpacity = 0.12,
  brightness = 1,
  glow = "auto",
  persistence = 90,
  onFrame,
  label,
  className,
  style,
  ...rest
}: LedMatrixProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { live, reduced } = useLive(root, paused);
  const R = Math.max(1, Math.floor(rows));
  const C = Math.max(1, Math.floor(cols));
  const step = size + gap;
  const width = C * step - gap;
  const height = R * step - gap;
  const pad = glow ? Math.ceil(size * 0.75) : 0;

  // What the cells should show now. The animation index lives in a ref so the loop can advance it without renders.
  const index = useRef(0);
  const shown = useRef<Float32Array>(new Float32Array(R * C));
  const onFrameRef = useRef(onFrame);
  useEffect(() => {
    onFrameRef.current = onFrame;
  });
  const animating = !levels && !pattern && !!frames && frames.length > 1;

  const lastFrames = useRef(frames);
  // Theme switches (a class on <html>, the OS scheme) bump this so the colour is read again and a still display repaints.
  const [theme, setTheme] = useState(0);
  useEffect(() => {
    const bump = () => setTheme((t) => t + 1);
    const mo = typeof MutationObserver === "function" ? new MutationObserver(bump) : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const scheme = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
    scheme?.addEventListener("change", bump);
    return () => {
      mo?.disconnect();
      scheme?.removeEventListener("change", bump);
    };
  }, []);

  useLayoutEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    if (shown.current.length !== R * C) shown.current = new Float32Array(R * C);
    if (lastFrames.current !== frames) {
      lastFrames.current = frames;
      index.current = 0;
    }

    let fill = "rgba(128,128,128,1)";
    let halo = glow === true;
    // Read the colour in the element's context, then through a 1px canvas so oklch, color-mix and friends come back as rgb.
    const readColour = () => {
      const probe = document.createElement("span");
      probe.style.color = color;
      probe.style.display = "none";
      el.appendChild(probe);
      const css = getComputedStyle(probe).color;
      probe.remove();
      const px = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!px || !css) return;
      px.fillStyle = css;
      px.fillRect(0, 0, 1, 1);
      const [r = 128, g = 128, b = 128] = px.getImageData(0, 0, 1, 1).data;
      fill = `rgb(${r},${g},${b})`;
      if (glow === "auto") halo = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5;
    };
    readColour();

    const targetOf = (i: number): Frame => {
      if (levels) return vuFrame(levels, R, C);
      if (pattern) return fitFrame(pattern, R, C);
      const list = frames ?? [];
      const f = list[Math.min(list.length - 1, Math.max(0, i))];
      return f ? fitFrame(f, R, C) : fitFrame([], R, C);
    };

    let dpr = 1;
    const size2d = () => {
      dpr = Math.min(3, window.devicePixelRatio || 1);
      const W = Math.round((width + pad * 2) * dpr);
      const H = Math.round((height + pad * 2) * dpr);
      if (cv.width !== W) cv.width = W;
      if (cv.height !== H) cv.height = H;
    };

    const draw = (target: Frame, dt: number) => {
      size2d();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width + pad * 2, height + pad * 2);
      ctx.fillStyle = fill;
      const decay = persistence > 0 && dt > 0 ? Math.exp(-dt / persistence) : 0;
      const cell = Math.round(size * dpr) / dpr;
      let moving = false;
      for (let r = 0; r < R; r++) {
        for (let c = 0; c < C; c++) {
          const k = r * C + c;
          const want = Math.max(0, Math.min(1, (target[r]?.[c] ?? 0) * brightness));
          const prev = shown.current[k] ?? 0;
          const v = dt > 0 && want < prev ? Math.max(want, prev * decay) : want;
          if (v - want > 0.004) moving = true;
          shown.current[k] = v;
          const x = Math.round((pad + c * step) * dpr) / dpr;
          const y = Math.round((pad + r * step) * dpr) / dpr;
          ctx.globalAlpha = Math.max(offOpacity, v);
          ctx.shadowBlur = halo && v > 0.35 ? size * 0.8 * dpr * v : 0;
          ctx.shadowColor = fill;
          ctx.beginPath();
          if (shape === "circle") ctx.arc(x + cell / 2, y + cell / 2, cell * 0.45, 0, Math.PI * 2);
          else ctx.rect(x, y, cell, cell);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      return moving;
    };

    if (reduced) {
      index.current = animating ? Math.min((frames?.length ?? 1) - 1, Math.max(0, stillFrame)) : 0;
      draw(targetOf(index.current), 0);
      return;
    }
    let target = targetOf(index.current);
    if (!live || (!animating && persistence <= 0)) {
      draw(target, 0);
      return;
    }
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const frameMs = 1000 / Math.max(0.5, fps);
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      if (animating && frames) {
        acc += dt;
        while (acc >= frameMs) {
          acc -= frameMs;
          const next = index.current + 1;
          if (next >= frames.length) {
            if (!loop) {
              acc = 0;
              break;
            }
            index.current = 0;
          } else index.current = next;
          onFrameRef.current?.(index.current);
          target = targetOf(index.current);
        }
      }
      const moving = draw(target, dt);
      // A still pattern, or an animation that has played to its last frame without loop, stops once its cells have faded.
      const playing = animating && (loop || index.current < (frames?.length ?? 0) - 1);
      if (playing || moving) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [R, C, pattern, frames, levels, fps, loop, live, reduced, stillFrame, size, gap, step, width, height, pad, shape, color, offOpacity, brightness, glow, persistence, animating, theme]);

  return (
    <div
      ref={root}
      role="img"
      aria-label={label}
      className={cn("relative inline-block shrink-0 align-middle text-foreground", className)}
      style={{ width, height, ...style }}
      {...rest}
    >
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute block" style={{ left: -pad, top: -pad, width: width + pad * 2, height: height + pad * 2 }} />
    </div>
  );
}

export default LedMatrix;

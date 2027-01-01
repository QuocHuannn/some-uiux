"use client";
/** @registry name="dither-gradient" type="block" title="Dither Gradient" description="A flowing multi-colour gradient drawn as crisp ordered-dither cells (Bayer 2, 4 or 8, or halftone): soft fluid noise with a directional sweep, swirled by the pointer. WebGL2 with WebGL1 and Canvas 2D fallbacks, theme-token colours, a still frame under reduced motion." */
// Adapted from knowns-dev/knowns-ui (MIT, © 2026 Knowns Lab) registry/knowns/ui/knowns/blocks/backgrounds/dither-gradient.tsx @780e4e8 (v0.16.0):
// the shell, colours and motion gate are the kit's (BackgroundFrame, useLive, theme tokens re-read on theme change).

import { useEffect, useMemo, useRef } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { onPaper } from "@/lib/some-uiux/utils";
import { BackgroundFrame } from "./background-frame";
import { resolveRgba, watchTheme } from "./bg-canvas";
import { tokenColor, type BackgroundProps } from "./bg-utils";
import { createDitherGradientWebGLRenderer, type DitherGradientWebGLRenderer } from "./dither-gradient-shader";
import {
  clampAngle,
  clampFollow,
  clampPixelSize,
  clampRadius,
  clampScale,
  clampSeed,
  clampSpeed,
  clampSweep,
  clampWarp,
  DEFAULT_DITHER_GRADIENT_COLORS,
  patternIndex,
  renderDitherGradient2D,
  type DitherGradientPattern,
  type NormalizedDitherGradientConfig,
  type Rgb01,
} from "./dither-gradient-utils";

export type { DitherGradientPattern } from "./dither-gradient-utils";
export { DEFAULT_DITHER_GRADIENT_COLORS } from "./dither-gradient-utils";

export interface DitherGradientProps extends Pick<BackgroundProps, "speed" | "mask" | "focus" | "paused" | "className" | "style" | "children"> {
  /**
   * The ramp, low to high: 2 to 8 theme tokens ("background", "primary", "chart-2"…), CSS variables ("--brand") or CSS
   * colours. Re-read when the theme changes, so a ramp of tokens follows light and dark. Default: night blue to cream.
   */
  colors?: readonly string[];
  /** Size of one dither cell in CSS px, 1 to 12. Default 3. */
  pixelSize?: number;
  /** How large the flowing shapes are, 0.25 (broad) to 3 (busy). Default 1. */
  scale?: number;
  /** How much the noise folds into itself, 0 to 2.5. Default 1. */
  warp?: number;
  /** Where the high end of the ramp gathers, in degrees: 90 at the top, 270 at the bottom, 0 on the left, 180 on the right. Default 90. */
  angle?: number;
  /** How strongly the ramp follows that direction, 0 (pure noise) to 1.5. Default 0.6. */
  sweep?: number;
  /** A different arrangement of the same field, 0 to 99. Default 0. */
  seed?: number;
  /** The threshold pattern: Bayer 8 (finest), 4, 2 (chunkiest) or a halftone dot screen. Default "bayer8". */
  pattern?: DitherGradientPattern;
  /** A mouse or pen pushes and swirls the field around it. Off under reduced motion. Default true. */
  interactive?: boolean;
  /** Reach of the swirl in CSS px, 60 to 400. Default 180. */
  radius?: number;
  /** Strength of the swirl, 0 to 1.5. Default 0.6. */
  follow?: number;
}

/** The 2D fallback samples every cell on the CPU: draw it at most this often. */
const FALLBACK_FRAME_MS = 66;

/**
 * DitherGradient: a fluid gradient quantised to a few colours through an ordered dither, on crisp cells aligned to
 * device pixels. One canvas, drawn by WebGL2 (WebGL1, then Canvas 2D, as fallbacks). It moves only while on screen,
 * in a visible tab, not paused and without reduced motion; otherwise it holds one composed frame.
 */
export function DitherGradient({
  colors,
  pixelSize = 3,
  scale = 1,
  warp = 1,
  angle = 90,
  sweep = 0.6,
  speed = 1,
  seed = 0,
  pattern = "bayer8",
  interactive = true,
  radius = 180,
  follow = 0.6,
  mask = "none",
  focus = "none",
  paused = false,
  children,
  className,
  style,
}: DitherGradientProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(rootRef, paused);
  const spd = clampSpeed(speed);
  const ramp = (colors && colors.length >= 2 ? colors : DEFAULT_DITHER_GRADIENT_COLORS).slice(0, 8);
  const rampKey = ramp.join("|");

  const shape = useMemo(
    () => ({
      pixelSize: clampPixelSize(pixelSize),
      scale: clampScale(scale),
      warp: clampWarp(warp),
      angle: clampAngle(angle),
      sweep: clampSweep(sweep),
      seed: clampSeed(seed),
      pattern,
      patternIndex: patternIndex(pattern),
      radius: clampRadius(radius),
      follow: clampFollow(follow),
    }),
    [pixelSize, scale, warp, angle, sweep, seed, pattern, radius, follow],
  );

  // Everything the frame loop reads, kept in refs so a prop change never tears the renderer down.
  const configRef = useRef<NormalizedDitherGradientConfig>({ ...shape, colors: [] });
  const stateRef = useRef({ moving: false, interactive, speed: spd });
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    configRef.current = { ...configRef.current, ...shape };
    wakeRef.current();
  }, [shape]);

  useEffect(() => {
    stateRef.current = { moving: live && !reduced, interactive: interactive && !reduced, speed: spd };
    wakeRef.current();
  }, [live, reduced, interactive, spd]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const list = rampKey.split("|");
    const recolor = () => {
      configRef.current = {
        ...configRef.current,
        colors: list.map((c) => resolveRgba(root, tokenColor(c)).slice(0, 3).map((v) => v / 255) as Rgb01),
      };
      wakeRef.current();
    };
    recolor();
    return watchTheme(recolor);
  }, [rampKey]);

  useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root || !layer) return;
    // A canvas per mount: the old one's context is handed back on unmount, and a lost context cannot be reused
    // (a Strict Mode remount would otherwise draw nothing).
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 block size-full";
    layer.appendChild(canvas);

    let disposed = false;
    let raf = 0;
    let widthCss = 1;
    let heightCss = 1;
    let dpr = 1;
    // A composed starting moment, so the still frame (paused, reduced motion) already reads as a flow.
    let time = 2.4;
    let last = 0;
    let lastFallback = 0;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, strength: 0, target: 0 };

    let gl: DitherGradientWebGLRenderer | null = createDitherGradientWebGLRenderer(canvas);
    let ctx2d: CanvasRenderingContext2D | null = null;
    let cells: HTMLCanvasElement | null = null;
    let cellsCtx: CanvasRenderingContext2D | null = null;
    if (!gl) {
      ctx2d = canvas.getContext("2d");
      cells = document.createElement("canvas");
      cellsCtx = cells.getContext("2d");
    }

    const fit = () => {
      widthCss = Math.max(1, root.clientWidth);
      heightCss = Math.max(1, root.clientHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(widthCss * dpr));
      const h = Math.max(1, Math.round(heightCss * dpr));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    };

    const draw = () => {
      const cfg = configRef.current;
      if (disposed || cfg.colors.length < 2) return;
      const push = stateRef.current.interactive ? pointer.strength : 0;
      if (gl) gl.render(widthCss, heightCss, dpr, time, pointer.x, pointer.y, push, cfg);
      else if (ctx2d && cells && cellsCtx) renderDitherGradient2D(ctx2d, cells, cellsCtx, widthCss, heightCss, dpr, time, pointer.x, pointer.y, push, cfg);
    };

    const settling = () =>
      stateRef.current.interactive &&
      (Math.abs(pointer.target - pointer.strength) > 0.002 || (pointer.strength > 0.002 && (Math.abs(pointer.tx - pointer.x) > 0.0005 || Math.abs(pointer.ty - pointer.y) > 0.0005)));
    const shouldRun = () => stateRef.current.moving && (stateRef.current.speed > 0 || settling());

    const tick = (now: number) => {
      raf = 0;
      if (disposed) return;
      // Capped step: a tab that comes back after a minute does not jump the flow.
      const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 1 / 60;
      last = now;
      const { speed: s, interactive: canPush } = stateRef.current;
      time += dt * s;
      if (canPush) {
        const ease = 1 - Math.exp(-dt * 11);
        pointer.x += (pointer.tx - pointer.x) * ease;
        pointer.y += (pointer.ty - pointer.y) * ease;
        pointer.strength += (pointer.target - pointer.strength) * (1 - Math.exp(-dt * 7.5));
        if (pointer.target === 0 && pointer.strength < 0.002) pointer.strength = 0;
      } else {
        pointer.strength = pointer.target = 0;
      }
      if (gl || now - lastFallback >= FALLBACK_FRAME_MS) {
        lastFallback = now;
        draw();
      }
      if (shouldRun()) raf = requestAnimationFrame(tick);
      else last = 0;
    };

    const wake = () => {
      if (disposed) return;
      if (!stateRef.current.interactive) pointer.strength = pointer.target = 0;
      draw();
      if (shouldRun()) {
        if (!raf) {
          last = 0;
          raf = requestAnimationFrame(tick);
        }
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }
    };
    wakeRef.current = wake;

    const onPointerMove = (e: PointerEvent) => {
      if (!stateRef.current.interactive || !stateRef.current.moving || e.pointerType === "touch") return;
      const r = root.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      pointer.tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      pointer.ty = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      pointer.target = 1;
      wake();
    };
    const onPointerLeave = () => {
      pointer.target = 0;
      wake();
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const onRestored = () => {
      gl?.dispose();
      gl = createDitherGradientWebGLRenderer(canvas);
      fit();
      wake();
    };

    const refit = () => {
      fit();
      draw();
    };
    const ro = new ResizeObserver(refit);
    ro.observe(root);
    const offPaper = onPaper(refit, () => canvas);
    root.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerleave", onPointerLeave, { passive: true });
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    fit();
    wake();

    return () => {
      disposed = true;
      wakeRef.current = () => {};
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      offPaper();
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      gl?.dispose(true);
      gl = null;
      canvas.remove();
    };
  }, []);

  return (
    <BackgroundFrame
      ref={rootRef}
      name="dither-gradient"
      live={live && spd > 0}
      mask={mask}
      focus={focus}
      className={className}
      style={{ background: tokenColor(ramp[0]), ...style }}
      layer={<div ref={layerRef} className="absolute inset-0" />}
    >
      {children}
    </BackgroundFrame>
  );
}

"use client";
/** @registry name="film-gradient" type="block" title="Film Gradient" description="Slow sweeps of light on a dark or light ground under a fine, moving film grain: four shapes (halo, drape, veil, ribbon) on a seamless loop, coloured from your theme tokens. WebGL2 with a WebGL1 fallback, a 2D still without WebGL, a still frame under reduced motion." */
// Adapted from knowns-dev/knowns-ui (MIT, © 2026 Knowns Lab) registry/knowns/ui/knowns/grain-gradient/grain-gradient.tsx @780e4e8 (v0.16.0):
// the shell, theme-token ramps, tone and motion gate are the kit's (BackgroundFrame, useLive, colours re-read on theme change).

import { useEffect, useMemo, useRef } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { onPaper } from "@/lib/some-uiux/utils";
import { BackgroundFrame } from "./background-frame";
import { resolveRgba, watchTheme } from "./bg-canvas";
import { tokenColor, type BackgroundProps } from "./bg-utils";
import { createFilmGradientWebGLRenderer, type FilmFrame, type FilmGradientWebGLRenderer } from "./film-gradient-shader";
import {
  angleRadians,
  clampGrain,
  clampLoop,
  clampScale,
  clampSpeed,
  clampWarp,
  filmPreset,
  filmRamp,
  grainTile,
  loopPhase,
  luminance,
  renderFilmGradient2D,
  type FilmGradientPreset,
  type FilmGradientTone,
  type Rgb01,
} from "./film-gradient-utils";

export type { FilmGradientPreset, FilmGradientTone } from "./film-gradient-utils";
export { FILM_GRADIENT_PRESETS } from "./film-gradient-utils";

export interface FilmGradientProps extends Pick<BackgroundProps, "speed" | "mask" | "focus" | "paused" | "className" | "style" | "children"> {
  /** The shape of the light: a diagonal lens "halo", curtain "drape" folds, a falling "veil" or a horizon "ribbon". Default "halo". */
  preset?: FilmGradientPreset;
  /** "auto" follows the page theme (dark ground in dark mode, light in light mode); "dark" or "light" keeps one look. Default "auto". */
  tone?: FilmGradientTone;
  /**
   * Two theme tokens ("primary", "chart-2"…), CSS variables or CSS colours the light is mixed from: its body, then its
   * lit edge. The ground comes from the theme's background or foreground. Default: the preset's pair of chart tokens.
   */
  hues?: readonly [string, string];
  /** Four colours that replace the whole ramp, ground to brightest crest. Re-read on theme change. Overrides `hues` and `tone`. */
  colors?: readonly [string, string, string, string];
  /** Film grain strength, 0 to 1. Default 0.38. */
  grain?: number;
  /** Hold the grain still, like a print, instead of a fresh grain 24 times a second. Default false. */
  staticGrain?: boolean;
  /** Seconds for one full loop of the light (4 to 120); the motion repeats with no seam. Default 12. */
  loopDuration?: number;
  /** How far the light bends and breathes, 0 to 2.5. Default 1. */
  warp?: number;
  /** Size of the shapes, 0.4 (close) to 3 (far). Default 1. */
  scale?: number;
  /** Turns the whole field, in degrees. Default 0. */
  angle?: number;
  /** The light leans a little toward a mouse or pen. Off under reduced motion; touch ignores it. Default false. */
  interactive?: boolean;
}

/**
 * FilmGradient: one canvas drawn by a fragment shader. Each preset is a soft band of light whose shape is driven by a
 * point travelling round a circle, so `loopDuration` seconds later it is back exactly where it started; film grain and
 * a sub-step dither go on top. It moves only on screen, in a visible tab, not paused and without reduced motion.
 */
export function FilmGradient({
  preset = "halo",
  tone = "auto",
  hues,
  colors,
  grain = 0.38,
  staticGrain = false,
  loopDuration = 12,
  warp = 1,
  scale = 1,
  angle = 0,
  speed = 1,
  interactive = false,
  mask = "none",
  focus = "none",
  paused = false,
  children,
  className,
  style,
}: FilmGradientProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(rootRef, paused);
  const spd = clampSpeed(speed);
  const cfg = filmPreset(preset);
  const pair = hues && hues.length === 2 ? hues : cfg.hues;
  const ramp = colors && colors.length === 4 ? colors : null;
  const colorKey = ramp ? `ramp:${ramp.join("|")}` : `${tone}:${pair.join("|")}`;

  const shape = useMemo(
    () => ({ mode: cfg.mode, grain: clampGrain(grain), staticGrain, loop: clampLoop(loopDuration), warp: clampWarp(warp), scale: clampScale(scale), angle: angleRadians(angle) }),
    [cfg.mode, grain, staticGrain, loopDuration, warp, scale, angle],
  );

  // Everything the frame loop reads lives in refs, so a prop change never rebuilds the renderer.
  const shapeRef = useRef(shape);
  const paletteRef = useRef<{ colors: Rgb01[]; light: number }>({ colors: [], light: 0 });
  const stateRef = useRef({ moving: false, interactive, speed: spd });
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    shapeRef.current = shape;
    wakeRef.current();
  }, [shape]);

  useEffect(() => {
    stateRef.current = { moving: live && !reduced, interactive: interactive && !reduced, speed: spd };
    wakeRef.current();
  }, [live, reduced, interactive, spd]);

  useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root || !layer) return;
    const sep = colorKey.indexOf(":");
    const kind = colorKey.slice(0, sep);
    const list = colorKey.slice(sep + 1).split("|");
    const read = (c: string) => resolveRgba(root, tokenColor(c)).slice(0, 3).map((v) => v / 255) as Rgb01;
    const recolor = () => {
      let stops: Rgb01[];
      let light: number;
      if (kind === "ramp") {
        stops = list.map(read);
        light = luminance(stops[0]!) > 0.5 ? 1 : 0;
      } else {
        const bg = read("background");
        const fg = read("foreground");
        const darkTheme = luminance(bg) < luminance(fg);
        const look = kind === "auto" ? (darkTheme ? "dark" : "light") : (kind as "dark" | "light");
        stops = filmRamp(look, darkTheme ? bg : fg, darkTheme ? fg : bg, read(list[0]!), read(list[1]!));
        light = look === "light" ? 1 : 0;
      }
      paletteRef.current = { colors: stops, light };
      const g = stops[0]!;
      // The ground under the canvas, so a resize or a slow first frame never shows the page through.
      layer.style.background = `rgb(${Math.round(g[0] * 255)} ${Math.round(g[1] * 255)} ${Math.round(g[2] * 255)})`;
      wakeRef.current();
    };
    recolor();
    return watchTheme(recolor);
  }, [colorKey]);

  useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root || !layer) return;
    const makeCanvas = () => {
      const c = document.createElement("canvas");
      c.className = "absolute inset-0 block size-full";
      layer.appendChild(c);
      return c;
    };
    // A canvas per mount: the old one's context is handed back on unmount, and a lost context cannot be reused.
    let canvas = makeCanvas();
    let gl: FilmGradientWebGLRenderer | null = createFilmGradientWebGLRenderer(canvas);
    let ctx2d: CanvasRenderingContext2D | null = null;
    let tile: HTMLCanvasElement | null = null;
    const switchTo2D = () => {
      // A canvas that once held a WebGL context cannot give a 2D one: start a new one.
      canvas.remove();
      canvas = makeCanvas();
      ctx2d = canvas.getContext("2d");
      tile = grainTile();
    };
    if (!gl) switchTo2D();
    root.dataset.suFilmRenderer = gl ? `webgl${gl.version}` : "2d";

    let disposed = false;
    let lost = false;
    let raf = 0;
    let dpr = 1;
    // A composed moment of the loop, so the still frame (paused, reduced motion) already reads well.
    let time = 2.4;
    let last = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const frame: FilmFrame = { dpr: 1, phase: 0, grainStep: 0, grain: 0, warp: 1, scale: 1, angle: 0, mode: 0, pointerX: 0, pointerY: 0, colors: [], light: 0 };

    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(root.clientWidth * dpr));
      const h = Math.max(1, Math.round(root.clientHeight * dpr));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    };

    const draw = () => {
      const pal = paletteRef.current;
      if (disposed || pal.colors.length !== 4) return;
      // The ratio can change with the CSS size unchanged (the window moved to another screen), which fires no resize.
      if (Math.min(2, window.devicePixelRatio || 1) !== dpr) fit();
      const s = shapeRef.current;
      if (gl) {
        const wrapped = ((time % s.loop) + s.loop) % s.loop;
        frame.dpr = dpr;
        frame.phase = loopPhase(time, s.loop);
        frame.grainStep = s.staticGrain ? 0 : Math.floor(wrapped * 24);
        frame.grain = s.grain;
        frame.warp = s.warp;
        frame.scale = s.scale;
        frame.angle = s.angle;
        frame.mode = s.mode;
        frame.pointerX = pointer.x;
        frame.pointerY = pointer.y;
        frame.colors = pal.colors;
        frame.light = pal.light;
        gl.render(frame);
      } else if (ctx2d) {
        renderFilmGradient2D(ctx2d, canvas.width, canvas.height, pal.colors, s.mode, s.grain, tile);
      }
    };

    const settling = () => Math.abs(pointer.tx - pointer.x) > 0.001 || Math.abs(pointer.ty - pointer.y) > 0.001;
    const shouldRun = () => !!gl && !lost && stateRef.current.moving && (stateRef.current.speed > 0 || settling());

    const tick = (now: number) => {
      raf = 0;
      if (disposed) return;
      // Capped step: a tab that comes back after a minute does not jump the light.
      const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 1 / 60;
      last = now;
      time += dt * stateRef.current.speed;
      const ease = 1 - Math.exp(-dt * 8);
      pointer.x += (pointer.tx - pointer.x) * ease;
      pointer.y += (pointer.ty - pointer.y) * ease;
      draw();
      if (shouldRun()) raf = requestAnimationFrame(tick);
      else last = 0;
    };

    const wake = () => {
      if (disposed) return;
      if (!stateRef.current.interactive) pointer.x = pointer.y = pointer.tx = pointer.ty = 0;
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
      pointer.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      pointer.ty = Math.max(-1, Math.min(1, 1 - ((e.clientY - r.top) / r.height) * 2));
      wake();
    };
    const onPointerLeave = () => {
      if (!stateRef.current.interactive) return;
      pointer.tx = pointer.ty = 0;
      wake();
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };
    const onRestored = () => {
      // The old program and buffer died with the lost context; deleting them on the restored one only raises warnings.
      lost = false;
      gl = createFilmGradientWebGLRenderer(canvas);
      if (!gl) switchTo2D();
      root.dataset.suFilmRenderer = gl ? `webgl${gl.version}` : "2d";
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
    // A still frame is not redrawn on its own, so watch the resolution query for the current ratio (draw refits)
    // and re-arm it after each change.
    let dprQuery: MediaQueryList | null = null;
    const onDprChange = () => {
      draw();
      watchDpr();
    };
    const watchDpr = () => {
      dprQuery?.removeEventListener("change", onDprChange);
      dprQuery = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      dprQuery.addEventListener("change", onDprChange);
    };
    watchDpr();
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
      dprQuery?.removeEventListener("change", onDprChange);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      gl?.dispose(true);
      gl = null;
      canvas.remove();
      delete root.dataset.suFilmRenderer;
    };
  }, []);

  return (
    <BackgroundFrame
      ref={rootRef}
      name="film-gradient"
      live={live && spd > 0}
      mask={mask}
      focus={focus}
      className={className}
      style={{ background: ramp ? tokenColor(ramp[0]) : tone === "auto" ? tokenColor("background") : undefined, ...style }}
      layer={<div ref={layerRef} className="absolute inset-0" />}
    >
      {children}
    </BackgroundFrame>
  );
}

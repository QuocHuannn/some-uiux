"use client";
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/live-waveform.tsx @1909af6.
   Rewritten for some-uiux: any audio source (a MediaStream, an AnalyserNode, a level you push, or a simulation), never
   opens the microphone itself, crisp on HiDPI, holds offscreen and in a hidden tab, still under reduced motion. */

import { useEffect, useRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { clamp01, fadeEnds, hash01, layoutBars, paintBars, prepareCanvas, resample, resolveColor, seededPeaks, speechLevel, useCanvasBox } from "@/components/ui/some-uiux/waveform/waveform";
import { readBands, readLevel, useAnalyser } from "./audio-input";

export { readBands, readLevel, useAnalyser, useMicrophone, type AnalyserOptions, type MicResult, type MicStatus, type Microphone, type MicrophoneOptions } from "./audio-input";

export interface LiveWaveformProps extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  /** Listening: the bars follow the source. */
  active?: boolean;
  /** Working on what it heard (transcribing, thinking): a soft wave that grows out of the last bars. Ignored while active. */
  processing?: boolean;
  /** A microphone or any audio MediaStream you opened. Read through its own AnalyserNode; its tracks stay yours. */
  stream?: MediaStream | null;
  /** An AnalyserNode you already have (a WebRTC call, an <audio> graph). Wins over `stream`. */
  analyser?: AnalyserNode | null;
  /** A level you push, 0..1 (your TTS output, a WebRTC stats reading). Used when there is no stream or analyser. */
  level?: number;
  /** Made-up speech while active and nothing else is given: demos, previews before the microphone is allowed. */
  simulate?: boolean;
  /** Seed of the simulation and of the reduced-motion still. Default 1. */
  seed?: number;
  /** "scrolling": a history that moves right to left. "static": bars in place, mirrored round the middle like a voice. Default "static". */
  mode?: "scrolling" | "static";
  /** Gain on the readings. Default 1. */
  sensitivity?: number;
  /** How often a reading is taken, in ms. Default 30. */
  updateEvery?: number;
  /** Height in px or any CSS length. Default 64. */
  height?: number | string;
  /** Bar width in px. Default 3. */
  barWidth?: number;
  /** Space between bars in px. Default 1. */
  barGap?: number;
  /** Corner radius in px. Default half the bar width. */
  barRadius?: number;
  /** Shortest bar in px: silence is a row of dots. Default 2. */
  minBarHeight?: number;
  /** Bar colour. Default the text colour (set it with a `text-*` class). */
  color?: string;
  /** Fade both ends: true for 24px or a width in px. Default true in scrolling mode, false in static. */
  fade?: boolean | number;
  /** Names it for assistive tech (role="img"). Without it the drawing is decorative and hidden. */
  label?: string;
}

/** The processing wave at time `t`: three slow sines, heavier in the middle. */
function processingWave(n: number, t: number): number[] {
  return Array.from({ length: n }, (_, i) => {
    const p = n > 1 ? (i - (n - 1) / 2) / ((n - 1) / 2) : 0;
    const v = (0.2 + Math.sin(t * 1.5 + p * 3) * 0.25 + Math.sin(t * 0.8 - p * 2) * 0.2 + Math.cos(t * 2 + p) * 0.15) * (1 - Math.abs(p) * 0.4);
    return Math.max(0.05, Math.min(1, v));
  });
}

/** Symmetric bars for a single level: a bell, tallest in the middle, each bar wobbling at its own pace. */
function shapeBars(n: number, level: number, t: number, seed: number): number[] {
  const loud = Math.pow(clamp01(level), 0.7);
  return Array.from({ length: n }, (_, i) => {
    const d = Math.abs(i - (n - 1) / 2);
    const p = n > 1 ? d / ((n - 1) / 2) : 0;
    const h = hash01(Math.round(d), seed);
    const bell = 0.28 + 0.72 * Math.pow(Math.cos((p * Math.PI) / 2), 1.3);
    const wob = 0.45 + 0.55 * Math.abs(Math.sin(t * (3.4 + h * 3.2) + h * 6.283));
    return clamp01(loud * bell * wob * 1.3);
  });
}

/**
 * Bars that follow a voice. Give it a source (`analyser`, `stream`, `level`) or `simulate`, and set `active` while listening
 * and `processing` while working. Stopping fades the bars down to a row of dots. One rAF loop runs only while something
 * moves on screen; under reduced motion the bars hold a still shape and only light up when there is sound.
 */
export function LiveWaveform({
  active = false,
  processing = false,
  stream,
  analyser,
  level,
  simulate = false,
  seed = 1,
  mode = "static",
  sensitivity = 1,
  updateEvery = 30,
  height = 64,
  barWidth = 3,
  barGap = 1,
  barRadius,
  minBarHeight = 2,
  color = "currentColor",
  fade,
  label,
  className,
  style,
  ...rest
}: LiveWaveformProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useCanvasBox(root);
  const inView = useInView(root);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const onScreen = inView && visible;
  const own = useAnalyser(analyser ? null : stream, { enabled: active });
  const node = analyser ?? own;

  // Latest values for the loop, without restarting it on every pushed level.
  const src = useRef({ node, level, simulate, sensitivity, seed });
  useEffect(() => {
    src.current = { node, level, simulate, sensitivity, seed };
  });
  const data = useRef({ history: [] as number[], bars: [] as number[], shown: [] as number[], t: 0, wasActive: false });

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv || !box || box.w < 1) return;
    const fill = resolveColor(el, color);
    const layout = layoutBars(box.w, barWidth, barGap);
    const N = layout.count;
    const d = data.current;
    const fadeW = fade === undefined ? (mode === "scrolling" ? 24 : 0) : fade === true ? 24 : fade === false ? 0 : fade;

    const levelNow = (t: number) => {
      const s = src.current;
      if (s.node) return readLevel(s.node, s.sensitivity);
      if (s.level !== undefined) return clamp01(s.level * s.sensitivity);
      return s.simulate ? speechLevel(t, s.seed) : 0;
    };
    const barsNow = (t: number) => {
      const s = src.current;
      return s.node ? readBands(s.node, N, { sensitivity: s.sensitivity, mirror: true }) : shapeBars(N, levelNow(t), t, s.seed);
    };
    const current = (): number[] => {
      if (mode === "static") return d.bars.length === N ? d.bars : resample(d.bars, N);
      const out = new Array<number>(N).fill(0);
      const h = d.history;
      for (let i = 0; i < Math.min(N, h.length); i++) out[N - 1 - i] = h[h.length - 1 - i] ?? 0;
      return out;
    };
    const draw = (levels: readonly number[], alpha = (v: number) => 0.45 + 0.55 * v) => {
      const ctx = prepareCanvas(cv, box);
      if (!ctx) return;
      ctx.fillStyle = fill;
      paintBars(ctx, { levels, layout, height: box.h, barWidth, radius: barRadius ?? barWidth / 2, minHeight: minBarHeight, align: "center", dpr: box.dpr, alpha });
      fadeEnds(ctx, box.w, box.h, fadeW);
    };

    if (active && !d.wasActive) {
      d.history = [];
      d.bars = [];
    }
    d.wasActive = active;

    if (reduced) {
      // A still, complete picture for each state; while listening it lights up when there is sound (no movement).
      const still = mode === "static" ? shapeBars(N, 0.62, 0.35, seed) : seededPeaks(N, seed).map((v) => v * 0.75);
      d.shown = [];
      if (!active) {
        draw(processing ? processingWave(N, 0.6) : new Array<number>(N).fill(0), processing ? () => 0.7 : undefined);
        return;
      }
      let loud = false;
      draw(still, () => 0.45);
      if (!onScreen) return;
      const id = window.setInterval(() => {
        const now = levelNow(performance.now() / 1000) > 0.12;
        if (now === loud) return;
        loud = now;
        draw(still, () => (loud ? 1 : 0.45));
      }, 250);
      return () => window.clearInterval(id);
    }

    const from = d.shown.length ? resample(d.shown, N) : new Array<number>(N).fill(0);
    let mix = 0;
    if (!onScreen) {
      draw(from);
      return;
    }
    if (!active && !processing && from.every((v) => v < 0.01)) {
      d.shown = [];
      draw(from);
      return;
    }

    let raf = 0;
    let last = performance.now();
    let acc = updateEvery;
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      d.t += dt / 1000;
      let levels: number[];
      let more = true;
      if (active) {
        acc += dt;
        if (acc >= updateEvery) {
          acc %= updateEvery;
          if (mode === "scrolling") {
            d.history.push(levelNow(d.t));
            if (d.history.length > N) d.history.splice(0, d.history.length - N);
          } else {
            const next = barsNow(d.t);
            d.bars = next.map((v, i) => (d.bars[i] ?? 0) + (v - (d.bars[i] ?? 0)) * 0.6);
          }
        }
        levels = current();
      } else if (processing) {
        mix = Math.min(1, mix + dt / 500);
        const wave = processingWave(N, d.t);
        levels = wave.map((w, i) => (from[i] ?? 0) * (1 - mix) + w * mix);
      } else {
        // Fade what was shown down to the resting dots, then stop.
        const k = Math.exp(-dt / 160);
        for (let i = 0; i < from.length; i++) from[i] = (from[i] ?? 0) * k;
        levels = from;
        if (from.every((v) => v < 0.01)) {
          d.history = [];
          d.bars = [];
          levels = new Array<number>(N).fill(0);
          more = false;
        }
      }
      d.shown = levels;
      draw(levels);
      raf = more ? requestAnimationFrame(tick) : 0;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [box, active, processing, mode, reduced, onScreen, color, barWidth, barGap, barRadius, minBarHeight, fade, updateEvery, seed, node]);

  return (
    <div
      ref={root}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-state={active ? "active" : processing ? "processing" : "idle"}
      className={cn("relative w-full text-foreground", className)}
      style={{ height: typeof height === "number" ? `${height}px` : height, ...style }}
      {...rest}
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 block size-full" />
    </div>
  );
}

export default LiveWaveform;

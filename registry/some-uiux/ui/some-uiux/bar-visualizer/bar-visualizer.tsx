"use client";
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/bar-visualizer.tsx @1909af6.
   Rewritten for some-uiux: drawn on a crisp canvas, any audio source (stream, analyser, bands, a level or a simulation),
   a spoken status, holds offscreen and in a hidden tab, still under reduced motion. */

import { useEffect, useRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { clamp01, hash01, prepareCanvas, resample, resolveColor, speechLevel, useCanvasBox } from "@/components/ui/some-uiux/waveform/waveform";
import { readBands, useAnalyser } from "@/components/ui/some-uiux/live-waveform/audio-input";

export type AgentState = "idle" | "connecting" | "initializing" | "listening" | "thinking" | "speaking";

/** The words the status line says for each state. */
export const AGENT_STATE_LABELS: Record<AgentState, string> = {
  idle: "Agent idle",
  connecting: "Connecting",
  initializing: "Starting up",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
};

export interface BarVisualizerProps extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  /** What the agent is doing. Connecting and starting up sweep in from both ends, listening blinks the middle bar, thinking runs a scanner, speaking lights every bar. Default "idle". */
  state?: AgentState;
  /** Number of bars. Default 15. */
  barCount?: number;
  /** Audio to follow while listening or speaking: a MediaStream you opened (its tracks stay yours)… */
  stream?: MediaStream | null;
  /** …an AnalyserNode you already have… */
  analyser?: AnalyserNode | null;
  /** …levels per bar you compute yourself (0..1, resampled to barCount)… */
  bands?: readonly number[];
  /** …or one level (0..1) shaped into bars. */
  level?: number;
  /** Made-up audio when none of the above is given: demos and previews. */
  simulate?: boolean;
  /** Fold the bands round the middle (lows in the centre). Default true. */
  mirror?: boolean;
  /** Shortest and tallest bar, as a percent of the height. Default 20 and 100. */
  minHeight?: number;
  maxHeight?: number;
  /** Bars grow from the bottom or from the middle. Default "center". */
  align?: "center" | "bottom";
  /** Colour of lit bars. Default the accent (`--su-accent`, else `--primary`). */
  color?: string;
  /** Colour of unlit bars. Default the muted text colour at low strength. */
  restColor?: string;
  /** Words for the status line, per state. */
  labels?: Partial<Record<AgentState, string>>;
}

const ANIMATED: AgentState[] = ["connecting", "initializing", "listening", "thinking"];

/** Which bars are lit at `ms` into a state. */
function litBars(state: AgentState, n: number, ms: number, still: boolean): Set<number> {
  const mid = Math.floor(n / 2);
  if (state === "speaking") return new Set(Array.from({ length: n }, (_, i) => i));
  if (state === "idle") return new Set();
  if (still) {
    if (state === "listening") return new Set([mid]);
    if (state === "thinking") return new Set([mid - 1, mid, mid + 1]);
    return new Set([0, n - 1]);
  }
  if (state === "listening") return Math.floor(ms / 500) % 2 === 0 ? new Set([mid]) : new Set();
  if (state === "thinking") {
    // A scanner: one bar runs to the end and back.
    const span = Math.max(1, n - 1);
    const k = Math.floor(ms / 80) % (span * 2);
    return new Set([k <= span ? k : span * 2 - k]);
  }
  const k = Math.floor(ms / Math.max(40, 2000 / n)) % Math.ceil(n / 2);
  return new Set([k, n - 1 - k]);
}

/**
 * Bars that show what a voice agent is doing: a status pattern per state, and the audio itself while it listens or speaks.
 * Drawn on a canvas sized to the device; one rAF loop only while something moves on screen. A status line (role="status")
 * says the state for screen readers. Under reduced motion each state is one still picture.
 */
export function BarVisualizer({
  state = "idle",
  barCount = 15,
  stream,
  analyser,
  bands,
  level,
  simulate = false,
  mirror = true,
  minHeight = 20,
  maxHeight = 100,
  align = "center",
  color = "var(--su-accent, var(--primary))",
  restColor = "color-mix(in srgb, var(--muted-foreground) 32%, transparent)",
  labels,
  className,
  ...rest
}: BarVisualizerProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useCanvasBox(root);
  const inView = useInView(root);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const onScreen = inView && visible;
  const hearing = state === "listening" || state === "speaking";
  const own = useAnalyser(analyser ? null : stream, { enabled: hearing, fftSize: 512, smoothing: 0.7 });
  const node = analyser ?? own;
  const n = Math.max(1, Math.floor(barCount));

  // Latest values for the loop, without restarting it on every pushed level.
  const src = useRef({ node, bands, level, simulate, mirror });
  useEffect(() => {
    src.current = { node, bands, level, simulate, mirror };
  });
  const heights = useRef<number[]>([]);
  const since = useRef({ state, at: 0 });

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv || !box || box.w < 1) return;
    const lit = resolveColor(el, color);
    const dim = resolveColor(el, restColor);
    const gap = Math.max(2, Math.min(6, Math.floor(box.w / n / 3)));
    const bw = Math.max(2, Math.min(12, Math.floor((box.w - gap * (n - 1)) / n)));
    const x0 = Math.floor((box.w - (n * bw + (n - 1) * gap)) / 2);
    const lo = clamp01(minHeight / 100) * box.h;
    const hi = Math.max(lo, clamp01(maxHeight / 100) * box.h);
    if (heights.current.length !== n) heights.current = new Array<number>(n).fill(0);
    if (since.current.state !== state) since.current = { state, at: performance.now() };

    const targets = (t: number): number[] => {
      const s = src.current;
      if (!hearing) return new Array<number>(n).fill(0);
      if (s.node) return readBands(s.node, n, { mirror: s.mirror });
      if (s.bands?.length) return resample(s.bands, n);
      if (s.level === undefined && !s.simulate) return new Array<number>(n).fill(0);
      const one = Math.pow(s.level !== undefined ? clamp01(s.level) : speechLevel(t, 3), 0.6);
      return Array.from({ length: n }, (_, i) => {
        const d = s.mirror ? Math.abs(i - (n - 1) / 2) : i;
        const h = hash01(Math.round(d), 5);
        const wob = 0.35 + 0.65 * Math.abs(Math.sin(t * (2.6 + h * 3.4) + h * 6.283));
        const bell = s.mirror ? 0.4 + 0.6 * Math.cos(((d / Math.max(1, (n - 1) / 2)) * Math.PI) / 2) : 1;
        return clamp01(one * wob * bell * 1.2);
      });
    };
    const draw = (litSet: Set<number>) => {
      const ctx = prepareCanvas(cv, box);
      if (!ctx) return;
      const snap = (v: number) => Math.round(v * box.dpr) / box.dpr;
      for (let i = 0; i < n; i++) {
        const h = snap(lo + (hi - lo) * clamp01(heights.current[i] ?? 0));
        const x = snap(x0 + i * (bw + gap));
        const y = align === "bottom" ? snap(box.h - h) : snap((box.h - h) / 2);
        ctx.fillStyle = litSet.has(i) ? lit : dim;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, bw, h, Math.min(bw / 2, h / 2));
        else ctx.rect(x, y, bw, h);
        ctx.fill();
      }
    };

    if (reduced) {
      // One still picture per state; the bars keep a voice-like shape while it listens or speaks.
      heights.current = hearing ? Array.from({ length: n }, (_, i) => 0.25 + 0.5 * (1 - Math.abs(i - (n - 1) / 2) / Math.max(1, (n - 1) / 2))) : new Array<number>(n).fill(0);
      draw(litBars(state, n, 0, true));
      return;
    }
    if (!onScreen) {
      draw(litBars(state, n, performance.now() - since.current.at, false));
      return;
    }
    let raf = 0;
    let last = performance.now();
    let t = last / 1000;
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      t += dt / 1000;
      const want = targets(t);
      const k = 1 - Math.exp(-dt / 90);
      let moving = false;
      for (let i = 0; i < n; i++) {
        const cur = heights.current[i] ?? 0;
        const next = cur + ((want[i] ?? 0) - cur) * k;
        if (Math.abs(next - (want[i] ?? 0)) > 0.002) moving = true;
        heights.current[i] = next;
      }
      draw(litBars(state, n, now - since.current.at, false));
      raf = hearing || moving || ANIMATED.includes(state) ? requestAnimationFrame(tick) : 0;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [box, state, n, hearing, reduced, onScreen, minHeight, maxHeight, align, color, restColor, node]);

  const word = labels?.[state] ?? AGENT_STATE_LABELS[state];
  return (
    <div ref={root} data-state={state} className={cn("relative h-32 w-full overflow-hidden rounded-xl bg-muted/60 dark:bg-muted/40", className)} {...rest}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 block size-full" />
      <span role="status" className="sr-only">
        {word}
      </span>
    </div>
  );
}

export default BarVisualizer;

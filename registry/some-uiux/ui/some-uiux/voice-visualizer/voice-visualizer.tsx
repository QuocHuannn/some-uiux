"use client";
/* Adapted from livekit/components-js (Apache-2.0, © LiveKit, Inc.) packages/shadcn/components/agents-ui/
   agent-audio-visualizer-radial.tsx, agent-audio-visualizer-grid.tsx, agent-audio-visualizer-wave.tsx and
   agent-audio-visualizer-aura.tsx @3d740ff.
   Modified by some-uiux: one component with four looks, drawn on a canvas sized to the device (the aura on WebGL with a
   2D fallback) instead of DOM nodes, motion/react and a shader-toy component; any audio source instead of a LiveKit
   track; theme colours; one loop that holds offscreen and in a hidden tab; a still picture per state under reduced motion. */

import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from "react";
import { atPaper, cn, onPaper } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { clamp01, hash01, prepareCanvas, resample, resolveColor, speechLevel, useCanvasBox } from "@/components/ui/some-uiux/waveform/waveform";
import { readBands, readLevel, useAnalyser } from "@/components/ui/some-uiux/live-waveform/audio-input";
import { AGENT_STATE_LABELS, type AgentState } from "@/components/ui/some-uiux/bar-visualizer/bar-visualizer";
import { auraTarget, gridCell, gridSpeaking, radialLit, waveTarget, type AuraParams, type VisualizerMotion, type WaveParams } from "./voice-patterns";
import { createAura, type AuraRenderer } from "./aura-gl";

export type { AgentState } from "@/components/ui/some-uiux/bar-visualizer/bar-visualizer";
export * from "./voice-patterns";

export type VoiceVisualizerVariant = "radial" | "grid" | "wave" | "aura";
export type VoiceVisualizerSize = "sm" | "md" | "lg" | number;

export interface VoiceVisualizerProps extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  /** "radial": a ring of bars. "grid": a dot matrix. "wave": a line across the width. "aura": a glowing swirl (WebGL, with a 2D fallback). Default "radial". */
  variant?: VoiceVisualizerVariant;
  /** What the agent is doing. Each look has a pattern per state; speaking follows the audio. Default "idle". */
  state?: AgentState;
  /** The agent's voice while speaking: a MediaStream you opened (its tracks stay yours)… */
  stream?: MediaStream | null;
  /** …an AnalyserNode you already have… */
  analyser?: AnalyserNode | null;
  /** …levels per band you compute yourself (0..1)… */
  bands?: readonly number[];
  /** …or one level (0..1). */
  level?: number;
  /** Made-up speech when none of the above is given: demos and previews. */
  simulate?: boolean;
  /** 64, 128 or 224px (or a number of px): the square for radial, grid and aura, the height of the wave (which fills its width). Default "md". */
  size?: VoiceVisualizerSize;
  /** "auto" follows reduced motion (a still picture per state); "calm" steps slowly and moves a third as much with the voice. Default "auto". */
  motion?: VisualizerMotion | "auto";
  /** Colour of the lit parts. Default the accent (`--su-accent`, else `--primary`). */
  color?: string;
  /** Bars in the radial look. Default 12 at sm, 24 otherwise; a multiple of 4 reads best. */
  barCount?: number;
  /** Rows and columns of the grid. Default 5 × 5. */
  rows?: number;
  columns?: number;
  /** Hue drift across the aura's layers, 0..1. Default 0.15. */
  colorShift?: number;
  /** Words for the status line, per state. */
  labels?: Partial<Record<AgentState, string>>;
  /** Say the state in a role="status" line. Turn it off when something else on the page already says it. Default true. */
  announce?: boolean;
}

const ACCENT = "var(--su-accent, var(--primary))";
const PX: Record<Exclude<VoiceVisualizerSize, number>, number> = { sm: 64, md: 128, lg: 224 };

/** Parses the rgba() string resolveColor gives into 0..1 channels. */
function rgbOf(css: string): [number, number, number, number] {
  const m = /rgba?\(([^)]+)\)/.exec(css);
  const [r = 128, g = 128, b = 128, a = 1] = (m?.[1] ?? "").split(",").map((x) => Number(x));
  return [r / 255, g / 255, b / 255, a];
}

/** Ease `cur` towards `want` with time constant `tau` ms over `dt` ms. */
const ease = (cur: number, want: number, dt: number, tau: number) => cur + (want - cur) * (1 - Math.exp(-dt / Math.max(1, tau)));

/**
 * A voice agent's state and voice in one of four looks. Connecting walks a light round the shape, listening blinks or
 * pulses, thinking scans or spins, speaking follows the audio. Drawn on a canvas at the device pixel ratio, in the theme's
 * colours; one loop runs only while it is on screen in a visible tab. A status line (role="status") says the state.
 */
export function VoiceVisualizer({
  variant = "radial",
  state = "idle",
  stream,
  analyser,
  bands,
  level,
  simulate = false,
  size = "md",
  motion: motionProp = "auto",
  color = ACCENT,
  barCount,
  rows = 5,
  columns = 5,
  colorShift = 0.15,
  labels,
  announce = true,
  className,
  style,
  ...rest
}: VoiceVisualizerProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useCanvasBox(root);
  const inView = useInView(root);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const motion: VisualizerMotion = motionProp === "auto" ? (reduced ? "still" : "full") : motionProp;
  const onScreen = inView && visible;
  const speaking = state === "speaking";
  const own = useAnalyser(analyser ? null : stream, { enabled: speaking, fftSize: 512, smoothing: 0.6 });
  const node = analyser ?? own;
  const px = typeof size === "number" ? size : PX[size];
  const n = Math.max(4, Math.floor(barCount ?? (px <= 64 ? 12 : 24)));
  const R = Math.max(1, Math.floor(rows));
  const C = Math.max(1, Math.floor(columns));
  // WebGL could not start: the aura draws its 2D fallback.
  const [noGl, setNoGl] = useState(false);
  const gl = variant === "aura" && !noGl;
  // The WebGL renderer lives as long as its canvas; a restored context bumps the tick so the frame is drawn again.
  const renderer = useRef<AuraRenderer | null>(null);
  const [glTick, setGlTick] = useState(0);

  // Latest values for the loop, without restarting it on every pushed level.
  const src = useRef({ node, bands, level, simulate });
  useEffect(() => {
    src.current = { node, bands, level, simulate };
  });
  const since = useRef({ state, at: 0 });
  // What the loop eases, kept across renders so a state change blends instead of jumping.
  const mem = useRef({ lit: [] as number[], len: [] as number[], cells: [] as number[], rot: 0, phase: 0, time: 0, wave: null as WaveParams | null, aura: null as AuraParams | null });

  useEffect(() => {
    const cv = canvas.current;
    if (!gl || !cv) return;
    const made = createAura(cv, () => setGlTick((t) => t + 1));
    if (!made) {
      // No WebGL here, or the shader does not compile: draw the 2D fallback from now on.
      setNoGl(true);
      return;
    }
    renderer.current = made;
    return () => {
      made.dispose();
      renderer.current = null;
    };
  }, [gl]);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv || !box || box.w < 1) return;
    if (since.current.state !== state) since.current = { state, at: performance.now() };
    const lit = resolveColor(el, color);
    const dim = resolveColor(el, `color-mix(in srgb, ${color} 16%, transparent)`);
    const [r, g, b] = rgbOf(lit);
    const clear = `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},0)`;
    const [br, bg, bb] = rgbOf(resolveColor(el, "var(--background)", "rgba(255,255,255,1)"));
    const light = 0.2126 * br + 0.7152 * bg + 0.0722 * bb > 0.5;
    const m = mem.current;
    const aura = gl ? renderer.current : null;

    /** The voice now: a level and `count` bands, 0..1, from whatever source there is. */
    const voice = (t: number, count: number): { level: number; bands: number[] } => {
      const s = src.current;
      if (!speaking) return { level: 0, bands: new Array<number>(count).fill(0) };
      if (s.node) return { level: readLevel(s.node, 1.2), bands: readBands(s.node, count) };
      if (s.bands?.length) {
        const out = resample(s.bands, count);
        return { level: out.reduce((a, v) => a + v, 0) / Math.max(1, out.length), bands: out };
      }
      if (s.level === undefined && !s.simulate) return { level: 0, bands: new Array<number>(count).fill(0) };
      const one = Math.pow(s.level !== undefined ? clamp01(s.level) : speechLevel(t, 3), 0.6);
      return {
        level: one,
        bands: Array.from({ length: count }, (_, i) => {
          const h = hash01(i, 5);
          return clamp01(one * (0.35 + 0.65 * Math.abs(Math.sin(t * (2.6 + h * 3.4) + h * 6.283))) * 1.15);
        }),
      };
    };

    const W = box.w;
    const H = box.h;
    const S = Math.min(W, H);
    const cx = W / 2;
    const cy = H / 2;

    const drawRadial = (ms: number, t: number, dt: number) => {
      const ctx = prepareCanvas(cv, box);
      if (!ctx) return;
      const { lit: on } = radialLit(state, n, ms, motion);
      const half = Math.ceil(n / 2);
      const v = voice(t, half);
      const r0 = S * 0.26;
      const thick = Math.max(2, Math.min(S * 0.05, ((2 * Math.PI * r0) / n) * 0.5));
      const maxLen = S / 2 - r0 - 2;
      if (m.lit.length !== n) m.lit = new Array<number>(n).fill(0);
      if (m.len.length !== n) m.len = new Array<number>(n).fill(0);
      if (state === "thinking" && motion !== "still") m.rot += (dt / 5000) * 2 * Math.PI * (motion === "calm" ? 1 / 3 : 1);
      const voiceShare = motion === "still" ? 0 : motion === "calm" ? 0.3 : 1;
      ctx.translate(cx, cy);
      ctx.rotate(state === "thinking" ? m.rot : 0);
      for (let i = 0; i < n; i++) {
        // Bands mirrored round the ring: lows at the top, highs at the bottom on both sides.
        const band = v.bands[Math.min(i, n - i) % half] ?? 0;
        const wantLen = speaking ? thick + (maxLen - thick) * clamp01(band * voiceShare + (motion === "still" ? 0.35 : 0)) : thick;
        m.len[i] = dt > 0 ? ease(m.len[i] ?? thick, wantLen, dt, 90) : wantLen;
        m.lit[i] = dt > 0 ? ease(m.lit[i] ?? 0, on.has(i) ? 1 : 0, dt, state === "speaking" ? 60 : 110) : on.has(i) ? 1 : 0;
        const len = Math.max(thick, m.len[i] ?? thick);
        ctx.save();
        ctx.rotate((i / n) * 2 * Math.PI);
        ctx.globalAlpha = 1;
        ctx.fillStyle = dim;
        pill(ctx, -thick / 2, -(r0 + len), thick, len);
        ctx.globalAlpha = clamp01(m.lit[i] ?? 0);
        ctx.fillStyle = lit;
        pill(ctx, -thick / 2, -(r0 + len), thick, len);
        ctx.restore();
      }
    };

    const drawGrid = (ms: number, t: number, dt: number) => {
      const ctx = prepareCanvas(cv, box);
      if (!ctx) return;
      const cell = Math.min(W / C, H / R);
      const dot = Math.max(2, cell * 0.42);
      const x0 = cx - (cell * C) / 2 + cell / 2;
      const y0 = cy - (cell * R) / 2 + cell / 2;
      const one = gridCell(state, R, C, ms, motion);
      const v = voice(t, C);
      const shown = motion === "still" ? v.bands.map((_, x) => 0.25 + 0.5 * (1 - Math.abs(x - (C - 1) / 2) / Math.max(1, (C - 1) / 2))) : motion === "calm" ? v.bands.map((x) => 0.2 + (x - 0.2) * 0.3) : v.bands;
      if (m.cells.length !== R * C) m.cells = new Array<number>(R * C).fill(0);
      for (let y = 0; y < R; y++) {
        for (let x = 0; x < C; x++) {
          const k = y * C + x;
          const want = speaking ? (gridSpeaking(x, y, R, shown) ? 1 : 0) : one && one.x === x && one.y === y ? 1 : 0;
          const cur = m.cells[k] ?? 0;
          // Lights come on fast and fade slowly, so the pattern leaves a short trail.
          m.cells[k] = dt > 0 ? ease(cur, want, dt, want > cur ? 30 : speaking ? 90 : 260) : want;
          const px2 = Math.round((x0 + x * cell) * box.dpr) / box.dpr;
          const py2 = Math.round((y0 + y * cell) * box.dpr) / box.dpr;
          ctx.globalAlpha = 1;
          ctx.fillStyle = dim;
          ctx.beginPath();
          ctx.arc(px2, py2, dot / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = clamp01(m.cells[k] ?? 0);
          ctx.fillStyle = lit;
          ctx.beginPath();
          ctx.arc(px2, py2, dot / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const drawWave = (t: number, dt: number) => {
      const ctx = prepareCanvas(cv, box);
      if (!ctx) return;
      const want = waveTarget(state, t, voice(t, 1).level, motion);
      const p = m.wave && dt > 0 ? { speed: want.speed, amplitude: ease(m.wave.amplitude, want.amplitude, dt, 160), frequency: ease(m.wave.frequency, want.frequency, dt, 160), opacity: ease(m.wave.opacity, want.opacity, dt, 120) } : want;
      m.wave = p;
      if (motion !== "still") m.phase += (dt / 1000) * p.speed;
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, clear);
      grad.addColorStop(0.2, lit);
      grad.addColorStop(0.8, lit);
      grad.addColorStop(1, clear);
      ctx.strokeStyle = grad;
      ctx.globalAlpha = clamp01(p.opacity);
      ctx.lineWidth = px <= 64 ? 2 : 2.5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      const stepPx = Math.max(1, 1 / box.dpr);
      for (let x = 0; x <= W; x += stepPx) {
        const d = Math.abs(x - cx) / (W / 2);
        const bell = Math.pow(Math.cos((d * Math.PI) / 4), 16);
        const y = cy + Math.sin(((x - cx) / H) * p.frequency + m.phase) * p.amplitude * H * bell;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    const auraParams = (t: number, dt: number) => {
      const want = auraTarget(state, t, voice(t, 1).level, motion);
      const p = m.aura && dt > 0
        ? { speed: ease(m.aura.speed, want.speed, dt, 300), scale: ease(m.aura.scale, want.scale, dt, speaking ? 70 : 260), amplitude: ease(m.aura.amplitude, want.amplitude, dt, 300), frequency: ease(m.aura.frequency, want.frequency, dt, 300), brightness: ease(m.aura.brightness, want.brightness, dt, 90) }
        : want;
      m.aura = p;
      if (motion !== "still") m.time += dt / 1000;
      return p;
    };

    const drawAura = (t: number, dt: number) => {
      const p = auraParams(t, dt);
      const dpr = Math.min(2, box.dpr);
      const bw = Math.max(1, Math.round(W * dpr));
      const bh = Math.max(1, Math.round(H * dpr));
      if (cv.width !== bw) cv.width = bw;
      if (cv.height !== bh) cv.height = bh;
      // A still picture is drawn a little way into the swirl, where it has its shape.
      aura?.draw({ ...p, time: motion === "still" ? 6 : m.time + 6, color: [r, g, b], colorShift, light });
    };

    /** Without WebGL: a soft ring that breathes with the same parameters. */
    const drawAuraFallback = (t: number, dt: number) => {
      const ctx = prepareCanvas(cv, box);
      if (!ctx) return;
      const p = auraParams(t, dt);
      const ring = (S / 2) * Math.min(0.9, p.scale * 1.9);
      const glow = ctx.createRadialGradient(cx, cy, ring * 0.55, cx, cy, Math.min(S / 2, ring * 1.6));
      glow.addColorStop(0, clear);
      glow.addColorStop(0.45, lit);
      glow.addColorStop(1, clear);
      ctx.globalAlpha = clamp01(0.35 + p.brightness * 0.25);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, S / 2, 0, Math.PI * 2);
      ctx.fill();
    };

    const draw = (now: number, dt: number) => {
      const ms = now - since.current.at;
      const t = now / 1000;
      if (variant === "radial") drawRadial(ms, t, dt);
      else if (variant === "grid") drawGrid(ms, t, dt);
      else if (variant === "wave") drawWave(t, dt);
      else if (gl) drawAura(t, dt);
      else drawAuraFallback(t, dt);
    };

    const offPaper = aura
      ? onPaper(
          () => (motion === "still" ? draw(since.current.at, 0) : draw(performance.now(), 0.01)),
          () => cv,
        )
      : undefined;
    if (motion === "still" || !onScreen) {
      draw(motion === "still" ? since.current.at : performance.now(), 0);
      return offPaper;
    }
    // No frame comes before the page is printed.
    if (atPaper()) draw(performance.now(), 0.01);
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      draw(now, dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      offPaper?.();
    };
  }, [box, state, variant, motion, onScreen, speaking, n, R, C, color, colorShift, gl, glTick, px, node]);

  const word = labels?.[state] ?? AGENT_STATE_LABELS[state];
  const sizeStyle: CSSProperties = variant === "wave" ? { height: px } : { width: px, height: px };
  return (
    <div
      ref={root}
      data-state={state}
      data-variant={variant}
      className={cn("relative shrink-0", variant === "wave" && "w-full", className)}
      style={{ ...sizeStyle, ...style }}
      {...rest}
    >
      {/* A new canvas when switching to or from WebGL: a canvas keeps the first kind of context it gave out. */}
      <canvas key={gl ? "gl" : "2d"} ref={canvas} aria-hidden="true" className="absolute inset-0 block size-full" />
      {announce && (
        <span role="status" className="sr-only">
          {word}
        </span>
      )}
    </div>
  );
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, Math.min(w / 2, h / 2));
  else ctx.rect(x, y, w, h);
  ctx.fill();
}

export default VoiceVisualizer;

/* Adapted from livekit/components-js (Apache-2.0, © LiveKit, Inc.) packages/shadcn/hooks/agents-ui/use-agent-audio-visualizer-radial.ts,
   use-agent-audio-visualizer-grid.ts, use-agent-audio-visualizer-wave.ts, use-agent-audio-visualizer-aura.ts and use-agent-motion.ts @3d740ff.
   Modified by some-uiux: the state patterns as pure functions of time (no React state per step), and the wave and aura
   parameters as plain targets the canvas eases towards. */

import type { AgentState } from "@/components/ui/some-uiux/bar-visualizer/bar-visualizer";

/** How much a visualizer may move. "full": everything. "calm": state patterns step three times slower and the voice moves a third as much. "still": one steady picture per state. */
export type VisualizerMotion = "full" | "calm" | "still";

/** Largest divisor of `n` that is at most `max`. */
function divisorUpTo(n: number, max: number) {
  for (let i = Math.min(n, max); i >= 1; i--) if (n % i === 0) return i;
  return 1;
}

/* ── Radial ── */

/** The lit bars of a radial visualizer `ms` into a state. `step` is the interval between frames. */
export function radialLit(state: AgentState, n: number, ms: number, motion: VisualizerMotion): { lit: Set<number>; step: number } {
  const all = () => new Set(Array.from({ length: n }, (_, i) => i));
  if (state === "speaking") return { lit: all(), step: Infinity };
  if (state === "idle") return { lit: new Set(), step: Infinity };
  // Listening and thinking light every k-th bar; connecting walks a pair of opposite bars round the ring.
  const group = n > 8 ? n / divisorUpTo(n, 4) : divisorUpTo(n, 2);
  const step = state === "initializing" ? 250 : state === "thinking" ? Infinity : 500;
  const k = motion === "still" || !Number.isFinite(step) ? 0 : Math.floor(ms / (step * (motion === "calm" ? 3 : 1)));
  if (state === "connecting" || state === "initializing") {
    const x = k % n;
    return { lit: new Set([x, (x + Math.floor(n / 2)) % n]), step };
  }
  const g = Math.max(1, Math.round(group));
  const offset = k % g;
  const lit = new Set<number>();
  for (let i = offset; i < n; i += g) lit.add(i);
  return { lit, step };
}

/* ── Grid ── */

export interface Cell {
  x: number;
  y: number;
}

/** The ring a connecting grid walks: the outline of a square around the centre, clockwise from its top-left. */
export function gridRing(rows: number, cols: number): Cell[] {
  const r = Math.floor(Math.max(rows, cols) / 2);
  const cy = Math.floor(rows / 2);
  const top = Math.max(0, cy - r);
  const bottom = Math.min(rows - 1, cy + r);
  const left = Math.max(0, Math.floor(cols / 2) - r);
  const right = Math.min(cols - 1, cols - 1 - left);
  const seq: Cell[] = [];
  for (let x = left; x <= right; x++) seq.push({ x, y: top });
  for (let y = top + 1; y <= bottom; y++) seq.push({ x: right, y });
  for (let x = right - 1; x >= left; x--) seq.push({ x, y: bottom });
  for (let y = bottom - 1; y > top; y--) seq.push({ x: left, y });
  return seq;
}

/** The one lit cell of a grid `ms` into a state (speaking lights columns instead; see `gridSpeaking`). Null: none lit. */
export function gridCell(state: AgentState, rows: number, cols: number, ms: number, motion: VisualizerMotion, interval = 100): Cell | null {
  const centre = { x: Math.floor(cols / 2), y: Math.floor(rows / 2) };
  const k = motion === "still" ? 0 : Math.floor(ms / (interval * (motion === "calm" ? 3 : 1)));
  if (state === "connecting" || state === "initializing") {
    const ring = gridRing(rows, cols);
    return ring[k % ring.length] ?? centre;
  }
  if (state === "thinking") {
    // A scanner along the middle row, out and back.
    const span = Math.max(1, cols - 1);
    const i = k % (span * 2);
    return { x: i <= span ? i : span * 2 - i, y: centre.y };
  }
  // Listening blinks the centre: one frame on, eight off.
  if (state === "listening") return k % 9 === 0 ? centre : null;
  return centre;
}

/** Whether a cell is lit while speaking: each column is a level meter growing out from the middle row. */
export function gridSpeaking(x: number, y: number, rows: number, bands: readonly number[]) {
  const mid = Math.floor(rows / 2);
  const chunk = 1 / (mid + 1);
  return (bands[x] ?? 0) >= Math.abs(mid - y) * chunk;
}

/* ── Wave and aura ── */

export interface WaveParams {
  /** Phase speed. */
  speed: number;
  /** Peak offset, as a share of the height. */
  amplitude: number;
  /** Cycles across the height of the box. */
  frequency: number;
  /** 0..1, pulsing in some states. */
  opacity: number;
}

/** Where the wave settles for a state, `t` seconds in, with `volume` (0..1) while speaking. */
export function waveTarget(state: AgentState, t: number, volume: number, motion: VisualizerMotion): WaveParams {
  const pulse = (period: number, lo: number, hi: number) => {
    if (motion === "still") return (lo + hi) / 2;
    const p = motion === "calm" ? period * 4 : period;
    const mid = (lo + hi) / 2;
    const half = ((hi - lo) / 2) * (motion === "calm" ? 0.3 : 1);
    return mid + half * Math.cos((t / p) * Math.PI);
  };
  const voice = motion === "still" ? 0 : motion === "calm" ? volume * 0.3 : volume;
  switch (state) {
    case "idle":
      return { speed: 5, amplitude: 0, frequency: 0, opacity: 1 };
    case "listening":
      return { speed: 5, amplitude: 0.04, frequency: 10, opacity: pulse(0.75, 0.3, 1) };
    case "thinking":
    case "connecting":
    case "initializing":
      return { speed: 20, amplitude: 0.0125, frequency: 40, opacity: pulse(0.4, 0.3, 1) };
    default:
      return { speed: 10, amplitude: 0.03 + 0.3 * voice, frequency: 12 + 24 * voice, opacity: 1 };
  }
}

export interface AuraParams {
  speed: number;
  /** Radius of the ring the aura swirls around, 0..1 of the half box. */
  scale: number;
  amplitude: number;
  frequency: number;
  brightness: number;
}

/** Where the aura settles for a state, `t` seconds in, with `volume` (0..1) while speaking. */
export function auraTarget(state: AgentState, t: number, volume: number, motion: VisualizerMotion): AuraParams {
  const pulse = (lo: number, hi: number) => {
    if (motion === "still") return (lo + hi) / 2;
    const p = motion === "calm" ? 1.4 : 0.35;
    const mid = (lo + hi) / 2;
    const half = ((hi - lo) / 2) * (motion === "calm" ? 0.3 : 1);
    return mid + half * Math.cos((t / p) * Math.PI);
  };
  const speed = (v: number) => (motion === "still" ? 0 : motion === "calm" ? v * 0.05 : v);
  switch (state) {
    case "idle":
      return { speed: speed(10), scale: 0.2, amplitude: 1.2, frequency: 0.4, brightness: 1 };
    case "listening":
      return { speed: speed(20), scale: 0.3, amplitude: 1, frequency: 0.7, brightness: pulse(1.5, 2) };
    case "thinking":
    case "connecting":
    case "initializing":
      return { speed: speed(30), scale: 0.3, amplitude: 0.5, frequency: 1, brightness: pulse(0.5, 2.5) };
    default: {
      const v = motion === "still" ? 0.5 : volume;
      const scale = motion === "calm" ? 0.3 + (0.2 + 0.2 * v - 0.3) * 0.3 : 0.2 + 0.2 * v;
      return { speed: speed(70), scale, amplitude: 0.75, frequency: 1.25, brightness: 1.5 };
    }
  }
}

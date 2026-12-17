/* Pure helpers for AgentLoader (no React), exported for tests. */

export type AgentPhase = "think" | "search" | "read" | "write" | "tool" | "wait" | "done" | "error";

export const AGENT_PHASES: AgentPhase[] = ["think", "search", "read", "write", "tool", "wait", "done", "error"];

/** The phases whose glyph loops while they last. "wait" pulses too, but slowly, and is not shimmered. done and error are one-shots. */
const LOOPING: ReadonlySet<AgentPhase> = new Set(["think", "search", "read", "write", "tool", "wait"]);

export const isLoopPhase = (phase: AgentPhase): boolean => LOOPING.has(phase);

/** A phase that is still working (the label shimmers, the timer runs). wait is not one: the agent is stopped until a person answers. */
export const isBusyPhase = (phase: AgentPhase): boolean => LOOPING.has(phase) && phase !== "wait";

/** A phase that ended the run. */
export const isEndPhase = (phase: AgentPhase): boolean => phase === "done" || phase === "error";

const LABELS: Record<AgentPhase, string> = {
  think: "Thinking",
  search: "Searching",
  read: "Reading",
  write: "Writing",
  tool: "Running a tool",
  wait: "Waiting for you",
  done: "Done",
  error: "Failed",
};

export const defaultLabel = (phase: AgentPhase): string => LABELS[phase];

/** Which one-shot to play when the phase changes from `prev` to `next`: never on first render, never when nothing changed. */
export function playFor(prev: AgentPhase, next: AgentPhase): "done" | "error" | undefined {
  if (prev === next) return undefined;
  return next === "done" ? "done" : next === "error" ? "error" : undefined;
}

/** "0s", "12s", then "1m 05s" from a minute on. Bad input reads as "0s". */
export function formatElapsed(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0s";
  const s = Math.floor(seconds);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

/** Seconds spent. An explicit `elapsed` wins, then `startedAt` to `endedAt` (or to `now`). Undefined when there is nothing to show. */
export function elapsedSeconds(o: { elapsed?: number; startedAt?: number | Date; endedAt?: number | Date; now: number }): number | undefined {
  if (o.elapsed !== undefined) return Math.max(0, o.elapsed);
  if (o.startedAt === undefined) return undefined;
  const ms = (t: number | Date) => (typeof t === "number" ? t : t.getTime());
  const end = o.endedAt === undefined ? o.now : ms(o.endedAt);
  return Math.max(0, (end - ms(o.startedAt)) / 1000);
}

/* The spark mark (mark="spark"): one four-point star with a small companion, posed per phase as plain numbers. */

export interface SparkPose {
  /** Length of the four tips (top, right, bottom, left) against the resting radius. */
  tips: [number, number, number, number];
  /** How far the concave sides bulge out, as a share of the radius. */
  waist: number;
  /** Turn of the big star in degrees; it has four-fold symmetry, so 0 and 90 look the same. */
  rot: number;
  scale: number;
  /** Size of the small companion star, 0 hides it. */
  small: number;
  /** Sideways shake in viewBox units. */
  shake: number;
}

const TAU = Math.PI * 2;
/** Ease in and out (cubic), for blends between spark poses. */
export const sparkEase = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const out3 = (u: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
/** One heartbeat bump of 160ms starting at x seconds. */
const bump = (x: number) => (x >= 0 && x < 0.16 ? Math.sin((x / 0.16) * Math.PI) : 0);

/**
 * The spark's pose in a phase, t seconds on the running clock and s seconds after the phase began. `still` is the
 * reduced-motion frame. think ripples a crest round the tips; search turns a quarter at a time; read stretches across
 * like an eye along a line; write beats twice a second; tool trades length between the two axes; wait breathes;
 * done gathers in and settles with the companion popping; error shrinks the tips, fattens the sides and shakes once.
 */
export function sparkPose(phase: AgentPhase, t: number, s: number, still = false): SparkPose {
  const p: SparkPose = { tips: [1, 1, 1, 1], waist: 0.2, rot: 0, scale: 1, small: 1, shake: 0 };
  if (still) {
    t = 0.3;
    s = 4;
  }
  switch (phase) {
    case "think":
      p.tips = [0, 1, 2, 3].map((i) => 1 + (still ? (i === 0 ? 0.14 : 0) : 0.15 * Math.sin(TAU * (t / 1.5 - i / 4)))) as SparkPose["tips"];
      p.small = still ? 0.8 : 0.72 + 0.28 * Math.sin(TAU * (t / 1.5) + Math.PI);
      return p;
    case "search": {
      const u = (t % 1.2) / 1.2;
      p.rot = still ? 0 : 90 * sparkEase(Math.min(1, u / 0.5));
      p.small = 0.9;
      return p;
    }
    case "read": {
      const k = still ? 0.5 : 0.5 + 0.5 * Math.sin(TAU * (t / 1.3));
      p.tips = [0.84 - 0.06 * k, 1.12 + 0.12 * k, 0.84 - 0.06 * k, 1.12 + 0.12 * k];
      p.small = 0.75;
      return p;
    }
    case "write": {
      const u = t % 1.05;
      p.scale = still ? 1.06 : 1 + 0.13 * bump(u) + 0.07 * bump(u - 0.22);
      p.small = still ? 1 : 0.85 + 0.15 * bump(u - 0.11);
      return p;
    }
    case "tool": {
      const k = still ? 1 : Math.sin(TAU * (t / 1.2));
      p.tips = [1 + 0.14 * k, 1 - 0.14 * k, 1 + 0.14 * k, 1 - 0.14 * k];
      p.rot = still ? 0 : 6 * Math.sin(TAU * (t / 2.4));
      p.small = 0.8;
      return p;
    }
    case "wait":
      p.scale = still ? 0.96 : 0.95 + 0.05 * Math.sin(TAU * (t / 2.4));
      p.small = 0;
      p.waist = 0.24;
      return p;
    case "done":
      p.scale = s < 0.15 ? 1 - 0.28 * out3(s / 0.15) : 0.72 + 0.28 * out3((s - 0.15) / 0.5);
      p.small = out3((s - 0.25) / 0.35);
      return p;
    case "error":
      p.tips = [0.76, 0.76, 0.76, 0.76];
      p.waist = 0.27;
      p.small = 0;
      p.shake = s > 1 ? 0 : 1.1 * Math.min(1, s / 0.05) * Math.exp(-s / 0.14) * Math.sin(TAU * (s / 0.1));
      return p;
  }
}

/** A blend of two poses, k from 0 (a) to 1 (b). */
export function mixSpark(a: SparkPose, b: SparkPose, k: number): SparkPose {
  const m = (x: number, y: number) => x + (y - x) * k;
  return {
    tips: [0, 1, 2, 3].map((i) => m(a.tips[i]!, b.tips[i]!)) as SparkPose["tips"],
    waist: m(a.waist, b.waist),
    rot: m(a.rot % 90, b.rot % 90),
    scale: m(a.scale, b.scale),
    small: m(a.small, b.small),
    shake: m(a.shake, b.shake),
  };
}

/** A concave four-point star round (cx, cy): tips at radius r times each tip length, sides pulled in to r times waist. */
export function sparkPath(cx: number, cy: number, r: number, tips: readonly number[], waist: number, rot: number): string {
  const a0 = (rot * Math.PI) / 180 - Math.PI / 2;
  const f = (v: number) => (Math.round(v * 100) / 100).toString();
  let d = "";
  for (let i = 0; i < 4; i++) {
    const a = a0 + (i * Math.PI) / 2;
    const tip = `${f(cx + r * tips[i]! * Math.cos(a))} ${f(cy + r * tips[i]! * Math.sin(a))}`;
    const c = a + Math.PI / 4;
    d += `${i === 0 ? "M" : ""}${tip} Q${f(cx + r * waist * Math.cos(c))} ${f(cy + r * waist * Math.sin(c))} `;
  }
  const a = a0;
  return `${d}${f(cx + r * tips[0]! * Math.cos(a))} ${f(cy + r * tips[0]! * Math.sin(a))}Z`;
}

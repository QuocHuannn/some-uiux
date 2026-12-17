/** @registry part-of="ai-mascot" */

/**
 * Poses of the two vector characters (sprout and owl) as plain numbers, one function of time per status. Every loop is a
 * sum of sines of the running clock, so nothing restarts; one-shot gestures (the done hop, the error shake) read the
 * time since the status began. The component blends from the pose on screen into these, so a change never cuts.
 */

export type MascotStatus = "idle" | "listening" | "thinking" | "writing" | "done" | "error";
export type MascotCharacter = "sprout" | "owl" | "pixel";

export const MASCOT_STATUSES: MascotStatus[] = ["idle", "listening", "thinking", "writing", "done", "error"];

/** The words appended to the accessible name: "Assistant, thinking". */
export const MASCOT_STATUS_WORD: Record<MascotStatus, string> = {
  idle: "ready",
  listening: "listening",
  thinking: "thinking",
  writing: "writing",
  done: "done",
  error: "stuck on an error",
};

export interface Pose {
  /** Body lift (up is positive) and sideways shake, in viewBox units. */
  lift: number;
  shake: number;
  /** Lean of the whole body in degrees, around its base. */
  lean: number;
  /** Body squash and stretch. */
  sx: number;
  sy: number;
  /** Eye size, lid (0 open, 1 shut), happy arcs (0..1), worried brows (0..1). */
  eye: number;
  lid: number;
  happy: number;
  worry: number;
  /** Mouth curve, -1 frown to 1 smile (sprout). */
  smile: number;
  /** Sprout: leaf angles up from level (deg), leaf spin as a horizontal scale (1 rest, -1 flipped), stem bend, flower. */
  leafL: number;
  leafR: number;
  spin: number;
  bend: number;
  bloom: number;
  /** Owl: ear tuft angle, wing angles, head turn (px), pupil size, right eye squint. */
  tuft: number;
  wingL: number;
  wingR: number;
  turn: number;
  pupil: number;
  squint: number;
  /** The written line under the character: start and end along it (0..1), and the extra mark (owl hoot). */
  lineA: number;
  lineB: number;
  mark: number;
}

export type PoseKey = keyof Pose;

const REST: Pose = {
  lift: 0, shake: 0, lean: 0, sx: 1, sy: 1, eye: 1, lid: 0, happy: 0, worry: 0, smile: 0.35,
  leafL: 14, leafR: 14, spin: 1, bend: 0, bloom: 0,
  tuft: 0, wingL: 0, wingR: 0, turn: 0, pupil: 1, squint: 0,
  lineA: 0, lineB: 0, mark: 0,
};

export const POSE_KEYS = Object.keys(REST) as PoseKey[];

export const restPose = (): Pose => ({ ...REST });

const TAU = Math.PI * 2;
const wave = (t: number, period: number, phase = 0) => Math.sin((t / period) * TAU + phase);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const easeOut = (u: number) => 1 - Math.pow(1 - clamp01(u), 3);

/** A voice-like level from a few incommensurate sines, 0..1. */
const voice = (t: number) => clamp01(0.5 + 0.28 * wave(t, 0.37) + 0.18 * wave(t, 0.23, 1.3) + 0.12 * wave(t, 0.61, 0.4));

/**
 * The written line: draws left to right over 1.7s, holds, then erases from the left while the next one waits, so the
 * cycle starts and ends with nothing on screen. Returns the visible span and the pen position.
 */
export function writing(t: number): { a: number; b: number; tip: number } {
  const u = (t % 2.6) / 2.6;
  if (u < 0.66) {
    const b = easeInOut(u / 0.66);
    return { a: 0, b, tip: b };
  }
  if (u < 0.78) return { a: 0, b: 1, tip: 1 };
  const a = easeInOut((u - 0.78) / 0.22);
  return { a, b: 1, tip: 1 - a };
}

/** One decaying shake, eased in over its first 60ms so it never kicks. */
const shakeAt = (s: number, amp: number) => (s < 0 || s > 1.1 ? 0 : amp * Math.min(1, s / 0.06) * Math.exp(-s / 0.22) * Math.sin((s / 0.11) * TAU));

/** A single hop at the start of done: up and back in 0.5s. */
const hop = (s: number) => (s < 0 || s > 0.5 ? 0 : Math.sin((s / 0.5) * Math.PI));

/**
 * The target pose for a status at clock t (seconds) and s seconds after the status began. `still` gives the resting
 * frame used with reduced motion and while paused.
 */
export function poseFor(character: Exclude<MascotCharacter, "pixel">, status: MascotStatus, t: number, s: number, still = false): Pose {
  if (still) {
    // Representative frames: the line half written, the flower open, the shake over.
    t = 0.65;
    s = 3;
  }
  const p = restPose();
  const breath = wave(t, 3.4);
  p.lift = still ? 0 : 1.1 * breath;
  p.sy = 1 + (still ? 0 : 0.014 * wave(t, 3.4, 1.1));
  p.sx = 2 - p.sy;
  if (character === "sprout") {
    p.leafL = 14 + (still ? 0 : 5 * wave(t, 2.9));
    p.leafR = 14 + (still ? 0 : 5 * wave(t, 2.9, 1.7));
    p.bend = still ? 0 : 1.6 * wave(t, 4.6);
    p.lean = still ? 0 : 1.2 * wave(t, 6.3);
  } else {
    p.lean = still ? 0 : 1.8 * wave(t, 4.2);
    p.wingL = still ? 0 : 3 * wave(t, 3.1);
    p.wingR = still ? 0 : 3 * wave(t, 3.1, 0.8);
    p.tuft = still ? 0 : 3 * wave(t, 2.3);
  }

  switch (status) {
    case "idle":
      return p;
    case "listening": {
      const v = still ? 0.6 : voice(t);
      p.eye = 1.16;
      p.pupil = 1.25;
      p.lean = 5;
      p.lift = 1.5 + (still ? 0 : 0.6 * breath);
      p.smile = 0.15;
      p.leafL = 30 + 12 * v;
      p.leafR = 30 + 12 * v;
      p.tuft = 20 + 6 * v;
      p.sy = 1 + 0.03 * v;
      p.sx = 1 - 0.015 * v;
      return p;
    }
    case "thinking": {
      p.lift = 3 + (still ? 0 : 1.4 * wave(t, 1.7));
      p.lean = -2.5;
      p.smile = 0;
      // Sprout: the leaves turn like a seed rotor, seen from the side as a horizontal scale.
      p.spin = still ? 0.55 : Math.cos((t / 1.05) * TAU);
      p.leafL = 4;
      p.leafR = 4;
      p.bend = 0;
      // Owl: the head turns slowly to one side and back, one eye narrowed.
      p.turn = still ? 3.5 : 4.5 * wave(t, 2.6);
      p.squint = 0.42;
      p.tuft = 8;
      return p;
    }
    case "writing": {
      const w = writing(t);
      p.lineA = w.a;
      p.lineB = w.b;
      p.lean = 4 + (still ? 0 : 0.8 * wave(t, 0.42));
      p.lift = still ? 0 : 0.5 * Math.abs(wave(t, 0.84));
      p.smile = 0.2;
      p.eye = 0.94;
      p.leafL = 12 + (still ? 0 : 6 * wave(t, 0.84));
      p.leafR = 12 + (still ? 0 : 6 * wave(t, 0.84, 2));
      p.wingR = -38 + (still ? 0 : 5 * wave(t, 0.21));
      return p;
    }
    case "done": {
      const grow = easeOut(s / 0.42);
      p.bloom = grow;
      p.happy = 1;
      p.smile = 1;
      p.lift = 7 * hop(s) + (still ? 0 : 0.8 * breath);
      p.leafL = 28;
      p.leafR = 28;
      // Two quick flaps that settle.
      const flap = s < 1.2 && !still ? 34 * Math.abs(Math.sin((s / 0.6) * TAU)) * (1 - s / 1.2) : 0;
      p.wingL = 10 + flap;
      p.wingR = 10 + flap;
      p.tuft = 10;
      p.mark = grow * (still ? 1 : 0.75 + 0.25 * wave(t, 1.4));
      return p;
    }
    case "error": {
      p.shake = shakeAt(s, 3.2);
      p.worry = 1;
      p.smile = -0.8;
      p.eye = 0.86;
      p.pupil = 0.7;
      p.lift = -0.6;
      p.sy = 0.965;
      p.sx = 1.02;
      p.lean = 0;
      p.leafL = -38;
      p.leafR = -34;
      p.bend = -2;
      p.tuft = -24;
      p.wingL = -6;
      p.wingR = -6;
      return p;
    }
  }
}

/** Gaze target (-1..1 each axis) a status asks for; idle and listening return null and use glances or the pointer. */
export function gazeFor(status: MascotStatus, t: number, still: boolean): { x: number; y: number } | null {
  switch (status) {
    case "thinking":
      return { x: 0.55, y: -0.85 };
    case "writing": {
      const w = writing(still ? 0.65 : t);
      return { x: -0.7 + 1.4 * w.tip, y: 0.8 };
    }
    case "done":
      return { x: 0, y: 0 };
    case "error":
      return { x: -0.2, y: 0.45 };
    default:
      return null;
  }
}

/** A stable 0..1 hash, for blink and glance timing without Math.random. */
export function hash01(n: number, salt = 0): number {
  let h = Math.imul(n + 1, 2654435761) ^ Math.imul(salt + 11, 1597334677);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967295;
}

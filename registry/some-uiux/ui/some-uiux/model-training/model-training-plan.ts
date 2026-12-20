/** The training story as a pure function of time: how far signals have travelled, how much has been learned, what the readouts say. */

/** Step lengths in ms at speed 1: sample, guess, error, adjust, repeat, check. */
export const TRAINING_DURATIONS = [1800, 2200, 1800, 2400, 4400, 2800];

export interface Edge {
  layer: 0 | 1;
  from: number;
  to: number;
  /** Weight before training and after, -1 to 1. */
  w0: number;
  w1: number;
}

/** Deterministic 0–1 noise. */
export function noise(k: number, salt: number): number {
  const x = Math.sin(k * 91.7 + salt * 47.3) * 24634.6345;
  return x - Math.floor(x);
}

/**
 * Connections of an inputs → hidden → outputs network. Starting weights are small and random; learned weights are
 * strong on the paths into the expected class and weak elsewhere, so the trained picture shows a route.
 */
export function makeEdges(inputs: number, hidden: number, outputs: number, expected: number): Edge[] {
  const edges: Edge[] = [];
  let k = 0;
  const useful = (h: number) => noise(h, 5) > 0.4;
  for (let i = 0; i < inputs; i += 1)
    for (let h = 0; h < hidden; h += 1, k += 1) {
      const w0 = (noise(k, 1) - 0.5) * 0.7;
      const w1 = useful(h) ? 0.45 + 0.55 * noise(k, 2) : (noise(k, 3) - 0.5) * 0.35;
      edges.push({ layer: 0, from: i, to: h, w0, w1 });
    }
  for (let h = 0; h < hidden; h += 1)
    for (let o = 0; o < outputs; o += 1, k += 1) {
      const w0 = (noise(k, 1) - 0.5) * 0.7;
      const w1 = o === expected && useful(h) ? 0.6 + 0.4 * noise(k, 2) : (noise(k, 3) - 0.5) * 0.3;
      edges.push({ layer: 1, from: h, to: o, w0, w1 });
    }
  return edges;
}

export interface TrainingInput {
  classes: number;
  expected: number;
  epochs: number;
  lossFrom: number;
  lossTo: number;
  accuracy: number;
}

export interface TrainingFrame {
  /** 0–1 travel of the batch chip from the data card to the input layer; null once it landed. */
  batch: number | null;
  /** Forward signal position per layer (0–1 along the edge), or null. */
  forward: [number | null, number | null];
  /** Backward dash position per layer (0–1 from the far end), or null. */
  backward: [number | null, number | null];
  /** Node fill per layer (input, hidden, output), 0–1. */
  fill: [number, number, number];
  /** 0–1 share of the way from starting to learned weights. */
  learn: number;
  /** Output probabilities, or null before the first guess. */
  probs: number[] | null;
  /** The expected class is marked. */
  marked: boolean;
  /** Loss shown, null before the error step; the curve is drawn up to `curve` (0–1 of the epochs). */
  loss: number | null;
  curve: number;
  epoch: number;
  /** Held-out check: waiting, running (with the share counted) or done. */
  check: { state: "waiting" | "running" | "done"; value: number };
  note: "idle" | "guess" | "batch" | "falling" | "done";
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const win = (e: number, a: number, b: number) => clamp01((e - a) / (b - a));
const inWin = (e: number, a: number, b: number) => (e >= a && e < b ? (e - a) / (b - a) : null);

/** Loss along the epochs: a fast drop that flattens out, exactly `from` at 0 and `to` at 1. */
export function lossAt(p: number, from: number, to: number): number {
  const k = 4.2;
  return to + ((from - to) * (Math.exp(-k * p) - Math.exp(-k))) / (1 - Math.exp(-k));
}

/** Output probabilities: near even before training, sharp on the expected class after. */
export function probsAt(learn: number, classes: number, expected: number): number[] {
  const start = Array.from({ length: classes }, (_, k) => 1 + (noise(k, 9) - 0.5) * 0.35);
  const end = Array.from({ length: classes }, (_, k) => (k === expected ? 0.86 * (classes - 1) * 2 : 0.14 * 2 * (1 + noise(k, 4))));
  const mix = start.map((s, k) => s + (end[k]! - s) * learn);
  const sum = mix.reduce((a, b) => a + b, 0);
  return mix.map((v) => v / sum);
}

export function trainingFrame(at: number, starts: readonly number[], d: TrainingInput): TrainingFrame {
  let i = 0;
  while (i + 1 < starts.length && at >= starts[i + 1]!) i += 1;
  const e = at - (starts[i] ?? 0);
  const f: TrainingFrame = { batch: null, forward: [null, null], backward: [null, null], fill: [0, 0, 0], learn: 0, probs: null, marked: false, loss: null, curve: 0, epoch: 1, check: { state: "waiting", value: 0 }, note: "idle" };
  if (i === 0) {
    const b = inWin(e, 300, 1300);
    f.batch = b === null ? null : ease(b);
    f.fill = [win(e, 1200, 1500), 0, 0];
    return f;
  }
  f.fill = [1, 0, 0];
  if (i === 1) {
    const a = inWin(e, 0, 800);
    const b = inWin(e, 1000, 1800);
    f.forward = [a === null ? null : ease(a), b === null ? null : ease(b)];
    f.fill = [1, win(e, 700, 950), win(e, 1700, 1950)];
    f.probs = e >= 1800 ? probsAt(0, d.classes, d.expected) : null;
    f.note = "guess";
    return f;
  }
  f.fill = [1, 1, 1];
  f.probs = probsAt(0, d.classes, d.expected);
  f.marked = true;
  f.loss = d.lossFrom;
  f.note = "batch";
  if (i === 2) return f;
  if (i === 3) {
    const a = inWin(e, 200, 1100);
    const b = inWin(e, 1300, 2200);
    f.backward = [b === null ? null : ease(b), a === null ? null : ease(a)];
    f.learn = 0.06 * ease(win(e, 200, 2200));
    f.probs = probsAt(f.learn, d.classes, d.expected);
    return f;
  }
  if (i === 4) {
    const p = ease(win(e, 200, 4000));
    f.learn = 0.06 + 0.94 * p;
    f.curve = p;
    f.loss = lossAt(p, d.lossFrom, d.lossTo);
    f.epoch = Math.max(1, Math.round(1 + (d.epochs - 1) * p));
    f.probs = probsAt(f.learn, d.classes, d.expected);
    // Batches keep streaming through while the epochs run.
    const wave = (e % 700) / 700;
    f.forward = e < 4000 ? [wave < 0.5 ? ease(wave * 2) : null, wave >= 0.5 ? ease((wave - 0.5) * 2) : null] : [null, null];
    f.note = "falling";
    return f;
  }
  f.learn = 1;
  f.curve = 1;
  f.loss = d.lossTo;
  f.epoch = d.epochs;
  f.probs = probsAt(1, d.classes, d.expected);
  const c = win(e, 300, 1900);
  f.check = c >= 1 ? { state: "done", value: d.accuracy } : c > 0 ? { state: "running", value: d.accuracy * ease(c) } : { state: "waiting", value: 0 };
  f.note = "done";
  return f;
}

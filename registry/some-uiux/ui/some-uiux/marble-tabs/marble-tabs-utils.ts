// The pure parts of Marble Tabs: which letter is the hole, how wide a label is, and the way the marble takes. No React.

export interface LabelPiece {
  text: string;
  /** The place of the marble: a small or a capital o, or a full stop behind a label without one. */
  hole?: "small" | "capital" | "stop";
}

const SMALL = /^[oοо]$/u;
const CAPITAL = /^[OΟО]$/u;
/** Letters of these scripts join or stack, so a word of them stays in one piece. */
const JOINED = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}]/u;

const graphemes = (word: string): string[] => {
  if (JOINED.test(word)) return [word];
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) return [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(word)].map((s) => s.segment);
  return [...word];
};

/** A label as words of pieces, with exactly one hole in it. */
export function labelPieces(label: string): LabelPiece[][] {
  let found = false;
  const words = label
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      graphemes(word).map((text): LabelPiece => {
        if (found || !(SMALL.test(text) || CAPITAL.test(text))) return { text };
        found = true;
        return { text, hole: SMALL.test(text) ? "small" : "capital" };
      }),
    );
  if (!words.length) words.push([]);
  if (!found) words[words.length - 1]!.push({ text: "", hole: "stop" });
  return words;
}

/** The direction a label is read in, by its first letter that has one. */
export const labelDir = (label: string): "ltr" | "rtl" => (/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(label.match(/\p{L}/u)?.[0] ?? "") ? "rtl" : "ltr");

/** About how wide a label is in a heavy sans, in em. On the wide side, so a row that should fit does. */
export function labelEms(label: string): number {
  let sum = 0;
  for (const c of label.trim()) {
    if (/[ijltfrI.,:;'’|!()\s]/.test(c)) sum += 0.36;
    else if (/[mwMW@%&]/.test(c)) sum += 0.95;
    else if (/[A-Z0-9]/.test(c)) sum += 0.72;
    else if (/[\u2e80-\uffef]/.test(c)) sum += 1.02;
    else sum += 0.61;
  }
  return sum + (/[oοоOΟО]/u.test(label) ? 0.04 : 0.34);
}

export interface Point {
  x: number;
  y: number;
}
export interface Ball extends Point {
  r: number;
}
/** A letter the marble can land on: the middle of its top. */
export interface Key extends Point {
  el: HTMLElement;
  w: number;
  /** The line of text it is on, by its baseline. */
  base: number;
}
/** One jump. `key` is the letter it lands on; the last jump has none and ends in the hole. */
export interface Hop {
  from: Ball;
  to: Ball;
  at: number;
  long: number;
  high: number;
  key: Key | null;
}

// The way of the marble and the falling stripes are adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/missing-o-tabs.tsx at f353814.

/** The longest a way takes, in seconds, however far it is. */
const LONGEST = 0.95;

/**
 * The jumps from `a` into the hole `b`, starting at `start` seconds: over at most five letters on the line of the hole,
 * then high up and straight down.
 */
export function planHops(a: Ball, b: Ball, keys: Key[], start: number): Hop[] {
  const way = b.x >= a.x ? 1 : -1;
  const line = b.y + b.r;
  const path = keys
    .filter((k) => Math.abs(k.base - line) < k.w + 6 && (k.x - a.x) * way > a.r * 1.4 && (b.x - k.x) * way > b.r * 1.3)
    .sort((p, q) => (p.x - q.x) * way);
  const count = path.length ? Math.min(path.length, Math.max(Math.round(path.length / 2.4), 1), 5) : 0;
  const far = Math.max(1, Math.abs(b.x - a.x));
  const hops: Hop[] = [];
  let at = 0;
  let from = a;
  for (let n = 0; n < count; n++) {
    const key = path[Math.round(((n + 0.5) / count) * path.length - 0.5)]!;
    const to = { x: key.x, y: key.y - a.r, r: a.r };
    const wide = Math.abs(to.x - from.x);
    const long = n ? 0.135 + (wide / far) * 0.1 : 0.22;
    hops.push({ from, to, at, long, high: Math.min(a.r * (n ? 1.3 : 2.2) + wide * 0.13, 64), key });
    at += long;
    from = to;
  }
  const long = 0.34;
  hops.push({ from, to: b, at, long, high: Math.max(from.r, b.r) * 1.7 + 6, key: null });
  const speed = Math.min(1, LONGEST / (at + long));
  return hops.map((h) => ({ ...h, at: start + h.at * speed, long: h.long * speed }));
}

/** Where the marble is `t` (0 to 1) of the way through a jump: up slowing down, down speeding up. */
export function alongHop({ from, to, high, key }: Hop, t: number): Ball {
  const top = Math.min(from.y, to.y) - high;
  const up = Math.sqrt(from.y - top);
  const peak = up / (up + Math.sqrt(to.y - top));
  // Into the hole it is above it early, and then only falls.
  const across = key ? t : 1 - (1 - Math.min(1, t / 0.7)) ** 1.7;
  const y = t < peak ? top + (from.y - top) * (1 - t / peak) ** 2 : top + (to.y - top) * ((t - peak) / (1 - peak)) ** 2;
  return { x: from.x + (to.x - from.x) * across, y, r: from.r + (to.r - from.r) * t };
}

/** Falls, hits the ground and jumps up once more, a little. 0 to 1. */
export function fall(t: number): number {
  if (t <= 0) return 0;
  if (t < 0.64) return (t / 0.64) ** 2;
  if (t < 1) return 1 - 0.045 * (1 - ((t - 0.82) / 0.18) ** 2);
  return 1;
}

/** Seconds a stripe of colour takes to fall. */
export const STRIPE = 0.5;

/** When each of `n` stripes over `width` falls: under the letter that is hit, and after the landing behind the marble's way. */
export function stripeTimes(hops: Hop[], width: number, n: number): number[] {
  const first = hops[0]!;
  const last = hops[hops.length - 1]!;
  const way = last.to.x >= first.from.x ? 1 : -1;
  const end = last.at + last.long;
  return Array.from({ length: n }, (_, k) => {
    const x = ((k + 0.5) / n) * width;
    const hit = hops.find((h) => h.key && (h.to.x - x) * way >= -width / n / 2 && (x - first.from.x) * way >= 0);
    return hit ? hit.at + hit.long : end - 0.06 + (Math.abs(x - last.to.x) / Math.max(1, width)) * 0.3;
  });
}

/** Stripes hanging from the top, each `heights[k]` of the full height, as one clip path. */
export function stripeClip(heights: number[]): string {
  const n = heights.length;
  const points = ["0% 0%", "100% 0%"];
  for (let k = n - 1; k >= 0; k--) {
    const y = `${(heights[k]! * 100).toFixed(2)}%`;
    points.push(`${(((k + 1) / n) * 100).toFixed(3)}% ${y}`, `${((k / n) * 100).toFixed(3)}% ${y}`);
  }
  return `polygon(${points.join()})`;
}

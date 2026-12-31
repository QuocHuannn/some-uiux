/** @registry part-of="water-search" */
/** The moving parts of Water Search without React or the DOM: finding matches, placing the drops, and their springs. */
import { stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion-utils";
import { DROPS, WAVES } from "./water-shader";

export interface WaterSearchItem {
  id: string;
  label: string;
  /** A second line: the country of a city, the section of a page. Also searched. */
  hint?: string;
  /** Other words that find it. Never shown. */
  keywords?: string;
}

// Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/drop-search.tsx at f353814.
// Rewritten for some-uiux: matches keep their place in accented text, closed-form springs, drops keyed by result.

/* ── Finding ── */

/** Lower case without accents, and for every letter of it the place it had in the text. */
export function fold(text: string): { text: string; at: number[] } {
  let out = "";
  const at: number[] = [];
  let i = 0;
  for (const c of text) {
    const plain = c.normalize("NFD").replace(/\p{M}/gu, "").replace(/[đĐ]/g, "d").replace(/ß/g, "ss").replace(/[øØ]/g, "o").replace(/[łŁ]/g, "l").replace(/ı/g, "i").toLowerCase();
    for (let k = 0; k < plain.length; k++) at.push(i);
    out += plain;
    i += c.length;
  }
  at.push(i);
  return { text: out, at };
}

export interface Found {
  item: WaterSearchItem;
  /** The letters of the label that match, or null when the hint or a keyword did. */
  hit: [number, number] | null;
}

export interface Folded {
  item: WaterSearchItem;
  label: ReturnType<typeof fold>;
  rest: string;
}
export const foldAll = (items: readonly WaterSearchItem[]): Folded[] => items.map((item) => ({ item, label: fold(item.label), rest: ` ${fold(`${item.hint ?? ""} ${item.keywords ?? ""}`).text}` }));

const hitOf = (label: Folded["label"], q: string): [number, number] | null => {
  if (!q) return null;
  const word = label.text.startsWith(q) ? 0 : label.text.indexOf(` ${q}`) + 1 || label.text.indexOf(q);
  return word < 0 ? null : [label.at[word] ?? 0, label.at[word + q.length] ?? 0];
};

/** The best first: a match at the start, then at the start of a word, then inside, then in the hint or a keyword. */
export function find(all: readonly Folded[], query: string): Found[] {
  const q = fold(query.trim()).text;
  if (!q) return [];
  const rank = ({ label: { text }, rest }: Folded) => (text.startsWith(q) ? 0 : text.includes(` ${q}`) ? 1 : text.includes(q) ? 2 : rest.includes(` ${q}`) ? 3 : 9);
  return all
    .map((one, i) => ({ one, i, rank: rank(one), size: one.label.text.length }))
    .filter((r) => r.rank < 9)
    .sort((a, b) => a.rank - b.rank || a.size - b.size || a.i - b.i)
    .map(({ one }) => ({ item: one.item, hit: hitOf(one.label, q) }));
}

/** Results that somebody else found, in their order, with the letters that match. */
export function mark(items: readonly WaterSearchItem[], query: string): Found[] {
  const q = fold(query.trim()).text;
  return items.map((item) => ({ item, hit: hitOf(fold(item.label), q) }));
}

/* ── Drops ── */

/** A drop: its middle, half its straight part, its radius, and the size of the words on it. */
export interface Shape {
  x: number;
  y: number;
  a: number;
  r: number;
  s: number;
}
export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export interface Wish {
  id: string;
  /** Where its word floats, or null when it is not on the water. */
  at: { x: number; y: number } | null;
  /** Half its straight part, radius and text size. */
  a: number;
  r: number;
  s: number;
}

/** A place for every drop, the first one first: on its word, or as near to it as there is room. The rest get none. */
export function place(wishes: readonly Wish[], area: Area): Map<string, Shape> {
  const out = new Map<string, Shape>();
  const taken: Shape[] = [];
  const free = ({ a, r }: Wish, x: number, y: number) =>
    x - a - r >= area.left && x + a + r <= area.right && y - r >= area.top && y + r <= area.bottom && taken.every((o) => Math.hypot(Math.max(Math.abs(x - o.x) - a - o.a, 0), y - o.y) > r + o.r + 12);
  wishes.forEach((w, n) => {
    const home = w.at ?? { x: area.left + (area.right - area.left) * (0.5 + 0.34 * Math.cos(n * 2.4 + 1)), y: area.top + (area.bottom - area.top) * (0.5 + 0.34 * Math.sin(n * 2.4 + 1)) };
    // The first one always has a place, inside the water.
    const inside = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
    const from = { x: inside(home.x, area.left + w.a + w.r, area.right - w.a - w.r), y: inside(home.y, area.top + w.r, area.bottom - w.r) };
    let spot = n === 0 || free(w, from.x, from.y) ? from : null;
    for (let far = 12; far < 420 && !spot; far += 12)
      for (let k = 0; k < 18 && !spot; k++) {
        const x = from.x + Math.cos(k * 2.4) * far * 1.4;
        const y = from.y + Math.sin(k * 2.4) * far;
        if (free(w, x, y)) spot = { x, y };
      }
    if (!spot) return;
    const shape = { ...spot, a: w.a, r: w.r, s: w.s };
    taken.push(shape);
    out.set(w.id, shape);
  });
  return out;
}

interface Drop {
  key: string;
  now: Record<keyof Shape, SpringState>;
  goal: Shape;
  /** Its tail follows a little later. */
  tx: number;
  ty: number;
  /** Seconds before it sets off. */
  wait: number;
  leaving: boolean;
  landed: boolean;
}
const KEYS = ["x", "y", "a", "r", "s"] as const;
const PATH: SpringConfig = { stiffness: 105, damping: 14 };
const BODY: SpringConfig = { stiffness: 170, damping: 17 };

export class Drops {
  bar: Shape = { x: 0, y: 0, a: 0, r: 24, s: 1 };
  /** How much the bar swells: a spring that typing kicks. */
  private puff: SpringState = { x: 0, v: 0 };
  private all: Drop[] = [];
  private waves = Array.from({ length: WAVES }, () => [0, 0, 9, 0]);

  /** The drops that should be there now. New ones run out of the bar, the others go back to it. */
  aim(goals: Map<string, Shape>, still: boolean) {
    let late = 0;
    for (const d of this.all) if (!goals.has(d.key)) d.leaving = true;
    for (const [key, goal] of goals) {
      const have = this.all.find((d) => d.key === key && !d.leaving);
      if (have) {
        have.goal = goal;
        continue;
      }
      const from = this.mouth(goal.x);
      const at = still ? goal : { x: from.x, y: from.y, a: 0, r: 10, s: goal.s * 0.5 };
      this.all.push({
        key,
        goal,
        now: Object.fromEntries(KEYS.map((k) => [k, { x: at[k], v: 0 }])) as Drop["now"],
        tx: at.x,
        ty: at.y,
        wait: late++ * 0.045,
        leaving: false,
        landed: still,
      });
    }
    if (still) this.settle();
  }

  /** Everything at its place at once. */
  settle() {
    this.all = this.all.filter((d) => !d.leaving);
    for (const d of this.all) {
      for (const k of KEYS) d.now[k] = { x: d.goal[k], v: 0 };
      d.tx = d.goal.x;
      d.ty = d.goal.y;
      d.wait = 0;
      d.landed = true;
    }
    this.puff = { x: 0, v: 0 };
    for (const w of this.waves) w[2] = 9;
  }

  kick() {
    this.puff.v += 130;
  }

  wave(x: number, y: number, size: number) {
    const old = this.waves.reduce((a, b) => (b[2]! > a[2]! ? b : a));
    old.splice(0, 4, x, y, 0, size);
  }

  /** `dt` in ms. True while anything still moves. */
  step(dt: number): boolean {
    let busy = false;
    this.puff = stepSpring(this.puff, 0, dt, { stiffness: 380, damping: 15 });
    if (Math.abs(this.puff.x) > 0.05 || Math.abs(this.puff.v) > 1) busy = true;
    for (const w of this.waves) {
      if (w[2]! > 3) continue;
      w[2]! += dt / 1000;
      busy = true;
    }
    this.all = this.all.filter((d) => {
      d.wait -= dt / 1000;
      if (d.wait > 0 && !d.leaving) return (busy = true);
      const home = d.leaving ? { ...this.mouth(d.now.x.x), a: 0, r: 8, s: d.goal.s * 0.4 } : d.goal;
      for (const k of KEYS) {
        d.now[k] = stepSpring(d.now[k], home[k], dt, k === "x" || k === "y" ? PATH : BODY);
        if (Math.abs(d.now[k].x - home[k]) > 0.05 || Math.abs(d.now[k].v) > 0.6) busy = true;
      }
      const lag = 1 - Math.exp(-dt / 90);
      d.tx += (d.now.x.x - d.tx) * lag;
      d.ty += (d.now.y.x - d.ty) * lag;
      const left = Math.hypot(d.now.x.x - home.x, d.now.y.x - home.y);
      if (!d.leaving && !d.landed && left < 14) {
        d.landed = true;
        this.wave(d.now.x.x, d.now.y.x, 0.45);
      }
      if (d.leaving && left < 22) {
        this.puff.v += 30;
        return false;
      }
      return true;
    });
    return busy;
  }

  /** The place on the bar a drop comes out of. */
  private mouth(x: number) {
    return { x: Math.min(this.bar.x + this.bar.a, Math.max(this.bar.x - this.bar.a, x)), y: this.bar.y };
  }

  shape(key: string): Shape | null {
    const d = this.all.find((o) => o.key === key && !o.leaving);
    return d ? { x: d.now.x.x, y: d.now.y.x, a: Math.max(0, d.now.a.x), r: Math.max(0, d.now.r.x), s: d.now.s.x } : null;
  }

  uniforms() {
    const drops: number[][] = [];
    const kinds: number[][] = [];
    const put = (x: number, y: number, a: number, r: number, own: number, much: number) => {
      if (drops.length >= DROPS || r < 1) return;
      drops.push([x, y, Math.max(0, a), r]);
      kinds.push([own, much]);
    };
    const { bar } = this;
    put(bar.x, bar.y, bar.a, bar.r * (1 + this.puff.x * 0.01), 0, 0.006);
    for (const d of this.all) {
      const [x, y, a, r] = [d.now.x.x, d.now.y.x, d.now.a.x, d.now.r.x];
      const own = d.goal.x * 0.021 + d.goal.y * 0.013;
      put(x, y, a, r, own, 0.03);
      const far = Math.hypot(x - d.tx, y - d.ty);
      if (far > 3 && r > 4) put(d.tx, d.ty, a * 0.4, r * 0.6 * Math.min(1, Math.max(0, 1.6 - far / (r * 5))), own, 0.03);
    }
    const count = drops.length;
    while (drops.length < DROPS) {
      drops.push([0, 0, 0, 0]);
      kinds.push([0, 0]);
    }
    return { u_drops: drops, u_kinds: kinds, u_count: count, u_waves: this.waves.map(([x = 0, y = 0, age = 9, size = 0]) => [x, y, age, age < 3 ? size : 0]) };
  }
}

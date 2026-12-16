/** @registry part-of="chord-diagram" */
/** Pure helpers for Chord Diagram: the ring layout of a flow matrix, interpolation between layouts, and the arc and ribbon paths. No React. */

export interface ChordGroup {
  /** Stable key: an arc keeps it across datasets, so a new matrix morphs instead of redrawing. */
  id: string;
  label: string;
  /** Id of a category in `categories`; groups of one category share a hue. */
  category?: string;
}

export interface ChordCategory {
  id: string;
  label: string;
}

/** A group's arc, radians clockwise from 12 o'clock. */
export interface Span {
  a0: number;
  a1: number;
}

/** One ribbon between two groups: its end on `i` is sized by i → j, its end on `j` by j → i. */
export interface Chord {
  key: string;
  i: number;
  j: number;
  s: Span;
  t: Span;
  /** Flow from i to j and from j to i. */
  ij: number;
  ji: number;
}

export interface ChordLayout {
  arcs: Map<string, Span & { sends: number; receives: number }>;
  chords: Map<string, Chord>;
  total: number;
}

const TAU = Math.PI * 2;
const flow = (m: number[][], i: number, j: number) => {
  const v = m[i]?.[j];
  return i !== j && typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;
};

/**
 * Arcs sized by what each group sends, in order around the ring with a gap between them. Inside an arc the outgoing
 * shares are laid clockwise starting from the next group, so ribbons fan out instead of crossing at their roots.
 */
export function chordLayout(groups: ChordGroup[], matrix: number[][], gap: number): ChordLayout {
  const n = groups.length;
  const sends = groups.map((_, i) => groups.reduce((a, __, j) => a + flow(matrix, i, j), 0));
  const receives = groups.map((_, j) => groups.reduce((a, __, i) => a + flow(matrix, i, j), 0));
  const total = sends.reduce((a, v) => a + v, 0);
  // A group that only receives still gets a sliver of arc, so it can be found, hovered and pointed at by its ribbons.
  const sliver = gap * 0.8;
  const receivers = groups.filter((_, i) => !sends[i] && receives[i]! > 0).length;
  const live = sends.filter((v) => v > 0).length + receivers;
  const pad = live > 1 ? gap : 0;
  const k = total ? (TAU - pad * live - sliver * receivers) / total : 0;
  const arcs: ChordLayout["arcs"] = new Map();
  const ends = new Map<string, Span>();
  let at = 0;
  groups.forEach((g, i) => {
    const a0 = at;
    if (!sends[i] && receives[i]! > 0) {
      // Every ribbon reaching it narrows to the middle of its sliver.
      for (let d = 1; d < n; d++) ends.set(`${i}>${(i + d) % n}`, { a0: a0 + sliver / 2, a1: a0 + sliver / 2 });
      at = a0 + sliver + pad;
      arcs.set(g.id, { a0, a1: a0 + sliver, sends: 0, receives: receives[i]! });
      return;
    }
    let x = a0;
    for (let d = 1; d < n; d++) {
      const j = (i + d) % n;
      const w = flow(matrix, i, j) * k;
      ends.set(`${i}>${j}`, { a0: x, a1: x + w });
      x += w;
    }
    at = x + (sends[i]! > 0 ? pad : 0);
    arcs.set(g.id, { a0, a1: x, sends: sends[i]!, receives: receives[i]! });
  });
  const chords: ChordLayout["chords"] = new Map();
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const ij = flow(matrix, i, j);
      const ji = flow(matrix, j, i);
      if (!ij && !ji) continue;
      const key = `${groups[i]!.id}|${groups[j]!.id}`;
      chords.set(key, { key, i, j, s: ends.get(`${i}>${j}`)!, t: ends.get(`${j}>${i}`)!, ij, ji });
    }
  return { arcs, chords, total };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixSpan = (a: Span, b: Span, t: number): Span => ({ a0: lerp(a.a0, b.a0, t), a1: lerp(a.a1, b.a1, t) });

const pt = (c: number, r: number, a: number) => `${(c + r * Math.sin(a)).toFixed(2)},${(c - r * Math.cos(a)).toFixed(2)}`;

/** The band of a group's arc between two radii. */
export function arcPath(c: number, r0: number, r1: number, s: Span): string {
  const a1 = Math.min(s.a1, s.a0 + TAU - 1e-4);
  const large = a1 - s.a0 > Math.PI ? 1 : 0;
  return `M${pt(c, r1, s.a0)}A${r1},${r1} 0 ${large} 1 ${pt(c, r1, a1)}L${pt(c, r0, a1)}A${r0},${r0} 0 ${large} 0 ${pt(c, r0, s.a0)}Z`;
}

/** A ribbon from one span to another on a circle of radius r, bending through the centre. */
export function ribbonPath(c: number, r: number, s: Span, t: Span): string {
  const ls = s.a1 - s.a0 > Math.PI ? 1 : 0;
  const lt = t.a1 - t.a0 > Math.PI ? 1 : 0;
  const cc = `${c.toFixed(2)},${c.toFixed(2)}`;
  return `M${pt(c, r, s.a0)}A${r},${r} 0 ${ls} 1 ${pt(c, r, s.a1)}Q${cc} ${pt(c, r, t.a0)}A${r},${r} 0 ${lt} 1 ${pt(c, r, t.a1)}Q${cc} ${pt(c, r, s.a0)}Z`;
}

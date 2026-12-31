// The pure parts of Threaded Sentence: reading the marked words, the way of a thread between the words, and how a part moves. No React.

export type Point = [number, number];
/** a b c d e f, as in an SVG matrix. */
export type Matrix = [number, number, number, number, number, number];

export interface TextPiece {
  text: string;
  /** The part this word stands for. */
  part?: string;
}

/** "Hoist the [sail] in the [wind|flag]": plain text, and words with the id of their part. */
export function readText(text: string): TextPiece[] {
  const out: TextPiece[] = [];
  let at = 0;
  for (const m of text.matchAll(/\[([^\][|]+)(?:\|([^\][|]+))?\]/g)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    out.push({ text: m[1]!, part: (m[2] ?? m[1]!).trim() });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

export interface Move {
  /** swing: turns to and fro. turn: goes round. shift: slides to and fro. grow: gets bigger and smaller. */
  by: "swing" | "turn" | "shift" | "grow";
  /** Degrees each way for swing, degrees per second for turn, [x, y] in the picture for shift, [x, y] as a share for grow (0.1 is a tenth). */
  amount: number | Point;
  /** What it turns or grows around. Default: the middle of the picture. */
  origin?: Point;
  /** One time to and fro, in seconds. Default 1.6. */
  seconds?: number;
}

/** How far a part is into its move. */
export interface Stir {
  /** 0 still, 1 in full swing. */
  e: number;
  phase: number;
  /** For `turn`: degrees. */
  turn: number;
}

// Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/words-that-point.tsx at f353814.
/** One step of a part that is stirred, or coming to rest. True while it still moves. */
export function stir(s: Stir, move: Move | undefined, on: boolean, dt: number): boolean {
  if (!move) return false;
  s.e += ((on ? 1 : 0) - s.e) * (1 - Math.exp(-dt * (on ? 7 : 5)));
  if (move.by === "turn") {
    const speed = typeof move.amount === "number" ? move.amount : move.amount[0];
    if (on) s.turn = (s.turn + speed * s.e * dt) % 360;
    else if (s.turn) {
      // It goes on to where it began, the way it was turning.
      const end = speed < 0 ? -360 : 360;
      const goal = Math.abs(s.turn) < 0.5 ? 0 : end;
      s.turn += (goal - s.turn) * (1 - Math.exp(-dt * 3.4));
      if (Math.abs(goal - s.turn) < 0.4) s.turn = 0;
    }
    if (!on && s.e < 0.004) s.e = 0;
    return on || s.turn !== 0;
  }
  if (!on && s.e < 0.004) {
    s.e = s.phase = 0;
    return false;
  }
  s.phase += (dt * Math.PI * 2) / Math.max(0.1, move.seconds ?? 1.6);
  return true;
}

export const STILL: Matrix = [1, 0, 0, 1, 0, 0];
export function moved(s: Stir, move: Move | undefined, width: number, height: number): Matrix {
  if (!move || (s.e === 0 && s.turn === 0)) return STILL;
  const [ox, oy] = move.origin ?? [width / 2, height / 2];
  const k = s.e * Math.sin(s.phase);
  const [ax, ay] = typeof move.amount === "number" ? [move.amount, move.amount] : move.amount;
  if (move.by === "shift") return [1, 0, 0, 1, ax * k, ay * k];
  if (move.by === "grow") {
    const sx = 1 + ax * k;
    const sy = 1 + ay * k;
    return [sx, 0, 0, sy, ox - ox * sx, oy - oy * sy];
  }
  const a = ((move.by === "turn" ? s.turn : ax * k) * Math.PI) / 180;
  const c = Math.cos(a);
  const n = Math.sin(a);
  return [c, n, -n, c, ox - ox * c + oy * n, oy - ox * n - oy * c];
}
/** First `b`, then `a`. */
export const both = (a: Matrix, b: Matrix): Matrix => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
export const apply = (m: Matrix, [x, y]: Point): Point => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

export interface Box {
  l: number;
  r: number;
  t: number;
  b: number;
}
/** The words of the text, line by line, from the top. */
export function rowsOf(words: Box[]): Box[][] {
  const rows: Box[][] = [];
  for (const box of words) {
    const mid = (box.t + box.b) / 2;
    const row = rows.find((r) => mid > r[0]!.t && mid < r[0]!.b);
    if (row) row.push(box);
    else rows.push([box]);
  }
  rows.sort((a, b) => a[0]!.t - b[0]!.t);
  for (const row of rows) row.sort((a, b) => a.l - b.l);
  return rows;
}

/** For a part: its underline in the direction the thread leaves, the gaps between words it goes through, and that side. */
export interface Route {
  line: [Point, Point];
  /** Underlines of the lines above, when the words wrap. */
  upper: [Point, Point][];
  gaps: Point[];
  side: 1 | -1;
  /** How wide the whole is: a thread never swings out of it. */
  width: number;
}
export interface Stop {
  id: string;
  /** The words of the part, a box for each line they are on. The thread leaves from the last. */
  words: Box[];
  /** Where in the picture the thread has to arrive. */
  goal: Point;
}

/** A way out of the text for every underline: down through the gaps between the words, each gap for one thread if it can be. */
export function routeThreads(stops: Stop[], rows: Box[][], width: number): Map<string, Route> {
  const free = rows.map((row) => {
    const xs = [row[0]!.l - 11];
    row.forEach((box, i) => {
      if (i && box.l - row[i - 1]!.r > 2.5) xs.push((box.l + row[i - 1]!.r) / 2);
    });
    // Beside a short line there is room for many.
    for (let x = row[row.length - 1]!.r + 13; x < width - 6; x += 20) xs.push(x);
    for (let x = row[0]!.l - 31; x > 6; x -= 20) xs.push(x);
    return { y: (row[0]!.t + row[0]!.b) / 2 + 1, xs: xs.filter((x) => x > 4 && x < width - 4), used: new Set<number>() };
  });
  const routes = new Map<string, Route>();
  // The lowest words choose first: their way is the shortest.
  const last = ({ words }: Stop) => words[words.length - 1]!;
  const under = (box: Box) => box.t + (box.b - box.t) * 0.95;
  for (const stop of [...stops].sort((a, b) => last(b).t - last(a).t || last(b).l - last(a).l)) {
    const { id, goal } = stop;
    const word = last(stop);
    const y = under(word);
    const mid = (word.t + word.b) / 2;
    let x = Math.abs(goal[0] - word.l) < Math.abs(goal[0] - word.r) ? word.l : word.r;
    const gaps: Point[] = [];
    for (const row of free) {
      if (row.y < mid + (word.b - word.t) * 0.5 || !row.xs.length) continue;
      // Right under its own word the thread would have to turn back on itself.
      const below = (gap: number) => !gaps.length && gap > word.l - 5 && gap < word.r + 5;
      const cost = (gap: number) => Math.abs(gap - x) + Math.abs(gap - goal[0]) * 0.3 + (row.used.has(gap) ? 70 : 0) + (below(gap) ? 60 : 0);
      const gap = row.xs.reduce((a, b) => (cost(b) < cost(a) ? b : a));
      row.used.add(gap);
      gaps.push([gap, row.y]);
      x = gap;
    }
    const side = (gaps[0]?.[0] ?? goal[0]) < (word.l + word.r) / 2 ? -1 : 1;
    const ends: [Point, Point] = [
      [word.l, y],
      [word.r, y],
    ];
    const upper = stop.words.slice(0, -1).map((box): [Point, Point] => [
      [box.l, under(box)],
      [box.r, under(box)],
    ]);
    routes.set(id, { width, upper, line: side > 0 ? ends : [ends[1], ends[0]], gaps, side });
  }
  return routes;
}

/** A soft curve from `a` to `b` that leaves and arrives in the given directions. */
function curve(a: Point, da: Point, b: Point, db: Point, pull: number, width: number): string {
  const long = Math.max(13, Math.hypot(b[0] - a[0], b[1] - a[1]) * pull);
  /** As far as the edge and a little more, from `x` in the direction `dx`: the curve itself stays well short of it. */
  const room = (x: number, dx: number) => Math.max(6, (dx > 0 ? width + 18 - x : x + 18) / Math.max(0.001, Math.abs(dx)));
  const ha = Math.min(long, room(a[0], da[0]));
  const hb = Math.min(long, room(b[0], -db[0]));
  const n = (v: number) => v.toFixed(1);
  return `C${n(a[0] + da[0] * ha)} ${n(a[1] + da[1] * ha)} ${n(b[0] - db[0] * hb)} ${n(b[1] - db[1] * hb)} ${n(b[0])} ${n(b[1])}`;
}

/** The thread as an SVG path: along the underline, between the words, and into the picture at `end`, arriving in the direction `way`. */
export function threadPath({ line, gaps, side, width }: Route, end: Point, way: Point): string {
  let d = `M${line[0][0].toFixed(1)} ${line[0][1].toFixed(1)}L${line[1][0].toFixed(1)} ${line[1][1].toFixed(1)}`;
  let from = line[1];
  let dir: Point = [side, 0];
  for (const gap of gaps) {
    d += curve(from, dir, gap, [0, 1], 0.55, width);
    from = gap;
    dir = [0, 1];
  }
  return d + curve(from, dir, end, way, 0.42, width);
}

export const ease = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

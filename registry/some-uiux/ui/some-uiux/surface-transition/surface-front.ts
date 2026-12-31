/** @registry part-of="surface-transition" */
/**
 * The edge that crosses a Surface Transition, as plain geometry in px: how far it has come, its ragged outline, and the
 * clip paths that cut the old and the new view along it. The shader reads the same numbers, so the material always sits
 * exactly on the cut. No React and no DOM.
 */

/** Edges a front can start from, by where they are on screen. */
export type FrontEdge = "top" | "bottom" | "left" | "right";

/** Samples of the outline. The shader holds them as 16 vec4. */
export const SAMPLES = 64;
const EDGES: FrontEdge[] = ["top", "bottom", "left", "right"];

export interface Front {
  /** A point it opens out from, or the edge it starts at. */
  from: { x: number; y: number } | FrontEdge;
  w: number;
  h: number;
  /** How far ahead of, or behind, the even line each sample is, in px. */
  jag: number[];
  seed: number;
  /** Where it starts and ends, in px travelled. */
  start: number;
  end: number;
}

/** A repeatable run of numbers from 0 to 1. */
function sequence(seed: number) {
  let s = Math.imul(seed + 1, 0x9e3779b1) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A closed, uneven outline: three octaves of smooth noise that meet at the ends, from -amount to amount. */
export function outline(seed: number, amount: number): number[] {
  const jag = Array.from({ length: SAMPLES }, () => 0);
  if (amount <= 0) return jag;
  const next = sequence(seed);
  for (const [knots, part] of [
    [5, 0.55],
    [13, 0.3],
    [32, 0.15],
  ] as const) {
    const k = Array.from({ length: knots }, () => next() * 2 - 1);
    for (let i = 0; i < SAMPLES; i++) {
      const x = (i / SAMPLES) * knots;
      const a = Math.floor(x);
      const f = x - a;
      jag[i]! += amount * part * (k[a]! + (k[(a + 1) % knots]! - k[a]!) * f * f * (3 - 2 * f));
    }
  }
  return jag;
}

/** Builds a front over a w × h box. `lead` and `tail` are how much of the material lies ahead of and behind it. */
export function makeFront(from: Front["from"], w: number, h: number, { lead, tail, ragged, seed }: { lead: number; tail: number; ragged: number; seed: number }): Front {
  const far = typeof from === "string" ? (from === "top" || from === "bottom" ? h : w) : Math.max(...[0, w].flatMap((x) => [0, h].map((y) => Math.hypot(x - from.x, y - from.y))));
  return { from, w, h, jag: outline(seed, ragged), seed, start: -lead, end: far + tail + ragged };
}

/** How far the front has come at `t` (0 to 1): it leans in, crosses at an even pace and eases off. */
export const travelled = (f: Front, t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return f.start + (f.end - f.start) * (c * 0.5 + c * c * (3 - 2 * c) * 0.5);
};

/** Around a point the outline needs room to be ragged: none at the centre, all of it from 48 px out. */
const room = (r: number) => Math.min(1, Math.max(0, r) / 48);

/** The outline at `t`, as points in px. */
export function edgePoints(f: Front, t: number): [number, number][] {
  const s = travelled(f, t);
  const { from } = f;
  if (typeof from !== "string") {
    return f.jag.map((j, i) => {
      const a = (i / SAMPLES) * Math.PI * 2;
      const r = Math.max(0, s + j * room(s));
      return [from.x + Math.cos(a) * r, from.y + Math.sin(a) * r];
    });
  }
  return f.jag.map((j, i) => {
    const c = i / (SAMPLES - 1);
    const at = s + j;
    if (from === "top") return [c * f.w, at];
    if (from === "bottom") return [c * f.w, f.h - at];
    if (from === "left") return [at, c * f.h];
    return [f.w - at, c * f.h];
  });
}

/** Past every side of the box, so a view that hangs over it a little is never cut there. */
const OUT = 400;
const text = (p: [number, number][]) => p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",");

/** The clip paths at `t`: `behind` keeps what the front has passed (the new view), `ahead` what it has not (the old one). */
export function cuts(f: Front, t: number): { behind: string; ahead: string } {
  const p = edgePoints(f, t);
  const { w, h, from } = f;
  if (typeof from !== "string") {
    const loop = [...p, p[0]!];
    const frame: [number, number][] = [
      [-OUT, -OUT],
      [w + OUT, -OUT],
      [w + OUT, h + OUT],
      [-OUT, h + OUT],
      [-OUT, -OUT],
    ];
    return { behind: `polygon(${text(p)})`, ahead: `polygon(evenodd,${text([...frame, ...loop])})` };
  }
  const first = p[0]!;
  const last = p[SAMPLES - 1]!;
  const across = from === "top" || from === "bottom";
  // The strip runs on past both ends of the edge, then round one side of the box or the other.
  const line: [number, number][] = across ? [[-OUT, first[1]], ...p, [w + OUT, last[1]]] : [[first[0], -OUT], ...p, [last[0], h + OUT]];
  const low: [number, number][] = across
    ? [
        [w + OUT, -OUT],
        [-OUT, -OUT],
      ]
    : [
        [-OUT, h + OUT],
        [-OUT, -OUT],
      ];
  const high: [number, number][] = across
    ? [
        [w + OUT, h + OUT],
        [-OUT, h + OUT],
      ]
    : [
        [w + OUT, h + OUT],
        [w + OUT, -OUT],
      ];
  const lowSide = `polygon(${text([...line, ...low])})`;
  const highSide = `polygon(${text([...line, ...high])})`;
  return from === "top" || from === "left" ? { behind: lowSide, ahead: highSide } : { behind: highSide, ahead: lowSide };
}

/* ── The tube ──
   A picture tube does not cross the card: it squeezes the old picture into a line, the line into a dot, and opens the new
   one the same way. Each view is pressed flat instead of cut. */

/** When the old picture is gone, and when the new one starts. In between there is only the beam. */
export const TUBE = { shut: 0.4, open: 0.56, full: 0.84 } as const;

/** How tall each picture stands at `t`, 0 to 1: `ahead` the old one, `behind` the new one. */
export function squeeze(t: number): { ahead: number; behind: number } {
  const c = Math.min(1, Math.max(0, t / TUBE.shut));
  const o = Math.min(1, Math.max(0, (t - TUBE.open) / (TUBE.full - TUBE.open)));
  // The old one sags, then falls; the new one snaps open and settles.
  return { ahead: c >= 1 ? 0 : 1 - (0.12 * Math.sin(c * Math.PI) * (1 - c) + 0.88 * c ** 2.6 + 0.12 * c), behind: o <= 0 ? 0 : 1 - (1 - o) ** 3.2 };
}

/** The front for the shader: where from, how far, which kind (0 a point, 1 to 4 the edges) and its seed; and the outline. */
export function frontUniforms(f: Front | null, t: number): { front: number[]; kind: number[]; jag: number[][] } {
  if (!f) return { front: [0, 0, -1e5, 0], kind: [0, 0], jag: Array.from({ length: SAMPLES / 4 }, () => [0, 0, 0, 0]) };
  const { from } = f;
  const s = travelled(f, t);
  const point = typeof from !== "string";
  const scale = point ? room(s) : 1;
  return {
    front: [point ? from.x : 0, point ? from.y : 0, s, 1],
    kind: [point ? 0 : EDGES.indexOf(from) + 1, f.seed % 97],
    jag: Array.from({ length: SAMPLES / 4 }, (_, i) => f.jag.slice(i * 4, i * 4 + 4).map((j) => j * scale)),
  };
}

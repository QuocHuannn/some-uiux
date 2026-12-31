/** @registry part-of="error-pages" */
/**
 * The picture of the 404 tunnel, drawn on a 2D canvas from numbers alone: two paper 4s with a 0 between them, and through
 * the 0 five hours of cut-paper landscape, each seen through the 0 before it, with a house in the morning at the end.
 * `open` widens the 0, `walk` moves the eye along the tunnel until the house fills the picture. No state, no clock.
 */

type Ctx = CanvasRenderingContext2D;

const clamp = (n: number, low = 0, high = 1) => Math.min(Math.max(n, low), high);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// The tunnel (a 0 seen through a 0, one distance apart, and the walk that ends as the last one becomes the page) is adapted
// from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/not-found-tunnel.tsx at f353814.
/** How much of the number's width the 0 takes: shut, and wide open. */
const [SHUT, OPEN] = [0.41, 0.84];
/** From one 0 to the next, against the distance to the first. */
const DEEP = 0.46;
/** How far the walk goes on after the last 0, so the one before it is really behind you. */
const PAST = 0.62;

/** Five hours from night to sunrise, then the morning at home. */
export const TUNNEL_COLORS = ["#1c2452", "#4a3d8f", "#9c4a86", "#e2705f", "#f3a95a", "#fdebcb"] as const;

export interface TunnelBox {
  /** The number: its width and height, and its left and top edge. */
  wide: number;
  high: number;
  x: number;
  y: number;
  /** The 0: its width and its left edge. */
  zero: number;
  left: number;
  /** How many px the pointer travels from shut to open. */
  reach: number;
}

/** Where the number and its 0 stand in a picture of `w` by `h`. */
export function tunnelBox(w: number, h: number, open: number): TunnelBox {
  const wide = Math.min(w - 8, h * 2.35);
  const high = Math.min(h * 0.8, wide * 0.46);
  const zero = wide * mix(SHUT, OPEN, open);
  return { wide, high, x: (w - wide) / 2, y: (h - high) / 2, zero, left: (w - zero) / 2, reach: (wide * (OPEN - SHUT)) / 2 };
}

export interface TunnelView {
  width: number;
  height: number;
  /** How far each 0 is open, from the first to the last (one more than there are hours). 0 is shut, 1 is wide. */
  opens: readonly number[];
  /** The way home, 0 to 1. */
  walk: number;
  /** Where the eye looks, -1 to 1: the far end of the tunnel follows. */
  eye: number;
  /** How the 4s lean while they are pushed. */
  lean: number;
  /** The colour of the number. */
  ink: string;
  /** Hex colours from night to morning; the last one is home. */
  colors: readonly string[];
}

/** A hex colour, darker below 1 and lighter above it. */
function shade(hex: string, by: number): string {
  const n = parseInt(hex.slice(1, 7).padEnd(6, "0"), 16);
  const part = (v: number) => Math.round(by < 1 ? v * by : mix(v, 255, Math.min(1, by - 1)));
  return `rgb(${part((n >> 16) & 255)} ${part((n >> 8) & 255)} ${part(n & 255)})`;
}

/** The same small number for the same place, so nothing moves by itself between two frames. */
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const saw = (n: number) => Math.abs((((n % 2) + 2) % 2) - 1);

type Cut = "hills" | "peaks" | "pines" | "town";
/** The papers that stand in an hour, from far to near: what it is, how far behind its 0, how low, how dark. */
const GROUND: readonly (readonly [cut: Cut, far: number, low: number, tone: number])[][] = [
  [["hills", 0.32, 0.72, 0.74], ["pines", 0.2, 0.94, 0.52], ["pines", 0.08, 1.12, 0.32]],
  [["peaks", 0.34, 0.82, 0.8], ["peaks", 0.21, 0.98, 0.6], ["hills", 0.09, 1.04, 0.42]],
  [["hills", 0.34, 0.7, 0.86], ["hills", 0.22, 0.84, 0.68], ["pines", 0.09, 1.1, 0.42]],
  [["hills", 0.36, 0.72, 0.9], ["town", 0.22, 0.98, 0.66], ["town", 0.09, 1.2, 0.44]],
  [["hills", 0.34, 0.74, 1.22], ["hills", 0.21, 0.88, 0.86], ["hills", 0.09, 1.02, 0.66]],
];
/** Clouds: the hour, where, how far behind, how big, how light. */
const CLOUDS = [
  [1, -1.3, -0.52, 0.24, 0.24, 1.14],
  [2, 1.35, -0.5, 0.2, 0.3, 1.26],
  [2, -1.05, -0.74, 0.32, 0.22, 1.36],
  [3, -1.45, -0.52, 0.2, 0.3, 1.36],
  [3, 1.15, -0.76, 0.3, 0.24, 1.46],
  [4, 1.5, -0.46, 0.2, 0.28, 1.6],
] as const;

/** How high the paper is at `u`. */
const HEIGHT: Record<Exclude<Cut, "town">, (u: number) => number> = {
  hills: (u) => Math.sin(u * 1.9) * 0.1 + Math.sin(u * 3.7 + 1) * 0.04,
  peaks: (u) => saw(u * 1.3) * 0.4 + saw(u * 5 + 0.5) * 0.06,
  pines: (u) => saw(u * 10) * (0.13 + 0.09 * noise(Math.floor(u * 5 + 0.5))) + Math.sin(u * 1.6) * 0.07,
};
const STEP = { hills: 0.08, peaks: 0.05, pines: 0.05 } as const;

/** A 4 from its top left corner. It keeps the weight of its strokes when it is pushed narrow. */
function four(c: Ctx, w: number, h: number) {
  const r = Math.min(h * 0.03, w * 0.08);
  const stem = Math.min(h * 0.24, w * 0.36);
  const bar = Math.min(h * 0.19, stem);
  const foot = clamp(w - stem * 2, 0, w * 0.13);
  const [x0, x1, q] = [w - foot - stem, w - foot, h * 0.62];
  const slope = Math.hypot(x0, q);
  // The hole: the triangle one stroke inside the outer one.
  const [top, side] = [(bar * slope) / Math.max(x0, 1), (bar * slope) / q];
  c.beginPath();
  for (const [x, y] of [[r, q + bar - r], [r, q], [x0, r], [x1 - r, r], [x1 - r, q + r], [w - r, q + r], [w - r, q + bar - r], [x1 - r, q + bar - r], [x1 - r, h - r], [x0 + r, h - r], [x0 + r, q + bar - r]] as const) c.lineTo(x, y);
  c.closePath();
  if (top < q - 2 && side < x0 - 2) {
    c.moveTo(x0 + r, top + r);
    c.lineTo(side + r, q + r);
    c.lineTo(x0 + r, q + r);
    c.closePath();
  }
  c.fill("evenodd");
  c.lineWidth = r * 2;
  c.lineJoin = "round";
  c.stroke();
}

/** A 0 around x, y with the half sizes a and b: a pill, and a sheet with sharp corners once `round` is 0. */
const pill = (c: Ctx, x: number, y: number, a: number, b: number, round = 1) => c.roundRect(x - a, y - b, a * 2, b * 2, Math.max(0, Math.min(a, b) * round));

/** The house at the end, `s` px to one unit, standing on its hill around x, y. */
function house(c: Ctx, x: number, y: number, s: number, w: number, h: number, colors: readonly string[]) {
  const warm = colors.at(-2) ?? "#f3a95a";
  const morning = colors.at(-1) ?? "#fdebcb";
  const dusk = colors[2] ?? warm;
  const sky = c.createLinearGradient(0, y - s, 0, y + s * 0.7);
  sky.addColorStop(0, shade(morning, 1.45));
  sky.addColorStop(1, morning);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  c.fillStyle = shade(warm, 1.35);
  c.beginPath();
  c.arc(x + s * 0.62, y - s * 0.42, s * 0.2, 0, 7);
  c.fill();
  const hill = (low: number, bend: number, tone: number, by: number) => {
    c.fillStyle = shade(warm, tone);
    c.beginPath();
    c.moveTo(-20, h + 20);
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const px = mix(-20, w + 20, i / n);
      const u = (px - x) / s;
      c.lineTo(px, y + s * (low + bend * u * u + Math.sin(u * 2.1 + by) * 0.05));
    }
    c.lineTo(w + 20, h + 20);
    c.fill();
  };
  hill(0.34, 0.03, 1.4, 2);
  hill(0.44, 0.06, 1.12, 0);
  // The path to the door.
  c.fillStyle = shade(morning, 1.3);
  c.beginPath();
  c.moveTo(x - s * 0.05, y + s * 0.41);
  c.lineTo(x + s * 0.05, y + s * 0.41);
  c.quadraticCurveTo(x + s * 0.08, y + s * 0.75, x + s * 0.44, y + s * 1.7);
  c.lineTo(x - s * 0.16, y + s * 1.7);
  c.quadraticCurveTo(x - s * 0.1, y + s * 0.75, x - s * 0.05, y + s * 0.41);
  c.fill();
  const box = (a: number, b: number, bw: number, bh: number, fill: string, r = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x + a * s, y + b * s, bw * s, bh * s, r * s);
    c.fill();
  };
  box(0.13, -0.2, 0.07, 0.2, shade(dusk, 0.72));
  box(-0.24, 0.02, 0.48, 0.42, shade(morning, 1.72));
  // The side of the wall the sun does not reach.
  box(-0.24, 0.02, 0.09, 0.42, shade(morning, 0.93));
  c.fillStyle = dusk;
  c.beginPath();
  c.moveTo(x - 0.32 * s, y + 0.05 * s);
  c.lineTo(x, y - 0.24 * s);
  c.lineTo(x + 0.32 * s, y + 0.05 * s);
  c.closePath();
  c.fill();
  box(-0.055, 0.19, 0.11, 0.25, shade(colors[1] ?? dusk, 0.9), 0.012);
  box(0.11, 0.15, 0.08, 0.1, shade(warm, 1.2), 0.01);
  box(-0.17, 0.15, 0.08, 0.1, shade(warm, 1.2), 0.01);
}

/** Draws the whole picture. What is around the number stays clear, so the page shows through. */
export function paintTunnel(c: Ctx, v: TunnelView) {
  const { width: W, height: H, colors, opens, eye } = v;
  const count = colors.length - 1;
  const g = tunnelBox(W, H, opens[0] ?? 0);
  const [cx, cy] = [W / 2, H / 2];
  // One movement that starts and ends softly.
  const near = v.walk * v.walk * (3 - 2 * v.walk);
  const way = near * (count + PAST);
  const melt = near ** 7;
  const stem = Math.min(g.high * 0.21, g.zero * 0.3);
  const bar = Math.min(g.high * 0.17, stem * 0.95);
  const unit = g.high / 2 - bar;
  const my = cy - Math.sin(near * Math.PI) ** 2 * (1 - Math.cos(near * (count + 1) * Math.PI * 2)) * H * 0.006;
  const seen = (i: number) => 1 / Math.max(1 + (i - way) * DEEP, 0.002);
  /** Half the opening of a 0, before it gets smaller with the distance. The last ones become the page itself. */
  const hole = (i: number): [number, number] => {
    const w = g.wide * mix(SHUT, OPEN, opens[i] ?? 0);
    const [a, b] = [Math.max(w / 2 - Math.min(g.high * 0.21, w * 0.3), 2), unit];
    if (i < count - 1) return [a, b];
    const end = 1 - PAST * DEEP;
    return [mix(a, (W / 2 + 3) * end, melt), mix(b, (H / 2 + 3) * end, melt)];
  };
  // The far ones move with the eye, so the tunnel bends.
  const spot = (i: number) => cx + eye * g.wide * 0.05 * (1 - clamp(seen(i)));

  c.clearRect(0, 0, W, H);
  c.lineCap = "butt";

  /** One hour: its sky, and its papers from the far ones to the near ones. */
  const hour = (i: number) => {
    const base = colors[i]!;
    const x = spot(i);
    const depth = Math.max(1 + (i - way) * DEEP, 0);
    const size = (behind: number) => unit / Math.max(depth + behind * DEEP, 0.004);
    // The light of the next hour comes through its 0.
    const glow = hole(i + 1)[1] * seen(i + 1);
    const sky = c.createRadialGradient(spot(i + 1), my, glow * 0.7, spot(i + 1), my, Math.max(glow * 3.2, 1));
    sky.addColorStop(0, shade(colors[i + 1]!, 1.08));
    sky.addColorStop(0.25, shade(base, 1.06));
    // Night is darkest at its edge; toward the morning the edge clears.
    sky.addColorStop(1, shade(base, mix(0.62, 0.9, i / Math.max(1, count - 1))));
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    if (i < 2) {
      c.fillStyle = "#fff6e0";
      c.beginPath();
      for (let n = 0; n < (i ? 26 : 70); n++) {
        const z = size(0.08 + noise(n + 3) * 0.36);
        const [sx, sy] = [x + (noise(n * 2.3 + i) - 0.5) * 5.4 * z, my + (noise(n * 5.1 + i) * 1.4 - 1.15) * z];
        const dot = Math.min((0.006 + 0.014 * noise(n * 7.7) ** 3) * z, 4);
        if (sx < -9 || sx > W + 9 || sy < -9 || sy > H + 9) continue;
        c.moveTo(sx + dot, sy);
        c.arc(sx, sy, dot, 0, 7);
      }
      c.fill();
    }
    if (i === 0) {
      // A thin moon: a disc less the disc that covers it. It hangs between the edge of this 0 and the next.
      const z = size(0.28);
      const r = 0.13 * z;
      const [sx, sy] = [x + Math.min(0.42 + (opens[0] ?? 0) * 1.2, 1.5) * z, my - 0.88 * z];
      c.fillStyle = "#fff1cf";
      c.beginPath();
      c.arc(sx, sy, r, -1.2, 2.77);
      c.arc(sx - r * 0.42, sy - r * 0.27, r * 0.87, 2.29, -0.72, true);
      c.fill();
    }
    if (i === count - 1) {
      const z = size(0.44);
      c.fillStyle = shade(base, 1.5);
      c.beginPath();
      c.arc(x + 0.5 * z, my + 0.16 * z, 0.52 * z, 0, 7);
      c.fill();
    }
    for (const [when, u, w, behind, big, tone] of CLOUDS) {
      if (when !== i) continue;
      const z = size(behind);
      const [sx, sy, r] = [x + u * z, my + w * z, big * z];
      if (sx + r * 2 < 0 || sx - r * 2 > W || sy + r < 0) continue;
      c.fillStyle = shade(base, tone);
      c.beginPath();
      c.roundRect(sx - r * 1.5, sy, r * 3, r * 0.4, r * 0.2);
      c.roundRect(sx - r * 0.7, sy - r * 0.3, r * 1.5, r * 0.5, r * 0.25);
      c.fill();
    }
    (GROUND[i] ?? GROUND.at(-1)!).forEach(([cut, behind, low, tone], n) => {
      const z = size(behind);
      const seed = i * 7 + n * 3;
      if (my + (low - 0.6) * z > H + 40) return;
      const [from, to] = [(-20 - x) / z, (W + 20 - x) / z];
      c.fillStyle = shade(base, tone);
      c.beginPath();
      c.moveTo(-20, H + 60);
      if (cut === "town") {
        const wide = 0.21;
        const lit: [number, number][] = [];
        for (let k = Math.floor(from / wide); k <= Math.ceil(to / wide); k++) {
          const [left, right] = [x + k * wide * z, x + (k + 1) * wide * z];
          const top = my + (low - 0.06 - noise(k + seed) * 0.26) * z;
          c.lineTo(left, top);
          // Every other house has a pointed roof.
          if (noise(k * 3 + seed) > 0.45) c.lineTo((left + right) / 2, top - 0.11 * z);
          c.lineTo(right, top);
          if (noise(k * 5 + seed) > 0.4) lit.push([left + 0.06 * z, top + 0.06 * z]);
        }
        c.lineTo(W + 20, H + 60);
        c.fill();
        c.fillStyle = shade(colors.at(-2)!, 1.25);
        for (const [a, b] of lit) c.fillRect(a, b, 0.032 * z, 0.045 * z);
        return;
      }
      const step = STEP[cut];
      for (let k = Math.floor(from / step) - 1; k <= Math.ceil(to / step) + 1; k++) c.lineTo(x + k * step * z, my + (low - HEIGHT[cut](k * step + seed)) * z);
      c.lineTo(W + 20, H + 60);
      c.fill();
    });
  };

  // Each hour is only seen through the 0 before it, so the clips add up. What is behind the last full one is not drawn.
  let first = 0;
  const covers = (i: number) => {
    const [a, b] = hole(i);
    return 1 + (i - way) * DEEP < 0.03 || (a * seen(i) > W * 0.95 && b * seen(i) > H * 0.95);
  };
  for (let i = 0; i < count; i++) if (covers(i)) first = i;
  c.save();
  for (let i = first; i <= count; i++) {
    const passed = i < count && i === first && covers(i);
    const s = seen(i);
    const [a, b] = hole(i);
    const x = spot(i);
    // The first one ends under the number's own 0, so there is never a gap.
    const extra = i ? 0 : bar * 0.4 * s;
    const round = i < count - 1 ? 1 : 1 - melt;
    if (!passed) {
      c.beginPath();
      pill(c, x, my, a * s + extra, b * s + extra, round);
      c.clip();
    }
    if (i === count) house(c, x, my + unit * s * 0.08, unit * s * mix(1.05, 0.86, near), W, H, colors);
    else hour(i);
    if (passed) continue;
    // The paper in front throws a shadow, and has a thin bright edge.
    const soft = i === count ? (1 - near) ** 2 : 1;
    c.strokeStyle = `rgb(12 8 40 / ${0.07 * soft})`;
    c.beginPath();
    pill(c, x, my + b * s * 0.05, a * s + extra, b * s + extra, round);
    for (let n = 1; n <= 6; n++) {
      c.lineWidth = n * 0.05 * b * s;
      c.stroke();
    }
    if (i) {
      c.strokeStyle = `rgb(255 244 224 / ${0.42 * soft})`;
      c.lineWidth = Math.max(b * s * 0.024, 1);
      c.beginPath();
      pill(c, x, my, a * s, b * s, round);
      c.stroke();
    }
  }
  c.restore();

  // The number itself, until you are through it.
  const gone = 1 - way * DEEP;
  if (gone < 0.03) return;
  c.save();
  c.translate(cx, my);
  c.scale(1 / gone, 1 / gone);
  c.translate(-cx, -cy);
  c.fillStyle = v.ink;
  c.strokeStyle = v.ink;
  const gap = Math.max(g.high * 0.035, 4);
  const w = (g.wide - g.zero) / 2 - gap;
  for (const side of [-1, 1]) {
    if (w < 6) break;
    c.save();
    c.translate(side < 0 ? g.x : g.x + g.wide - w, g.y + g.high);
    c.transform(1, 0, -side * v.lean, 1, 0, 0);
    c.translate(0, -g.high);
    four(c, w, g.high);
    c.restore();
  }
  c.beginPath();
  pill(c, cx, cy, g.zero / 2, g.high / 2);
  pill(c, cx, cy, g.zero / 2 - stem, unit);
  c.fill("evenodd");
  c.restore();
}

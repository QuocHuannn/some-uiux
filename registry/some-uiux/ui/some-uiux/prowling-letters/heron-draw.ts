/** @registry part-of="prowling-letters" */

/**
 * The heron as a paper cut-out. Everything is measured in em of the headline (1 is the size of the letters), y goes
 * down, and every shape is a handful of straight snips, like the letters it stands behind.
 */

export interface HeronPose {
  /** The middle of the body. */
  x: number;
  y: number;
  /** 1 faces right, -1 left; in between it is turning. */
  dir: number;
  /** Radians, positive leans the chest down. */
  pitch: number;
  head: { x: number; y: number; dir: number; angle: number };
  feet: readonly [{ x: number; y: number }, { x: number; y: number }];
  /** 0 flat, 1 raised. */
  crest: number;
  /** 0 open, 1 closed. */
  lid: number;
  /** How far the beak is open, 0 to 1. */
  open: number;
  /** Where the pupil sits in the eye, -1 to 1 each way, in the page's directions. */
  gaze: readonly [number, number];
}

export interface HeronColors {
  back: string;
  wing: string;
  quill: string;
  pale: string;
  paleShade: string;
  dark: string;
  beak: string;
  beakShade: string;
  eye: string;
  leg: string;
  shadow: string;
}

type Pt = readonly [number, number];
type Ctx = CanvasRenderingContext2D;

/** Where the neck leaves the body, seen from the middle of the body. */
const NECK: Pt = [0.31, -0.1];
/** Where the legs leave it. */
const HIPS: readonly [Pt, Pt] = [[-0.07, 0.16], [0.07, 0.17]];
/** The eye, seen from the middle of the head; the beak's tip. */
export const EYE: Pt = [0.045, -0.032];
export const TIP: Pt = [0.575, 0.045];

const cm = (flat: readonly number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < flat.length; i += 2) out.push([(flat[i] ?? 0) / 100, (flat[i + 1] ?? 0) / 100]);
  return out;
};

const BODY = cm([38, -13, 43, -2, 41, 9, 32, 19, 16, 25, -4, 25, -22, 20, -44, 18, -50, 10, -36, -4, -16, -17, 6, -25, 26, -23]);
const BELLY = cm([42, -2, 41, 9, 32, 19, 16, 25, -4, 25, -18, 21, 4, 17, 22, 9, 34, -2]);
const TAIL = cm([-28, 4, -64, 14, -71, 21, -62, 24, -40, 22, -20, 16]);
const QUILLS = [cm([0, 6, -34, 9, -80, 24, -48, 22, -14, 19, 8, 13]), cm([2, 2, -30, 2, -73, 16, -44, 15, -12, 14, 10, 8])];
const WING = cm([28, -15, 31, -5, 23, 4, 8, 10, 1, 8, -6, 13, -14, 10, -22, 13, -30, 8, -40, 9, -60, 10, -43, -1, -24, -13, -2, -22, 16, -22]);
const COVERT = cm([27, -14, 29, -6, 20, 1, 12, -1, 5, 4, -3, 0, -11, 3, -18, -3, -30, -2, -18, -13, 0, -20, 15, -20]);
const PATCH = cm([38, -8, 36, 3, 28, 8, 24, 2, 30, -5]);
const SKULL = cm([-16, -1, -14, -8, -6, -12.5, 4, -12.5, 13, -8, 17, -2, 15, 4, 7, 8.5, -4, 9.5, -13, 6]);
const CHEEK = cm([-15, 2, -2, 4, 15, 3.5, 7, 8.5, -4, 9.5, -13, 6]);
const UPPER = cm([11, -7, 21, -5.5, 40, 0, 58, 4.5, 34, 3.6, 12, 2.4]);
const LOWER = cm([11, 2.2, 34, 3.4, 56, 4.8, 30, 7, 12, 6.2]);
const CAP = cm([14, -7.4, 9, -11.5, 2, -14, -7, -14.2, -15, -10, -20, -3, -13, -4, -6, -3.4, -1.5, -5.6, 5, -6.3, 10, -5.4]);

function trace(ctx: Ctx, pts: readonly Pt[]): void {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i] as Pt;
    if (i) ctx.lineTo(p[0], p[1]);
    else ctx.moveTo(p[0], p[1]);
  }
  ctx.closePath();
}

/** One sheet of paper: a soft step of shadow on what lies below it, then the sheet. */
function sheet(ctx: Ctx, pts: readonly Pt[], fill: string, c: HeronColors, lift = 0.012): void {
  trace(ctx, pts);
  if (lift) {
    const m = ctx.getTransform();
    // The light comes from above left on the page, whichever way the bird faces.
    const k = Math.hypot(m.c, m.d) || 1;
    ctx.fillStyle = c.shadow;
    for (const far of [1, 0.5]) {
      ctx.setTransform(m.a, m.b, m.c, m.d, m.e + lift * far * k * 0.6, m.f + lift * far * k);
      trace(ctx, pts);
      ctx.fill();
    }
    ctx.setTransform(m);
    trace(ctx, pts);
  }
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A long feather: pointed at both ends, widest a third of the way, bent by `bow`. */
function feather(from: Pt, to: Pt, wide: number, bow: number): Pt[] {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const at = (t: number, side: number): Pt => {
    const b = Math.sin(t * Math.PI) * bow;
    const w = side * wide * (t < 0.34 ? t / 0.34 : 1 - (t - 0.34) / 0.66);
    return [from[0] + dx * t - dy * (b + w), from[1] + dy * t + dx * (b + w)];
  };
  return [at(0, 1), at(0.16, 1), at(0.36, 1), at(0.68, 1), at(1, 1), at(0.68, -1), at(0.36, -1), at(0.16, -1)];
}

const BREAST = [feather([0.36, 0.02], [0.2, 0.4], 0.07, -0.1), feather([0.39, 0], [0.285, 0.37], 0.07, -0.08), feather([0.4, -0.02], [0.35, 0.3], 0.075, -0.06)];
const MANTLE = [feather([0.16, -0.19], [-0.4, 0.05], 0.035, -0.06), feather([0.2, -0.16], [-0.27, 0.09], 0.035, -0.07), feather([0.24, -0.12], [-0.1, 0.1], 0.045, -0.08)];

const turn = (p: Pt, a: number): Pt => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

/** In the middle of a turn it is seen from the front: narrow, never as thin as the edge of a sheet. */
const wide = (dir: number) => (Math.abs(dir) < 0.32 ? (dir < 0 ? -0.32 : 0.32) : dir);

/** A point of the body on the page. */
function onBody(p: HeronPose, at: Pt): Pt {
  const r = turn(at, p.pitch);
  return [p.x + r[0] * wide(p.dir), p.y + r[1]];
}

export const neckRoot = (p: Pick<HeronPose, "x" | "y" | "dir" | "pitch">): Pt => onBody(p as HeronPose, NECK);

const NECK_LENGTH = 1.02;
const STEPS = 22;

/** The line of the neck, from the chest to the nape: what it has too much of is folded into an S. */
function neckLine(p: HeronPose): Pt[] {
  const from = neckRoot(p);
  const h = p.head;
  const back = turn([-0.075 * h.dir, 0.035], h.angle * Math.sign(h.dir || 1));
  const to: Pt = [h.x + back[0], h.y + back[1]];
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const slack = Math.max(0, Math.min(1, (NECK_LENGTH - dist) / NECK_LENGTH)) * Math.min(1, dist / 0.38);
  // Drawn in on the shoulders it bulges over the chest; there is no room for the loop behind the head.
  const loop = slack * Math.max(0, Math.min(1, (dist - 0.2) / 0.3));
  const reach = Math.max(0.16, dist * 0.42);
  const a: Pt = [from[0] + p.dir * (0.1 + slack * 0.42), from[1] - reach * 0.55 + slack * 0.1];
  const b: Pt = [to[0] - h.dir * (0.08 + loop * 0.5), to[1] + reach * 0.5 - loop * 0.14];
  const out: Pt[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const u = 1 - t;
    out.push([u * u * u * from[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * to[0], u * u * u * from[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * to[1]]);
  }
  return out;
}

/** How wide the neck is at `t` of its length. */
const girth = (t: number) => 0.058 + 0.072 * (1 - t) ** 2.2 + 0.012 * Math.max(0, t * 5 - 4);

/** A strip along the neck between two offsets, -1 (its back) to 1 (its front). */
function strip(line: readonly Pt[], dir: number, lo: number, hi: number, from = 0, to = 1): Pt[] {
  const a: Pt[] = [];
  const b: Pt[] = [];
  const first = Math.round(from * STEPS);
  const last = Math.round(to * STEPS);
  for (let i = first; i <= last; i += 1) {
    const p = line[i] as Pt;
    const q = line[Math.max(0, i - 1)] as Pt;
    const r = line[Math.min(STEPS, i + 1)] as Pt;
    const len = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
    const nx = (-(r[1] - q[1]) / len) * dir;
    const ny = ((r[0] - q[0]) / len) * dir;
    const w = girth(i / STEPS);
    a.push([p[0] + nx * w * lo, p[1] + ny * w * lo]);
    b.push([p[0] + nx * w * hi, p[1] + ny * w * hi]);
  }
  return [...a, ...b.reverse()];
}

function drawLeg(ctx: Ctx, p: HeronPose, i: 0 | 1, c: HeronColors): void {
  const hip = onBody(p, HIPS[i]);
  const foot = p.feet[i];
  const side = Math.sign(p.dir) || 1;
  const dx = foot.x - hip[0];
  const dy = foot.y - hip[1];
  const d = Math.hypot(dx, dy) || 1;
  const half = Math.max(0.34, d * 0.5);
  // The joint people take for a knee is the ankle, and it bends backwards.
  const out = Math.sqrt(Math.max(0, half * half - (d * d) / 4)) + 0.012;
  const knee: Pt = [hip[0] + dx * 0.46 - (dy / d) * out * side, hip[1] + dy * 0.46 + (dx / d) * out * side * 0.4];
  ctx.strokeStyle = ctx.fillStyle = i ? c.leg : c.beakShade;
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
  ctx.lineWidth = 0.032;
  ctx.beginPath();
  ctx.moveTo(hip[0], hip[1]);
  ctx.lineTo(knee[0], knee[1]);
  ctx.lineTo(foot.x, foot.y);
  ctx.stroke();
  trace(ctx, [[knee[0] - 0.026, knee[1] - 0.02], [knee[0] + 0.024, knee[1] - 0.026], [knee[0] + 0.028, knee[1] + 0.02], [knee[0] - 0.02, knee[1] + 0.028]]);
  ctx.fill();
  const y = foot.y;
  trace(ctx, [[foot.x - 0.016, y - 0.03], [foot.x + 0.016, y - 0.03], [foot.x + side * 0.15, y + 0.012], [foot.x + side * 0.15, y + 0.026], [foot.x + side * 0.02, y + 0.012], [foot.x + side * 0.08, y + 0.045], [foot.x + side * 0.055, y + 0.05], [foot.x - side * 0.01, y + 0.016], [foot.x - side * 0.075, y + 0.024], [foot.x - side * 0.075, y + 0.012]]);
  ctx.fill();
}

/** What is always behind the letters, but for the legs. */
export function drawHeronBody(ctx: Ctx, p: HeronPose, c: HeronColors): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(wide(p.dir), 1);
  ctx.rotate(p.pitch);
  sheet(ctx, TAIL, c.quill, c);
  sheet(ctx, BODY, c.back, c);
  trace(ctx, BELLY);
  ctx.fillStyle = c.pale;
  ctx.fill();
  for (const b of BREAST) sheet(ctx, b, c.pale, c, 0.01);
  for (const q of QUILLS) sheet(ctx, q, c.quill, c);
  sheet(ctx, WING, c.wing, c);
  sheet(ctx, COVERT, c.back, c);
  sheet(ctx, PATCH, c.dark, c);
  for (const m of MANTLE) sheet(ctx, m, c.pale, c, 0.008);
  ctx.restore();
}

function drawNeck(ctx: Ctx, p: HeronPose, c: HeronColors): void {
  const line = neckLine(p);
  const dir = p.dir < 0 ? -1 : 1;
  // It ends in a point over the shoulder, like a collar.
  const root = line[0] as Pt;
  const next = line[2] as Pt;
  const run = Math.hypot(next[0] - root[0], next[1] - root[1]) || 1;
  const whole: Pt[] = [...strip(line, dir, -1, 1), [root[0] - ((next[0] - root[0]) / run) * 0.13 - dir * 0.03, root[1] - ((next[1] - root[1]) / run) * 0.1 + 0.02]];
  sheet(ctx, whole, c.pale, c, 0.02);
  trace(ctx, strip(line, dir, -1, -0.35));
  ctx.fillStyle = c.paleShade;
  ctx.fill();
  // The dark flecks down the front of the throat.
  ctx.fillStyle = c.dark;
  for (let i = 0; i < 6; i++) {
    const t = 0.1 + i * 0.115;
    const s = strip(line, dir, 0.3 - i * 0.02, 0.62, t, t + 0.09);
    trace(ctx, [s[0] as Pt, s[Math.floor(s.length / 2) - 1] as Pt, s[s.length - 1] as Pt]);
    ctx.fill();
  }
}

function drawHead(ctx: Ctx, p: HeronPose, c: HeronColors): void {
  const h = p.head;
  const flip = wide(h.dir);
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.scale(flip, 1);
  ctx.rotate(h.angle);
  // Two long plumes at the nape.
  const up = p.crest;
  for (const [len, drop, wide] of [[0.44, 0.1, 0.045], [0.34, 0.19, 0.05]] as const) {
    const a = drop / len - up * 0.62;
    sheet(ctx, feather([-0.1, -0.085], [-0.1 - len * Math.cos(a), -0.085 + len * Math.sin(a)], wide, 0.12 - up * 0.05), c.dark, c, 0.008);
  }
  ctx.save();
  ctx.translate(0.11, 0.03);
  ctx.rotate(p.open * 0.3);
  ctx.translate(-0.11, -0.03);
  sheet(ctx, LOWER, c.beakShade, c);
  ctx.restore();
  sheet(ctx, UPPER, c.beak, c);
  sheet(ctx, SKULL, c.pale, c);
  trace(ctx, CHEEK);
  ctx.fillStyle = c.paleShade;
  ctx.fill();
  // The eye.
  const [ex, ey] = EYE;
  const r = 0.046;
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.arc(ex, ey, r * 1.2, 0, 7);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(ex, ey, r, 0, 7);
  ctx.clip();
  ctx.fillStyle = c.eye;
  ctx.fillRect(ex - r, ey - r, r * 2, r * 2);
  const g = turn([p.gaze[0] * Math.sign(flip), p.gaze[1]], -h.angle);
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.arc(ex + g[0] * r * 0.42, ey + g[1] * r * 0.42, r * 0.54, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(ex + g[0] * r * 0.42 - r * 0.2, ey + g[1] * r * 0.42 - r * 0.22, r * 0.16, 0, 7);
  ctx.fill();
  if (p.lid > 0.01) {
    ctx.fillStyle = c.paleShade;
    ctx.fillRect(ex - r, ey - r, r * 2, r * 2 * p.lid);
  }
  ctx.restore();
  // Closed: no ring, only the line where the lids meet.
  if (p.lid > 0.6) {
    ctx.globalAlpha *= (p.lid - 0.6) / 0.4;
    ctx.fillStyle = c.pale;
    ctx.beginPath();
    ctx.arc(ex, ey, r * 1.25, 0, 7);
    ctx.fill();
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.arc(ex, ey - r * 0.35, r * 1.05, 0.5, 2.64);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // The cap comes down over the top of the eye: that is the stare.
  sheet(ctx, CAP, c.dark, c, 0.006);
  ctx.restore();
}

/** Drawn last and slipped in below everything that is there already: the near leg, then the far one. */
export function drawHeronLegs(ctx: Ctx, p: HeronPose, c: HeronColors): void {
  ctx.globalCompositeOperation = "destination-over";
  drawLeg(ctx, p, 1, c);
  drawLeg(ctx, p, 0, c);
  ctx.globalCompositeOperation = "source-over";
}

/** Neck and head: behind the letters too, or in front of them while it strikes. */
export function drawHeronHead(ctx: Ctx, p: HeronPose, c: HeronColors): void {
  drawNeck(ctx, p, c);
  drawHead(ctx, p, c);
}

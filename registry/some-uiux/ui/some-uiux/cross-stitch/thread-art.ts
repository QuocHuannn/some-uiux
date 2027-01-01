/** @registry part-of="cross-stitch" */
/** How thread, cloth and needle are drawn. Every size is in the pixels of the canvas; the light comes from the top left. */
import type { Chart } from "./stitch-pattern";

export type Rgb = readonly [number, number, number];
export interface Point {
  x: number;
  y: number;
}
/** 0 is the half below, "/"; 1 is the half over it, "\". */
export type Leg = 0 | 1;

/** Slightly different drawings of the same half stitch, so a filled shape does not look printed. */
export const VARIANTS = 4;

// Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/cross-stitch-floral/thread-art.ts and stitch-engine.ts at 00caacd.

/** Mixes a colour toward white (above 0) or toward a warm black (below 0). */
export function tone(c: Rgb, amount: number, alpha = 1): string {
  const to = amount > 0 ? [255, 252, 246] : [22, 14, 14];
  const k = Math.min(1, Math.abs(amount));
  const [r, g, b] = c.map((v, i) => Math.round(v + ((to[i] ?? v) - v) * k));
  return `rgb(${r} ${g} ${b} / ${alpha})`;
}

const luma = ([r, g, b]: Rgb) => (r * 0.299 + g * 0.587 + b * 0.114) / 255;

const jitter = (seed: number) => {
  const v = Math.sin(seed * 127.1 + 11.7) * 43758.545;
  return v - Math.floor(v) - 0.5;
};

const INSET = 0.09;
/** Width of a half stitch and how far apart its two strands lie, as shares of a cell. */
const STRAND = 0.2;
const APART = 0.185;

/** Where a half stitch comes up and goes down, in cells. */
export function legEnds(leg: Leg): [Point, Point] {
  return leg === 0
    ? [{ x: INSET, y: 1 - INSET }, { x: 1 - INSET, y: INSET }]
    : [{ x: 1 - INSET, y: 1 - INSET }, { x: INSET, y: INSET }];
}

/** A point on a strand: `at` along the half stitch, `side` across it. Strands meet in the holes and lie apart between them. */
function onStrand(leg: Leg, variant: number, side: number, at: number): Point {
  const [a, b] = legEnds(leg);
  const belly = Math.sin(Math.PI * at);
  const off = side * (0.5 + 0.5 * belly) + jitter(variant * 7 + leg * 3) * 0.06 * belly;
  // Across is down and to the right for "/", down and to the left for "\".
  const nx = (leg === 0 ? 1 : -1) * Math.SQRT1_2;
  return { x: a.x + (b.x - a.x) * at + off * nx, y: a.y + (b.y - a.y) * at + off * Math.SQRT1_2 };
}

function strand(ctx: CanvasRenderingContext2D, px: number, leg: Leg, variant: number, side: number, from: number, to: number, dx = 0, dy = 0) {
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const p = onStrand(leg, variant, side, from + ((to - from) * i) / 8);
    if (i) ctx.lineTo((p.x + dx) * px, (p.y + dy) * px);
    else ctx.moveTo((p.x + dx) * px, (p.y + dy) * px);
  }
  ctx.stroke();
}

/**
 * One half stitch of two twisted strands, drawn from the hole it came up through; the origin is the cell's top left.
 * `grow` is how much of it has been pulled through.
 */
export function drawLeg(ctx: CanvasRenderingContext2D, px: number, leg: Leg, variant: number, color: Rgb, grow = 1) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const fine = px >= 13;
  const sides = [-APART / 2, APART / 2];
  // Shadow on the cloth and on the half below.
  ctx.strokeStyle = "rgb(24 14 10 / 0.3)";
  ctx.lineWidth = (APART + STRAND + 0.02) * px;
  strand(ctx, px, leg, variant, 0, 0.02, grow, 0.035, 0.06);
  // Edge, then the body of each strand.
  const deep = luma(color) < 0.25;
  const pale = luma(color) > 0.8;
  ctx.strokeStyle = tone(color, pale ? -0.24 : -0.42);
  for (const s of sides) {
    ctx.lineWidth = (STRAND + 0.05) * px;
    strand(ctx, px, leg, variant, s, 0, grow);
  }
  sides.forEach((s, i) => {
    // For "/" the first strand is the upper left one, in the light; "\" lies along the light and shows it on its upper right.
    ctx.strokeStyle = tone(color, i === 0 ? (deep ? 0.1 : 0.05) : pale ? -0.04 : -0.09);
    ctx.lineWidth = STRAND * px;
    strand(ctx, px, leg, variant, s, 0, grow);
  });
  if (fine) {
    // The twist: short slanted furrows across each strand, and a light ridge beside each.
    const turns = 5;
    ctx.lineWidth = Math.max(0.7, 0.036 * px);
    for (const s of sides) {
      for (let k = 0; k < turns; k++) {
        const at = (k + 0.5 + jitter(variant + k) * 0.3) / turns;
        if (at > grow - 0.05) break;
        for (const [shift, style] of [[0, tone(color, -0.5, pale ? 0.26 : 0.42)], [0.055, tone(color, 0.5, deep ? 0.28 : 0.34)]] as const) {
          const p = onStrand(leg, variant, s - STRAND * 0.4, at + shift - 0.05);
          const q = onStrand(leg, variant, s + STRAND * 0.4, at + shift + 0.05);
          ctx.strokeStyle = style;
          ctx.beginPath();
          ctx.moveTo(p.x * px, p.y * px);
          ctx.lineTo(q.x * px, q.y * px);
          ctx.stroke();
        }
      }
    }
  }
  // Sheen on the belly.
  if (grow > 0.5) {
    sides.forEach((s, i) => {
      ctx.strokeStyle = tone(color, 0.62, (i === 0 ? 0.5 : 0.24) * (leg === 0 ? 0.85 : 1) * (deep ? 0.7 : 1));
      ctx.lineWidth = Math.max(0.6, STRAND * 0.3 * px);
      strand(ctx, px, leg, variant, s - STRAND * 0.2, 0.26, Math.min(0.74, grow - 0.06));
    });
  }
  // Both ends go down into the cloth.
  const [a, b] = legEnds(leg);
  for (const [end, show] of [[a, true], [b, grow >= 1]] as const) {
    if (!show) continue;
    const r = 0.26 * px;
    const g = ctx.createRadialGradient(end.x * px, end.y * px, 0, end.x * px, end.y * px, r);
    g.addColorStop(0, `rgb(20 12 10 / ${pale ? 0.26 : 0.42})`);
    g.addColorStop(1, "rgb(20 12 10 / 0)");
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(end.x * px, end.y * px, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** The light caught by a finished half stitch, laid over it while the needle is near. */
export function drawGlint(ctx: CanvasRenderingContext2D, px: number, leg: Leg, variant: number) {
  ctx.lineCap = "round";
  for (const s of [-APART / 2, APART / 2]) {
    ctx.strokeStyle = "rgb(255 253 246 / 0.3)";
    ctx.lineWidth = STRAND * 0.72 * px;
    strand(ctx, px, leg, variant, s, 0.14, 0.86);
    ctx.strokeStyle = "rgb(255 253 246 / 0.75)";
    ctx.lineWidth = Math.max(0.6, STRAND * 0.32 * px);
    strand(ctx, px, leg, variant, s - STRAND * 0.1, 0.28, 0.72);
  }
}

/** A repeating piece of cloth: blocks of woven threads, over and under by turns, with a hole at every corner. */
function weave(px: number, color: Rgb): HTMLCanvasElement {
  const n = 8;
  const cv = document.createElement("canvas");
  cv.width = cv.height = n * px;
  const ctx = cv.getContext("2d");
  if (!ctx) return cv;
  const dark = luma(color) < 0.45;
  ctx.fillStyle = tone(color, dark ? -0.3 : -0.13);
  ctx.fillRect(0, 0, cv.width, cv.height);
  const lanes = px >= 9 ? 4 : 3;
  const lane = px / lanes;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const flat = (x + y) % 2 === 0;
      for (let k = 0; k < lanes; k++) {
        const j = jitter(x * 31 + y * 17 + k * 5);
        const at = k * lane;
        const body = lane * 0.86;
        ctx.fillStyle = tone(color, j * (dark ? 0.1 : 0.09) + (flat ? 0.02 : -0.015));
        if (flat) ctx.fillRect(x * px, y * px + at, px, body);
        else ctx.fillRect(x * px + at, y * px, body, px);
        ctx.fillStyle = tone(color, 0.5, dark ? 0.12 : 0.42);
        if (flat) ctx.fillRect(x * px + px * 0.12, y * px + at + lane * 0.12, px * 0.76, lane * 0.3);
        else ctx.fillRect(x * px + at + lane * 0.12, y * px + px * 0.12, lane * 0.3, px * 0.76);
      }
    }
  }
  const hole = (alpha: number) => (dark ? tone(color, -0.75, alpha) : `rgb(104 78 48 / ${alpha * 0.72})`);
  const r = Math.max(0.8, px * 0.17);
  for (let y = 0; y <= n; y++) {
    for (let x = 0; x <= n; x++) {
      const g = ctx.createRadialGradient(x * px, y * px, 0, x * px, y * px, r);
      g.addColorStop(0, hole(0.86));
      g.addColorStop(0.45, hole(0.56));
      g.addColorStop(1, hole(0));
      ctx.fillStyle = g;
      ctx.fillRect(x * px - r, y * px - r, r * 2, r * 2);
    }
  }
  return cv;
}

export interface Layout {
  W: number;
  H: number;
  /** Side of a cell and the chart's top left corner. */
  px: number;
  ox: number;
  oy: number;
  /** Frayed edge: how far in the woven cloth starts. 0 for cloth up to the edge. */
  fray: number;
}

export function drawCloth(ctx: CanvasRenderingContext2D, { W, H, px, ox, oy, fray }: Layout, color: Rgb, chart: Chart, colors: readonly Rgb[], guide: boolean) {
  ctx.clearRect(0, 0, W, H);
  const piece = weave(px, color);
  const pattern = ctx.createPattern(piece, "repeat");
  if (!pattern) return;
  pattern.setTransform(new DOMMatrix().translate(ox % (px * 8), oy % (px * 8)));
  if (fray) {
    ctx.save();
    ctx.shadowColor = "rgb(20 12 6 / 0.3)";
    ctx.shadowBlur = fray * 0.9;
    ctx.shadowOffsetY = fray * 0.25;
    ctx.fillStyle = tone(color, -0.1);
    ctx.fillRect(fray, fray, W - fray * 2, H - fray * 2);
    ctx.restore();
    // Loose ends, a few to a cell, no two alike.
    const step = px / 4;
    ctx.lineCap = "round";
    const sides: [number, (t: number, d: number, lean: number) => [number, number, number, number]][] = [
      [W, (t, d, l) => [t, fray + 1, t + l, fray - d]],
      [W, (t, d, l) => [t, H - fray - 1, t + l, H - fray + d]],
      [H, (t, d, l) => [fray + 1, t, fray - d, t + l]],
      [H, (t, d, l) => [W - fray - 1, t, W - fray + d, t + l]],
    ];
    sides.forEach(([length, at], s) => {
      for (let t = fray + step / 2, i = 0; t < length - fray; t += step, i++) {
        const j = jitter(i * 3.7 + s * 91);
        const [x0, y0, x1, y1] = at(t, fray * (0.62 + j * 0.55), j * step * 1.6);
        ctx.strokeStyle = tone(color, -0.34, 0.5);
        ctx.lineWidth = Math.max(0.9, step * 0.72);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.strokeStyle = tone(color, j * 0.24);
        ctx.lineWidth = Math.max(0.7, step * 0.46);
        ctx.stroke();
      }
    });
  }
  ctx.fillStyle = pattern;
  ctx.fillRect(fray, fray, W - fray * 2, H - fray * 2);
  if (!guide) return;
  // The printed picture that shows where nothing is sewn yet.
  const light = luma(color) > 0.45;
  for (let i = 0; i < chart.cells.length; i++) {
    const c = colors[chart.cells[i] ?? -1];
    if (!c) continue;
    const x = ox + (i % chart.cols) * px;
    const y = oy + Math.floor(i / chart.cols) * px;
    ctx.fillStyle = light && luma(c) > 0.8 ? "rgb(110 92 70 / 0.16)" : tone(c, light ? 0 : 0.1, light ? 0.3 : 0.36);
    ctx.fillRect(x + px * 0.12, y + px * 0.12, px * 0.76, px * 0.76);
  }
}

const EYE = 0.9;
/** The needle leans like one held in a right hand: the tip is its top left end. */
const LEAN = 0.86;

export const needleEye = (tip: Point, length: number): Point => ({ x: tip.x + Math.cos(LEAN) * length * EYE, y: tip.y + Math.sin(LEAN) * length * EYE });

function needleShape(ctx: CanvasRenderingContext2D, length: number, w: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.28, -w * 0.44, length * 0.78, -w * 0.5);
  ctx.quadraticCurveTo(length * 0.97, -w * 0.68, length, 0);
  ctx.quadraticCurveTo(length * 0.97, w * 0.68, length * 0.78, w * 0.5);
  ctx.quadraticCurveTo(length * 0.28, w * 0.44, 0, 0);
  ctx.closePath();
}

/** Where a parked needle dives under the cloth and comes up again, as shares of its length. */
const DIVE = [0.27, 0.46] as const;

/** `lift` is how far it is off the cloth, 0 to 1. `parked` runs its middle under the cloth. */
export function drawNeedle(ctx: CanvasRenderingContext2D, tip: Point, length: number, lift: number, parked: boolean) {
  const w = length * 0.078;
  const k = length / 64;
  const clip = () => {
    if (!parked) return;
    ctx.beginPath();
    ctx.rect(-length * 0.1, -length, length * (0.1 + DIVE[0]), length * 2);
    ctx.rect(length * DIVE[1], -length, length * (1.1 - DIVE[1]), length * 2);
    ctx.clip();
  };
  // Shadow: a few widening copies, which every browser draws alike and fast.
  ctx.save();
  ctx.translate(tip.x + (1.2 + lift * 5) * k, tip.y + (2 + lift * 8) * k);
  ctx.rotate(LEAN);
  clip();
  ctx.lineJoin = "round";
  for (const [spread, alpha] of [[0, 0.16], [1.4 + lift * 1.6, 0.09], [3 + lift * 3, 0.05]] as const) {
    needleShape(ctx, length, w);
    ctx.fillStyle = ctx.strokeStyle = `rgb(24 14 8 / ${alpha})`;
    ctx.fill();
    if (spread) {
      ctx.lineWidth = spread * k;
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(LEAN);
  clip();
  needleShape(ctx, length, w);
  const steel = ctx.createLinearGradient(0, -w * 0.6, 0, w * 0.6);
  for (const [at, c] of [[0, "#7b8087"], [0.22, "#eceef0"], [0.42, "#ffffff"], [0.62, "#b3b8be"], [1, "#50555c"]] as const) steel.addColorStop(at, c);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.strokeStyle = "rgb(36 38 44 / 0.5)";
  ctx.lineWidth = 0.7 * k;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(length * EYE, 0, length * 0.052, w * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgb(34 28 26 / 0.88)";
  ctx.fill();
  ctx.restore();
  if (parked) {
    // The cloth is pinched where the needle goes in and comes out.
    for (const at of DIVE) {
      const x = tip.x + Math.cos(LEAN) * length * at;
      const y = tip.y + Math.sin(LEAN) * length * at;
      const g = ctx.createRadialGradient(x, y, 0, x, y, w * 1.1);
      g.addColorStop(0, "rgb(24 14 8 / 0.5)");
      g.addColorStop(1, "rgb(24 14 8 / 0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - w * 1.1, y - w * 1.1, w * 2.2, w * 2.2);
    }
  }
}

/** The loose thread, as one smooth line through its points. */
export function drawThread(ctx: CanvasRenderingContext2D, pts: readonly Point[], color: Rgb, width: number) {
  const first = pts[0];
  if (!first) return;
  const path = new Path2D();
  path.moveTo(first.x, first.y);
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i] as Point;
    const q = pts[i + 1] as Point;
    path.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
  }
  const last = pts[pts.length - 1] as Point;
  path.lineTo(last.x, last.y);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.translate(width * 0.5, width * 1.1);
  ctx.strokeStyle = "rgb(24 14 8 / 0.22)";
  ctx.lineWidth = width * 1.15;
  ctx.stroke(path);
  ctx.translate(-width * 0.5, -width * 1.1);
  ctx.strokeStyle = tone(color, -0.42);
  ctx.lineWidth = width * 1.25;
  ctx.stroke(path);
  ctx.strokeStyle = tone(color, 0.03);
  ctx.lineWidth = width * 0.92;
  ctx.stroke(path);
  // The twist, as dashes of light and shade along it.
  ctx.lineCap = "butt";
  ctx.setLineDash([width * 0.55, width * 0.75]);
  ctx.strokeStyle = tone(color, -0.5, 0.35);
  ctx.lineWidth = width * 0.8;
  ctx.stroke(path);
  ctx.lineDashOffset = width * 0.6;
  ctx.strokeStyle = tone(color, 0.6, 0.5);
  ctx.lineWidth = width * 0.34;
  ctx.stroke(path);
  ctx.restore();
}

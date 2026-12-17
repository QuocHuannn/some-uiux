/** @registry part-of="snap-sketch" */
/**
 * Pure geometry for Snap Sketch: resampling, simplification, shape recognition and the clean outline a rough stroke
 * snaps to, plus the tapered ink outline of a stroke. No React, no DOM. Board units: x runs 0..1000.
 */

export interface Pt {
  x: number;
  y: number;
}
/** A centreline point with its pressure (0..1). */
export interface InkPt extends Pt {
  p: number;
}

export type SketchShape = "freehand" | "line" | "circle" | "ellipse" | "rectangle" | "square" | "triangle" | "quad";

export interface Recognized {
  shape: Exclude<SketchShape, "freehand">;
  /** The clean outline, `n` points (closed shapes: not repeating the first point). */
  points: Pt[];
  closed: boolean;
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export function pathLength(pts: readonly Pt[], closed = false): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1]!, pts[i]!);
  if (closed && pts.length > 1) len += dist(pts[pts.length - 1]!, pts[0]!);
  return len;
}

/** `n` points evenly spaced by arc length along the polyline (closed: around the loop). */
export function resample(pts: readonly Pt[], n: number, closed = false): Pt[] {
  if (pts.length === 0) return [];
  const src = closed ? [...pts, pts[0]!] : pts.slice();
  const total = pathLength(src);
  if (total === 0 || src.length < 2) return Array.from({ length: n }, () => ({ ...src[0]! }));
  const step = total / (closed ? n : n - 1);
  const out: Pt[] = [{ ...src[0]! }];
  let acc = 0;
  for (let i = 1; i < src.length && out.length < n; i++) {
    let a = src[i - 1]!;
    const b = src[i]!;
    let seg = dist(a, b);
    while (acc + seg >= step && out.length < n) {
      const t = (step - acc) / seg;
      const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      out.push(p);
      a = p;
      seg = dist(a, b);
      acc = 0;
    }
    acc += seg;
  }
  while (out.length < n) out.push({ ...src[src.length - 1]! });
  return out;
}

/** Ramer–Douglas–Peucker on an open polyline. */
function rdp(pts: readonly Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts.slice();
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  const len = dist(a, b) || 1;
  let far = 0;
  let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]!;
    const d = Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / len;
    if (d > far) {
      far = d;
      at = i;
    }
  }
  if (far <= eps) return [a, b];
  const left = rdp(pts.slice(0, at + 1), eps);
  return [...left.slice(0, -1), ...rdp(pts.slice(at), eps)];
}

/** Corners of a closed loop: RDP split at the point farthest from the start, merged corners closer than `merge`. */
function corners(loop: readonly Pt[], eps: number, merge: number): Pt[] {
  const start = loop[0]!;
  let far = 0;
  for (let i = 1; i < loop.length; i++) if (dist(loop[i]!, start) > dist(loop[far]!, start)) far = i;
  const a = rdp(loop.slice(0, far + 1), eps);
  const b = rdp([...loop.slice(far), start], eps);
  const all = [...a.slice(0, -1), ...b.slice(0, -1)];
  // Drop near-straight joints and merge close ones.
  const out: Pt[] = [];
  for (let i = 0; i < all.length; i++) {
    const p = all[i]!;
    const prev = all[(i - 1 + all.length) % all.length]!;
    const next = all[(i + 1) % all.length]!;
    const v1 = { x: p.x - prev.x, y: p.y - prev.y };
    const v2 = { x: next.x - p.x, y: next.y - p.y };
    const cos = (v1.x * v2.x + v1.y * v2.y) / ((Math.hypot(v1.x, v1.y) || 1) * (Math.hypot(v2.x, v2.y) || 1));
    if (cos > 0.94) continue;
    if (out.length && dist(out[out.length - 1]!, p) < merge) continue;
    out.push(p);
  }
  if (out.length > 1 && dist(out[0]!, out[out.length - 1]!) < merge) out.pop();
  return out;
}

const signedArea = (pts: readonly Pt[]) => {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
};

/** Rotates a closed outline so it starts nearest `from` and runs the same way round as `like`. */
function align(outline: Pt[], from: Pt, like: readonly Pt[]): Pt[] {
  let o = outline;
  if (Math.sign(signedArea(o)) !== Math.sign(signedArea(like))) o = o.slice().reverse();
  let best = 0;
  for (let i = 1; i < o.length; i++) if (dist(o[i]!, from) < dist(o[best]!, from)) best = i;
  return [...o.slice(best), ...o.slice(0, best)];
}

const snapAngle = (a: number, step: number, tol: number) => {
  const k = Math.round(a / step) * step;
  return Math.abs(a - k) < tol ? k : a;
};

/**
 * Guesses the shape a rough stroke was aiming for, or null to keep it hand-drawn. Straight strokes snap to flat,
 * upright or diagonal when nearly so; round and oval loops, boxes squared up when nearly level, and three- or
 * four-cornered loops are recognised too. The outline has `n` points
 * matched to the stroke's start and direction, so a point-for-point morph looks like the stroke tidying itself.
 */
export function recognize(stroke: readonly Pt[], n = 72): Recognized | null {
  if (stroke.length < 4) return null;
  const len = pathLength(stroke);
  if (len < 24) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of stroke) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const diag = Math.hypot(w, h) || 1;
  const first = stroke[0]!;
  const last = stroke[stroke.length - 1]!;
  const gap = dist(first, last);

  // Open and nearly straight: a line.
  if (gap / len > 0.9) {
    const ang = Math.atan2(last.y - first.y, last.x - first.x);
    const snapped = snapAngle(ang, Math.PI / 4, (7 * Math.PI) / 180);
    const mid = { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 };
    const half = gap / 2;
    const a = { x: mid.x - Math.cos(snapped) * half, y: mid.y - Math.sin(snapped) * half };
    const b = { x: mid.x + Math.cos(snapped) * half, y: mid.y + Math.sin(snapped) * half };
    return { shape: "line", points: resample([a, b], n), closed: false };
  }
  // Not closed enough to be a shape.
  if (gap > Math.max(0.3 * diag, 40) || len < 2.2 * diag * 0.9) return null;
  if (w < 16 || h < 16) return null;

  const loop = resample(stroke, 96, false);
  const c = corners(loop, 0.055 * diag, 0.14 * diag);

  if (c.length === 3) {
    return { shape: "triangle", points: align(resample(c, n, true), first, loop), closed: true };
  }
  if (c.length === 4) {
    // Level when every side is within 12° of the axes.
    const level = c.every((p, i) => {
      const q = c[(i + 1) % 4]!;
      const a = Math.abs(Math.atan2(q.y - p.y, q.x - p.x)) % (Math.PI / 2);
      return Math.min(a, Math.PI / 2 - a) < (12 * Math.PI) / 180;
    });
    if (level) {
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const square = Math.abs(w - h) / Math.max(w, h) < 0.12;
      const hw = square ? (w + h) / 4 : w / 2;
      const hh = square ? (w + h) / 4 : h / 2;
      const rect = [
        { x: cx - hw, y: cy - hh },
        { x: cx + hw, y: cy - hh },
        { x: cx + hw, y: cy + hh },
        { x: cx - hw, y: cy + hh },
      ];
      return { shape: square ? "square" : "rectangle", points: align(resample(rect, n, true), first, loop), closed: true };
    }
    return { shape: "quad", points: align(resample(c, n, true), first, loop), closed: true };
  }

  // Ellipse: the spread of each point's normalised radius around the box centre.
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const a = w / 2;
  const b = h / 2;
  let sum = 0;
  let sq = 0;
  for (const p of loop) {
    const r = Math.hypot((p.x - cx) / a, (p.y - cy) / b);
    sum += r;
    sq += r * r;
  }
  const mean = sum / loop.length;
  const spread = Math.sqrt(Math.max(0, sq / loop.length - mean * mean));
  if (spread > 0.13 || c.length < 5) return null;
  const circle = Math.abs(a - b) / Math.max(a, b) < 0.16;
  const ra = circle ? (a + b) / 2 : a;
  const rb = circle ? (a + b) / 2 : b;
  const ring = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return { x: cx + Math.cos(t) * ra, y: cy + Math.sin(t) * rb };
  });
  return { shape: circle ? "circle" : "ellipse", points: align(ring, first, loop), closed: true };
}

/** SVG path data for a polyline, closed when asked. */
export function polyPath(pts: readonly Pt[], closed: boolean): string {
  if (!pts.length) return "";
  let d = `M${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) d += `L${pts[i]!.x.toFixed(1)} ${pts[i]!.y.toFixed(1)}`;
  return closed ? `${d}Z` : d;
}

/**
 * The filled outline of an ink stroke: width follows pressure, tapers in over the first stretch and lifts off over the
 * last, and the edges are smoothed through midpoints. `width` is the width at half pressure.
 */
export function inkOutline(pts: readonly InkPt[], width: number): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) {
    const p = pts[0]!;
    const r = width * (0.35 + 0.5 * p.p);
    return `M${(p.x - r).toFixed(1)} ${p.y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`;
  }
  const total = pathLength(pts);
  const taper = Math.min(total * 0.3, width * 5);
  const left: Pt[] = [];
  const right: Pt[] = [];
  let run = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (i > 0) run += dist(pts[i - 1]!, p);
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    let nx = -(b.y - a.y);
    let ny = b.x - a.x;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const t = taper > 0 ? Math.min(1, run / taper, (total - run) / taper) : 1;
    const ease = Math.sin((Math.max(0, t) * Math.PI) / 2);
    const r = (width / 2) * (0.5 + p.p) * (0.25 + 0.75 * ease);
    left.push({ x: p.x + nx * r, y: p.y + ny * r });
    right.push({ x: p.x - nx * r, y: p.y - ny * r });
  }
  const ring = [...left, ...right.reverse()];
  let d = `M${ring[0]!.x.toFixed(1)} ${ring[0]!.y.toFixed(1)}`;
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    d += `Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
  }
  return `${d}Z`;
}

/** A small deterministic wobble for the intro strokes, so they look drawn by hand. */
export function wobble(pts: readonly Pt[], amount: number, seed: number): Pt[] {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5;
  };
  let ox = 0;
  let oy = 0;
  return pts.map((p) => {
    ox = ox * 0.86 + rnd() * amount;
    oy = oy * 0.86 + rnd() * amount;
    return { x: p.x + ox, y: p.y + oy };
  });
}

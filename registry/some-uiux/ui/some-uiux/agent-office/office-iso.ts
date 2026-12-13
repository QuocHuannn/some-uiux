/** @registry part-of="agent-office" */
/**
 * The isometric engine of Agent Office, with no React and no DOM: world boxes, their projection, the painter's order,
 * and walking routes on a grid.
 *
 * World axes: x runs down to the right along the back-right wall, y runs down to the left along the back-left wall,
 * z is up. One world unit is UNIT canvas px along an axis. The viewer looks from +x +y +z, so a larger x + y is nearer.
 */

export const UNIT = 28;
const C = Math.sqrt(3) / 2;

export type Pt = [number, number];
export type Facing = "x+" | "x-" | "y+" | "y-";

/** Canvas point of a world point. */
export function iso(x: number, y: number, z = 0): Pt {
  return [(x - y) * C * UNIT, ((x + y) * 0.5 - z) * UNIT];
}

/** The colours of one material: top, the +y face (drawn on the left) and the +x face (drawn on the right). */
export interface Material {
  t: string;
  l: string;
  r: string;
}

/** A shade of a CSS colour: mixed toward black by (1 - f). */
export const shade = (c: string, f: number) => (f >= 1 ? c : `color-mix(in oklab, ${c} ${Math.round(f * 100)}%, #000)`);

/** Light falls from +x: the right faces are lit, the left faces in shade. */
export function mat(base: string, right = 0.92, left = 0.8): Material {
  return { t: base, r: shade(base, right), l: shade(base, left) };
}

/** Something painted on a face of a box after the box itself. */
export type Decal =
  /** Lines of code on a monitor. */
  | { kind: "screen"; face: "l" | "r"; lines: string[] }
  /** A window in a wall, as a rectangle of the face. */
  | { kind: "window"; face: "l" | "r"; u0: number; u1: number; v0: number; v1: number }
  /** Sticky notes and a small bar chart on a whiteboard. */
  | { kind: "board"; face: "l" | "r" }
  | { kind: "books"; face: "l" | "r" }
  /** Lights on both faces of a server rack. */
  | { kind: "rack" }
  /** A dashboard on a wall screen. */
  | { kind: "tv"; face: "l" | "r" }
  | { kind: "clock"; face: "l" | "r"; u: number; v: number };

export interface Box {
  x: number;
  y: number;
  z: number;
  /** Size along x, y and z. */
  w: number;
  d: number;
  h: number;
  m: Material;
  /** Translucent faces (glass). */
  alpha?: number;
  decals?: Decal[];
  /** Only the top face (a rug, a floor patch). */
  flat?: boolean;
}

export interface AABB {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

export const boxAABB = (b: Box): AABB => ({ x0: b.x, x1: b.x + b.w, y0: b.y, y1: b.y + b.d, z0: b.z, z1: b.z + b.h });

export function unionAABB(list: AABB[]): AABB {
  const u = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const a of list) {
    u.x0 = Math.min(u.x0, a.x0);
    u.x1 = Math.max(u.x1, a.x1);
    u.y0 = Math.min(u.y0, a.y0);
    u.y1 = Math.max(u.y1, a.y1);
    u.z0 = Math.min(u.z0, a.z0);
    u.z1 = Math.max(u.z1, a.z1);
  }
  return u;
}

/** The canvas bounding rectangle of a world box. */
export function screenRect(a: AABB) {
  return {
    left: (a.x0 - a.y1) * C * UNIT,
    right: (a.x1 - a.y0) * C * UNIT,
    top: ((a.x0 + a.y0) * 0.5 - a.z1) * UNIT,
    bottom: ((a.x1 + a.y1) * 0.5 - a.z0) * UNIT,
  };
}

const EPS = 1e-3;

/**
 * -1 when a is drawn before b (behind it), 1 when after, 0 when their pictures cannot overlap. Separated on x or y the
 * nearer one is in front; stacked boxes are ordered by height.
 */
export function compareAABB(a: AABB, b: AABB): number {
  const ra = screenRect(a);
  const rb = screenRect(b);
  if (ra.right <= rb.left + EPS || rb.right <= ra.left + EPS || ra.bottom <= rb.top + EPS || rb.bottom <= ra.top + EPS) return 0;
  if (a.x1 <= b.x0 + EPS) return -1;
  if (b.x1 <= a.x0 + EPS) return 1;
  if (a.y1 <= b.y0 + EPS) return -1;
  if (b.y1 <= a.y0 + EPS) return 1;
  if (a.z1 <= b.z0 + EPS) return -1;
  if (b.z1 <= a.z0 + EPS) return 1;
  const da = a.x0 + a.x1 + a.y0 + a.y1;
  const db = b.x0 + b.x1 + b.y0 + b.y1;
  return da === db ? 0 : da < db ? -1 : 1;
}

/** The painter's order of boxes: a topological sort of "behind", ties by depth. Returns indices. */
export function depthOrder(list: AABB[]): number[] {
  return sceneSorter(list)([]);
}

/**
 * The painter's order of a scene whose fixed part is sorted once: the "behind" edges between the fixed boxes are
 * found here, and each call adds the moving ones (figures, chairs) and sorts everything. Indices count the fixed boxes
 * first, then the moving ones.
 */
export function sceneSorter(fixed: AABB[]): (moving: AABB[]) => number[] {
  const m = fixed.length;
  const base: number[][] = Array.from({ length: m }, () => []);
  for (let i = 0; i < m; i++)
    for (let j = i + 1; j < m; j++) {
      const c = compareAABB(fixed[i], fixed[j]);
      if (c < 0) base[i].push(j);
      else if (c > 0) base[j].push(i);
    }
  return (moving) => {
    const list = moving.length ? [...fixed, ...moving] : fixed;
    const after = moving.length ? [...base.map((e) => [...e]), ...moving.map(() => [] as number[])] : base;
    for (let i = m; i < list.length; i++)
      for (let j = 0; j < i; j++) {
        const c = compareAABB(list[i], list[j]);
        if (c < 0) after[i].push(j);
        else if (c > 0) after[j].push(i);
      }
    return topo(list, after);
  };
}

function topo(list: AABB[], after: number[][]): number[] {
  const n = list.length;
  const indeg = new Array<number>(n).fill(0);
  for (const e of after) for (const j of e) indeg[j]++;
  const depth = list.map((a) => a.x0 + a.x1 + a.y0 + a.y1 + (a.z0 + a.z1) * 0.01);
  const ready: number[] = [];
  for (let i = 0; i < n; i++) if (!indeg[i]) ready.push(i);
  const out: number[] = [];
  const done = new Uint8Array(n);
  while (out.length < n) {
    if (!ready.length) {
      // A cycle (boxes that interlock): take the shallowest one left and go on.
      let best = -1;
      for (let i = 0; i < n; i++) if (!done[i] && (best < 0 || depth[i] < depth[best])) best = i;
      ready.push(best);
      indeg[best] = 0;
    }
    let k = 0;
    for (let i = 1; i < ready.length; i++) if (depth[ready[i]] < depth[ready[k]]) k = i;
    const i = ready.splice(k, 1)[0];
    if (done[i]) continue;
    done[i] = 1;
    out.push(i);
    for (const j of after[i]) if (!done[j] && --indeg[j] === 0) ready.push(j);
  }
  return out;
}

const f1 = (n: number) => Math.round(n * 10) / 10;
export const pathOf = (pts: Pt[]) => `M${pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L")}Z`;

/** The three visible faces of a box as canvas polygons. */
export function boxFaces(b: Box): { top: Pt[]; left: Pt[]; right: Pt[] } {
  const { x, y, z, w, d, h } = b;
  return {
    top: [iso(x, y, z + h), iso(x + w, y, z + h), iso(x + w, y + d, z + h), iso(x, y + d, z + h)],
    left: [iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x, y + d, z + h)],
    right: [iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x + w, y, z + h)],
  };
}

/**
 * A point on a face, in that face's own coordinates: u from the face's left edge on screen (0) to its right (1), v from
 * its bottom (0) to its top (1). "t" is the top face, u along x and v along y.
 */
export function facePoint(b: Box, face: "l" | "r" | "t", u: number, v: number): Pt {
  if (face === "l") return iso(b.x + u * b.w, b.y + b.d, b.z + v * b.h);
  if (face === "r") return iso(b.x + b.w, b.y + b.d - u * b.d, b.z + v * b.h);
  return iso(b.x + u * b.w, b.y + v * b.d, b.z + b.h);
}

export function faceQuad(b: Box, face: "l" | "r" | "t", u0: number, u1: number, v0: number, v1: number): string {
  return pathOf([facePoint(b, face, u0, v0), facePoint(b, face, u1, v0), facePoint(b, face, u1, v1), facePoint(b, face, u0, v1)]);
}

/** SVG transforms that lay text on a plane, reading along +x: the floor, or the back wall at y = 0. */
export function floorTextTransform(x: number, y: number, z = 0) {
  const [sx, sy] = iso(x, y, z);
  return `matrix(${C} 0.5 ${-C} 0.5 ${f1(sx)} ${f1(sy)})`;
}
/**
 * The four screen corners of a label's text box (baseline at x, y, z), `w` its width and `size` its font size in
 * text units: floor labels lie on the floor, wall labels stand on the wall.
 */
export function textQuad(at: "floor" | "wall", x: number, y: number, z: number, w: number, size: number): Pt[] {
  const [sx, sy] = iso(x, y, z);
  const [a, b, c, d] = at === "floor" ? [C, 0.5, -C, 0.5] : [C, 0.5, 0, 1];
  const top = -size * 0.8;
  const bot = size * 0.25;
  return [
    [0, top],
    [w, top],
    [w, bot],
    [0, bot],
  ].map(([u, v]) => [sx + a * u + c * v, sy + b * u + d * v] as Pt);
}
export function wallTextTransform(x: number, y: number, z: number) {
  const [sx, sy] = iso(x, y, z);
  return `matrix(${C} 0.5 0 1 ${f1(sx)} ${f1(sy)})`;
}

/* ----------------------------------------------------------------------------------------------------------------
 * Walking: a grid of free cells, routes that keep to the aisles with few turns, rounded corners and a timeline.
 * ---------------------------------------------------------------------------------------------------------------- */

export interface WalkGrid {
  cols: number;
  rows: number;
  /** World units per cell. */
  res: number;
  /** 1 where a figure cannot stand. */
  blocked: Uint8Array;
}

export function makeGrid(X: number, Y: number, obstacles: AABB[], res = 0.5, pad = 0.25, wallPad = 0.45): WalkGrid {
  const cols = Math.ceil(X / res);
  const rows = Math.ceil(Y / res);
  const blocked = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * res;
      const cy = (r + 0.5) * res;
      if (cx < wallPad || cy < wallPad || cx > X - 0.3 || cy > Y - 0.3) blocked[r * cols + c] = 1;
    }
  for (const o of obstacles) {
    const c0 = Math.max(0, Math.floor((o.x0 - pad) / res));
    const c1 = Math.min(cols - 1, Math.floor((o.x1 + pad) / res));
    const r0 = Math.max(0, Math.floor((o.y0 - pad) / res));
    const r1 = Math.min(rows - 1, Math.floor((o.y1 + pad) / res));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) blocked[r * cols + c] = 1;
  }
  return { cols, rows, res, blocked };
}

const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * A route from a to b in world units along free cells, moving on the axes only, with a cost for every turn so the
 * figure keeps to the aisles. The cells around both ends are opened (a figure gets up from a chair). Returns corner
 * points, a and b included; a straight line when there is no way through.
 */
export function route(grid: WalkGrid, a: Pt, b: Pt): Pt[] {
  const { cols, rows, res } = grid;
  const cell = (p: Pt) => [Math.min(cols - 1, Math.max(0, Math.floor(p[0] / res))), Math.min(rows - 1, Math.max(0, Math.floor(p[1] / res)))] as const;
  const [sc, sr] = cell(a);
  const [gc, gr] = cell(b);
  const open = (c: number, r: number) => {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return false;
    if (Math.abs(c - sc) + Math.abs(r - sr) <= 2 || Math.abs(c - gc) + Math.abs(r - gr) <= 2) return true;
    return !grid.blocked[r * cols + c];
  };
  const TURN = 4;
  const n = cols * rows * 4;
  const g = new Float64Array(n).fill(Infinity);
  const from = new Int32Array(n).fill(-1);
  const heap: [number, number][] = [];
  const push = (f: number, s: number) => {
    heap.push([f, s]);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  const h = (c: number, r: number) => Math.abs(c - gc) + Math.abs(r - gr);
  for (let d = 0; d < 4; d++) {
    const s = (sr * cols + sc) * 4 + d;
    g[s] = 0;
    push(h(sc, sr), s);
  }
  let goal = -1;
  while (heap.length) {
    const [, s] = pop();
    const d = s & 3;
    const ci = s >> 2;
    const c = ci % cols;
    const r = (ci - c) / cols;
    if (c === gc && r === gr) {
      goal = s;
      break;
    }
    for (let nd = 0; nd < 4; nd++) {
      const nc = c + DIRS[nd][0];
      const nr = r + DIRS[nd][1];
      if (!open(nc, nr)) continue;
      const ns = (nr * cols + nc) * 4 + nd;
      const cost = g[s] + 1 + (nd === d ? 0 : TURN);
      if (cost < g[ns]) {
        g[ns] = cost;
        from[ns] = s;
        push(cost + h(nc, nr), ns);
      }
    }
  }
  if (goal < 0) return [a, b];
  const cells: Pt[] = [];
  for (let s = goal; s >= 0; s = from[s]) {
    const ci = s >> 2;
    const c = ci % cols;
    cells.push([(c + 0.5) * res, ((ci - c) / cols + 0.5) * res]);
  }
  cells.reverse();
  // Keep the ends exact: leave and reach the cell centres along one axis.
  const pts: Pt[] = [a];
  const first = cells[0];
  if (Math.abs(first[0] - a[0]) > EPS && Math.abs(first[1] - a[1]) > EPS) pts.push(cells.length > 1 && cells[1][0] === first[0] ? [first[0], a[1]] : [a[0], first[1]]);
  pts.push(...cells);
  const last = cells[cells.length - 1];
  if (Math.abs(last[0] - b[0]) > EPS && Math.abs(last[1] - b[1]) > EPS) {
    const prev = cells.length > 1 ? cells[cells.length - 2] : a;
    pts.push(prev[0] === last[0] ? [last[0], b[1]] : [b[0], last[1]]);
  }
  pts.push(b);
  return corners(pts);
}

/** Drops the points that are on a straight line between their neighbours. */
export function corners(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (q && Math.abs(q[0] - p[0]) < EPS && Math.abs(q[1] - p[1]) < EPS) continue;
    if (out.length >= 2) {
      const o = out[out.length - 2];
      const cross = (q[0] - o[0]) * (p[1] - o[1]) - (q[1] - o[1]) * (p[0] - o[0]);
      if (Math.abs(cross) < EPS) {
        out[out.length - 1] = p;
        continue;
      }
    }
    out.push(p);
  }
  return out;
}

/** Rounds each corner of a polyline with a quarter curve of radius up to r. */
export function roundCorners(pts: Pt[], r = 0.6, steps = 6): Pt[] {
  if (pts.length < 3) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay);
    const l2 = Math.hypot(cx - bx, cy - by);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    if (rr < EPS) {
      out.push(pts[i]);
      continue;
    }
    const p0: Pt = [bx - ((bx - ax) / l1) * rr, by - ((by - ay) / l1) * rr];
    const p2: Pt = [bx + ((cx - bx) / l2) * rr, by + ((cy - by) / l2) * rr];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      out.push([u * u * p0[0] + 2 * u * t * bx + t * t * p2[0], u * u * p0[1] + 2 * u * t * by + t * t * p2[1]]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export interface Polyline {
  pts: Pt[];
  /** Length up to each point. */
  at: number[];
  length: number;
}

export function polyline(pts: Pt[]): Polyline {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, length: at[at.length - 1] };
}

/** The point at distance s along a polyline and the way it heads there. */
export function along(p: Polyline, s: number): { pt: Pt; facing: Facing } {
  const { pts, at } = p;
  if (pts.length === 1) return { pt: pts[0], facing: "y+" };
  let i = 1;
  while (i < pts.length - 1 && at[i] < s) i++;
  const a = pts[i - 1];
  const b = pts[i];
  const seg = at[i] - at[i - 1] || 1;
  const t = Math.min(1, Math.max(0, (s - at[i - 1]) / seg));
  return { pt: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], facing: facingOf(b[0] - a[0], b[1] - a[1]) };
}

export const facingOf = (dx: number, dy: number): Facing => (Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? "x+" : "x-") : dy >= 0 ? "y+" : "y-");

/** The first stretch of a polyline up to length s, and the rest. */
export function splitAt(p: Polyline, s: number): [Pt[], Pt[]] {
  const { pt } = along(p, s);
  const head: Pt[] = [];
  const tail: Pt[] = [pt];
  for (let i = 0; i < p.pts.length; i++) {
    if (p.at[i] < s) head.push(p.pts[i]);
    else tail.push(p.pts[i]);
  }
  head.push(pt);
  return [head, tail];
}

/**
 * Distance walked after t ms on a walk of length L at speed v (units per ms), easing in and out over ramp ms. The
 * total time is L / v + ramp.
 */
export function walkDistance(t: number, L: number, v: number, ramp: number): number {
  const T = L / v + ramp;
  if (t <= 0) return 0;
  if (t >= T) return L;
  const R = Math.min(ramp, T / 2);
  const vmax = L / (T - R);
  if (t < R) return (vmax * t * t) / (2 * R);
  if (t > T - R) {
    const u = T - t;
    return L - (vmax * u * u) / (2 * R);
  }
  return (vmax * R) / 2 + vmax * (t - R);
}

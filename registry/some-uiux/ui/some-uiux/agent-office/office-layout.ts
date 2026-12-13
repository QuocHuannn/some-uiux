/** @registry part-of="agent-office" */
/**
 * The floor plan of Agent Office, with no React: rooms to furniture, desks and seats, the Approval desk, the walking
 * grid, and where each agent stands or sits for its state.
 */
import type { FigureAccessory, FigureHair, FigurePose } from "./office-figure";
import { boxAABB, iso, makeGrid, mat, polyline, along, route, splitAt, type Box, type Facing, type Material, type Pt, type WalkGrid } from "./office-iso";

export type OfficeRoomKind = "office" | "meeting" | "servers" | "lounge";
export type OfficeAgentState = "working" | "thinking" | "blocked" | "done" | "idle";

export interface OfficeRoom {
  id: string;
  label: string;
  /** The label's colour (any CSS colour). Default: one from the kit's room palette. */
  color?: string;
  kind?: OfficeRoomKind;
}

/** The request a blocked agent waits on. */
export interface OfficeApproval {
  /** What it wants to do, e.g. "Refund $240.00 to order 4471". */
  title: string;
  /** The call or the reason, shown under the title. */
  detail?: string;
  /** How detail reads: "code" (default) or "text". */
  detailAs?: "code" | "text";
  /** Epoch ms, for "2m ago". */
  requestedAt?: number;
}

export interface OfficeAgent {
  id: string;
  name: string;
  /** The id of its room. */
  room: string;
  state: OfficeAgentState;
  /** The tool it is calling, shown in its bubble. */
  tool?: string;
  /** What its bubble says when no event says more. */
  say?: string;
  /** Done agents carry their work to this agent. */
  handoffTo?: string;
  /** What a blocked agent waits on. */
  approval?: OfficeApproval;
  /** The shirt colour (hex). Default: one from the palette. */
  color?: string;
  hair?: FigureHair;
  accessory?: FigureAccessory;
}

export interface OfficeEvent {
  id: string;
  agent: string;
  text: string;
  tool?: string;
  /** Epoch ms. Later events win; without it, the later one in the list. */
  at?: number;
}

export const ROOM_COLORS = ["#22c55e", "#f59e0b", "#3b82f6", "#8b5cf6", "#f43f5e", "#14b8a6"];
export const AGENT_COLORS = ["#ea580c", "#7c3aed", "#0f9d63", "#be123c", "#1d6fd1", "#0e9aa7", "#d9467a", "#5f8f1d", "#4f46e5"];

const V = (n: string) => `var(--su-office-${n})`;
const M = {
  desk: mat(V("desk"), 0.94, 0.8),
  chair: mat(V("chair"), 0.9, 0.76),
  screen: mat(V("screen"), 0.88, 0.72),
  key: mat(V("key"), 0.95, 0.85),
  mug: mat(V("mug")),
  frame: mat(V("glass-frame"), 0.92, 0.82),
  glass: { t: V("glass-frame"), l: V("glass"), r: V("glass") } as Material,
  plant: mat(V("plant"), 0.9, 0.76),
  plant2: mat(V("plant-2"), 0.9, 0.76),
  pot: mat(V("pot"), 0.92, 0.8),
  rack: mat(V("rack"), 0.85, 0.7),
  carton: mat(V("carton"), 0.92, 0.8),
  board: mat(V("board"), 0.96, 0.86),
  sofa: mat(V("sofa"), 0.92, 0.8),
  rug: mat(V("rug")),
  shelf: mat(V("shelf"), 0.92, 0.8),
  lamp: mat(V("lamp"), 0.92, 0.82),
  patch: mat(V("patch")),
};

const SCREEN_INKS = ["#a78bfa", "#60a5fa", "#fbbf24", "#34d399", "#f472b6", "#e5e7eb"];

/** A seeded random stream, so the server and the browser draw the same floor. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Spot {
  x: number;
  y: number;
  facing: Facing;
}

/** A chair an agent can sit on: where the figure sits, the chair's boxes, and where it stands beside it. */
export interface Seat extends Spot {
  room: string;
  chair: Box[];
  stand: Spot;
}

export interface RoomRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OfficeLabel {
  text: string;
  color: string;
  at: "floor" | "wall";
  x: number;
  y: number;
  z: number;
}

export interface Office {
  /** Floor size in world units. */
  X: number;
  Y: number;
  classic: boolean;
  walls: Box[];
  slab: Box;
  /** Rugs and the Approval desk's patch: on the floor, under everything. */
  flats: Box[];
  /** Furniture, in no order. */
  statics: Box[];
  /** Plank seams on the floor, as world segments. */
  planks: [Pt, Pt][];
  /** Light from the windows on the floor, as world polygons. */
  shafts: Pt[][];
  labels: OfficeLabel[];
  desk: { x: number; y: number };
  queue: Spot[];
  seats: Seat[];
  boards: Record<string, Spot[]>;
  rooms: Record<string, RoomRect>;
  roomColor: Record<string, string>;
  grid: WalkGrid;
  /** The canvas rectangle to show, in canvas px. */
  view: { x: number; y: number; w: number; h: number };
}

const WALL_H = 3.4;
const WALL_T = 0.3;
const SLAB = 0.4;
const AISLE = 4.6;
const PITCH = 2.9;

/** Collects the furniture of a floor. */
class Plan {
  statics: Box[] = [];
  flats: Box[] = [];
  seats: Seat[] = [];
  boards: Record<string, Spot[]> = {};
  wallR: Box["decals"] = [];
  wallL: Box["decals"] = [];
  /** Spans of the back-right wall (y = 0) that hold something, so windows go elsewhere. */
  usedR: [number, number][] = [];
  /** Window spans on the back-left wall (y) and the back-right wall (x), for the light they throw on the floor. */
  winL: [number, number][] = [];
  winR: [number, number][] = [];
  rnd: () => number;
  constructor(seed: number) {
    this.rnd = seeded(seed);
  }
  add(...boxes: Box[]) {
    this.statics.push(...boxes);
  }
  /** A desk with its monitor, the chair in front of it (toward +y) and the spot beside it. */
  station(room: string, x: number, y: number) {
    const r = this.rnd;
    const ink = Array.from({ length: 4 }, () => SCREEN_INKS[Math.floor(r() * SCREEN_INKS.length)]);
    this.add(
      { x: x + 0.06, y: y + 0.08, z: 0, w: 0.1, d: 0.84, h: 0.9, m: M.desk },
      { x: x + 1.74, y: y + 0.08, z: 0, w: 0.1, d: 0.84, h: 0.9, m: M.desk },
      { x, y, z: 0.9, w: 1.9, d: 1, h: 0.1, m: M.desk },
      { x: x + 0.88, y: y + 0.16, z: 1, w: 0.14, d: 0.12, h: 0.24, m: M.screen },
      { x: x + 0.4, y: y + 0.1, z: 1.24, w: 1.1, d: 0.08, h: 0.66, m: M.screen, decals: [{ kind: "screen", face: "l", lines: ink }] },
      { x: x + 0.52, y: y + 0.5, z: 1, w: 0.82, d: 0.26, h: 0.035, m: M.key },
    );
    if (r() < 0.65) this.add({ x: x + 1.5, y: y + 0.6, z: 1, w: 0.2, d: 0.2, h: 0.2, m: M.mug });
    const cx = x + 0.95;
    const cy = y + 1.62;
    this.seats.push({ room, x: cx, y: cy, facing: "y-", chair: chairBoxes(cx, cy, true), stand: { x: cx + 1.1, y: cy + 0.15, facing: "y+" } });
  }
  /** A stool with no back, facing the way given, at (cx, cy). */
  stool(room: string, cx: number, cy: number, facing: Facing, stand: Spot) {
    this.seats.push({ room, x: cx, y: cy, facing, chair: chairBoxes(cx, cy, false), stand });
  }
  plant(x: number, y: number, tall = false) {
    this.add(
      { x: x - 0.3, y: y - 0.3, z: 0, w: 0.6, d: 0.6, h: 0.48, m: M.pot },
      { x: x - 0.42, y: y - 0.42, z: 0.48, w: 0.84, d: 0.84, h: 0.56, m: M.plant },
      { x: x - 0.32, y: y - 0.32, z: 1.04, w: 0.64, d: 0.64, h: tall ? 0.62 : 0.46, m: M.plant2 },
      { x: x - 0.18, y: y - 0.18, z: tall ? 1.66 : 1.5, w: 0.36, d: 0.36, h: 0.3, m: M.plant },
    );
  }
  rack(x: number, y: number) {
    this.add({ x, y, z: 0, w: 1, d: 1.2, h: 2.5, m: M.rack, decals: [{ kind: "rack" }] });
  }
  cartons(x: number, y: number) {
    this.add(
      { x, y, z: 0, w: 0.8, d: 0.8, h: 0.66, m: M.carton },
      { x: x + 0.84, y, z: 0, w: 0.8, d: 0.8, h: 0.66, m: M.carton },
      { x: x + 0.1, y: y + 0.84, z: 0, w: 0.8, d: 0.8, h: 0.66, m: M.carton },
      { x: x + 0.45, y: y + 0.05, z: 0.66, w: 0.8, d: 0.75, h: 0.6, m: M.carton },
    );
  }
  /** A whiteboard on legs. face "l" looks toward +y, "r" toward +x. Thinkers stand in front of it. */
  standBoard(room: string, x: number, y: number, face: "l" | "r") {
    if (face === "l") {
      this.add(
        { x: x + 0.12, y: y + 0.02, z: 0, w: 0.07, d: 0.07, h: 1, m: M.frame },
        { x: x + 1.61, y: y + 0.02, z: 0, w: 0.07, d: 0.07, h: 1, m: M.frame },
        { x, y, z: 1, w: 1.8, d: 0.1, h: 1.2, m: M.board, decals: [{ kind: "board", face: "l" }] },
      );
      this.spot(room, { x: x + 0.9, y: y + 1.1, facing: "y-" });
    } else {
      this.add(
        { x: x + 0.02, y: y + 0.12, z: 0, w: 0.07, d: 0.07, h: 1, m: M.frame },
        { x: x + 0.02, y: y + 1.61, z: 0, w: 0.07, d: 0.07, h: 1, m: M.frame },
        { x, y, z: 1, w: 0.1, d: 1.8, h: 1.2, m: M.board, decals: [{ kind: "board", face: "r" }] },
      );
      this.spot(room, { x: x + 1.1, y: y + 0.9, facing: "x-" });
    }
  }
  /** A whiteboard on the back-right wall from x0, w long. */
  wallBoard(room: string, x0: number, w: number) {
    this.add({ x: x0, y: 0, z: 1.05, w, d: 0.07, h: 1.35, m: M.board, decals: [{ kind: "board", face: "l" }] });
    this.usedR.push([x0, x0 + w]);
    this.spot(room, { x: x0 + w / 2 - 0.45, y: 1.3, facing: "y-" });
    this.spot(room, { x: x0 + w / 2 + 0.55, y: 1.3, facing: "y-" });
  }
  spot(room: string, s: Spot) {
    (this.boards[room] ??= []).push(s);
  }
  tv(x0: number, w = 3) {
    this.add({ x: x0, y: 0, z: 1.3, w, d: 0.1, h: 1.6, m: M.screen, decals: [{ kind: "tv", face: "l" }] });
    this.usedR.push([x0, x0 + w]);
  }
  shelf(x: number) {
    this.add({ x, y: 0.04, z: 0, w: 1.4, d: 0.8, h: 2.5, m: M.shelf, decals: [{ kind: "books", face: "l" }] });
    this.usedR.push([x, x + 1.4]);
  }
  /** A glass partition along x at y, from x0 to x1. */
  glassX(x0: number, x1: number, y: number, h = 1.25) {
    if (x1 - x0 < 0.6) return;
    const len = x1 - x0 - 0.16;
    this.add(
      { x: x0, y: y - 0.06, z: 0, w: 0.08, d: 0.12, h, m: M.frame },
      { x: x1 - 0.08, y: y - 0.06, z: 0, w: 0.08, d: 0.12, h, m: M.frame },
      { x: x0 + 0.08, y: y - 0.04, z: 0, w: len, d: 0.08, h: 0.1, m: M.frame },
      { x: x0 + 0.08, y: y - 0.03, z: 0.1, w: len, d: 0.06, h: h - 0.18, m: M.glass, alpha: 1 },
      { x: x0 + 0.08, y: y - 0.04, z: h - 0.08, w: len, d: 0.08, h: 0.08, m: M.frame },
    );
  }
  /** A glass partition along y at x, from y0 to y1. */
  glassY(y0: number, y1: number, x: number, h = 1.25) {
    if (y1 - y0 < 0.6) return;
    const len = y1 - y0 - 0.16;
    this.add(
      { x: x - 0.06, y: y0, z: 0, w: 0.12, d: 0.08, h, m: M.frame },
      { x: x - 0.06, y: y1 - 0.08, z: 0, w: 0.12, d: 0.08, h, m: M.frame },
      { x: x - 0.04, y: y0 + 0.08, z: 0, w: 0.08, d: len, h: 0.1, m: M.frame },
      { x: x - 0.03, y: y0 + 0.08, z: 0.1, w: 0.06, d: len, h: h - 0.18, m: M.glass, alpha: 1 },
      { x: x - 0.04, y: y0 + 0.08, z: h - 0.08, w: 0.08, d: len, h: 0.08, m: M.frame },
    );
  }
  /** An L sofa in the corner at (x, y), its backs on the low sides, with a rug, a coffee table and a lamp. */
  lounge(x: number, y: number, len = 5.2) {
    this.add(
      { x, y, z: 0, w: 0.45, d: len, h: 1.3, m: M.sofa },
      { x: x + 0.45, y, z: 0, w: 3.4, d: 0.45, h: 1.3, m: M.sofa },
      { x: x + 0.45, y: y + 0.45, z: 0, w: 0.95, d: len - 0.45, h: 0.58, m: M.sofa },
      { x: x + 1.4, y: y + 0.45, z: 0, w: 2.45, d: 0.95, h: 0.58, m: M.sofa },
      { x: x + 0.45, y: y + len - 0.28, z: 0.58, w: 0.95, d: 0.28, h: 0.26, m: M.sofa },
      { x: x + 3.57, y: y + 0.45, z: 0.58, w: 0.28, d: 0.95, h: 0.26, m: M.sofa },
    );
    this.flats.push({ x: x + 1.9, y: y + 1.9, z: 0, w: 3, d: 2.8, h: 0.02, m: M.rug, flat: true });
    this.add({ x: x + 2.6, y: y + 2.6, z: 0, w: 1.6, d: 1.3, h: 0.44, m: M.desk }, { x: x + 3.5, y: y + 3.0, z: 0.44, w: 0.22, d: 0.22, h: 0.2, m: M.mug });
    this.lamp(x + 5.2, y + 0.7);
  }
  lamp(x: number, y: number) {
    this.add({ x: x - 0.05, y: y - 0.05, z: 0, w: 0.1, d: 0.1, h: 1.9, m: M.frame }, { x: x - 0.3, y: y - 0.3, z: 1.9, w: 0.6, d: 0.6, h: 0.42, m: M.lamp });
  }
  /** A meeting table from (x, y), w by d, with stools along both long sides for n people. */
  meeting(room: string, x: number, y: number, w: number, d: number, n: number) {
    this.add({ x, y, z: 0, w, d, h: 0.92, m: M.desk });
    const perSide = Math.max(1, Math.ceil(n / 2));
    for (let i = 0; i < n; i++) {
      const side = i % 2;
      const k = Math.floor(i / 2);
      const cx = x + ((k + 0.5) * w) / perSide;
      const cy = side ? y + d + 0.65 : y - 0.65;
      this.stool(room, cx, cy, side ? "y-" : "y+", { x: cx, y: side ? cy + 0.9 : cy - 0.9, facing: side ? "y+" : "y-" });
    }
  }
  /** Windows on the back-right wall in every free span of [x0, x1] long enough for one. */
  windowsR(x0: number, x1: number, wallW: number) {
    const used = [...this.usedR].sort((a, b) => a[0] - b[0]);
    let at = x0;
    const free: [number, number][] = [];
    for (const [a, b] of used) {
      if (a - 0.3 > at) free.push([at, a - 0.3]);
      at = Math.max(at, b + 0.3);
    }
    if (x1 > at) free.push([at, x1]);
    for (const [a, b] of free) {
      const n = Math.floor((b - a + 0.6) / 3.2);
      if (n < 1) continue;
      const w = 2.6;
      const gap = (b - a - n * w) / (n + 1);
      for (let i = 0; i < n; i++) {
        const s = a + gap + i * (w + gap);
        this.winR.push([s, s + w]);
        this.wallR!.push({ kind: "window", face: "l", u0: (s + WALL_T) / wallW, u1: (s + w + WALL_T) / wallW, v0: (SLAB + 1.1) / (WALL_H + SLAB), v1: (SLAB + 2.45) / (WALL_H + SLAB) });
      }
    }
  }
  /** A window on the back-left wall (x = 0) from y0 to y1, on a floor Y deep. */
  windowL(y0: number, y1: number, Y: number) {
    this.winL.push([y0, y1]);
    this.wallL!.push({ kind: "window", face: "r", u0: (Y - y1) / Y, u1: (Y - y0) / Y, v0: (SLAB + 1.1) / (WALL_H + SLAB), v1: (SLAB + 2.45) / (WALL_H + SLAB) });
  }
}

/** A chair at (cx, cy): seat, post and, for a desk chair, a back on the +y side. */
function chairBoxes(cx: number, cy: number, back: boolean): Box[] {
  const out: Box[] = [
    { x: cx - 0.06, y: cy - 0.06, z: 0, w: 0.12, d: 0.12, h: 0.42, m: M.chair },
    { x: cx - 0.3, y: cy - 0.3, z: 0.42, w: 0.6, d: 0.6, h: 0.13, m: M.chair },
  ];
  if (back) out.push({ x: cx - 0.3, y: cy + 0.26, z: 0.55, w: 0.6, d: 0.1, h: 0.66, m: M.chair });
  return out;
}

/** The Approval desk at (cx, cy) with its patch, and the spots of the queue in front of it. */
function approvalDesk(p: Plan, cx: number, cy: number): Spot[] {
  p.flats.push({ x: cx - 2.3, y: cy - 2.1, z: 0, w: 4.4, d: 4.4, h: 0.02, m: M.patch, flat: true });
  p.add(
    { x: cx - 0.8, y: cy - 0.55, z: 0, w: 1.6, d: 1.05, h: 0.95, m: M.desk },
    { x: cx - 0.05, y: cy - 0.48, z: 0.95, w: 0.1, d: 0.1, h: 0.5, m: M.screen },
    { x: cx - 0.6, y: cy - 0.5, z: 1.45, w: 1.2, d: 0.08, h: 0.62, m: M.screen, decals: [{ kind: "screen", face: "l", lines: ["#fbbf24", "#e5e7eb", "#fbbf24", "#e5e7eb"] }] },
    { x: cx + 0.3, y: cy - 0.05, z: 0.95, w: 0.28, d: 0.28, h: 0.28, m: M.mug },
  );
  return [
    { x: cx - 1.4, y: cy + 0.15, facing: "x+" },
    { x: cx - 0.1, y: cy + 1.35, facing: "y-" },
    { x: cx + 1.4, y: cy + 0.1, facing: "x-" },
    { x: cx + 1.0, y: cy + 1.9, facing: "y-" },
    { x: cx - 1.2, y: cy + 1.9, facing: "y-" },
    { x: cx + 1.9, y: cy + 1.2, facing: "x-" },
  ];
}

/** Room ids, in order, with their colour. */
function roomColors(rooms: OfficeRoom[]) {
  return Object.fromEntries(rooms.map((r, i) => [r.id, r.color ?? ROOM_COLORS[i % ROOM_COLORS.length]]));
}

/** Seats the classic floor has for each of its four rooms, in room order. */
const CLASSIC_SEATS = [2, 2, 2, 3];

/** True when the four rooms fit the classic floor: no kinds, and room at their desks for their agents. */
export function fitsClassic(rooms: OfficeRoom[], counts: Record<string, number>) {
  return rooms.length === 4 && rooms.every((r, i) => !r.kind && (counts[r.id] ?? 0) <= CLASSIC_SEATS[i]);
}

/**
 * The classic floor, 24 by 24: rooms[0] and [1] along the front (left and right), [2] and [3] along the back-right
 * wall; a glass meeting corner and a lounge at the back; the Approval desk in the middle.
 */
function classicPlan(rooms: OfficeRoom[]) {
  const X = 24;
  const Y = 24;
  const [front1, front2, back1, back2] = rooms.map((r) => r.id);
  const p = new Plan(7);
  // Meeting corner, glass on two sides with a door toward the aisle.
  p.tv(1.6, 3);
  p.add({ x: 1.6, y: 1.7, z: 0, w: 3, d: 1.4, h: 0.9, m: M.desk });
  for (const [sx, sy] of [
    [2.3, 0.95],
    [3.9, 0.95],
    [2.3, 3.85],
    [3.9, 3.85],
  ])
    p.add(...chairBoxes(sx, sy, false));
  p.glassX(0.3, 6.6, 4.9, 2);
  p.glassY(0.3, 2.1, 6.6, 2);
  p.glassY(3.5, 4.9, 6.6, 2);
  // Lounge.
  p.lounge(0.15, 5.5);
  p.windowL(6.2, 9.2, Y);
  // Back room one: shelf, board, two desks.
  p.shelf(7.2);
  p.wallBoard(back1, 9.1, 3.2);
  p.wallR!.push({ kind: "clock", face: "l", u: (12.9 + WALL_T) / (X + WALL_T), v: (SLAB + 2.65) / (WALL_H + SLAB) });
  p.usedR.push([12.4, 13.4]);
  p.station(back1, 7.7, 3.3);
  p.station(back1, 10.5, 3.3);
  p.plant(12.75, 1.5);
  p.glassY(0.5, 6.3, 13.4);
  p.glassX(7, 10.2, 7.6);
  p.glassX(12.1, 13.4, 7.6);
  // Back room two: racks, a board on legs, three desks.
  p.rack(22.7, 0.3);
  p.rack(22.7, 1.55);
  p.usedR.push([22.4, 24]);
  p.station(back2, 15.1, 2.3);
  p.station(back2, 17.9, 2.3);
  p.station(back2, 19.3, 5.7);
  p.standBoard(back2, 14.3, 5.2, "r");
  p.plant(14.5, 0.9, true);
  p.plant(23.1, 6.6);
  p.glassX(13.8, 17.6, 9.1);
  p.glassX(19.6, 23.7, 9.1);
  // Front room one (left).
  p.windowL(14.2, 16.8, Y);
  p.windowL(19.4, 22, Y);
  p.station(front1, 2.5, 15.2);
  p.station(front1, 5.3, 15.2);
  p.plant(0.9, 14.1, true);
  p.standBoard(front1, 1.1, 18.6, "r");
  p.glassX(0.4, 4.3, 13.1);
  p.glassX(6.3, 9.8, 13.1);
  p.glassY(14.6, 20, 9.8);
  // Front room two.
  p.station(front2, 15.6, 15.6);
  p.station(front2, 18.6, 16.6);
  p.standBoard(front2, 17.6, 20.4, "l");
  p.cartons(20.2, 20.6);
  p.plant(22.9, 15.1, true);
  p.plant(21.4, 13.3);
  p.glassX(14.2, 18.1, 14.1);
  p.glassX(20, 23.7, 14.1);
  p.glassY(15.4, 21.4, 13.8);
  // The aisle.
  p.plant(7.7, 11.7);
  p.windowsR(0, X, X + WALL_T);
  const desk = { x: 11.4, y: 11.2 };
  const queue = approvalDesk(p, desk.x, desk.y);
  const rects: Record<string, RoomRect> = {
    [front1]: { x0: 0, y0: 13, x1: 9.8, y1: Y },
    [front2]: { x0: 13.8, y0: 14, x1: X, y1: Y },
    [back1]: { x0: 6.8, y0: 0, x1: 13.4, y1: 7.6 },
    [back2]: { x0: 13.4, y0: 0, x1: X, y1: 9.1 },
  };
  const labels = (c: Record<string, string>): OfficeLabel[] => [
    { text: rooms[0].label, color: c[front1], at: "floor", x: 0.9, y: 23.3, z: 0 },
    { text: rooms[1].label, color: c[front2], at: "floor", x: 14.4, y: 23.3, z: 0 },
    { text: rooms[2].label, color: c[back1], at: "wall", x: 9.3, y: 0, z: 2.66 },
    { text: rooms[3].label, color: c[back2], at: "wall", x: 15.2, y: 0, z: 2.66 },
  ];
  return { X, Y, p, desk, queue, rects, labels };
}

interface RoomSpec {
  room: OfficeRoom;
  kind: OfficeRoomKind;
  seats: number;
  cols: number;
  rows: number;
  w: number;
  d: number;
}

function roomSpec(room: OfficeRoom, count: number): RoomSpec {
  const kind = room.kind ?? "office";
  if (kind === "meeting") {
    const seats = Math.max(4, count + (count % 2));
    return { room, kind, seats, cols: 0, rows: 0, w: Math.max(9, (seats / 2) * 1.3 + 5), d: 7.4 };
  }
  if (kind === "lounge") return { room, kind, seats: count, cols: 0, rows: 0, w: 9.6, d: 7.4 };
  const seats = Math.max(kind === "servers" ? 1 : 2, count);
  const cols = Math.min(3, seats);
  const rows = Math.ceil(seats / 3);
  return { room, kind, seats, cols, rows, w: Math.max(9, cols * PITCH + (kind === "servers" ? 4.4 : 2.8)), d: 7.4 + (rows - 1) * 3.3 };
}

/**
 * Any other set of one to six rooms on a grid: the first ⌊n/2⌋ rooms along the front, the rest (up to three) along the
 * back-right wall, the Approval desk in the aisle between.
 */
function gridPlan(rooms: OfficeRoom[], counts: Record<string, number>) {
  const nf = Math.floor(rooms.length / 2);
  const specs = rooms.map((r) => roomSpec(r, counts[r.id] ?? 0));
  const front = specs.slice(0, nf);
  const back = specs.slice(nf);
  const sum = (s: RoomSpec[]) => s.reduce((n, r) => n + r.w, 0);
  const X = Math.max(sum(back), sum(front), 10);
  const Db = Math.max(...back.map((s) => s.d));
  const Df = front.length ? Math.max(...front.map((s) => s.d)) : 0;
  const Y = Db + AISLE + (front.length ? Df : 1.2);
  const p = new Plan(11 + rooms.length);
  const rects: Record<string, RoomRect> = {};
  const labels: { at: "floor" | "wall"; id: string; x: number; y: number; z: number }[] = [];

  const lay = (row: RoomSpec[], isBack: boolean) => {
    const extra = (X - sum(row)) / row.length;
    let x0 = 0;
    row.forEach((s, i) => {
      const w = s.w + extra;
      const r: RoomRect = isBack ? { x0, y0: 0, x1: x0 + w, y1: Db } : { x0, y0: Db + AISLE, x1: x0 + w, y1: Y };
      rects[s.room.id] = r;
      furnish(p, s, r, isBack);
      // Glass between rooms, open toward the aisle; and along the aisle, with a door.
      if (i > 0) {
        if (isBack) p.glassY(0.5, Db - 1.9, x0);
        else p.glassY(r.y0 + 1.9, Y - 0.5, x0);
      }
      const door = x0 + w * 0.5;
      const ya = isBack ? Db : Db + AISLE;
      if (s.kind === "meeting") {
        p.glassX(x0 + 0.3, door - 0.8, ya, 2);
        p.glassX(door + 0.9, x0 + w - 0.3, ya, 2);
      } else {
        p.glassX(x0 + 0.3, door - 0.9, ya);
        p.glassX(door + 1.1, x0 + w - 0.3, ya);
      }
      labels.push(isBack ? { at: "wall", id: s.room.id, x: x0 + 0.8, y: 0, z: 2.66 } : { at: "floor", id: s.room.id, x: x0 + 0.8, y: Y - 0.75, z: 0 });
      x0 += w;
    });
  };
  lay(back, true);
  if (front.length) lay(front, false);
  for (let y = 1.4; y + 2.6 < Y - 0.6; y += 6.2) p.windowL(y, y + 2.6, Y);
  p.windowsR(0, X, X + WALL_T);
  const desk = { x: X / 2, y: Db + AISLE / 2 - 0.5 };
  const queue = approvalDesk(p, desk.x, desk.y);
  return {
    X,
    Y,
    p,
    desk,
    queue,
    rects,
    labels: (c: Record<string, string>): OfficeLabel[] => labels.map((l) => ({ text: rooms.find((r) => r.id === l.id)!.label, color: c[l.id], at: l.at, x: l.x, y: l.y, z: l.z })),
  };
}

/** The furniture of one grid room. */
function furnish(p: Plan, s: RoomSpec, r: RoomRect, isBack: boolean) {
  const id = s.room.id;
  const w = r.x1 - r.x0;
  if (s.kind === "meeting") {
    const tw = Math.max(2.4, (s.seats / 2) * 1.3);
    const tx = r.x0 + (w - tw) / 2;
    const ty = isBack ? 2.6 : r.y0 + 2.2;
    p.meeting(id, tx, ty, tw, 1.4, s.seats);
    if (isBack) p.tv(tx + tw / 2 - 1.5, 3);
    p.plant(r.x0 + 0.9, isBack ? 0.9 : r.y1 - 0.9);
    return;
  }
  if (s.kind === "lounge") {
    p.lounge(r.x0 + 0.2, isBack ? 0.2 : r.y0 + 0.6, 4.8);
    const cx = r.x0 + 0.2 + 3.4;
    const cy = (isBack ? 0.2 : r.y0 + 0.6) + 4.9;
    for (let i = 0; i < s.seats; i++) p.stool(id, cx + i * 1.1, cy, "y-", { x: cx + i * 1.1, y: cy + 0.9, facing: "y+" });
    p.plant(r.x1 - 0.9, isBack ? 0.9 : r.y1 - 1);
    if (isBack) p.usedR.push([r.x0, r.x0 + 4]);
    return;
  }
  const servers = s.kind === "servers";
  const left = r.x0 + (servers ? 2.4 : 0);
  const span = s.cols * PITCH - 1;
  const sx = left + (r.x1 - left - span) / 2;
  const y0 = isBack ? 2.9 : r.y0 + 1.7;
  for (let i = 0; i < s.seats; i++) {
    const c = i % 3;
    const row = Math.floor(i / 3);
    p.station(id, sx + c * PITCH + (row % 2) * 0.5, y0 + row * 3.3);
  }
  if (servers) {
    const ry = isBack ? 0.3 : r.y0 + 0.9;
    p.rack(r.x0 + 0.5, ry);
    p.rack(r.x0 + 0.5, ry + 1.25);
    if (isBack) p.usedR.push([r.x0, r.x0 + 1.8]);
  }
  if (isBack) {
    const bx = servers ? r.x0 + 2.4 : r.x0 + 1.2;
    p.wallBoard(id, bx, Math.min(3.2, w - 3));
    p.plant(r.x1 - 0.9, 0.9);
  } else {
    p.standBoard(id, r.x1 - 2.6, r.y1 - 1.6, "l");
    if (!servers) p.plant(r.x0 + 0.9, r.y0 + 0.9, true);
  }
}

/** Builds the floor for these rooms and how many agents each holds. */
export function buildOffice(rooms: OfficeRoom[], counts: Record<string, number>): Office {
  const classic = fitsClassic(rooms, counts);
  const { X, Y, p, desk, queue, rects, labels } = classic ? classicPlan(rooms) : gridPlan(rooms, counts);
  const colors = roomColors(rooms);
  const wallL: Box = { x: -WALL_T, y: 0, z: -SLAB, w: WALL_T, d: Y, h: WALL_H + SLAB, m: { t: V("wall-top"), l: V("wall-end"), r: V("wall") }, decals: p.wallL };
  const wallR: Box = { x: -WALL_T, y: -WALL_T, z: -SLAB, w: X + WALL_T, d: WALL_T, h: WALL_H + SLAB, m: { t: V("wall-top"), l: V("wall-2"), r: V("wall-end") }, decals: p.wallR };
  const slab: Box = { x: 0, y: 0, z: -SLAB, w: X, d: Y, h: SLAB, m: { t: V("floor"), l: V("slab-l"), r: V("slab-r") } };
  // Plank seams along x every 0.9, with staggered butt joints.
  const rnd = seeded(3);
  const planks: [Pt, Pt][] = [];
  for (let y = 0.9; y < Y - 0.1; y += 0.9) {
    planks.push([
      [0, y],
      [X, y],
    ]);
    for (let x = 0.6 + rnd() * 3; x < X - 0.4; x += 2.6 + rnd() * 2.4)
      planks.push([
        [x, y - 0.9],
        [x, y],
      ]);
  }
  const shafts: Pt[][] = [
    ...p.winL.map(([a, b]): Pt[] => [
      [0, a + 0.3],
      [0, b + 0.3],
      [2.2, b + 1.5],
      [2.2, a + 1.5],
    ]),
    ...p.winR.map(([a, b]): Pt[] => [
      [a + 0.3, 0],
      [b + 0.3, 0],
      [b + 1.5, 2.2],
      [a + 1.5, 2.2],
    ]),
  ];
  const obstacles = [...p.statics.filter((b) => b.z < 0.3 && b.h > 0.05).map(boxAABB), ...p.seats.flatMap((s) => s.chair.map(boxAABB))];
  const grid = makeGrid(X, Y, obstacles);
  // The canvas: every corner of the walls and the slab, room above for the bubbles.
  const pts = [iso(0, Y, -SLAB), iso(X, 0, -SLAB), iso(X, Y, -SLAB), iso(-WALL_T, Y, WALL_H), iso(X, -WALL_T, WALL_H), iso(-WALL_T, -WALL_T, WALL_H)];
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const pad = 16;
  const top = 64;
  const view = { x: Math.min(...xs) - pad, y: Math.min(...ys) - top, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + top + pad };
  return { X, Y, classic, walls: [wallR, wallL], slab, flats: p.flats, statics: p.statics, planks, shafts, labels: labels(colors), desk, queue, seats: p.seats, boards: p.boards, rooms: rects, roomColor: colors, grid, view };
}

/** Where an agent is when it is not walking. */
export interface Placement {
  x: number;
  y: number;
  facing: Facing;
  pose: FigurePose;
  /** The index of the seat it sits on, or of its own desk's seat. */
  seat?: number;
  sitting: boolean;
}

/** Each agent's own seat: agents fill their room's seats in order. */
export function assignSeats(office: Office, agents: OfficeAgent[]): Map<string, number> {
  const out = new Map<string, number>();
  const next: Record<string, number> = {};
  for (const a of agents) {
    const list = office.seats.map((s, i) => [s, i] as const).filter(([s]) => s.room === a.room);
    const k = next[a.room] ?? 0;
    if (k < list.length) {
      out.set(a.id, list[k][1]);
      next[a.room] = k + 1;
    }
  }
  return out;
}

/** The rest position of every agent for its state, and the handoff paths still to walk. */
export function placeAgents(office: Office, agents: OfficeAgent[]): { at: Map<string, Placement>; handoffs: Map<string, Pt[]> } {
  const seatOf = assignSeats(office, agents);
  const at = new Map<string, Placement>();
  const handoffs = new Map<string, Pt[]>();
  const thinkers: Record<string, number> = {};
  let blocked = 0;
  const standAt = (a: OfficeAgent): Placement => {
    const i = seatOf.get(a.id);
    const s = i === undefined ? undefined : office.seats[i];
    if (s) return { ...s.stand, pose: "stand", seat: i, sitting: false };
    const r = office.rooms[a.room];
    return { x: r ? (r.x0 + r.x1) / 2 : office.X / 2, y: r ? (r.y0 + r.y1) / 2 : office.Y / 2, facing: "y+", pose: "stand", sitting: false };
  };
  for (const a of agents) {
    const i = seatOf.get(a.id);
    const seat = i === undefined ? undefined : office.seats[i];
    if (a.state === "working" && seat) {
      at.set(a.id, { x: seat.x, y: seat.y, facing: seat.facing, pose: "sit", seat: i, sitting: true });
    } else if (a.state === "thinking") {
      const spots = office.boards[a.room] ?? [];
      const k = thinkers[a.room] ?? 0;
      thinkers[a.room] = k + 1;
      const s = spots[k % Math.max(1, spots.length)];
      at.set(a.id, s ? { x: s.x + Math.floor(k / Math.max(1, spots.length)) * 0.8, y: s.y, facing: s.facing, pose: "board", seat: i, sitting: false } : standAt(a));
    } else if (a.state === "blocked") {
      const s = office.queue[blocked % office.queue.length];
      blocked++;
      at.set(a.id, { x: s.x, y: s.y, facing: s.facing, pose: "handUp", seat: i, sitting: false });
    } else at.set(a.id, standAt(a));
  }
  // Carriers: part of the way from their desk to the agent they hand to, the rest of the way drawn.
  for (const a of agents) {
    if (a.state !== "done" || !a.handoffTo || a.handoffTo === a.id) continue;
    const target = agents.find((b) => b.id === a.handoffTo);
    if (!target) continue;
    const from = standAt(a);
    const tp = at.get(target.id)!;
    const ti = seatOf.get(target.id);
    const goal = ti !== undefined && tp.sitting ? office.seats[ti].stand : tp;
    const line = polyline(route(office.grid, [from.x, from.y], [goal.x, goal.y]));
    if (line.length < 1) continue;
    const s = line.length * 0.42;
    const { pt, facing } = along(line, s);
    at.set(a.id, { x: pt[0], y: pt[1], facing, pose: "carry", seat: from.seat, sitting: false });
    const [, rest] = splitAt(line, s);
    const end = polyline(rest);
    handoffs.set(a.id, splitAt(end, Math.max(0, end.length - 0.7))[0]);
  }
  return { at, handoffs };
}

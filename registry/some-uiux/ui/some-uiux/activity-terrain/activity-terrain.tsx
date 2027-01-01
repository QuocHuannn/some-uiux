"use client";
/** @registry name="activity-terrain" type="ui" title="Activity Terrain" description="A day-by-day activity heatmap that tilts up into a 3D terrain you can turn: columns rise in a wave from where you grab, drag to turn and tilt, flick to coast. Flat, Terrain and Table views; arrow keys read every day aloud, and the Table view lists every value. Canvas 2D in theme colours, paused offscreen, instant switches with reduced motion." */

// Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/activity-terrain.tsx @04a93c6.

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, onPaper } from "@/lib/some-uiux/utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { resolveRgba, watchTheme } from "@/components/ui/some-uiux/blocks/backgrounds/bg-canvas";
import { tokenColor } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";

export type ActivityTerrainView = "flat" | "terrain" | "table";

export interface ActivityDay {
  /** Position in `data`, oldest first. */
  index: number;
  /** The day as YYYY-MM-DD (UTC). */
  date: string;
  value: number;
}

export interface ActivityTerrainProps {
  /** One value per day, oldest first, ending on `endDate`. */
  data: number[];
  /** The day of the last value, as YYYY-MM-DD. */
  endDate: string;
  /** Heading over the chart; also names it for assistive tech. Default "Activity". */
  title?: string;
  /** What a value counts, singular and plural. Default ["event", "events"]. */
  unit?: [string, string];
  /** A value as text, before the unit. Default: grouped integers. */
  format?: (value: number) => string;
  /** Controlled view. Leave it out to let the toggle drive it. */
  view?: ActivityTerrainView;
  /** First view when uncontrolled. Default "terrain". */
  defaultView?: ActivityTerrainView;
  onViewChange?: (view: ActivityTerrainView) => void;
  /** The column colour at the busiest day: a theme token, a CSS variable or any CSS colour. Quiet days mix it into the muted surface. Default "chart-1". */
  color?: string;
  /** Called when a day is clicked or tapped, or chosen with Enter or Space. */
  onDaySelect?: (day: ActivityDay) => void;
  /** Extra content on the right of the header, before the view toggle. */
  actions?: ReactNode;
  className?: string;
}

const DAYS = 7;
const GAP = 0.18;
/** Tallest column, in cells. */
const MAX_HEIGHT = 4.2;
const DEG = Math.PI / 180;
/** The terrain view's tilt and turn; flat looks straight down. */
const PITCH_TERRAIN = 56 * DEG;
const YAW_TERRAIN = 18 * DEG;
/** How far it turns or tilts before the edge pulls back. */
const YAW_LIMIT = 38 * DEG;
const PITCH_LIMIT = 66 * DEG;
/** Drag, in radians per px. */
const DRAG_YAW = 0.32 * DEG;
const DRAG_PITCH = 0.36 * DEG;
/** A flick keeps turning and slows with this half-life, in seconds. */
const SPIN_HALF_LIFE = 0.16;
/** The speed that coasts from square-on to the terrain's resting turn. */
const SPIN_IN = (YAW_TERRAIN * Math.LN2) / SPIN_HALF_LIFE;
const PITCH_STIFFNESS = 140;
const PITCH_DAMPING = 2 * Math.sqrt(PITCH_STIFFNESS);
const EDGE_STIFFNESS = 180;
const BUMP_STIFFNESS = 400;
const BUMP_DAMPING = 2 * Math.sqrt(BUMP_STIFFNESS) * 0.7;
/** How high the column in focus lifts, in cells. */
const BUMP = 0.45;
/** Columns rise in a wave from where you grabbed; the far end lags by this share of the rise. */
const WAVE = 0.7;
const PADDING = 28;
const REST_EPSILON = 0.0005;
const ROW_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ROW_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""];
/** Mix of the colour into the muted surface for levels 1 to 4; level 0 (no activity) is the surface itself. */
const LEVEL_MIX = [0, 28, 50, 74, 100];
const DAY_MS = 86_400_000;
/** The kit focus ring drawn inside the edge, so the card's rounded border never clips it. */
const INSET_RING = "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

interface Cell {
  index: number;
  col: number;
  row: number;
  value: number;
  level: number;
  height: number;
  date: Date;
}

interface Pose {
  yaw: number;
  pitch: number;
  scale: number;
  cx: number;
  cy: number;
}

type Rgb = [number, number, number];
type Pt = [number, number];

const grouped = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const dayFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const shortFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** A gentle overshoot, so each column pops as it lands. */
function easeOutBack(t: number) {
  const c = 1.4;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

/** Resistance past an edge: the further out, the less it moves. */
function rubber(v: number, min: number, max: number) {
  if (v < min) return min - 0.18 * (1 - Math.exp((v - min) / 0.18));
  if (v > max) return max + 0.18 * (1 - Math.exp((max - v) / 0.18));
  return v;
}

function parseDay(value: string): Date {
  const [y = 1970, m = 1, d = 1] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Lays the days out in week columns, Monday at the top, and scales each to a level (0–4) and a column height. */
export function buildActivityCells(data: number[], endDate: string): Cell[] {
  const end = parseDay(endDate);
  const start = new Date(end.getTime() - (data.length - 1) * DAY_MS);
  const offset = (start.getUTCDay() + 6) % 7;
  const max = Math.max(1, ...data);
  return data.map((raw, index) => {
    const value = Number.isFinite(raw) ? Math.max(0, raw) : 0;
    const slot = index + offset;
    const norm = value / max;
    return { index, col: Math.floor(slot / DAYS), row: slot % DAYS, value, level: value === 0 ? 0 : Math.max(1, Math.ceil(norm * 4)), height: 0.06 + norm ** 0.85 * MAX_HEIGHT, date: new Date(start.getTime() + index * DAY_MS) };
  });
}

function project(pose: Pose, x: number, y: number, z: number): Pt {
  const cos = Math.cos(pose.yaw);
  const sin = Math.sin(pose.yaw);
  const xr = x * cos - z * sin;
  const zr = x * sin + z * cos;
  return [pose.cx + xr * pose.scale, pose.cy + (zr * Math.cos(pose.pitch) - y * Math.sin(pose.pitch)) * pose.scale];
}

/** The faces of one column that face the camera, the top last, each with a shade (0 = lit top). */
function visibleFaces(pose: Pose, x0: number, z0: number, h: number): { points: Pt[]; tone: number }[] {
  const x1 = x0 + 1 - GAP;
  const z1 = z0 + 1 - GAP;
  const p = (x: number, y: number, z: number) => project(pose, x, y, z);
  const faces: { points: Pt[]; tone: number }[] = [];
  const sin = Math.sin(pose.yaw);
  const cos = Math.cos(pose.yaw);
  if (h > 0.02 && pose.pitch > 0.01) {
    // Of the four walls, the ones whose outside points at the camera.
    const zf = cos > 0 ? z1 : z0;
    faces.push({ points: [p(x0, 0, zf), p(x1, 0, zf), p(x1, h, zf), p(x0, h, zf)], tone: 0.22 });
    if (Math.abs(sin) > 0.001) {
      const xs = sin > 0 ? x1 : x0;
      faces.push({ points: [p(xs, 0, z0), p(xs, 0, z1), p(xs, h, z1), p(xs, h, z0)], tone: 0.38 });
    }
  }
  faces.push({ points: [p(x0, h, z0), p(x1, h, z0), p(x1, h, z1), p(x0, h, z1)], tone: 0 });
  return faces;
}

function inside(points: Pt[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i] as Pt;
    const [xj, yj] = points[j] as Pt;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** What the projection needs from the live state: the board, its turn and tilt, the canvas size and the rise. */
interface Board {
  cells: Cell[];
  weeks: number;
  yaw: number;
  pitch: number;
  width: number;
  height: number;
  origin: { col: number; row: number };
  bumps: Float64Array;
}

/** Fits the whole board, at its current turn and tilt, into the canvas. `lift` is how far the terrain has risen (0 flat, 1 up). */
function fitPose(b: Board): Pose & { lift: number } {
  const lift = clamp(b.pitch / PITCH_TERRAIN, 0, 1.2);
  const w = b.weeks;
  const probe: Pose = { yaw: b.yaw, pitch: b.pitch, scale: 1, cx: 0, cy: 0 };
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, z] of [[0, 0], [w, 0], [0, DAYS], [w, DAYS]] as Pt[]) {
    for (const y of [0, MAX_HEIGHT * Math.min(lift, 1)]) {
      const [px, py] = project(probe, x - w / 2, y, z - DAYS / 2);
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      minY = Math.min(minY, py);
      maxY = Math.max(maxY, py);
    }
  }
  const scale = Math.max(0.1, Math.min((b.width - PADDING * 2) / (maxX - minX || 1), (b.height - PADDING * 2) / (maxY - minY || 1)));
  return { yaw: b.yaw, pitch: b.pitch, scale, cx: b.width / 2 - ((minX + maxX) / 2) * scale, cy: b.height / 2 - ((minY + maxY) / 2) * scale + 6, lift };
}

/** How tall a column stands now: the rise travels as a wave from the origin and overshoots a touch as it lands. */
function heightOf(b: Board, cell: Cell, lift: number): number {
  const span = Math.hypot(b.weeks, DAYS) || 1;
  const d = Math.hypot(cell.col - b.origin.col, cell.row - b.origin.row) / span;
  return cell.height * easeOutBack(clamp(lift * (1 + WAVE) - d * WAVE, 0, 1)) + (b.bumps[cell.index] ?? 0);
}

/** The columns in paint order, back to front (the further a column's base, the earlier). */
function backToFront(b: Board, p: Pose): Cell[] {
  const sin = Math.sin(p.yaw);
  const cos = Math.cos(p.yaw);
  const depth = (c: Cell) => (c.col + 0.5 - b.weeks / 2) * sin + (c.row + 0.5 - DAYS / 2) * cos;
  return [...b.cells].sort((a, c) => depth(a) - depth(c));
}

/** The column under a point in canvas px: the front-most one whose visible faces contain it. */
function hitTest(b: Board, x: number, y: number): Cell | null {
  if (!b.width) return null;
  const p = fitPose(b);
  const list = backToFront(b, p);
  for (let i = list.length - 1; i >= 0; i--) {
    const cell = list[i] as Cell;
    if (visibleFaces(p, cell.col - b.weeks / 2, cell.row - DAYS / 2, heightOf(b, cell, p.lift)).some((f) => inside(f.points, x, y))) return cell;
  }
  return null;
}

interface Palette {
  levels: Rgb[];
  active: Rgb;
  text: string;
  font: string;
}

/** Reads the theme into canvas colours: the level ramp from the muted surface to `color`, the focus colour and the label ink. */
function readPalette(el: HTMLElement, color: string): Palette {
  const rgb = (css: string): Rgb => {
    const [r, g, b] = resolveRgba(el, css);
    return [r, g, b];
  };
  const text = rgb("var(--muted-foreground)");
  return {
    levels: LEVEL_MIX.map((m) => rgb(m === 0 ? "var(--muted)" : `color-mix(in oklab, ${color} ${m}%, var(--muted))`)),
    active: rgb("var(--foreground)"),
    text: `rgb(${text.join(" ")})`,
    font: getComputedStyle(el).fontFamily,
  };
}

const shade = ([r, g, b]: Rgb, amount: number) => `rgb(${Math.round(r * (1 - amount))} ${Math.round(g * (1 - amount))} ${Math.round(b * (1 - amount))})`;

interface Drag {
  id: number;
  x: number;
  y: number;
  yaw: number;
  pitch: number;
  moved: boolean;
  samples: { t: number; x: number; y: number }[];
}

/**
 * A heatmap of daily values (weeks across, Monday to Sunday down) that tilts up into a 3D terrain: each day is a column
 * as tall as its value. Columns rise in a wave from the point you grabbed; drag to turn and tilt (a flick coasts,
 * the edges pull back), and a throw toward flat lands flat. The canvas is one tab stop: arrow keys move day by day
 * and the readout above announces each day. The Table view lists every value. Canvas 2D in theme colours, a
 * frame loop only while something moves, nothing offscreen or in a hidden tab; reduced motion switches instantly.
 */
export function ActivityTerrain({
  data,
  endDate,
  title = "Activity",
  unit = ["event", "events"],
  format = grouped,
  view: viewProp,
  defaultView = "terrain",
  onViewChange,
  color = "chart-1",
  onDaySelect,
  actions,
  className,
}: ActivityTerrainProps) {
  const uid = useId();
  const cells = useMemo(() => buildActivityCells(data, endDate), [data, endDate]);
  const weeks = (cells.at(-1)?.col ?? 0) + 1;
  const total = useMemo(() => cells.reduce((s, c) => s + c.value, 0), [cells]);
  const [viewState, setViewState] = useState<ActivityTerrainView>(defaultView);
  const view = viewProp ?? viewState;
  const [active, setActive] = useState<Cell | null>(null);
  const [dragging, setDragging] = useState(false);
  const css = tokenColor(color, "chart-1");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Everything the frame loop reads, mutated in place so a frame never re-renders React. */
  const sim = useRef({
    cells,
    weeks,
    yaw: 0,
    yawSpeed: 0,
    // The intro tilts it up from flat once it is on screen.
    pitch: 0,
    pitchSpeed: 0,
    pitchTarget: view === "terrain" ? PITCH_TERRAIN : 0,
    bumps: new Float64Array(cells.length),
    bumpSpeeds: new Float64Array(cells.length),
    hovered: -1,
    origin: { col: 0, row: 3 },
    width: 0,
    height: 0,
    dpr: 1,
    drag: null as Drag | null,
    raf: 0,
    last: 0,
    visible: false,
    started: false,
    reduced: false,
    palette: null as Palette | null,
    wake: () => {},
    draw: () => {},
    turnIn: () => {},
  });
  // New data: hand the loop the new board before anything draws it, and drop a highlight that pointed into the old one.
  useLayoutEffect(() => {
    const st = sim.current;
    st.cells = cells;
    st.weeks = weeks;
    st.hovered = -1;
    if (st.bumps.length !== cells.length) {
      st.bumps = new Float64Array(cells.length);
      st.bumpSpeeds = new Float64Array(cells.length);
    }
  }, [cells, weeks]);
  // The readout only names a day of the current data.
  const shown = active && cells[active.index] === active ? active : null;

  const unitOf = (n: number) => (n === 1 ? unit[0] : unit[1]);
  const describe = (c: Cell) => `${format(c.value)} ${unitOf(c.value)} on ${dayFormat.format(c.date)}`;
  const summary = `${format(total)} ${unitOf(total)} in the last ${weeks} ${weeks === 1 ? "week" : "weeks"}`;

  // The drawing engine: pose, depth sort, faces, springs. Rebuilt when the data or the colour changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const st = sim.current;
    st.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    st.palette = null;

    /** Month and weekday labels lie on the ground: they fade out as the terrain rises (the readout names each day). */
    const drawLabels = (p: Pose, lift: number, pal: Palette) => {
      const alpha = clamp(1 - lift * 1.6, 0, 1);
      if (alpha === 0) return;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pal.text;
      ctx.font = `11px ${pal.font}`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      let month = -1;
      for (const cell of st.cells) {
        if (cell.row !== 0 && cell.index !== 0) continue;
        const m = cell.date.getUTCMonth();
        if (m !== month && cell.col < st.weeks - 1) {
          month = m;
          const [x, y] = project(p, cell.col - st.weeks / 2, 0, -0.75 - DAYS / 2);
          ctx.fillText(monthFormat.format(cell.date), x, y);
        }
      }
      ctx.textAlign = "right";
      ROW_LABELS.forEach((label, row) => {
        if (!label) return;
        const [x, y] = project(p, -0.35 - st.weeks / 2, 0, row + 0.4 - DAYS / 2);
        ctx.fillText(label, x, y);
      });
      ctx.globalAlpha = 1;
    };

    const draw = () => {
      if (!st.width) return;
      st.palette ??= readPalette(canvas, css);
      const pal = st.palette;
      const p = fitPose(st);
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      ctx.clearRect(0, 0, st.width, st.height);
      drawLabels(p, p.lift, pal);
      ctx.lineJoin = "round";
      for (const cell of backToFront(st, p)) {
        const h = heightOf(st, cell, p.lift);
        const base = cell.index === st.hovered ? pal.active : (pal.levels[cell.level] ?? pal.levels[0] ?? [128, 128, 128]);
        for (const face of visibleFaces(p, cell.col - st.weeks / 2, cell.row - DAYS / 2, h)) {
          const fill = shade(base, face.tone);
          ctx.beginPath();
          for (const [x, y] of face.points) ctx.lineTo(x, y);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          // A hairline in the same colour closes the seams between faces.
          ctx.strokeStyle = fill;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    };

    const step = (dt: number) => {
      let energy = 0;
      if (!st.drag) {
        // A flick coasts, then the edge pulls it back in range. Flat is always square on.
        st.yawSpeed *= 0.5 ** (dt / SPIN_HALF_LIFE);
        const target = st.pitchTarget === 0 ? 0 : clamp(st.yaw, -YAW_LIMIT, YAW_LIMIT);
        if (target !== st.yaw) st.yawSpeed += ((target - st.yaw) * EDGE_STIFFNESS - st.yawSpeed * 2 * Math.sqrt(EDGE_STIFFNESS)) * dt;
        st.yaw += st.yawSpeed * dt;
        energy = Math.max(energy, Math.abs(st.yawSpeed), Math.abs(target - st.yaw));
        st.pitchSpeed += ((st.pitchTarget - st.pitch) * PITCH_STIFFNESS - st.pitchSpeed * PITCH_DAMPING) * dt;
        st.pitch += st.pitchSpeed * dt;
        energy = Math.max(energy, Math.abs(st.pitchSpeed), Math.abs(st.pitchTarget - st.pitch));
      }
      for (let i = 0; i < st.bumps.length; i++) {
        const target = i === st.hovered && st.pitch > 0.1 ? BUMP : 0;
        st.bumpSpeeds[i] = (st.bumpSpeeds[i] ?? 0) + ((target - (st.bumps[i] ?? 0)) * BUMP_STIFFNESS - (st.bumpSpeeds[i] ?? 0) * BUMP_DAMPING) * dt;
        st.bumps[i] = (st.bumps[i] ?? 0) + (st.bumpSpeeds[i] ?? 0) * dt;
        energy = Math.max(energy, Math.abs(st.bumpSpeeds[i] ?? 0) * 0.1, Math.abs(target - (st.bumps[i] ?? 0)));
      }
      return energy;
    };

    const tick = (now: number) => {
      st.raf = 0;
      const dt = st.last ? Math.min((now - st.last) / 1000, 1 / 30) : 1 / 60;
      st.last = now;
      const energy = step(dt);
      draw();
      if ((st.drag || energy > REST_EPSILON) && st.visible) st.raf = requestAnimationFrame(tick);
      else st.last = 0;
    };

    /** Reduced motion: no travel, everything lands where it is going. Otherwise run the loop until it settles. */
    const wake = () => {
      if (st.reduced) {
        if (!st.drag) {
          st.pitch = st.pitchTarget;
          st.yaw = st.pitchTarget === 0 ? 0 : clamp(st.yaw, -YAW_LIMIT, YAW_LIMIT);
        }
        st.pitchSpeed = 0;
        st.yawSpeed = 0;
        st.bumps.fill(0);
        draw();
        return;
      }
      if (!st.raf && st.visible) st.raf = requestAnimationFrame(tick);
    };

    /** Swing round from square-on as it tilts up, coasting to a stop at the resting turn. */
    const turnIn = () => {
      if (Math.abs(st.yaw) > 2 * DEG) return;
      if (st.reduced) st.yaw = YAW_TERRAIN;
      else st.yawSpeed = SPIN_IN;
    };

    st.draw = draw;
    st.wake = wake;
    st.turnIn = turnIn;

    const fit = (width: number, height: number) => {
      st.width = width;
      st.height = height;
      // Cap the backing store at 2× so a 3× phone does not paint 9× the pixels.
      st.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(st.width * st.dpr);
      canvas.height = Math.round(st.height * st.dpr);
      draw();
    };
    const ro = new ResizeObserver(([entry]) => entry && fit(entry.contentRect.width, entry.contentRect.height));
    ro.observe(canvas);
    const offPaper = onPaper(
      () => fit(canvas.clientWidth, canvas.clientHeight),
      () => canvas,
    );

    let onScreen = false;
    const update = () => {
      st.visible = onScreen && document.visibilityState !== "hidden";
      if (st.visible) {
        if (!st.started) {
          st.started = true;
          if (st.pitchTarget > 0) turnIn();
        }
        wake();
      } else if (st.raf) {
        cancelAnimationFrame(st.raf);
        st.raf = 0;
        st.last = 0;
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      onScreen = !!entry?.isIntersecting;
      update();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", update);
    const unwatch = watchTheme(() => {
      st.palette = null;
      draw();
    });

    return () => {
      ro.disconnect();
      offPaper();
      io.disconnect();
      unwatch();
      document.removeEventListener("visibilitychange", update);
      cancelAnimationFrame(st.raf);
      st.raf = 0;
      st.last = 0;
    };
  }, [css, cells, weeks]);

  // A view change from outside (controlled `view`) or from the toggle aims the springs at the new pose.
  useEffect(() => {
    const st = sim.current;
    if (view === "table") return;
    const target = view === "terrain" ? PITCH_TERRAIN : 0;
    if (st.pitchTarget === target && st.started) return;
    st.pitchTarget = target;
    st.yawSpeed = 0;
    if (view === "terrain") st.turnIn();
    st.wake();
  }, [view]);

  const setView = (next: ActivityTerrainView) => {
    if (next === view) return;
    const st = sim.current;
    if (next !== "table") st.origin = { col: next === "flat" ? weeks : 0, row: 3 };
    if (viewProp === undefined) setViewState(next);
    onViewChange?.(next);
  };

  /** Lights a day (pointer, tap or keys) and updates the readout; -1 clears it. */
  const hover = (cell: Cell | null) => {
    const st = sim.current;
    const index = cell ? cell.index : -1;
    if (index === st.hovered) return;
    st.hovered = index;
    setActive(cell);
    st.wake();
  };

  const local = (e: ReactPointerEvent) => {
    const r = canvasRef.current?.getBoundingClientRect();
    return r ? { x: e.clientX - r.left, y: e.clientY - r.top } : { x: 0, y: 0 };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const st = sim.current;
    const { x, y } = local(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    const cell = hitTest(st, x, y);
    if (cell) st.origin = { col: cell.col, row: cell.row };
    st.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch, moved: false, samples: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }] };
    st.yawSpeed = 0;
    st.pitchSpeed = 0;
    setDragging(true);
    hover(cell);
    st.wake();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const st = sim.current;
    const drag = st.drag;
    if (!drag || drag.id !== e.pointerId) {
      if (e.pointerType === "mouse") {
        const { x, y } = local(e);
        hover(hitTest(st, x, y));
      }
      return;
    }
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 4) drag.moved = true;
    if (!drag.moved) return;
    st.yaw = rubber(drag.yaw + dx * DRAG_YAW, -YAW_LIMIT, YAW_LIMIT);
    st.pitch = rubber(drag.pitch + dy * DRAG_PITCH, 0, PITCH_LIMIT);
    drag.samples.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
    if (drag.samples.length > 5) drag.samples.shift();
    if (st.reduced) st.draw();
    else st.wake();
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const st = sim.current;
    const drag = st.drag;
    if (!drag || drag.id !== e.pointerId) return;
    st.drag = null;
    setDragging(false);
    if (!drag.moved) {
      // A click or tap on a day chooses it.
      const cell = st.cells[st.hovered];
      if (cell && e.type === "pointerup") onDaySelect?.({ index: cell.index, date: isoDay(cell.date), value: cell.value });
      st.wake();
      return;
    }
    // Velocity from the last few samples, in px per second.
    const first = drag.samples[0] ?? { t: e.timeStamp, x: e.clientX, y: e.clientY };
    const last = drag.samples.at(-1) ?? first;
    const dt = Math.max((last.t - first.t) / 1000, 0.016);
    const recent = e.timeStamp - last.t < 80 && !st.reduced;
    st.yawSpeed = recent ? ((last.x - first.x) / dt) * DRAG_YAW : 0;
    st.pitchSpeed = recent ? ((last.y - first.y) / dt) * DRAG_PITCH : 0;
    // Land on whichever view the throw is heading for.
    const next: ActivityTerrainView = st.pitch + st.pitchSpeed * 0.15 < PITCH_TERRAIN / 2 ? "flat" : "terrain";
    st.pitchTarget = next === "flat" ? 0 : PITCH_TERRAIN;
    if (next !== view) {
      if (viewProp === undefined) setViewState(next);
      onViewChange?.(next);
    }
    st.wake();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const st = sim.current;
    const list = st.cells;
    const current = list[st.hovered];
    if (e.key === "Escape" && current) {
      e.preventDefault();
      hover(null);
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && current) {
      e.preventDefault();
      onDaySelect?.({ index: current.index, date: isoDay(current.date), value: current.value });
      return;
    }
    const moves: Record<string, Pt> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    let next: Cell | undefined;
    if (e.key === "Home") next = list[0];
    else if (e.key === "End") next = list.at(-1);
    else if (e.key === "PageUp" || e.key === "PageDown") next = list[clamp((current?.index ?? list.length - 1) + (e.key === "PageUp" ? -28 : 28), 0, list.length - 1)];
    else {
      const move = moves[e.key];
      if (!move) return;
      if (!current) next = list.at(-1);
      else next = list.find((c) => c.col === current.col + move[0] && c.row === current.row + move[1]) ?? current;
    }
    e.preventDefault();
    if (next) hover(next);
  };

  if (!cells.length) {
    return (
      <div data-slot="activity-terrain" className={cn("w-full rounded-2xl border border-border bg-card text-card-foreground", className)}>
        <div className="p-5">
          <p className="text-[14px] font-medium">{title}</p>
          <p className="mt-0.5 text-[13px] text-muted-foreground">No activity yet</p>
        </div>
      </div>
    );
  }

  const weekStarts = Array.from({ length: weeks }, (_, col) => cells.find((c) => c.col === col));

  return (
    <div data-slot="activity-terrain" className={cn("w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 p-5 pb-0">
        <div className="min-w-[min(100%,14rem)] flex-1">
          <p id={`${uid}-title`} className="text-[14px] font-medium">
            {title}
          </p>
          <p id={`${uid}-readout`} aria-live="polite" className="mt-0.5 truncate text-[13px] text-muted-foreground tabular-nums">
            {shown ? describe(shown) : summary}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <SegmentedControl
            aria-label={`${title} view`}
            size="sm"
            value={view}
            onValueChange={(v) => setView(v as ActivityTerrainView)}
            options={[
              { value: "flat", label: "Flat" },
              { value: "terrain", label: "Terrain" },
              { value: "table", label: "Table" },
            ]}
          />
        </div>
      </div>

      <div className="relative aspect-[2/1] max-h-72 min-h-48 w-full">
        <canvas
          ref={canvasRef}
          role="application"
          aria-roledescription="activity chart"
          aria-label={`${title}: ${summary}. Arrow keys move day by day, Page Up and Page Down by four weeks, Home and End to the first and last day.`}
          aria-describedby={`${uid}-readout`}
          tabIndex={view === "table" ? -1 : 0}
          hidden={view === "table"}
          onKeyDown={onKeyDown}
          onFocus={() => {
            // Keyboard reading starts on the latest day.
            if (sim.current.hovered < 0 && !sim.current.drag) hover(cells.at(-1) ?? null);
          }}
          onBlur={() => {
            // Keyboard reading ends with focus; do not leave a day lit.
            if (!sim.current.drag) hover(null);
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onLostPointerCapture={onPointerUp}
          onPointerLeave={(e) => {
            if (!sim.current.drag && e.pointerType === "mouse") hover(null);
          }}
          className={cn("block size-full touch-pan-y", INSET_RING, dragging ? "cursor-grabbing" : "cursor-grab")}
        />
        {view === "table" && (
          <div role="region" aria-label={`${title} by day`} tabIndex={0} className={cn("absolute inset-0 overflow-auto px-5 pt-3 pb-3", INSET_RING)}>
            <table className="w-full border-separate border-spacing-0 text-[12.5px] tabular-nums">
              <caption className="sr-only">
                {title}: {unit[1]} per day, one row per week
              </caption>
              <thead className="sticky top-0 bg-card">
                <tr>
                  <th scope="col" className="border-b border-border py-1.5 pr-3 text-left font-medium text-muted-foreground">
                    Week of
                  </th>
                  {ROW_NAMES.map((d) => (
                    <th key={d} scope="col" className="border-b border-border px-1 py-1.5 text-right font-medium text-muted-foreground">
                      {d}
                    </th>
                  ))}
                  <th scope="col" className="border-b border-border py-1.5 pl-2 text-right font-medium text-muted-foreground">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {weekStarts.map((first, col) => {
                  const days = ROW_NAMES.map((_, row) => cells.find((c) => c.col === col && c.row === row));
                  const monday = first ? new Date(first.date.getTime() - first.row * DAY_MS) : null;
                  return (
                    <tr key={col}>
                      <th scope="row" className="border-b border-border/60 py-1.5 pr-3 text-left font-normal whitespace-nowrap">
                        {monday ? shortFormat.format(monday) : ""}
                      </th>
                      {days.map((c, row) => (
                        <td key={ROW_NAMES[row]} className={cn("border-b border-border/60 px-1 py-1.5 text-right", c && c.value === 0 && "text-muted-foreground")}>
                          {c ? format(c.value) : <span className="sr-only">no data</span>}
                        </td>
                      ))}
                      <td className="border-b border-border/60 py-1.5 pl-2 text-right font-medium">{format(days.reduce((sum, c) => sum + (c?.value ?? 0), 0))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={cn("flex items-center justify-end gap-1 px-5 pb-4 text-[12px] text-muted-foreground", view === "table" && "invisible")} aria-hidden="true">
        <span className="mr-1">Less</span>
        {LEVEL_MIX.map((m) => (
          <span key={m} className="size-2.5 rounded-[3px]" style={{ background: m === 0 ? "var(--muted)" : `color-mix(in oklab, ${css} ${m}%, var(--muted))` }} />
        ))}
        <span className="ml-1">More</span>
      </div>
    </div>
  );
}

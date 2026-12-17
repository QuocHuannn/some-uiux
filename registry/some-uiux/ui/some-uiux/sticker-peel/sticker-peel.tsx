"use client";
/** @registry name="sticker-peel" type="ui" title="Sticker Peel" description="A board of die-cut stickers you can rearrange. Pull a sticker by its edge and the paper folds back along a real crease, backing side up; pull past halfway, tug fast or carry it off and it comes away, follows the hand and presses down where you let go. Enter lifts the focused sticker, arrow keys slide it, Enter presses it down and Escape sends it home." */

/*
 * Sticker Peel. Every sticker is a positioned role=button whose rest spot is a fraction of the board (left/top in %),
 * so the layout scales with the board. Movement is a transform offset from that spot, driven by one rAF loop for the
 * whole board that sleeps when every spring is at rest.
 *
 * The peel is plane geometry in the sticker's own (unrotated) box. The grabbed edge point C follows the hand to P;
 * the crease is the perpendicular bisector of C and P, its normal kept within 35° of the edge's outward direction.
 * The flat part of the face is clipped to the near side of the crease. The backing is a second box with the same
 * outline, reflected across the crease by a matrix with determinant -1 and clipped to the lifted part, so it lands
 * exactly where the paper folds over. A rotated gradient strip along the crease shades the bend.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion, releaseVelocity, rubberBand, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";

export type StickerCut = "circle" | "square" | "capsule";

export interface StickerItem {
  /** Stable id, the key in placements. */
  id: string;
  /** Accessible name, for example "Night owl badge". */
  label: string;
  /** The printed artwork inside the paper border, with fixed dimensions. Assistive tech skips it. */
  face: ReactNode;
  /** Starting centre across the board, 0 to 1. */
  x: number;
  /** Starting centre down the board, 0 to 1. */
  y: number;
  /** Starting tilt in degrees. Default 0. */
  tilt?: number;
  /** Outline of the die cut. Default "square" (rounded corners). */
  cut?: StickerCut;
}

export interface StickerSpot {
  x: number;
  y: number;
  tilt: number;
}

export type StickerAction = "lift" | "stick" | "return";

export interface StickerPeelProps {
  items: StickerItem[];
  /** Controlled spots by id, as fractions of the board. A change from outside glides the stickers there. */
  placements?: Record<string, StickerSpot>;
  /** Called after a sticker is pressed down somewhere new (or sent home), with the spot of every sticker. */
  onPlacementsChange?: (placements: Record<string, StickerSpot>) => void;
  /** Accessible name of the board. Default "Sticker board". */
  label?: string;
  /** Screen-reader description shared by every sticker: how to move one without a pointer. */
  instructions?: string;
  /** Text announced after a user lifts, presses down or sends home a sticker. */
  formatStatus?: (action: StickerAction, label: string) => string;
  /** Drawn on the board, under the stickers. */
  children?: ReactNode;
  /** Classes for the board: give it a size and a surface here. */
  className?: string;
  style?: CSSProperties;
}

type Pt = { x: number; y: number };

interface Parts {
  root: HTMLDivElement;
  body: HTMLElement | null;
  flap: HTMLElement | null;
  shade: HTMLElement | null;
  shadow: HTMLElement | null;
}

/** A sticker's moving parts, found once by their data-su-part attribute. */
function partsOf(root: HTMLDivElement): Parts {
  const q = (name: string) => root.querySelector<HTMLElement>(`[data-su-part="${name}"]`);
  return { root, body: q("body"), flap: q("flap"), shade: q("shade"), shadow: q("shadow") };
}

interface Peel {
  /** Grabbed edge point and its outward direction, in the sticker box. */
  c: Pt;
  d: Pt;
  /** The folded corner's position (spring), and where the hand wants it. */
  px: SpringState;
  py: SpringState;
  tx: number;
  ty: number;
}

interface Run {
  w: number;
  h: number;
  ox: SpringState;
  oy: SpringState;
  tox: number;
  toy: number;
  lift: SpringState;
  liftTo: number;
  peel: Peel | null;
  /** Hover corner waiting for the current one to lie flat first. */
  nextCorner: { c: Pt; d: Pt } | null;
  carried: "pointer" | "key" | null;
  /** Offset to return to on Escape, and the rest spot in px it belongs to. */
  home: { x: number; y: number } | null;
  restX: number;
  restY: number;
  instant: boolean;
}

const FOLLOW: SpringConfig = { stiffness: 1600, damping: 80, rest: 0.05 };
const GLIDE: SpringConfig = { stiffness: 420, damping: 41, rest: 0.05 };
const PAPER: SpringConfig = { stiffness: 1100, damping: 66, rest: 0.05 };
const LIFT: SpringConfig = { stiffness: 700, damping: 53, rest: 0.002 };
const MAX_LEAN = (35 * Math.PI) / 180;
const SQUARE_RADIUS = 14;
const KEY_STEP = 8;
const KEY_STEP_BIG = 48;

const DEFAULT_STATUS = (action: StickerAction, label: string) =>
  action === "lift" ? `${label} lifted. Arrow keys slide it, Enter presses it down, Escape sends it home.` : action === "stick" ? `${label} pressed down.` : `${label} back where it was.`;

const spotOf = (it: StickerItem): StickerSpot => ({ x: it.x, y: it.y, tilt: it.tilt ?? 0 });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The edge point to peel from, nearest the local point p, and its outward direction. */
function cornerFor(cut: StickerCut, w: number, h: number, p: Pt): { c: Pt; d: Pt } {
  const cx = w / 2;
  const cy = h / 2;
  if (cut === "circle") {
    const r = Math.min(w, h) / 2;
    const a = Math.atan2(p.y - cy, p.x - cx);
    const d = { x: Math.cos(a), y: Math.sin(a) };
    return { c: { x: cx + d.x * r, y: cy + d.y * r }, d };
  }
  const sx = p.x < cx ? -1 : 1;
  const sy = p.y < cy ? -1 : 1;
  const rr = cut === "capsule" ? Math.min(w, h) / 2 : Math.min(SQUARE_RADIUS, w / 2, h / 2);
  const k = Math.SQRT1_2;
  return { c: { x: cx + sx * (w / 2 - rr + rr * k), y: cy + sy * (h / 2 - rr + rr * k) }, d: { x: sx * k, y: sy * k } };
}

/** Rect [0,w]×[0,h] cut by a line through m with unit normal n; keeps the side where (X - m)·n has the sign of `side`. */
function cutRect(w: number, h: number, m: Pt, n: Pt, side: 1 | -1): Pt[] {
  const pts = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  const out: Pt[] = [];
  for (let i = 0; i < 4; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % 4]!;
    const da = ((a.x - m.x) * n.x + (a.y - m.y) * n.y) * side;
    const db = ((b.x - m.x) * n.x + (b.y - m.y) * n.y) * side;
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}
const polygon = (pts: Pt[]) => (pts.length < 3 ? "polygon(0 0, 0 0, 0 0)" : `polygon(${pts.map((p) => `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`).join(", ")})`);

/** The crease for a corner c pulled to p: a point on it, its normal (towards the corner) and the fold depth. */
function crease(c: Pt, d: Pt, p: Pt) {
  const vx = c.x - p.x;
  const vy = c.y - p.y;
  const len = Math.hypot(vx, vy);
  if (len < 0.5) return null;
  let a = Math.atan2(vy, vx);
  const base = Math.atan2(d.y, d.x);
  let delta = a - base;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta < -Math.PI) delta += 2 * Math.PI;
  a = base + clamp(delta, -MAX_LEAN, MAX_LEAN);
  const n = { x: Math.cos(a), y: Math.sin(a) };
  const depth = (vx * n.x + vy * n.y) / 2;
  if (depth < 0.4) return null;
  return { m: { x: c.x - n.x * depth, y: c.y - n.y * depth }, n, depth };
}

/** How far the paper reaches from the corner along n: the fold passes the middle at half of this. */
function reach(cut: StickerCut, w: number, h: number, c: Pt, n: Pt) {
  if (cut === "circle") return Math.min(w, h);
  let best = 0;
  for (const q of [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ])
    best = Math.max(best, (c.x - q.x) * n.x + (c.y - q.y) * n.y);
  return best;
}

export function StickerPeel({ items, placements, onPlacementsChange, label = "Sticker board", instructions = "Pull a sticker by its edge to lift it, then carry it anywhere on the board. With the keyboard, Enter lifts the focused sticker, arrow keys slide it (Shift for longer steps), Enter presses it down again and Escape sends it back.", formatStatus = DEFAULT_STATUS, children, className, style }: StickerPeelProps) {
  const controlled = placements !== undefined;
  const [own, setOwn] = useState<Record<string, StickerSpot>>(() => Object.fromEntries(items.map((it) => [it.id, spotOf(it)])));
  const spots: Record<string, StickerSpot> = Object.fromEntries(items.map((it) => [it.id, (controlled ? placements[it.id] : own[it.id]) ?? spotOf(it)]));
  const [order, setOrder] = useState<string[]>(() => items.map((it) => it.id));
  const [carriedId, setCarriedId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const hintId = useId();

  const boardRef = useRef<HTMLDivElement>(null);
  const size = useRef({ w: 0, h: 0 });
  const els = useRef(new Map<string, Parts>());
  const runs = useRef(new Map<string, Run>());
  const raf = useRef(0);
  const last = useRef(0);
  const drag = useRef<{ id: string; pointer: number; grab: Pt; base: Pt; hand: Pt; samples: { x: number; t: number }[]; samplesY: { x: number; t: number }[]; reduced: boolean } | null>(null);
  const spotsRef = useRef(spots);
  const itemsRef = useRef(items);
  const cb = useRef(onPlacementsChange);
  // Before the other layout effects, which read these.
  useLayoutEffect(() => {
    spotsRef.current = spots;
    itemsRef.current = items;
    cb.current = onPlacementsChange;
  });

  const runFor = (id: string): Run => {
    let r = runs.current.get(id);
    if (!r) {
      r = { w: 0, h: 0, ox: { x: 0, v: 0 }, oy: { x: 0, v: 0 }, tox: 0, toy: 0, lift: { x: 0, v: 0 }, liftTo: 0, peel: null, nextCorner: null, carried: null, home: null, restX: 0, restY: 0, instant: false };
      runs.current.set(id, r);
    }
    return r;
  };

  /** Writes one sticker's transform, crease and shadow from its run. */
  const paint = (id: string) => {
    const e = els.current.get(id);
    const r = runs.current.get(id);
    const it = itemsRef.current.find((i) => i.id === id);
    if (!e || !r || !it) return;
    const tilt = spotsRef.current[id]?.tilt ?? 0;
    const lift = r.lift.x;
    e.root.style.transform = `translate(-50%, -50%) translate(${r.ox.x.toFixed(2)}px, ${r.oy.x.toFixed(2)}px) rotate(${tilt}deg) scale(${(1 + 0.03 * lift).toFixed(4)})`;
    if (e.shadow) {
      e.shadow.style.opacity = String(clamp(lift, 0, 1));
      e.shadow.style.transform = `translateY(${(lift * 6).toFixed(2)}px)`;
    }
    const p = r.peel;
    const k = p ? crease(p.c, p.d, { x: p.px.x, y: p.py.x }) : null;
    if (!k || !e.body || !e.flap || !e.shade) {
      if (e.body) e.body.style.clipPath = "";
      if (e.flap) e.flap.style.visibility = "hidden";
      return;
    }
    const { m, n } = k;
    e.body.style.clipPath = polygon(cutRect(r.w, r.h, m, n, -1));
    // Reflection across the crease: X' = X - 2((X - m)·n) n.
    const a = 1 - 2 * n.x * n.x;
    const b = -2 * n.x * n.y;
    const d = 1 - 2 * n.y * n.y;
    const dot = m.x * n.x + m.y * n.y;
    e.flap.style.visibility = "visible";
    e.flap.style.transform = `matrix(${a}, ${b}, ${b}, ${d}, ${2 * dot * n.x}, ${2 * dot * n.y})`;
    e.flap.style.clipPath = polygon(cutRect(r.w, r.h, m, n, 1));
    const span = Math.hypot(r.w, r.h) * 2;
    e.shade.style.width = `${span}px`;
    e.shade.style.height = `${span}px`;
    e.shade.style.transform = `translate(${m.x}px, ${m.y}px) rotate(${Math.atan2(n.y, n.x)}rad) translateY(-50%)`;
  };

  const tick = (now: number) => {
    const dt = Math.min(64, now - (last.current || now));
    last.current = now;
    let busy = false;
    for (const [id, r] of runs.current) {
      if (r.instant) {
        r.ox = { x: r.tox, v: 0 };
        r.oy = { x: r.toy, v: 0 };
        r.lift = { x: r.liftTo, v: 0 };
        r.instant = false;
      } else {
        const cfg = r.carried === "pointer" ? FOLLOW : GLIDE;
        r.ox = stepSpring(r.ox, r.tox, dt, cfg);
        r.oy = stepSpring(r.oy, r.toy, dt, cfg);
        r.lift = stepSpring(r.lift, r.liftTo, dt, LIFT);
      }
      const settle = (s: SpringState, t: number, cfg: SpringConfig) => Math.abs(s.x - t) < (cfg.rest ?? 0.01) && Math.abs(s.v) < (cfg.rest ?? 0.01) * 10;
      let moving = !settle(r.ox, r.tox, GLIDE) || !settle(r.oy, r.toy, GLIDE) || !settle(r.lift, r.liftTo, LIFT);
      if (!moving) {
        r.ox = { x: r.tox, v: 0 };
        r.oy = { x: r.toy, v: 0 };
        r.lift = { x: r.liftTo, v: 0 };
      }
      const p = r.peel;
      if (p) {
        p.px = stepSpring(p.px, p.tx, dt, PAPER);
        p.py = stepSpring(p.py, p.ty, dt, PAPER);
        const flat = p.tx === p.c.x && p.ty === p.c.y;
        if (settle(p.px, p.tx, PAPER) && settle(p.py, p.ty, PAPER)) {
          p.px = { x: p.tx, v: 0 };
          p.py = { x: p.ty, v: 0 };
          // A held corner stays, even flat: the hand may pull it next.
          if (flat && drag.current?.id !== id) {
            r.peel = null;
            // A hover that moved to another corner lifts it once the first lies flat.
            if (r.nextCorner) {
              const nc = r.nextCorner;
              r.nextCorner = null;
              r.peel = { c: nc.c, d: nc.d, px: { x: nc.c.x, v: 0 }, py: { x: nc.c.y, v: 0 }, tx: nc.c.x - nc.d.x * 7, ty: nc.c.y - nc.d.y * 7 };
              moving = true;
            }
          }
        } else moving = true;
      }
      paint(id);
      busy ||= moving;
    }
    raf.current = busy ? requestAnimationFrame(tick) : 0;
    if (!busy) last.current = 0;
  };
  const kick = () => {
    if (!raf.current && typeof requestAnimationFrame !== "undefined") raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // Board size and sticker sizes, read on mount and on resize; rest spots follow the board.
  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const measure = () => {
      size.current = { w: board.clientWidth, h: board.clientHeight };
      for (const [id, e] of els.current) {
        const r = runFor(id);
        r.w = e.root.offsetWidth;
        r.h = e.root.offsetHeight;
        const s = spotsRef.current[id];
        if (s) {
          r.restX = s.x * size.current.w;
          r.restY = s.y * size.current.h;
        }
        paint(id);
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(board);
    for (const e of els.current.values()) ro.observe(e.root);
    return () => ro.disconnect();
    // Measures once per sticker set; the observer keeps it current.
  }, [items.length]);

  // A rest spot that moved (a drop, or new placements from outside) keeps the sticker at its screen position and
  // glides the offset home, so nothing jumps before paint.
  const spotKey = items.map((it) => `${it.id}:${spots[it.id]!.x},${spots[it.id]!.y},${spots[it.id]!.tilt}`).join("|");
  useLayoutEffect(() => {
    const { w, h } = size.current;
    if (!w) return;
    let moved = false;
    for (const it of itemsRef.current) {
      const s = spotsRef.current[it.id];
      if (!s) continue;
      const r = runFor(it.id);
      const nx = s.x * w;
      const ny = s.y * h;
      if (nx !== r.restX || ny !== r.restY) {
        const dx = r.restX - nx;
        const dy = r.restY - ny;
        r.ox = { x: r.ox.x + dx, v: r.ox.v };
        r.oy = { x: r.oy.x + dy, v: r.oy.v };
        if (r.carried) {
          r.tox += dx;
          r.toy += dy;
        } else {
          r.tox = 0;
          r.toy = 0;
          if (prefersReducedMotion()) r.instant = true;
        }
        r.restX = nx;
        r.restY = ny;
        moved = true;
      }
      paint(it.id);
    }
    if (moved) kick();
    // spotKey is the content of spots; spotsRef holds the same values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotKey]);

  const announce = (action: StickerAction, id: string) => {
    const it = itemsRef.current.find((i) => i.id === id);
    if (it) setStatus(formatStatus(action, it.label));
  };

  const raise = (id: string) => setOrder((o) => (o[o.length - 1] === id ? o : [...o.filter((x) => x !== id), id]));

  /** Half extents of a sticker's tilted box, for keeping it on the board. */
  const extents = (r: Run, tilt: number) => {
    const t = (tilt * Math.PI) / 180;
    const c = Math.abs(Math.cos(t));
    const s = Math.abs(Math.sin(t));
    return { hx: (r.w * c + r.h * s) / 2, hy: (r.w * s + r.h * c) / 2 };
  };
  const inside = (r: Run, tilt: number, x: number, y: number) => {
    const { w, h } = size.current;
    const { hx, hy } = extents(r, tilt);
    return { x: hx * 2 >= w ? w / 2 : clamp(x, hx, w - hx), y: hy * 2 >= h ? h / 2 : clamp(y, hy, h - hy) };
  };

  const commit = (next: Record<string, StickerSpot>) => {
    if (!controlled) setOwn(next);
    cb.current?.(next);
  };

  /** Presses a carried sticker down where it is, kept inside the board. */
  const stick = (id: string, action: StickerAction = "stick") => {
    const r = runs.current.get(id);
    const s = spotsRef.current[id];
    if (!r || !s) return;
    const { w, h } = size.current;
    const at = inside(r, s.tilt, r.restX + r.tox, r.restY + r.toy);
    r.carried = null;
    r.home = null;
    r.liftTo = 0;
    r.tox = at.x - r.restX;
    r.toy = at.y - r.restY;
    if (prefersReducedMotion()) r.instant = true;
    setCarriedId((c) => (c === id ? null : c));
    kick();
    if (w && h && (at.x !== s.x * w || at.y !== s.y * h)) commit({ ...spotsRef.current, [id]: { x: at.x / w, y: at.y / h, tilt: s.tilt } });
    announce(action, id);
  };

  const sendHome = (id: string) => {
    const r = runs.current.get(id);
    if (!r?.home) return;
    r.tox = r.home.x;
    r.toy = r.home.y;
    r.carried = null;
    r.home = null;
    r.liftTo = 0;
    if (prefersReducedMotion()) r.instant = true;
    setCarriedId((c) => (c === id ? null : c));
    kick();
    announce("return", id);
  };

  const local = (id: string, clientX: number, clientY: number): Pt => {
    const e = els.current.get(id)?.root;
    const r = runs.current.get(id);
    const tilt = spotsRef.current[id]?.tilt ?? 0;
    if (!e || !r) return { x: 0, y: 0 };
    // The box centre on screen, then undo the tilt and the lift scale.
    const box = e.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const t = (-tilt * Math.PI) / 180;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const sc = 1 + 0.03 * r.lift.x;
    return { x: (dx * Math.cos(t) - dy * Math.sin(t)) / sc + r.w / 2, y: (dx * Math.sin(t) + dy * Math.cos(t)) / sc + r.h / 2 };
  };

  const startCarry = (id: string, clientX: number, clientY: number) => {
    const r = runFor(id);
    const board = boardRef.current?.getBoundingClientRect();
    if (!board) return;
    r.carried = "pointer";
    r.home = { x: r.tox, y: r.toy };
    r.liftTo = 1;
    if (r.peel) {
      r.peel.tx = r.peel.c.x;
      r.peel.ty = r.peel.c.y;
    }
    const d = drag.current;
    if (d) d.hand = { x: clientX - board.left - (r.restX + r.ox.x), y: clientY - board.top - (r.restY + r.oy.x) };
    setCarriedId(id);
    kick();
  };

  const onPointerDown = (id: string) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.pointerType === "mouse" && e.button !== 0) || drag.current) return;
    const it = itemsRef.current.find((i) => i.id === id);
    if (!it) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    raise(id);
    const r = runFor(id);
    const reduced = prefersReducedMotion();
    const p = local(id, e.clientX, e.clientY);
    const d = { id, pointer: e.pointerId, grab: p, base: p, hand: { x: 0, y: 0 }, samples: [{ x: e.clientX, t: e.timeStamp }], samplesY: [{ x: e.clientY, t: e.timeStamp }], reduced };
    drag.current = d;
    if (r.carried === "key") stick(id);
    // A sticker still settling is caught where it is.
    r.tox = r.ox.x;
    r.toy = r.oy.x;
    if (reduced) {
      startCarry(id, e.clientX, e.clientY);
      r.liftTo = 1;
      r.instant = true;
      return;
    }
    const corner = cornerFor(it.cut ?? "square", r.w, r.h, p);
    r.nextCorner = null;
    // A corner already lifted by hover stays lifted; from there the paper follows the hand's travel.
    if (!r.peel || Math.hypot(r.peel.c.x - corner.c.x, r.peel.c.y - corner.c.y) > 1) r.peel = { c: corner.c, d: corner.d, px: { x: corner.c.x, v: 0 }, py: { x: corner.c.y, v: 0 }, tx: corner.c.x, ty: corner.c.y };
    d.base = { x: r.peel.tx, y: r.peel.ty };
    kick();
  };

  const onPointerMove = (id: string) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = runs.current.get(id);
    const it = itemsRef.current.find((i) => i.id === id);
    if (!r || !it) return;
    const d = drag.current;
    if (!d || d.id !== id || d.pointer !== e.pointerId) {
      // Hover: lift the nearest corner a few px (mouse only, not while anything is carried).
      if (e.pointerType !== "mouse" || d || r.carried || prefersReducedMotion() || !r.w) return;
      const p = local(id, e.clientX, e.clientY);
      const next = cornerFor(it.cut ?? "square", r.w, r.h, p);
      const cur = r.peel;
      if (cur && Math.hypot(cur.c.x - next.c.x, cur.c.y - next.c.y) > 1) {
        // Lay the current corner flat first.
        cur.tx = cur.c.x;
        cur.ty = cur.c.y;
        r.nextCorner = next;
      } else if (!cur) {
        r.peel = { c: next.c, d: next.d, px: { x: next.c.x, v: 0 }, py: { x: next.c.y, v: 0 }, tx: next.c.x - next.d.x * 7, ty: next.c.y - next.d.y * 7 };
      } else {
        cur.tx = cur.c.x - cur.d.x * 7;
        cur.ty = cur.c.y - cur.d.y * 7;
        r.nextCorner = null;
      }
      kick();
      return;
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    d.samplesY.push({ x: e.clientY, t: e.timeStamp });
    if (d.samples.length > 16) {
      d.samples.shift();
      d.samplesY.shift();
    }
    const board = boardRef.current?.getBoundingClientRect();
    if (!board) return;
    if (r.carried === "pointer") {
      const { w, h } = size.current;
      const tilt = spotsRef.current[id]?.tilt ?? 0;
      const { hx, hy } = extents(r, tilt);
      let x = e.clientX - board.left - d.hand.x;
      let y = e.clientY - board.top - d.hand.y;
      // Past the board edge the sticker resists instead of stopping dead.
      if (x < hx) x = hx - rubberBand(hx - x, 28);
      else if (x > w - hx) x = w - hx + rubberBand(x - (w - hx), 28);
      if (y < hy) y = hy - rubberBand(hy - y, 28);
      else if (y > h - hy) y = h - hy + rubberBand(y - (h - hy), 28);
      r.tox = x - r.restX;
      r.toy = y - r.restY;
      if (d.reduced) r.instant = true;
      kick();
      return;
    }
    const p = r.peel;
    if (!p) return;
    const lp = local(id, e.clientX, e.clientY);
    p.tx = d.base.x + (lp.x - d.grab.x);
    p.ty = d.base.y + (lp.y - d.grab.y);
    kick();
    const k = crease(p.c, p.d, { x: p.tx, y: p.ty });
    const far = Math.hypot(lp.x - d.grab.x, lp.y - d.grab.y);
    const speed = Math.hypot(releaseVelocity(d.samples, e.timeStamp), releaseVelocity(d.samplesY, e.timeStamp));
    const depth = k?.depth ?? 0;
    // Off it comes: the crease passes the middle, a quick tug, or a pull long enough to count as a carry.
    if ((k && depth > reach(it.cut ?? "square", r.w, r.h, p.c, k.n) / 2) || (depth > 5 && speed > 1.3) || far > Math.max(48, Math.min(100, Math.max(r.w, r.h)) * 0.9)) {
      startCarry(id, e.clientX, e.clientY);
      announce("lift", id);
    }
  };

  const onPointerUp = (id: string) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== id || d.pointer !== e.pointerId) return;
    drag.current = null;
    const r = runs.current.get(id);
    if (!r) return;
    if (r.carried === "pointer") {
      // Lands at its current screen position, nudged back inside the board if it hangs off an edge.
      r.tox = r.ox.x;
      r.toy = r.oy.x;
      stick(id);
      return;
    }
    if (r.peel) {
      r.peel.tx = r.peel.c.x;
      r.peel.ty = r.peel.c.y;
      kick();
    }
  };

  const onPointerLeave = (id: string) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || drag.current?.id === id) return;
    const r = runs.current.get(id);
    if (!r?.peel || r.carried) return;
    r.nextCorner = null;
    r.peel.tx = r.peel.c.x;
    r.peel.ty = r.peel.c.y;
    kick();
  };

  const onKeyDown = (id: string) => (e: KeyboardEvent<HTMLDivElement>) => {
    const r = runFor(id);
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (e.repeat || drag.current) return;
      if (r.carried) stick(id);
      else {
        raise(id);
        r.carried = "key";
        r.home = { x: r.tox, y: r.toy };
        r.liftTo = 1;
        if (r.peel) {
          r.peel.tx = r.peel.c.x;
          r.peel.ty = r.peel.c.y;
        }
        if (prefersReducedMotion()) r.instant = true;
        setCarriedId(id);
        kick();
        announce("lift", id);
      }
      return;
    }
    if (e.key === "Escape" && r.carried) {
      e.preventDefault();
      e.stopPropagation();
      sendHome(id);
      return;
    }
    const step = e.shiftKey ? KEY_STEP_BIG : KEY_STEP;
    const dir = e.key === "ArrowLeft" ? [-1, 0] : e.key === "ArrowRight" ? [1, 0] : e.key === "ArrowUp" ? [0, -1] : e.key === "ArrowDown" ? [0, 1] : null;
    if (!dir || r.carried !== "key") return;
    e.preventDefault();
    const tilt = spotsRef.current[id]?.tilt ?? 0;
    const at = inside(r, tilt, r.restX + r.tox + dir[0]! * step, r.restY + r.toy + dir[1]! * step);
    r.tox = at.x - r.restX;
    r.toy = at.y - r.restY;
    if (prefersReducedMotion()) r.instant = true;
    kick();
  };

  // Tabbing away from a sticker you carry presses it down where it is.
  const onBlur = (id: string) => () => {
    if (runs.current.get(id)?.carried === "key") stick(id);
  };

  return (
    <div
      ref={boardRef}
      role="group"
      aria-label={label}
      data-slot="sticker-peel"
      className={cn("relative isolate min-h-48 w-full touch-pan-y overflow-hidden rounded-xl", className)}
      style={style}
    >
      {children}
      {items.map((it) => {
        const s = spots[it.id]!;
        const cut = it.cut ?? "square";
        const radius = cut === "square" ? `${SQUARE_RADIUS}px` : "9999px";
        const carried = carriedId === it.id;
        const z = order.indexOf(it.id) + 1;
        return (
          <div
            key={it.id}
            ref={(el) => {
              if (el) els.current.set(it.id, partsOf(el));
              else els.current.delete(it.id);
            }}
            role="button"
            tabIndex={0}
            aria-roledescription="sticker"
            aria-label={it.label}
            aria-pressed={carried}
            aria-describedby={hintId}
            data-su-sticker={it.id}
            data-su-carried={carried || undefined}
            onPointerDown={onPointerDown(it.id)}
            onPointerMove={onPointerMove(it.id)}
            onPointerUp={onPointerUp(it.id)}
            onPointerCancel={onPointerUp(it.id)}
            onPointerLeave={onPointerLeave(it.id)}
            onKeyDown={onKeyDown(it.id)}
            onBlur={onBlur(it.id)}
            className={cn("absolute cursor-grab touch-none outline-none select-none active:cursor-grabbing", focusRing, "focus-visible:outline-offset-4", carried && "cursor-grabbing")}
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, zIndex: carried ? items.length + 2 : z, borderRadius: radius, transform: `translate(-50%, -50%) rotate(${s.tilt}deg)`, WebkitTapHighlightColor: "transparent" }}
          >
            {/* Lift shadow: opacity and a small drop, composited. */}
            <div data-su-part="shadow" aria-hidden className="pointer-events-none absolute inset-0 opacity-0 shadow-[0_10px_22px_-6px_color-mix(in_oklab,var(--color-foreground)_32%,transparent)] dark:shadow-[0_12px_24px_-6px_color-mix(in_oklab,var(--color-background)_90%,transparent)]" style={{ borderRadius: radius }} />
            <div
              data-su-part="body"
              aria-hidden
              className="relative overflow-hidden bg-card p-1 shadow-[0_0_0_0.5px_color-mix(in_oklab,var(--color-foreground)_14%,transparent),0_1px_2px_color-mix(in_oklab,var(--color-foreground)_14%,transparent)] dark:bg-[color-mix(in_oklab,var(--color-foreground)_92%,var(--color-background))]"
              style={{ borderRadius: radius }}
            >
              <div className="overflow-hidden" style={{ borderRadius: cut === "square" ? `${SQUARE_RADIUS - 4}px` : "9999px" }}>
                {it.face}
              </div>
            </div>
            {/* The folded-back paper: backing side up, reflected across the crease. */}
            <div aria-hidden className="pointer-events-none absolute inset-0 [filter:drop-shadow(0_1.5px_1.5px_color-mix(in_oklab,var(--color-foreground)_22%,transparent))] dark:[filter:drop-shadow(0_1.5px_2px_color-mix(in_oklab,var(--color-background)_80%,transparent))]">
              <div data-su-part="flap" className="absolute inset-0 origin-top-left overflow-hidden bg-muted [visibility:hidden] dark:bg-[color-mix(in_oklab,var(--color-foreground)_78%,var(--color-background))]" style={{ borderRadius: radius }}>
                <div data-su-part="shade" className="absolute top-0 left-0 origin-top-left bg-[linear-gradient(to_right,color-mix(in_oklab,var(--color-foreground)_16%,transparent),transparent_14px,color-mix(in_oklab,var(--color-background)_50%,transparent)_26px,transparent_44px)]" />
              </div>
            </div>
          </div>
        );
      })}
      <span id={hintId} className="sr-only">
        {instructions}
      </span>
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}

export default StickerPeel;

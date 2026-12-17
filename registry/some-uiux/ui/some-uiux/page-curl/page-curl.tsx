"use client";
/** @registry name="page-curl" type="ui" title="Page Curl" description="A short flip book of fixed-size pages. Pull a page by its corner and it folds along a crease that follows the hand, its back lit at the curl and a shadow falling on the page beneath; let go past the middle or flick it and it turns, otherwise it lies back. Tap a page, press an arrow key or use the buttons below and it swings over through a raised arc." */

/*
 * Page Curl. Geometry lives in "turn space": the spine at x = 0 and the turning sheet over [0, w] × [0, h]. A forward
 * turn is the right page as it is; a backward turn is the left page seen through a mirror (the turn layer carries
 * scaleX(-1)), so one set of maths serves both directions.
 *
 * The grabbed corner C goes where the hand pulls it, P. The crease is the perpendicular bisector of C and P. The front
 * of the sheet is clipped to the spine side of the crease; its back is a page-sized box reflected across the crease
 * (a matrix with determinant -1) and clipped to the lifted part, with its content pre-mirrored so it reads the right
 * way round. P may not stray further from the spine than one page width (measured at its own edge) or one page
 * diagonal (measured from the far end of the spine), so the paper never stretches. One rAF loop writes clip paths and matrices; React renders
 * only when a turn starts or ends.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, MoveUpLeft } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion, releaseVelocity, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";

export interface PageCurlLabels {
  previous?: string;
  next?: string;
  cover?: string;
  back?: string;
  /** Screen-reader description of the book: how to turn pages from the keyboard. */
  instructions?: string;
  /** The polite status after a turn, from one-based page numbers (first equals last for a cover). */
  status?: (first: number, last: number, total: number) => string;
}

export interface PageCurlProps {
  /** Pages, first to last. Page one is the cover, shown by itself in the right-hand slot. */
  pages: ReactNode[];
  /** Controlled view: 0 is the cover, view v shows pages 2v and 2v + 1 (one-based). */
  view?: number;
  /** Initial view when uncontrolled. Default 0. */
  defaultView?: number;
  /** Called with the new view once a page has finished turning. */
  onViewChange?: (view: number) => void;
  /** Page width divided by page height. Default 0.7. */
  ratio?: number;
  /** Accessible name of the book. Default "Flip book". */
  label?: string;
  /** Plays a one-time corner lift on the cover as the book scrolls into view. Default true. */
  intro?: boolean;
  /** Line under the outer corner until the first turn; null hides it. */
  hint?: ReactNode | null;
  /** Previous and next buttons with the page count under the book. Default true. */
  nav?: boolean;
  labels?: PageCurlLabels;
  /** The root's width is shared by the two pages of a spread. */
  className?: string;
  style?: CSSProperties;
}

type Pt = { x: number; y: number };
type Dir = 1 | -1;
type Mode = "drag" | "spring" | "arc" | "peek";

interface Motion {
  mode: Mode;
  dir: Dir;
  w: number;
  h: number;
  cy: number;
  px: SpringState;
  py: SpringState;
  tx: number;
  ty: number;
  /** Arc turns: start time, length, and the far end. */
  t0: number;
  ms: number;
  complete: boolean;
  /** Whether the finished turn is announced: only turns the user made. */
  announce: boolean;
}

const FOLD: SpringConfig = { stiffness: 260, damping: 30, rest: 0.4 };
const PEEK: SpringConfig = { stiffness: 520, damping: 46, rest: 0.3 };
const ARC_MS = 720;
const PEEK_LIFT = 26;
const CORNER_ZONE = 56;

const DEFAULT_STATUS = (first: number, last: number, total: number) => (first === last ? `Showing page ${first} (${total} in all)` : `Showing pages ${first} and ${last} (${total} in all)`);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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

/** Keeps the pulled corner where paper bound at the spine can reach. */
function reachable(p: Pt, w: number, h: number, cy: number): Pt {
  let { x, y } = p;
  const near = Math.hypot(x, y - cy);
  if (near > w) {
    x = (x / near) * w;
    y = cy + ((y - cy) / near) * w;
  }
  const oy = h - cy;
  const diag = Math.hypot(w, h);
  const far = Math.hypot(x, y - oy);
  if (far > diag) {
    x = (x / far) * diag;
    y = oy + ((y - oy) / far) * diag;
  }
  return { x, y };
}

export function PageCurl({ pages, view: viewProp, defaultView = 0, onViewChange, ratio = 0.7, label = "Flip book", intro = true, hint = "Pull a corner to turn", nav = true, labels, className, style }: PageCurlProps) {
  const total = pages.length;
  const last = Math.floor(total / 2);
  const controlled = viewProp !== undefined;
  const [shown, setShown] = useState(() => clamp(Math.round(controlled ? viewProp : defaultView), 0, last));
  const [seen, setSeen] = useState(viewProp);
  const [ownTarget, setOwnTarget] = useState<number | null>(null);
  const [request, setRequest] = useState<{ dir: Dir; n: number } | null>(null);
  const [turn, setTurn] = useState<{ dir: Dir; peek: boolean } | null>(null);
  const [committed, setCommitted] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState("");
  const statusFn = labels?.status ?? DEFAULT_STATUS;
  /** The status for a view: its one-based pages (a cover alone reads as one page). */
  const statusFor = (v: number) => {
    const l = v > 0 ? 2 * v : null;
    const r = 2 * v + 1 <= total ? 2 * v + 1 : null;
    return statusFn(l ?? r ?? 1, r ?? l ?? 1, total);
  };
  const hintId = useId();

  const view = clamp(shown, 0, last);
  // A host that moves the view: one step plays the turn, anything else swaps at once.
  if (controlled && viewProp !== seen) {
    setSeen(viewProp);
    const target = clamp(Math.round(viewProp), 0, last);
    if (ownTarget !== null && target === ownTarget) {
      setOwnTarget(null);
      setShown(target);
    } else if (Math.abs(target - view) === 1 && !turn) setRequest((r) => ({ dir: (target - view) as Dir, n: (r?.n ?? 0) + 1 }));
    else if (target !== view) setShown(target);
  }

  const bookRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const flapShadeRef = useRef<HTMLDivElement>(null);
  const underShadeRef = useRef<HTMLDivElement>(null);
  const underClipRef = useRef<HTMLDivElement>(null);
  const motion = useRef<Motion | null>(null);
  const raf = useRef(0);
  const lastT = useRef(0);
  const drag = useRef<{ id: number; grab: Pt; base: Pt; x0: number; y0: number; samples: { x: number; t: number }[]; moved: boolean; reduced: boolean; dir: Dir | null } | null>(null);
  const introDone = useRef(false);
  const viewRef = useRef(view);
  const propRef = useRef(viewProp);
  const cb = useRef(onViewChange);
  useLayoutEffect(() => {
    viewRef.current = view;
    propRef.current = viewProp;
    cb.current = onViewChange;
  });

  /** Shows a view once its turn is done. A controlled book waits for the host, unless the host asked for it. */
  const land = (next: number) => {
    if (!controlled || propRef.current === next) setShown(next);
    else setOwnTarget(next);
    viewRef.current = next;
  };

  const leftIndex = view > 0 ? 2 * view - 1 : null;
  const rightIndex = 2 * view < total ? 2 * view : null;
  const canTurn = (dir: Dir) => (dir === 1 ? view < last : view > 0);

  /** Writes the crease for the current corner position. */
  const paint = () => {
    const m = motion.current;
    const front = frontRef.current;
    const flap = flapRef.current;
    if (!m || !front || !flap) return;
    const { w, h, cy } = m;
    const p = reachable({ x: m.px.x, y: m.py.x }, w, h, cy);
    const vx = w - p.x;
    const vy = cy - p.y;
    const len = Math.hypot(vx, vy);
    if (len < 0.5) {
      front.style.clipPath = "";
      flap.style.visibility = "hidden";
      if (underShadeRef.current) underShadeRef.current.style.visibility = "hidden";
      return;
    }
    const n = { x: vx / len, y: vy / len };
    const mid = { x: (w + p.x) / 2, y: (cy + p.y) / 2 };
    front.style.clipPath = polygon(cutRect(w, h, mid, n, -1));
    const lifted = polygon(cutRect(w, h, mid, n, 1));
    const a = 1 - 2 * n.x * n.x;
    const b = -2 * n.x * n.y;
    const d = 1 - 2 * n.y * n.y;
    const dot = mid.x * n.x + mid.y * n.y;
    flap.style.visibility = "visible";
    flap.style.transform = `matrix(${a}, ${b}, ${b}, ${d}, ${2 * dot * n.x}, ${2 * dot * n.y})`;
    flap.style.clipPath = lifted;
    const span = Math.hypot(w, h) * 2;
    const strip = `translate(${mid.x}px, ${mid.y}px) rotate(${Math.atan2(n.y, n.x)}rad) translateY(-50%)`;
    // The curl darkens as the sheet stands up and fades as it lies down on the other side.
    const lift = clamp(1 - Math.abs(p.x) / w, 0.25, 1);
    for (const el of [flapShadeRef.current, underShadeRef.current]) {
      if (!el) continue;
      el.style.visibility = "visible";
      el.style.width = `${span}px`;
      el.style.height = `${span}px`;
      el.style.transform = strip;
      el.style.opacity = String(lift);
    }
    if (underClipRef.current) underClipRef.current.style.clipPath = lifted;
  };

  const finish = () => {
    const m = motion.current;
    motion.current = null;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    lastT.current = 0;
    if (!m) return;
    setCommitted(null);
    setTurn(null);
    if (!m.complete || m.mode === "peek") return;
    const next = viewRef.current + m.dir;
    land(next);
    if (m.announce) setStatus(statusFor(next));
    cb.current?.(next);
  };

  const tick = (now: number) => {
    const m = motion.current;
    if (!m) return;
    const dt = Math.min(64, now - (lastT.current || now));
    lastT.current = now;
    let done = false;
    if (m.mode === "arc") {
      const t = clamp((now - m.t0) / m.ms, 0, 1);
      const e = easeInOut(t);
      const up = m.cy === 0 ? 1 : -1;
      m.px = { x: m.w - 2 * m.w * e, v: 0 };
      m.py = { x: m.cy + up * Math.sin(Math.PI * e) * m.h * 0.22, v: 0 };
      done = t >= 1;
    } else if (m.mode === "spring" || m.mode === "peek") {
      const cfg = m.mode === "peek" ? PEEK : FOLD;
      m.px = stepSpring(m.px, m.tx, dt, cfg);
      m.py = stepSpring(m.py, m.ty, dt, cfg);
      const rest = cfg.rest ?? 0.1;
      const settled = Math.abs(m.px.x - m.tx) < rest && Math.abs(m.py.x - m.ty) < rest && Math.abs(m.px.v) < rest * 20 && Math.abs(m.py.v) < rest * 20;
      // A peek holds its lift; it ends once it has laid back down.
      done = settled && (m.mode === "spring" || (m.tx === m.w && m.ty === m.cy));
      if (settled && m.mode === "peek" && !done) {
        paint();
        raf.current = 0;
        lastT.current = 0;
        return;
      }
    }
    paint();
    if (done) finish();
    else raf.current = requestAnimationFrame(tick);
  };
  const kick = () => {
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /** Mounts the turn layers for a direction, with the corner flat at the given edge. */
  const begin = (dir: Dir, cy: "top" | "bottom", mode: Mode) => {
    const book = bookRef.current?.getBoundingClientRect();
    if (!book) return null;
    const w = book.width / 2;
    const h = book.height;
    const y = cy === "top" ? 0 : h;
    motion.current = { mode, dir, w, h, cy: y, px: { x: w, v: 0 }, py: { x: y, v: 0 }, tx: w, ty: y, t0: 0, ms: ARC_MS, complete: false, announce: true };
    setTurn({ dir, peek: mode === "peek" });
    return motion.current;
  };

  useLayoutEffect(() => {
    if (turn) {
      paint();
      kick();
    }
    // paint and kick read refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  /** Turns one page along a lifted arc (taps, keys, buttons, the host). */
  const turnBy = (dir: Dir, user = true) => {
    if (user) setTouched(true);
    const cur = motion.current;
    if (cur && cur.mode !== "peek") {
      // A turn already running lands at once, so rapid presses each count.
      if (cur.mode === "drag") return;
      finish();
    }
    const from = viewRef.current;
    if (dir === 1 ? from >= last : from <= 0) return;
    if (prefersReducedMotion()) {
      const next = from + dir;
      land(next);
      if (user) setStatus(statusFor(next));
      cb.current?.(next);
      return;
    }
    // A corner already lifted toward this side turns from where it is.
    if (cur?.mode === "peek" && cur.dir === dir) setTurn({ dir, peek: false });
    else if (!begin(dir, "bottom", "arc")) return;
    const m = motion.current;
    if (!m) return;
    m.mode = "arc";
    m.t0 = performance.now();
    m.complete = true;
    m.announce = user;
    setCommitted(from + dir);
    kick();
  };

  useEffect(() => {
    if (!request) return;
    // Next frame: the turn reads the book's box and mounts its layers outside this commit.
    const id = requestAnimationFrame(() => turnBy(request.dir, false));
    return () => cancelAnimationFrame(id);
    // turnBy is recreated every render; this reacts to a host request only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  // The intro: the cover corner lifts once when the book is first mostly in view.
  useEffect(() => {
    const el = bookRef.current;
    if (!intro || !el || typeof IntersectionObserver === "undefined" || introDone.current || last === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting || introDone.current) return;
        introDone.current = true;
        io.disconnect();
        if (prefersReducedMotion() || viewRef.current !== 0 || motion.current) return;
        const m = begin(1, "bottom", "peek");
        if (!m) return;
        m.tx = m.w * 0.72;
        m.ty = m.h * 0.84;
        timer = setTimeout(() => {
          const cur = motion.current;
          if (cur === m && cur.mode === "peek") {
            cur.tx = cur.w;
            cur.ty = cur.cy;
            kick();
          }
        }, 900);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
    // Runs once per mount; begin and kick read refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro, last]);

  /** The pointer in turn space for a direction. */
  const toTurn = (dir: Dir, clientX: number, clientY: number): Pt => {
    const book = bookRef.current?.getBoundingClientRect();
    if (!book) return { x: 0, y: 0 };
    const spine = book.left + book.width / 2;
    return { x: dir === 1 ? clientX - spine : spine - clientX, y: clientY - book.top };
  };

  const onPointerDown = (side: "left" | "right") => (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.pointerType === "mouse" && e.button !== 0) || drag.current) return;
    const dir: Dir = side === "right" ? 1 : -1;
    const cur = motion.current;
    if (cur && cur.mode !== "peek") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setTouched(true);
    const reduced = prefersReducedMotion();
    const p = toTurn(dir, e.clientX, e.clientY);
    drag.current = { id: e.pointerId, grab: p, base: p, x0: e.clientX, y0: e.clientY, samples: [{ x: e.clientX, t: e.timeStamp }], moved: false, reduced, dir: canTurn(dir) ? dir : null };
  };

  const onPointerMove = (side: "left" | "right") => (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const dir: Dir = side === "right" ? 1 : -1;
    if (!d || d.id !== e.pointerId) {
      // Mouse near an outer corner of a page that can turn: lift it a little.
      if (e.pointerType !== "mouse" || d || prefersReducedMotion() || !canTurn(dir)) return;
      const cur = motion.current;
      if (cur && (cur.mode !== "peek" || cur.dir !== dir)) return;
      const book = bookRef.current?.getBoundingClientRect();
      if (!book) return;
      const p = toTurn(dir, e.clientX, e.clientY);
      const w = book.width / 2;
      const h = book.height;
      const near = w - p.x < CORNER_ZONE && (p.y < CORNER_ZONE || h - p.y < CORNER_ZONE);
      if (near) {
        const edge = p.y < h / 2 ? "top" : "bottom";
        let m = cur;
        if (!m || m.cy !== (edge === "top" ? 0 : h)) m = begin(dir, edge, "peek");
        if (!m) return;
        m.tx = m.w - PEEK_LIFT;
        m.ty = m.cy === 0 ? PEEK_LIFT * 0.8 : m.h - PEEK_LIFT * 0.8;
        kick();
      } else if (cur) {
        cur.tx = cur.w;
        cur.ty = cur.cy;
        kick();
      }
      return;
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 16) d.samples.shift();
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
    if (!d.moved) {
      d.moved = true;
      if (!d.dir || d.reduced) return;
      const book = bookRef.current?.getBoundingClientRect();
      if (!book) return;
      // Grabbed anywhere on the page: the nearer outer corner is the one that travels.
      const edge = d.grab.y < book.height / 2 ? "top" : "bottom";
      let m = motion.current;
      if (!m || m.mode !== "peek" || m.dir !== d.dir || m.cy !== (edge === "top" ? 0 : book.height)) m = begin(d.dir, edge, "drag");
      if (!m) return;
      m.mode = "drag";
      d.base = { x: m.px.x, y: m.py.x };
      setTurn({ dir: d.dir, peek: false });
    }
    const m = motion.current;
    if (!m || m.mode !== "drag" || !d.dir) return;
    const p = toTurn(d.dir, e.clientX, e.clientY);
    const q = reachable({ x: d.base.x + (p.x - d.grab.x), y: d.base.y + (p.y - d.grab.y) }, m.w, m.h, m.cy);
    m.px = { x: q.x, v: 0 };
    m.py = { x: q.y, v: 0 };
    m.tx = q.x;
    m.ty = q.y;
    paint();
  };

  const onPointerUp = (side: "left" | "right") => (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const dir: Dir = side === "right" ? 1 : -1;
    const cancelled = e.type === "pointercancel";
    if (!d.moved) {
      // A tap turns toward the side that was tapped.
      if (!cancelled && canTurn(dir)) turnBy(dir);
      return;
    }
    if (!d.dir) return;
    const vx = releaseVelocity(d.samples, e.timeStamp) * (d.dir === 1 ? 1 : -1);
    if (d.reduced) {
      const dx = (e.clientX - d.x0) * (d.dir === 1 ? 1 : -1);
      if (!cancelled && (dx < -40 || vx < -0.4)) turnBy(d.dir);
      return;
    }
    const m = motion.current;
    if (!m || m.mode !== "drag") return;
    const progress = (m.w - m.px.x) / (2 * m.w);
    // Past the middle or flicked toward the spine: turn. A flick back, or not far enough: lie back down.
    const complete = !cancelled && (vx < -0.35 || (progress > 0.5 && vx < 0.35));
    m.mode = "spring";
    m.complete = complete;
    m.tx = complete ? -m.w : m.w;
    m.ty = m.cy;
    // The release speed carries into the spring (px/ms to px/s).
    m.px = { x: m.px.x, v: vx * 1000 };
    if (complete) setCommitted(viewRef.current + m.dir);
    kick();
  };

  const onPointerLeave = (e: ReactPointerEvent<HTMLDivElement>) => {
    const cur = motion.current;
    if (e.pointerType !== "mouse" || drag.current || !cur || cur.mode !== "peek") return;
    cur.tx = cur.w;
    cur.ty = cur.cy;
    kick();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === "ArrowRight" || k === "PageDown") turnBy(1);
    else if (k === "ArrowLeft" || k === "PageUp") turnBy(-1);
    else if (k === "Home" || k === "End") {
      const next = k === "Home" ? 0 : last;
      if (motion.current) {
        motion.current.complete = false;
        finish();
      }
      setTouched(true);
      if (next !== viewRef.current) {
        land(next);
        setStatus(statusFor(next));
        cb.current?.(next);
      }
    } else return;
    e.preventDefault();
  };

  // What the base layer shows: during a turn, the page under the turning sheet takes its slot.
  const dir = turn?.dir ?? null;
  const baseLeft = dir === -1 ? (view - 1 > 0 ? 2 * view - 3 : null) : leftIndex;
  const baseRight = dir === 1 ? (2 * view + 2 < total ? 2 * view + 2 : null) : rightIndex;
  const frontIndex = dir === 1 ? rightIndex : dir === -1 ? leftIndex : null;
  const backIndex = dir === 1 ? 2 * view + 1 : dir === -1 ? 2 * view - 2 : null;
  const busy = !!turn && !turn.peek;

  // A closed book (cover or back cover alone) sits centred.
  const shiftView = committed ?? view;
  const shift = shiftView === 0 ? -25 : 2 * shiftView >= total ? 25 : 0;

  const pageBox = (side: "left" | "right") =>
    cn(
      "absolute inset-0 overflow-hidden bg-card text-card-foreground",
      side === "left" ? "rounded-l-[6px] rounded-r-[2px]" : "rounded-r-[6px] rounded-l-[2px]",
    );
  // The gutter: a soft shade at the spine on both resting pages.
  const gutter = (side: "left" | "right") => (
    <span aria-hidden className={cn("pointer-events-none absolute inset-y-0 w-[14%]", side === "left" ? "right-0 bg-linear-to-l" : "left-0 bg-linear-to-r", "from-foreground/[0.07] to-transparent dark:from-background/20")} />
  );

  const firstShown = leftIndex !== null ? leftIndex + 1 : (rightIndex ?? 0) + 1;
  const lastShown = rightIndex !== null ? rightIndex + 1 : firstShown;
  const count = view === 0 ? (labels?.cover ?? "Front cover") : rightIndex === null ? (labels?.back ?? "Back cover") : `${firstShown}–${lastShown}`;
  const showHint = hint !== null && !touched && view === 0 && last > 0;

  return (
    <div ref={rootRef} data-slot="page-curl" className={cn("flex w-full min-w-0 flex-col items-center gap-3", className)} style={style}>
      <div
        role="group"
        aria-roledescription="flip book"
        aria-label={label}
        aria-describedby={hintId}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className={cn("w-full rounded-md outline-none", focusRing, "focus-visible:outline-offset-4")}
      >
        <div
          ref={bookRef}
          className="relative w-full transition-transform duration-500 ease-[cubic-bezier(.3,.7,.2,1)] motion-reduce:transition-none"
          style={{ aspectRatio: 2 * ratio, transform: `translateX(${shift}%)` }}
        >
          {(["left", "right"] as const).map((side) => {
            const index = side === "left" ? baseLeft : baseRight;
            const active = side === "left" ? leftIndex !== null : rightIndex !== null;
            return (
              <div
                key={side}
                data-su-page-side={side}
                onPointerDown={onPointerDown(side)}
                onPointerMove={onPointerMove(side)}
                onPointerUp={onPointerUp(side)}
                onPointerCancel={onPointerUp(side)}
                onPointerLeave={onPointerLeave}
                className={cn("absolute top-0 h-full w-1/2 touch-pan-y select-none", side === "left" ? "left-0" : "left-1/2", active && canTurn(side === "right" ? 1 : -1) && "cursor-pointer")}
              >
                {index !== null ? (
                  <div
                    key={`${side}-${index}`}
                    aria-hidden={busy || undefined}
                    inert={busy}
                    className={cn(pageBox(side), "shadow-[0_1px_2px_color-mix(in_oklab,var(--color-foreground)_10%,transparent),0_8px_24px_-10px_color-mix(in_oklab,var(--color-foreground)_28%,transparent)] ring-1 ring-border/70 motion-safe:[animation:none] motion-reduce:[animation:su-page-curl-swap_160ms_ease-out_both]")}
                  >
                    {pages[index]}
                    {gutter(side)}
                  </div>
                ) : null}
              </div>
            );
          })}
          {turn && frontIndex !== null && backIndex !== null ? (
            <div aria-hidden inert className={cn("pointer-events-none absolute top-0 z-10 h-full w-1/2", turn.dir === 1 ? "left-1/2" : "left-0 -scale-x-100")}>
              {/* The shadow on the page beneath: clipped (untransformed) to the lifted part, the strip inside it rotated. */}
              <div ref={underClipRef} className="absolute inset-0 overflow-hidden">
                <div ref={underShadeRef} className="absolute top-0 left-0 origin-top-left [visibility:hidden] bg-[linear-gradient(to_right,color-mix(in_oklab,var(--color-foreground)_22%,transparent),transparent_38%)] dark:bg-[linear-gradient(to_right,color-mix(in_oklab,var(--color-background)_80%,transparent),transparent_38%)]" />
              </div>
              <div ref={frontRef} className={cn(pageBox("right"), "ring-1 ring-border/70")}>
                <div className={cn("absolute inset-0", turn.dir === -1 && "-scale-x-100")}>{pages[frontIndex]}</div>
                {gutter("right")}
              </div>
              <div className="absolute inset-0 [filter:drop-shadow(0_2px_6px_color-mix(in_oklab,var(--color-foreground)_22%,transparent))] dark:[filter:drop-shadow(0_2px_8px_color-mix(in_oklab,var(--color-background)_85%,transparent))]">
                <div ref={flapRef} className={cn(pageBox("right"), "origin-top-left [visibility:hidden]")}>
                  <div className={cn("absolute inset-0", turn.dir === 1 && "-scale-x-100")}>{pages[backIndex]}</div>
                  <div ref={flapShadeRef} className="absolute top-0 left-0 origin-top-left bg-[linear-gradient(to_right,color-mix(in_oklab,var(--color-foreground)_18%,transparent),color-mix(in_oklab,var(--color-background)_55%,transparent)_9%,transparent_22%,color-mix(in_oklab,var(--color-foreground)_6%,transparent)_60%)]" />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <span id={hintId} className="sr-only">
        {labels?.instructions ?? "Arrow keys turn the pages; Home and End go to the covers."}
      </span>
      {showHint ? (
        <p aria-hidden className="flex w-full justify-end text-xs text-muted-foreground [animation:su-page-curl-swap_240ms_ease-out_both]" style={{ paddingRight: shift < 0 ? "25%" : undefined }}>
          <span className="inline-flex items-center gap-1">
            {hint}
            <MoveUpLeft className="size-3.5" />
          </span>
        </p>
      ) : null}
      {nav ? (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            icon={<ChevronLeft />}
            aria-label={labels?.previous ?? "Previous page"}
            aria-disabled={view === 0 || undefined}
            className="aria-disabled:cursor-default aria-disabled:opacity-40"
            onClick={() => view > 0 && turnBy(-1)}
          />
          <span aria-hidden data-su-count className="min-w-20 text-center text-sm tabular-nums">
            {count}
            <span className="text-muted-foreground"> / {total}</span>
          </span>
          <Button
            variant="ghost"
            size="sm"
            icon={<ChevronRight />}
            aria-label={labels?.next ?? "Next page"}
            aria-disabled={view >= last || undefined}
            className="aria-disabled:cursor-default aria-disabled:opacity-40"
            onClick={() => view < last && turnBy(1)}
          />
        </div>
      ) : null}
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}

export default PageCurl;

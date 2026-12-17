"use client";
/** @registry name="snap-sketch" type="ui" title="Snap Sketch" description="A small drawing board for reviews and walkthroughs. Strokes swell with pen pressure (or slowness with a mouse or finger) and taper at each end; a laser tool paints a streak that vanishes on its own; a wobbly oval, box, triangle or straight stroke eases into a neat version when you lift, and Keep mine restores yours. Works from the keyboard as well." */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Check, Eraser, PenLine, Shapes, Undo2, Zap } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { stepSpring, isSettled, type SpringConfig } from "@/lib/some-uiux/motion-utils";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { inkOutline, polyPath, recognize, resample, wobble, type InkPt, type Pt, type SketchShape } from "./snap-sketch-shapes";

export type { SketchShape } from "./snap-sketch-shapes";

export interface SketchColor {
  id: string;
  label: string;
  /** Any CSS colour, including var(--token). */
  value: string;
}

export interface SketchItem {
  id: string;
  shape: SketchShape;
  /** Id of the colour it was drawn in. */
  color: string;
  /** Stroke width in board units at half pressure. */
  width: number;
  /** Centreline in board units: x runs 0..1000 at any size, y down. Closed shapes do not repeat the first point. */
  points: Pt[];
}

export type SketchTool = "pen" | "laser";

export interface SnapSketchProps {
  /** Card heading, also used to name the board. Default "Sketch". */
  title?: string;
  /** Grey line under the heading; "" for none. */
  hint?: string;
  /** Rail swatches; the first starts selected. Default Graphite, Indigo, Coral. */
  colors?: SketchColor[];
  /** Active tool at first (rail, P or L switch it). Default "pen". */
  defaultTool?: SketchTool;
  /** Whether finished shapes get tidied (rail or S flips it). Default true. */
  defaultSnap?: boolean;
  /** Line width in CSS px at medium pressure, measured on a 700px board; marks scale with the board. Default 3.5. */
  strokeWidth?: number;
  /** Lag between pointer and nib: 0 exact, 1 far behind. Default 0.4. */
  smoothing?: number;
  /** Milliseconds until a laser streak is gone. Default 900. */
  trailMs?: number;
  /** A short self-drawn sample on first appearance; touching the board or a key there ends it. Default true. */
  intro?: boolean;
  /** No animation: tidying is instant, the laser is a lone dot, drawing still works. */
  paused?: boolean;
  /** Runs whenever the marks change: new mark, tidy, Keep mine, undo or clear. */
  onChange?: (items: SketchItem[]) => void;
  className?: string;
  style?: CSSProperties;
}

const DEFAULT_COLORS: SketchColor[] = [
  { id: "graphite", label: "Graphite", value: "var(--foreground)" },
  { id: "indigo", label: "Indigo", value: "var(--chart-1)" },
  { id: "coral", label: "Coral", value: "var(--chart-5)" },
];

/** The tidy: a light underdamped spring, so the stroke lands with a small settle. */
const TIDY: SpringConfig = { stiffness: 300, damping: 19, rest: 0.002 };
const BOARD_W = 1000;
const SAMPLES = 72;
const SHAPE_WORD: Record<SketchShape, string> = { freehand: "freehand line", line: "line", circle: "circle", ellipse: "ellipse", rectangle: "rectangle", square: "square", triangle: "triangle", quad: "four-sided shape" };
const PLURAL: Record<SketchShape, string> = { freehand: "freehand lines", line: "lines", circle: "circles", ellipse: "ellipses", rectangle: "rectangles", square: "squares", triangle: "triangles", quad: "four-sided shapes" };

interface Mark {
  id: string;
  shape: SketchShape;
  color: string;
  width: number;
  /** The stroke as drawn, with pressure. */
  ink: InkPt[];
  /** Resampled stroke and the clean outline, same length, for the tidy and for Keep mine. */
  raw?: Pt[];
  clean?: Pt[];
  closed: boolean;
  /** Showing the stroke as drawn even though it was recognised. */
  kept?: boolean;
  /** A tidy (or its reverse) is running: the loop writes this mark's path. */
  morph?: boolean;
}

interface Morph {
  id: string;
  s: { x: number; v: number };
  to: 0 | 1;
}

let seq = 0;
const nextId = () => `m${++seq}`;

/** What a mark exports: the clean outline when tidied, else the drawn centreline. */
const toItem = (m: Mark): SketchItem => ({
  id: m.id,
  // While a tidy runs it already counts as the shape it is becoming.
  shape: m.kept && !m.morph ? "freehand" : m.shape,
  color: m.color,
  width: m.width,
  points: (m.clean && !m.kept ? m.clean : m.ink).map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 })),
});

const lerpPts = (a: Pt[], b: Pt[], t: number) => a.map((p, i) => ({ x: p.x + (b[i]!.x - p.x) * t, y: p.y + (b[i]!.y - p.y) * t }));

/** The sample sketch, laid out for the board's shape: side by side when wide, stacked when tall. */
function introScript(h: number): { shape: "tri" | "oval" | "line" | "laser"; color: number; pts: Pt[] }[] {
  const tall = h > 820;
  const A = tall ? { x: 500, y: h * 0.27 } : { x: 285, y: h * 0.5 };
  const B = tall ? { x: 500, y: h * 0.72 } : { x: 715, y: h * 0.5 };
  const tri: Pt[] = [
    { x: A.x - 6, y: A.y - 118 },
    { x: A.x + 128, y: A.y + 92 },
    { x: A.x - 132, y: A.y + 96 },
    { x: A.x - 2, y: A.y - 112 },
  ];
  const rx = tall ? 170 : 150;
  const ry = tall ? 112 : 104;
  const oval = Array.from({ length: 48 }, (_, i) => {
    const t = -Math.PI / 2 + (i / 47) * Math.PI * 1.94;
    const k = 1 + 0.05 * Math.sin(i / 6);
    return { x: B.x + Math.cos(t) * rx * k, y: B.y + Math.sin(t) * ry * k };
  });
  const link: Pt[] = tall
    ? [
        { x: 498, y: A.y + 116 },
        { x: 503, y: B.y - ry - 18 },
      ]
    : [
        { x: A.x + 112, y: A.y + 4 },
        { x: B.x - rx - 20, y: B.y - 3 },
      ];
  const laser = Array.from({ length: 40 }, (_, i) => {
    const t = Math.PI * 0.9 + (i / 39) * Math.PI * 1.7;
    return { x: B.x + Math.cos(t) * (rx + 46), y: B.y + Math.sin(t) * (ry + 40) };
  });
  return [
    { shape: "tri", color: 0, pts: wobble(resample(tri, 54), 3.2, 7) },
    { shape: "oval", color: 1, pts: wobble(oval, 2.6, 19) },
    { shape: "line", color: 0, pts: wobble(resample(link, 20), 2.2, 4) },
    { shape: "laser", color: 0, pts: laser },
  ];
}

/**
 * One frame loop does everything that moves: the pen tip easing toward the pointer in substeps (its outline is written
 * straight to a path), the laser trail, the tidy morphs and the intro. React renders only when a mark lands, tidies,
 * is kept, undone or cleared, or a tool changes. The loop sleeps when nothing moves; offscreen and in hidden tabs it
 * lands everything at once and stops. The drawing is hidden from assistive technology: a written summary of the marks
 * and the key help describe the board, and a polite live region reads what people do (never the intro).
 */
export function SnapSketch({
  title = "Sketch",
  hint = "Draw a rough shape and lift the pen: it tidies itself.",
  colors = DEFAULT_COLORS,
  defaultTool = "pen",
  defaultSnap = true,
  strokeWidth = 3.5,
  smoothing = 0.4,
  trailMs = 900,
  intro = true,
  paused = false,
  onChange,
  className,
  style,
}: SnapSketchProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const livePath = useRef<SVGPathElement>(null);
  const laserPath = useRef<SVGPathElement>(null);
  const laserDot = useRef<SVGCircleElement>(null);
  const cursorEl = useRef<SVGGElement>(null);
  const morphEls = useRef(new Map<string, SVGPathElement>());
  const toolBtns = useRef<(HTMLButtonElement | null)[]>([]);
  const toastRef = useRef<HTMLDivElement>(null);

  const reduced = useReducedMotion();
  const inView = useInView(board, "0px");
  const visible = usePageVisible();
  const still = reduced || paused;
  const palette = colors.length ? colors : DEFAULT_COLORS;

  const [tool, setTool] = useState<SketchTool>(defaultTool);
  const [snap, setSnap] = useState(defaultSnap);
  const [colorId, setColorId] = useState(palette[0]!.id);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [toast, setToast] = useState<{ id: string; shape: SketchShape } | null>(null);
  const [message, setMessage] = useState("");
  const [height, setHeight] = useState(667);
  const [keyMode, setKeyMode] = useState(false);
  const [rove, setRove] = useState(0);
  const color = palette.find((c) => c.id === colorId) ?? palette[0]!;

  // Everything the loop and the handlers read without re-subscribing.
  const st = useRef({
    marks: [] as Mark[],
    tool,
    snap,
    color: color.id,
    still,
    live: inView && visible,
    smoothing,
    trailMs,
    width: strokeWidth,
    h: 667,
    scale: 1,
    stroke: null as null | { pts: InkPt[]; tip: Pt; ptr: Pt; pressure: number | null; pid: number | null; user: boolean },
    laser: [] as { x: number; y: number; t: number }[],
    laserOn: false,
    laserHead: null as Pt | null,
    /** The laser dot is drawn at full strength; a frame after the laser goes off hides it. */
    laserShown: false,
    morphs: [] as Morph[],
    cursor: { x: 500, y: 333 },
    keys: new Set<string>(),
    kbDown: false,
    introAt: -1,
    introStep: 0,
    introPts: 0,
    introDone: !intro,
  });
  useLayoutEffect(() => {
    const s = st.current;
    s.tool = tool;
    s.snap = snap;
    s.color = color.id;
    s.still = still;
    s.live = inView && visible;
    s.smoothing = Math.min(1, Math.max(0, smoothing));
    s.trailMs = Math.max(100, trailMs);
    s.width = Math.max(0.5, strokeWidth);
  });

  const announce = useCallback((t: string) => setMessage((m) => (m === t ? `${t}\u00a0` : t)), []);
  const emit = useRef(onChange);
  useLayoutEffect(() => {
    emit.current = onChange;
  });
  const commit = useCallback((next: Mark[]) => {
    st.current.marks = next;
    setMarks(next);
    emit.current?.(next.map(toItem));
  }, []);

  /* ── Frame loop ── */
  const raf = useRef(0);
  const last = useRef(0);
  const tickRef = useRef<(now: number) => void>(() => {});
  const wake = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame((t) => tickRef.current(t));
  }, []);

  const finishMorph = useCallback(
    (m: Morph) => {
      const s = st.current;
      s.morphs = s.morphs.filter((x) => x !== m);
      commit(s.marks.map((k) => (k.id === m.id ? { ...k, kept: m.to === 0, morph: false } : k)));
    },
    [commit],
  );

  const landAll = useCallback(() => {
    const s = st.current;
    for (const m of [...s.morphs]) finishMorph(m);
    s.laser = [];
    s.laserHead = s.laserOn ? s.laserHead : null;
  }, [finishMorph]);

  /** The pen lifts: recognise, start the tidy, add the mark. */
  const finishStroke = useCallback(
    (user: boolean, forceColor?: string) => {
      const s = st.current;
      const k = s.stroke;
      s.stroke = null;
      livePath.current?.setAttribute("d", "");
      if (!k || k.pts.length < 2) return;
      if (Math.hypot(k.ptr.x - k.tip.x, k.ptr.y - k.tip.y) > 0.5) k.pts.push({ ...k.ptr, p: k.pts[k.pts.length - 1]!.p });
      const width = s.width * (BOARD_W / 700);
      const id = nextId();
      const rec = s.snap ? recognize(k.pts, SAMPLES) : null;
      const mark: Mark = { id, shape: rec?.shape ?? "freehand", color: forceColor ?? s.color, width, ink: k.pts, closed: rec?.closed ?? false };
      if (rec) {
        mark.raw = resample(k.pts, SAMPLES, false);
        mark.clean = rec.points;
        // A closed outline from an open stroke: the morph walks the stroke's points onto the loop.
      }
      if (rec && !s.still && s.live) {
        // The morph path starts from the stroke as drawn (kept) and the loop walks it onto the clean outline.
        mark.kept = true;
        mark.morph = true;
        s.morphs.push({ id, s: { x: 0, v: 0 }, to: 1 });
        wake();
      }
      commit([...s.marks, mark]);
      if (user) {
        if (rec) {
          setToast({ id, shape: rec.shape });
          announce(`Tidied into a ${SHAPE_WORD[rec.shape]}.`);
        } else {
          setToast(null);
          announce(s.snap ? "Mark added; kept as drawn." : "Mark added.");
        }
      }
    },
    [announce, commit, wake],
  );

  const stopIntro = useCallback(() => {
    const s = st.current;
    if (s.introDone) return;
    s.introDone = true;
    if (s.stroke && !s.stroke.user) {
      s.stroke = null;
      livePath.current?.setAttribute("d", "");
    }
    s.laserOn = false;
  }, []);

  /** The whole sample sketch at once (reduced motion, paused, or the board left the screen mid-intro). */
  const introAtOnce = useCallback(() => {
    const s = st.current;
    const script = introScript(s.h);
    const added: Mark[] = [];
    for (let i = s.introStep; i < script.length; i++) {
      const step = script[i]!;
      if (step.shape === "laser") continue;
      const ink = step.pts.map((p) => ({ ...p, p: 0.6 }));
      const rec = recognize(ink, SAMPLES);
      added.push({ id: nextId(), shape: rec?.shape ?? "freehand", color: palette[step.color % palette.length]!.id, width: s.width * (BOARD_W / 700), ink, raw: rec ? resample(ink, SAMPLES) : undefined, clean: rec?.points, closed: rec?.closed ?? false });
    }
    s.introStep = script.length;
    s.introDone = true;
    s.stroke = null;
    s.laserOn = false;
    livePath.current?.setAttribute("d", "");
    if (added.length) commit([...s.marks, ...added]);
  }, [commit, palette]);

  const tick = (now: number) => {
    raf.current = 0;
    const s = st.current;
    const dt = Math.min(64, last.current ? now - last.current : 16) / 1000;
    last.current = now;
    if (!s.live) {
      landAll();
      if (!s.introDone && s.introAt >= 0) introAtOnce();
      last.current = 0;
      return;
    }
    let busy = false;

    // Keyboard cursor: held arrows move it, two at once go diagonal.
    if (s.keys.size) {
      const sp = (s.keys.has("Shift") ? 90 : 340) * dt;
      const dx = (s.keys.has("ArrowRight") ? 1 : 0) - (s.keys.has("ArrowLeft") ? 1 : 0);
      const dy = (s.keys.has("ArrowDown") ? 1 : 0) - (s.keys.has("ArrowUp") ? 1 : 0);
      if (dx || dy) {
        const n = Math.hypot(dx, dy);
        s.cursor = { x: Math.min(BOARD_W - 6, Math.max(6, s.cursor.x + (dx / n) * sp)), y: Math.min(s.h - 6, Math.max(6, s.cursor.y + (dy / n) * sp)) };
        cursorEl.current?.setAttribute("transform", `translate(${s.cursor.x.toFixed(1)} ${s.cursor.y.toFixed(1)})`);
        if (s.kbDown) pointerTo(s.cursor, null);
        busy = true;
      }
    }

    // Intro: feed the script's points like a hand would, a stroke at a time.
    if (!s.introDone && s.introAt >= 0 && now >= s.introAt) {
      const script = introScript(s.h);
      const step = script[s.introStep];
      if (!step) s.introDone = true;
      else {
        const rate = step.shape === "laser" ? 34 : 70;
        const want = Math.min(step.pts.length, Math.floor(((now - s.introAt) / 1000) * rate) + 1);
        const c = palette[step.color % palette.length]!.id;
        while (s.introPts < want) {
          const p = step.pts[s.introPts]!;
          if (step.shape === "laser") {
            s.laserOn = true;
            s.laserHead = p;
            s.laser.push({ ...p, t: now });
          } else if (!s.stroke) {
            s.stroke = { pts: [{ ...p, p: 0.5 }], tip: { ...p }, ptr: { ...p }, pressure: 0.55, pid: null, user: false };
            if (livePath.current) livePath.current.style.fill = palette[step.color % palette.length]!.value;
          } else s.stroke.ptr = { ...p };
          s.introPts++;
        }
        if (s.introPts >= step.pts.length && (!s.stroke || Math.hypot(s.stroke.ptr.x - s.stroke.tip.x, s.stroke.ptr.y - s.stroke.tip.y) < 1)) {
          if (step.shape === "laser") s.laserOn = false;
          else finishStroke(false, c);
          s.introStep++;
          s.introPts = 0;
          s.introAt = now + (step.shape === "laser" ? 0 : 420);
          if (s.introStep >= script.length) s.introDone = true;
        }
        busy = true;
      }
    } else if (!s.introDone) busy = true;

    // Pen tip: ease toward the pointer in substeps; append a point each time it has moved a little.
    const k = s.stroke;
    if (k) {
      const rate = 70 - 58 * s.smoothing;
      const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
      for (let i = 0; i < sub; i++) {
        const a = 1 - Math.exp((-rate * dt) / sub);
        const nx = k.tip.x + (k.ptr.x - k.tip.x) * a;
        const ny = k.tip.y + (k.ptr.y - k.tip.y) * a;
        const step = Math.hypot(nx - k.tip.x, ny - k.tip.y);
        k.tip = { x: nx, y: ny };
        const lastPt = k.pts[k.pts.length - 1]!;
        if (Math.hypot(nx - lastPt.x, ny - lastPt.y) > 1.2) {
          // Mouse and finger: faster is thinner. A pen reports its own pressure.
          const speed = step / s.scale / (dt / sub);
          const target = k.pressure ?? Math.min(1, Math.max(0.22, 1 - speed / 2600));
          const p = lastPt.p + (target - lastPt.p) * 0.35;
          k.pts.push({ x: nx, y: ny, p });
        }
      }
      livePath.current?.setAttribute("d", inkOutline(k.pts, s.width * (BOARD_W / 700)));
      busy = true;
    }

    // Laser: a trail that thins toward its tail and fades on its own.
    if (s.laser.length || s.laserOn || s.laserShown) {
      const life = s.still ? 0 : s.trailMs;
      s.laser = s.laser.filter((p) => now - p.t < life);
      const pts = s.laser;
      if (pts.length > 1) {
        const left: string[] = [];
        const right: string[] = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[Math.max(0, i - 1)]!;
          const b = pts[Math.min(pts.length - 1, i + 1)]!;
          let nx = -(b.y - a.y);
          let ny = b.x - a.x;
          const nl = Math.hypot(nx, ny) || 1;
          nx /= nl;
          ny /= nl;
          const age = 1 - (now - pts[i]!.t) / life;
          const r = 5.2 * Math.max(0, age) * (0.35 + (0.65 * i) / pts.length);
          left.push(`${(pts[i]!.x + nx * r).toFixed(1)} ${(pts[i]!.y + ny * r).toFixed(1)}`);
          right.push(`${(pts[i]!.x - nx * r).toFixed(1)} ${(pts[i]!.y - ny * r).toFixed(1)}`);
        }
        laserPath.current?.setAttribute("d", `M${left.join("L")}L${right.reverse().join("L")}Z`);
      } else laserPath.current?.setAttribute("d", "");
      const head = s.laserOn ? s.laserHead : null;
      s.laserShown = !!head;
      if (laserDot.current) {
        laserDot.current.setAttribute("opacity", head ? "1" : "0");
        if (head) {
          laserDot.current.setAttribute("cx", head.x.toFixed(1));
          laserDot.current.setAttribute("cy", head.y.toFixed(1));
        }
      }
      // A laser held still (pointer or keyboard) needs no frames: the next move wakes the loop.
      busy = busy || s.laser.length > 0;
    }

    // Tidy morphs: one spring each, from the stroke as drawn (0) to the clean shape (1) or back.
    for (const m of [...s.morphs]) {
      const mark = s.marks.find((x) => x.id === m.id);
      if (!mark?.raw || !mark.clean) {
        s.morphs = s.morphs.filter((x) => x !== m);
        continue;
      }
      m.s = stepSpring(m.s, m.to, dt * 1000, TIDY);
      if (isSettled(m.s, m.to, TIDY)) finishMorph(m);
      else {
        morphEls.current.get(m.id)?.setAttribute("d", polyPath(lerpPts(mark.raw, mark.clean, m.s.x), mark.closed && m.s.x > 0.5));
        busy = true;
      }
    }
    if (busy) wake();
    else last.current = 0;
  };
  useLayoutEffect(() => {
    tickRef.current = tick;
  });

  /** Move the live stroke's target (pen) or the laser head to a board point. */
  function pointerTo(p: Pt, pressure: number | null) {
    const s = st.current;
    if (s.tool === "laser" && s.laserOn) {
      s.laserHead = p;
      if (!s.still) s.laser.push({ ...p, t: performance.now() });
    } else if (s.stroke) {
      s.stroke.ptr = p;
      if (pressure != null) s.stroke.pressure = pressure;
    }
    wake();
  }

  // Leaving the screen or the tab: one more frame lands whatever is moving.
  useEffect(() => {
    if (!(inView && visible)) wake();
  }, [inView, visible, wake]);
  useEffect(() => () => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
  }, []);

  // Board height in units follows the measured stage, so ink never distorts.
  useLayoutEffect(() => {
    const el = board.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth || 1;
      const h = Math.round((BOARD_W * (el.clientHeight || 1)) / w);
      st.current.h = h;
      st.current.scale = BOARD_W / w;
      setHeight(h);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Sample: plays a single time on first appearance. Reduced motion and paused jump to its last frame.
  useEffect(() => {
    const s = st.current;
    if (s.introDone || !inView || !visible) return;
    if (still) {
      introAtOnce();
      return;
    }
    if (s.introAt < 0) s.introAt = performance.now() + 500;
    wake();
  }, [inView, visible, still, introAtOnce, wake]);

  // Reduced motion or paused while something moves: land it.
  useEffect(() => {
    if (still) landAll();
  }, [still, landAll]);

  /* ── Pointer drawing ── */
  const toBoard = (e: { clientX: number; clientY: number }): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * BOARD_W, y: ((e.clientY - r.top) / r.height) * st.current.h };
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const s = st.current;
    stopIntro();
    setKeyMode(false);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    board.current?.focus({ preventScroll: true });
    const p = toBoard(e);
    if (s.tool === "laser") {
      s.laserOn = true;
      s.laserHead = p;
      if (!s.still) s.laser.push({ ...p, t: performance.now() });
    } else {
      if (s.stroke) finishStroke(s.stroke.user);
      const pressure = e.pointerType === "pen" && e.pressure > 0 ? e.pressure : null;
      s.stroke = { pts: [{ ...p, p: pressure ?? 0.55 }], tip: { ...p }, ptr: { ...p }, pressure, pid: e.pointerId, user: true };
      if (livePath.current) livePath.current.style.fill = "";
    }
    wake();
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const s = st.current;
    if (s.stroke?.pid === e.pointerId || (s.tool === "laser" && s.laserOn)) {
      const evs = typeof e.nativeEvent.getCoalescedEvents === "function" ? e.nativeEvent.getCoalescedEvents() : [];
      const lastEv = evs.length ? evs[evs.length - 1]! : e;
      for (const ev of evs.slice(0, -1)) if (s.tool === "laser" && s.laserOn && !s.still) s.laser.push({ ...toBoard(ev), t: performance.now() });
      pointerTo(toBoard(lastEv), e.pointerType === "pen" && e.pressure > 0 ? e.pressure : null);
    } else if (s.tool === "laser" && e.pointerType === "mouse") {
      // Hovering with the laser shows its dot without a trail.
      s.laserHead = toBoard(e);
      if (laserDot.current) {
        laserDot.current.setAttribute("opacity", "0.55");
        laserDot.current.setAttribute("cx", s.laserHead.x.toFixed(1));
        laserDot.current.setAttribute("cy", s.laserHead.y.toFixed(1));
      }
    }
  };
  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const s = st.current;
    if (s.stroke?.pid === e.pointerId) finishStroke(true);
    if (s.laserOn) {
      s.laserOn = false;
      wake();
    }
  };
  const onPointerLeave = () => {
    const s = st.current;
    if (!s.laserOn && laserDot.current) laserDot.current.setAttribute("opacity", "0");
  };

  /* ── Actions ── */
  const pickTool = (t: SketchTool, say = true) => {
    const s = st.current;
    if (s.stroke) finishStroke(s.stroke.user);
    s.laserOn = false;
    s.kbDown = false;
    wake();
    setTool(t);
    if (say) announce(t === "pen" ? "Pen selected." : "Laser pointer selected. It leaves no marks.");
  };
  const toggleSnap = () => {
    setSnap((v) => {
      announce(v ? "Tidying off: marks stay as drawn." : "Tidying on.");
      return !v;
    });
  };
  const undo = () => {
    stopIntro();
    const s = st.current;
    if (!s.marks.length) {
      announce("Nothing to undo.");
      return;
    }
    const gone = s.marks[s.marks.length - 1]!;
    s.morphs = s.morphs.filter((m) => m.id !== gone.id);
    if (toast?.id === gone.id) hideToast();
    commit(s.marks.slice(0, -1));
    announce(`Took back the ${SHAPE_WORD[gone.kept ? "freehand" : gone.shape]}.`);
  };
  const clear = () => {
    stopIntro();
    const s = st.current;
    if (!s.marks.length) {
      announce("The sketch is already empty.");
      return;
    }
    s.morphs = [];
    hideToast();
    commit([]);
    announce("Sketch cleared.");
  };
  const keepMine = () => {
    if (!toast) return;
    const s = st.current;
    const mark = s.marks.find((m) => m.id === toast.id);
    hideToast();
    board.current?.focus({ preventScroll: true });
    if (!mark?.raw) return;
    const running = s.morphs.find((m) => m.id === mark.id);
    if (s.still || !s.live) {
      if (running) s.morphs = s.morphs.filter((m) => m !== running);
      commit(s.marks.map((m) => (m.id === mark.id ? { ...m, kept: true } : m)));
    }     else if (running) running.to = 0;
    else {
      s.morphs.push({ id: mark.id, s: { x: 1, v: 0 }, to: 0 });
      commit(s.marks.map((m) => (m.id === mark.id ? { ...m, morph: true } : m)));
      wake();
    }
    announce(`Kept your ${SHAPE_WORD[mark.shape]} as drawn.`);
  };
  /** Hides the tidy chip; if focus was on it, focus goes to the board. */
  function hideToast() {
    if (toastRef.current?.contains(document.activeElement)) board.current?.focus({ preventScroll: true });
    setToast(null);
  }

  /* ── Keyboard on the board ── */
  const onBoardKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const s = st.current;
    const k = e.key;
    if (e.target !== e.currentTarget) return;
    if (k.startsWith("Arrow")) {
      e.preventDefault();
      stopIntro();
      if (!keyMode) setKeyMode(true);
      s.keys.add(k);
      if (e.shiftKey) s.keys.add("Shift");
      cursorEl.current?.setAttribute("transform", `translate(${s.cursor.x.toFixed(1)} ${s.cursor.y.toFixed(1)})`);
      wake();
      return;
    }
    if (k === "Shift") {
      s.keys.add("Shift");
      return;
    }
    if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === "z") {
      e.preventDefault();
      undo();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === " " || k === "Enter") {
      e.preventDefault();
      if (e.repeat) return;
      stopIntro();
      setKeyMode(true);
      if (s.kbDown) {
        s.kbDown = false;
        if (s.tool === "laser") {
          s.laserOn = false;
          announce("Laser off.");
        } else if (s.stroke) finishStroke(true);
        else announce("Pen up.");
      } else {
        s.kbDown = true;
        const p = { ...s.cursor };
        if (s.tool === "laser") {
          s.laserOn = true;
          s.laserHead = p;
          announce("Laser on. Move with the arrow keys.");
        } else {
          s.stroke = { pts: [{ ...p, p: 0.55 }], tip: p, ptr: p, pressure: 0.55, pid: null, user: true };
          if (livePath.current) livePath.current.style.fill = "";
          announce("Pen down. Move with the arrow keys, then Space to lift.");
        }
      }
      wake();
    } else if (k === "Escape") {
      if (s.stroke || s.kbDown) {
        e.preventDefault();
        s.stroke = null;
        s.kbDown = false;
        s.laserOn = false;
        livePath.current?.setAttribute("d", "");
        announce("Stroke dropped.");
        wake();
      } else if (toast) {
        e.preventDefault();
        hideToast();
      }
    } else if (k === "p" || k === "P") pickTool("pen");
    else if (k === "l" || k === "L") pickTool("laser");
    else if (k === "s" || k === "S") toggleSnap();
  };
  const onBoardKeyUp = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const s = st.current;
    s.keys.delete(e.key);
    if (e.key === "Shift") s.keys.delete("Shift");
  };

  /* ── Tool rail: roving focus ── */
  const railItems = 3 + palette.length + 2;
  const onRailKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let n = rove;
    if (e.key in keys) n = (rove + keys[e.key]! + railItems) % railItems;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = railItems - 1;
    else return;
    e.preventDefault();
    setRove(n);
    toolBtns.current[n]?.focus();
  };

  const summary = useMemo(() => {
    if (!marks.length) return "The sketch is empty.";
    const counts = new Map<SketchShape, number>();
    for (const m of marks) {
      const sh = m.kept ? "freehand" : m.shape;
      counts.set(sh, (counts.get(sh) ?? 0) + 1);
    }
    return `On the sketch: ${[...counts].map(([sh, n]) => `${n} ${n === 1 ? SHAPE_WORD[sh] : PLURAL[sh]}`).join(", ")}.`;
  }, [marks]);

  // A focused rail button that the roving index no longer covers (fewer colours) falls back to the first.
  const roveAt = Math.min(rove, railItems - 1);
  const swatchWidth = strokeWidth * (BOARD_W / 700);

  const railButton = (i: number, label: string, pressed: boolean | undefined, onClick: () => void, icon: ReactNode, opts: { disabled?: boolean } = {}) => (
    <Tooltip key={label} content={label} side="right">
      <button
        ref={(el) => {
          toolBtns.current[i] = el;
        }}
        type="button"
        tabIndex={roveAt === i ? 0 : -1}
        aria-label={label}
        aria-pressed={pressed}
        aria-disabled={opts.disabled || undefined}
        onFocus={() => setRove(i)}
        onClick={() => {
          stopIntro();
          onClick();
        }}
        className={cn(
          "grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground @[32rem]:size-9",
          pressed && "bg-foreground/10 text-foreground",
          opts.disabled && "opacity-45 hover:bg-transparent",
          focusRing,
        )}
      >
        {icon}
      </button>
    </Tooltip>
  );

  return (
    <section ref={root} aria-labelledby={`${uid}-t`} className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)} style={style}>
      <header className="flex flex-col gap-0.5 px-4 pt-3.5 pb-3">
        <h3 id={`${uid}-t`} className="text-[15px] leading-6 font-semibold">
          {title}
        </h3>
        {hint ? <p className="text-[13px] leading-5 text-muted-foreground">{hint}</p> : null}
      </header>
      <div className="relative px-3 pb-3">
        <div
          ref={board}
          role="application"
          aria-roledescription="sketch board"
          aria-label={title}
          aria-describedby={`${uid}-help ${uid}-sum`}
          tabIndex={0}
          onKeyDown={onBoardKeyDown}
          onKeyUp={onBoardKeyUp}
          onBlur={() => {
            const s = st.current;
            s.keys.clear();
            setKeyMode(false);
          }}
          className={cn("relative aspect-[3/2] w-full overflow-hidden rounded-xl border border-border bg-background outline-none @max-[32rem]:aspect-square", "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring")}
        >
          <svg
            ref={svg}
            aria-hidden="true"
            viewBox={`0 0 ${BOARD_W} ${height}`}
            preserveAspectRatio="none"
            className={cn("absolute inset-0 size-full touch-none select-none", tool === "laser" ? "cursor-none" : "cursor-crosshair")}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={onPointerLeave}
          >
            <defs>
              <pattern id={`${uid}-grid`} width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0V40" fill="none" stroke="currentColor" strokeWidth="1" className="text-border" opacity="0.7" />
              </pattern>
            </defs>
            <rect width={BOARD_W} height={height} fill={`url(#${uid}-grid)`} />
            {marks.map((m) => {
              const c = palette.find((x) => x.id === m.color)?.value ?? "var(--foreground)";
              if (m.morph && m.raw && m.clean) {
                return (
                  <path
                    key={m.id}
                    ref={(el) => {
                      if (el) morphEls.current.set(m.id, el);
                      else morphEls.current.delete(m.id);
                    }}
                    d={polyPath(m.kept ? m.raw : m.clean, m.closed && !m.kept)}
                    fill="none"
                    stroke={c}
                    strokeWidth={m.width}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              }
              if (m.clean && !m.kept) return <path key={m.id} d={polyPath(m.clean, m.closed)} fill="none" stroke={c} strokeWidth={m.width} strokeLinecap="round" strokeLinejoin="round" />;
              return <path key={m.id} d={inkOutline(m.ink, m.width)} fill={c} />;
            })}
            <path ref={livePath} fill={color.value} />
            <path ref={laserPath} fill="var(--chart-5)" opacity="0.85" />
            <circle ref={laserDot} r="7" fill="var(--chart-5)" opacity="0" stroke="var(--background)" strokeWidth="2" />
            <g ref={cursorEl} transform="translate(500 333)" opacity={keyMode ? 1 : 0}>
              <circle r={Math.max(6, swatchWidth)} fill="none" stroke={tool === "laser" ? "var(--chart-5)" : color.value} strokeWidth="2" />
              <path d="M-16 0H-9M9 0H16M0 -16V-9M0 9V16" stroke="var(--muted-foreground)" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Tool rail: over the board's left edge, outside the drawing surface in the tab order. */}
        <div
          role="toolbar"
          aria-label="Sketch tools"
          aria-orientation="vertical"
          onKeyDown={onRailKeyDown}
          className="absolute top-2 left-5 flex flex-col items-center gap-0.5 rounded-full border border-border bg-background/90 p-1 shadow-sm backdrop-blur-sm"
        >
            {railButton(0, "Pen", tool === "pen", () => pickTool("pen"), <PenLine aria-hidden="true" className="size-4" />)}
            {railButton(1, "Laser pointer", tool === "laser", () => pickTool("laser"), <Zap aria-hidden="true" className="size-4" />)}
            <span aria-hidden="true" className="my-0.5 h-px w-5 bg-border" />
            {palette.map((c, i) =>
              railButton(
                2 + i,
                `${c.label} ink`,
                colorId === c.id,
                () => {
                  setColorId(c.id);
                  if (st.current.tool !== "pen") pickTool("pen", false);
                  announce(`${c.label} ink.`);
                },
                <span aria-hidden="true" className={cn("block size-4 rounded-full ring-offset-2 ring-offset-background", colorId === c.id && "ring-2 ring-foreground/70")} style={{ background: c.value }} />,
              ),
            )}
            <span aria-hidden="true" className="my-0.5 h-px w-5 bg-border" />
            {railButton(2 + palette.length, "Tidy shapes", snap, toggleSnap, <Shapes aria-hidden="true" className="size-4" />)}
            {railButton(3 + palette.length, "Undo last mark", undefined, undo, <Undo2 aria-hidden="true" className="size-4" />, { disabled: !marks.length })}
            {railButton(4 + palette.length, "Clear sketch", undefined, clear, <Eraser aria-hidden="true" className="size-4" />, { disabled: !marks.length })}
        </div>

        {/* Tidy chip */}
        <div
          ref={toastRef}
          className={cn(
            "absolute right-5 bottom-5 flex max-w-[calc(100%-6rem)] items-center gap-1 rounded-full border border-border bg-background/95 py-1 pr-1 pl-3 text-[12.5px] shadow-sm backdrop-blur-sm transition-[opacity,translate] duration-200 motion-reduce:transition-none",
            toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-1 opacity-0",
          )}
          inert={!toast}
        >
          <Check aria-hidden="true" className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="truncate">{toast ? `Tidied into a ${SHAPE_WORD[toast.shape]}` : "Tidied"}</span>
          <button type="button" onClick={keepMine} className={cn("ml-1 shrink-0 rounded-full px-2.5 py-1 font-medium hover:bg-muted", focusRing)}>
            Keep mine
          </button>
        </div>
        <p id={`${uid}-help`} className="sr-only">
          Keyboard: move the cursor with the arrow keys, holding Shift for fine moves. Space or Enter starts a line and ends it; Escape throws the current line away. P and L switch between pen and laser, S switches tidying, and Ctrl+Z or Command+Z takes back the last mark.
        </p>
        <p id={`${uid}-sum`} className="sr-only">
          {summary}
        </p>
        <p role="status" aria-live="polite" className="sr-only">
          {message}
        </p>
      </div>
    </section>
  );
}

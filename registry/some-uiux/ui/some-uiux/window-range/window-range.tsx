"use client";
/** @registry name="window-range" type="ui" title="Window Range" description="A framed selection laid over an area chart for picking a stretch of time: handles resize it inside span limits, the frame can be dragged or thrown and coasts to a stop with an elastic edge, a tap elsewhere moves it, unselected data fades, and the date labels tick over as it moves." */
/**
 * Choosing a period by looking at the data. The series is painted twice, faded underneath and in full color on top,
 * and the top copy is clipped to the frame. Handles change the frame's width (bounded by minSpan and maxSpan); the
 * body moves it. Letting go mid-swipe keeps the momentum: the stopping point is estimated from the throw, rounded to
 * the step, and approached on a spring that starts at the release speed, with a gentle bump at either end. Tapping
 * outside slides the frame so it is centred under the tap; dragging beyond a limit stretches elastically. Keyboards
 * and screen readers get three sliders (start, frame, end). The labels over the chart roll changed digits and words in
 * the direction of travel, and switch without animation while a hand or a coast is moving the frame.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, isSettled, prefersReducedMotion, rubberBand, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion";
import { SERIES_COLORS, areaPath, lerpPoints, linePath } from "@/components/ui/some-uiux/chart/chart-utils";
import { playSpring, useWidth } from "@/components/ui/some-uiux/chart/chart-parts";

export type WindowRangeValue = [number, number];

export interface WindowRangeTick {
  value: number;
  label: string;
}

export interface WindowRangeProps {
  /** Values to plot, evenly spaced across min…max (the first at min, the last at max). Changing the array animates the shape. */
  data: readonly number[];
  /** [start, end] of the selection in domain units. When this changes from the parent, the frame animates to it. */
  value?: WindowRangeValue;
  /** Default: the final 25% of the domain. */
  defaultValue?: WindowRangeValue;
  /** Fires for every new value: during drags, during a coast and per key press. */
  onValueChange?: (value: WindowRangeValue) => void;
  /** Fires once motion stops after any interaction; the place to load data for the chosen period. */
  onValueCommit?: (value: WindowRangeValue) => void;
  /** Start of the domain. Default 0. */
  min?: number;
  /** End of the domain. Default data.length - 1. */
  max?: number;
  /** Both ends snap to this grid, counted from min. Default 1. */
  step?: number;
  /** Jump for PageUp, PageDown and Shift+arrow. Default: max − min divided by ten, rounded to the grid. */
  largeStep?: number;
  /** The narrowest window, as end minus start. Default one step. */
  minSpan?: number;
  /** The widest window, as end minus start. Default the whole domain. */
  maxSpan?: number;
  /** Turns a domain value into text for the left/right labels and aria-valuetext, e.g. a day index into "Mar 4". */
  formatValue?: (value: number) => string;
  /** Text for the centre label, given end − start (add one for an inclusive count). Leave it out and no centre label shows. */
  formatSpan?: (span: number) => string;
  /** Axis captions below the plot (week starts, quarters…); overlapping ones are dropped. */
  ticks?: readonly WindowRangeTick[];
  /** Accessible name of the group; the three sliders are called "<label>, start", "<label>, window", "<label>, end". */
  label?: string;
  /** Pulses a dot on the latest point: the series is still arriving. */
  live?: boolean;
  /** Chart height in px, 64 to 240. Default 112. */
  height?: number;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** The edge handles' width: the chart is inset by it on both sides so the frame never leaves the box. */
const EDGE = 12;
/** Each edge's target: the visible handle plus as much again outward, so it is 24px wide. */
const HIT = EDGE * 2;
/** Most px the frame strains past a limit, and the speed (domain units per second) a key press at a limit nudges it with, as a share of the domain. */
const STRETCH = 18;
const BUMP = 0.6;
/** The fastest flick that counts, in px per second. */
const MAX_FLICK = 4000;
/** Edges: critically damped, about 200ms. */
const EDGE_SPRING: SpringConfig = { stiffness: 685, damping: 52, rest: 0.001 };
/** Keys, presses outside and new values from props: softer, still without overshoot. */
const GLIDE_SPRING: SpringConfig = { stiffness: 190, damping: 28, rest: 0.001 };
/** After a flick: critically damped from the hand's speed, so it decelerates like a scroll view. */
const COAST_SPRING: SpringConfig = { stiffness: 64, damping: 16, rest: 0.001 };
/** Plot coordinates of the chart: the series spans 14…94 of 100, the area closes at 100. */
const VIEW_W = 1000;
const TOP = 14;
const BOTTOM = 94;

type Spring = { x: number; v: number; to: number; cfg: SpringConfig };
const place = (s: Spring, x: number) => {
  s.x = x;
  s.to = x;
  s.v = 0;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const decimalsOf = (v: number) => {
  const s = String(v);
  return s.includes("e-") ? Number(s.split("e-")[1]) : (s.split(".")[1] ?? "").length;
};

/** The series in plot coordinates (x over 0…1000, y over TOP…BOTTOM), and where its last point sits. */
function plot(data: readonly number[]): { x: number; y: number }[] {
  const n = data.length;
  if (n === 0) return [];
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of data) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const flat = hi - lo < 1e-9;
  return data.map((v, i) => ({ x: n > 1 ? (i / (n - 1)) * VIEW_W : VIEW_W / 2, y: flat ? (TOP + BOTTOM) / 2 : BOTTOM - ((v - lo) / (hi - lo)) * (BOTTOM - TOP) }));
}

/** One changed piece of a readout: the new text rolls in from the side of the change while the old rolls out. */
function Roll({ text, old, dir, delay }: { text: string; old: string; dir: 1 | -1; delay: number }) {
  const inEl = useRef<HTMLSpanElement>(null);
  const outEl = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const a = inEl.current;
    const b = outEl.current;
    if (!a || !b) return;
    if (prefersReducedMotion() || typeof a.animate !== "function") {
      b.style.visibility = "hidden";
      return;
    }
    const opts = { duration: MOTION.slow, delay, easing: EASE.out, fill: "both" as const };
    const enter = a.animate([{ transform: `translateY(${dir * 100}%)`, opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], opts);
    const leave = b.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: `translateY(${-dir * 100}%)`, opacity: 0 }], opts);
    for (const x of [enter, leave]) x.finished?.catch(() => {});
    return () => {
      enter.cancel();
      leave.cancel();
    };
  }, [dir, delay]);
  return (
    <span className="relative inline-block overflow-hidden align-bottom whitespace-pre">
      <span ref={inEl} className="inline-block">
        {text}
      </span>
      <span ref={outEl} className="absolute top-0 left-0 inline-block">
        {old}
      </span>
    </span>
  );
}

/** A readout whose changed digits (one by one, from the right) and words (whole) roll in the direction of `value`'s change. Instant while `still`. */
function RollText({ value, text, still, className }: { value: number; text: string; still: boolean; className?: string }) {
  const [shown, setShown] = useState({ value, text, prev: text, turn: 0, dir: 1 as 1 | -1 });
  let cur = shown;
  if (shown.text !== text) {
    cur = { value, text, prev: still ? text : shown.text, turn: shown.turn + 1, dir: value >= shown.value ? 1 : -1 };
    setShown(cur);
  }
  const split = (s: string) => s.match(/\d|\s+|[^\d\s]+/g) ?? [];
  const next = split(cur.text);
  const prev = split(cur.prev);
  const changed = next.map((t, i) => t !== prev[i] && !/^\s+$/.test(t));
  const order = changed.map((c, i) => (c ? i : -1)).filter((i) => i >= 0).reverse();
  return (
    <span className={cn("inline-block whitespace-pre tabular-nums", className)}>
      {next.map((t, i) =>
        changed[i] ? <Roll key={`${i}-${cur.turn}`} text={t} old={prev[i] ?? ""} dir={cur.dir} delay={Math.min(order.indexOf(i) * 30, 120)} /> : <span key={i}>{t}</span>,
      )}
    </span>
  );
}

type Part = "start" | "end" | "window";
type Drag = { id: number; part: Part; grab: number; glide: boolean; samples: { t: number; p: number }[] };

export function WindowRange({
  data,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max: maxProp,
  step: stepProp = 1,
  largeStep,
  minSpan: minSpanProp,
  maxSpan: maxSpanProp,
  formatValue,
  formatSpan,
  ticks,
  label = "Date range",
  live = false,
  height: heightProp = 112,
  disabled = false,
  id,
  className,
}: WindowRangeProps) {
  const step = stepProp > 0 ? stepProp : 1;
  const max = Math.max(maxProp ?? data.length - 1, min + step);
  const domain = max - min;
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const snap = (v: number) => Number((min + Math.round((v - min) / step) * step).toFixed(decimals));
  const minSpan = clamp(snap(min + (minSpanProp ?? step)) - min, step, domain);
  const maxSpan = clamp(maxSpanProp ?? domain, minSpan, domain);
  const big = Math.max(step, Math.round((largeStep ?? domain / 10) / step) * step);
  const height = clamp(heightProp, 64, 240);
  const format = formatValue ?? ((v: number) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));

  /** A window kept on the grid, in order, inside the domain and within the span limits (the end wins when it must give). */
  const normal = (v: WindowRangeValue | undefined): WindowRangeValue => {
    const e = clamp(snap(v?.[1] ?? max), min + minSpan, max);
    const s = clamp(snap(v?.[0] ?? max - domain / 4), Math.max(min, e - maxSpan), e - minSpan);
    return [s, e];
  };
  const [own, setOwn] = useState<WindowRangeValue>(() => normal(defaultValue));
  const values = value === undefined ? own : normal(value);
  const span = values[1] - values[0];

  const [boxRef, boxW] = useWidth<HTMLDivElement>();
  const width = useRef(0);
  const startEl = useRef<HTMLDivElement>(null);
  const endEl = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const lit = useRef<HTMLDivElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const dot = useRef<HTMLSpanElement>(null);
  const drawn = useRef<{ x: number; y: number }[]>([]);
  const springs = useRef({ s: { x: values[0], v: 0, to: values[0], cfg: GLIDE_SPRING } as Spring, e: { x: values[1], v: 0, to: values[1], cfg: GLIDE_SPRING } as Spring });
  const latest = useRef(values);
  const drag = useRef<Drag | null>(null);
  const coasting = useRef(false);
  const raf = useRef(0);
  const last = useRef(0);
  const [handling, setHandling] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  const points = useMemo(() => plot(data), [data]);
  const lastY = points.at(-1)?.y ?? (TOP + BOTTOM) / 2;

  /** Domain units to px inside the box, and back. */
  const inner = () => Math.max(1, width.current - EDGE * 2);
  const toPx = (v: number) => EDGE + ((v - min) / domain) * inner();
  const toValue = (x: number) => min + ((x - EDGE) / inner()) * domain;
  /** A value past the domain is drawn rubber-banded against the end it passed. */
  const strain = (v: number) => {
    const over = v < min ? v - min : v > max ? v - max : 0;
    if (!over) return v;
    return (over < 0 ? min : max) + (rubberBand((over / domain) * inner(), STRETCH) / inner()) * domain;
  };

  const paint = () => {
    const B = width.current;
    if (!B) return;
    const S = springs.current;
    const a = toPx(strain(S.s.x));
    const b = Math.max(a, toPx(strain(S.e.x)));
    if (startEl.current) startEl.current.style.transform = `translate3d(${(a - HIT).toFixed(2)}px, 0, 0)`;
    if (endEl.current) endEl.current.style.transform = `translate3d(${b.toFixed(2)}px, 0, 0)`;
    if (body.current) {
      body.current.style.transform = `translate3d(${a.toFixed(2)}px, 0, 0)`;
      body.current.style.width = `${(b - a).toFixed(2)}px`;
    }
    if (lit.current) lit.current.style.clipPath = `inset(0 ${(B - b).toFixed(2)}px 0 ${a.toFixed(2)}px)`;
  };

  const commit = (next: WindowRangeValue) => {
    const cur = latest.current;
    if (cur[0] === next[0] && cur[1] === next[1]) return;
    latest.current = next;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const frame = (now: number) => {
    const S = springs.current;
    const reduced = prefersReducedMotion();
    const dt = Math.min(64, now - last.current);
    last.current = now;
    let moving = false;
    for (const s of [S.s, S.e]) {
      if (reduced) {
        place(s, s.to);
        continue;
      }
      const next = stepSpring(s, s.to, dt, s.cfg);
      if (isSettled(next, s.to, s.cfg)) place(s, s.to);
      else {
        s.x = next.x;
        s.v = next.v;
        moving = true;
      }
    }
    const d = drag.current;
    // A press outside glides the window under the finger; once it has caught up it follows 1:1.
    if (d?.glide && Math.abs(S.s.x - S.s.to) < domain * 0.002) d.glide = false;
    // While coasting, the value follows the frame step by step, so totals update as it travels.
    if (coasting.current) {
      const L = latest.current[1] - latest.current[0];
      const s0 = clamp(snap(S.s.x), min, max - L);
      commit([s0, s0 + L]);
    }
    paint();
    if (moving || d) raf.current = requestAnimationFrame(frame);
    else {
      raf.current = 0;
      if (coasting.current) {
        coasting.current = false;
        setHandling(false);
        onValueCommit?.(latest.current);
      }
    }
  };

  const kick = () => {
    if (raf.current) return;
    last.current = performance.now();
    raf.current = requestAnimationFrame(frame);
  };

  useLayoutEffect(() => {
    width.current = boxW;
    paint();
    // paint reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boxW]);

  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  // The live pulse runs only while the chart is on screen.
  useEffect(() => {
    const el = boxRef.current;
    if (!live || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setOnScreen(entries.some((e) => e.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, [live, boxRef]);

  // New data morphs the line and area from what is drawn now.
  useLayoutEffect(() => {
    const from = drawn.current;
    const to = points;
    const write = (pts: { x: number; y: number }[]) => {
      drawn.current = pts;
      const line = linePath(pts, true);
      const area = areaPath(pts, 100, true);
      paths.current.forEach((p, i) => p?.setAttribute("d", i % 2 ? line : area));
      const end = pts.at(-1);
      if (dot.current && end) dot.current.style.top = `${end.y}%`;
    };
    if (!from.length || from.length < 2 || to.length < 2) {
      write(to);
      return;
    }
    return playSpring((t) => write(lerpPoints(from, to, t)));
  }, [points]);

  // Values from outside (props, keys) glide the frame there from wherever it is drawn. Drags, coasts and releases set
  // the spring targets themselves, so a value they produced already matches its target and does nothing here.
  useLayoutEffect(() => {
    latest.current = values;
    const S = springs.current;
    if (drag.current || coasting.current || (S.s.to === values[0] && S.e.to === values[1])) return;
    S.s.cfg = S.e.cfg = GLIDE_SPRING;
    S.s.to = values[0];
    S.e.to = values[1];
    kick();
  });

  const pointAt = (clientX: number) => {
    const r = boxRef.current?.getBoundingClientRect();
    return r ? toValue(clientX - r.left) : min;
  };

  /** Moves the dragged part to pointer value `at`: 1:1 inside the limits, rubber-banded past them. */
  const follow = (d: Drag, at: number, time: number) => {
    const S = springs.current;
    const cur = latest.current;
    const raw = at - d.grab;
    const bandTo = (lo: number, hi: number) => {
      const c = clamp(raw, lo, hi);
      return { c, shown: c + (rubberBand(((raw - c) / domain) * inner(), STRETCH) / inner()) * domain };
    };
    if (d.part === "window") {
      const L = cur[1] - cur[0];
      const { c, shown } = bandTo(min, max - L);
      if (d.glide && !prefersReducedMotion()) {
        S.s.to = c;
        S.e.to = c + L;
      } else {
        place(S.s, shown);
        place(S.e, shown + L);
      }
      d.samples.push({ t: time, p: shown });
      if (d.samples.length > 8) d.samples.shift();
      const s0 = snap(c);
      commit([s0, s0 + L]);
    } else if (d.part === "start") {
      const { c, shown } = bandTo(Math.max(min, cur[1] - maxSpan), cur[1] - minSpan);
      place(S.s, shown);
      commit([clamp(snap(c), Math.max(min, cur[1] - maxSpan), cur[1] - minSpan), cur[1]]);
    } else {
      const { c, shown } = bandTo(cur[0] + minSpan, Math.min(max, cur[0] + maxSpan));
      place(S.e, shown);
      commit([cur[0], clamp(snap(c), cur[0] + minSpan, Math.min(max, cur[0] + maxSpan))]);
    }
    kick();
  };

  const focusPart = (part: Part) => {
    const el = part === "start" ? startEl.current : part === "end" ? endEl.current : body.current;
    // A part still holding keyboard focus is blurred first, so a press drops its ring.
    if (el && document.activeElement === el) el.blur();
    el?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || !e.isPrimary) return;
    const S = springs.current;
    // Grabbing a coasting or gliding window stops it where it is drawn.
    if (raf.current) {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    }
    if (coasting.current) {
      coasting.current = false;
      onValueCommit?.(latest.current);
    }
    place(S.s, clamp(S.s.x, min, max));
    place(S.e, clamp(S.e.x, min, max));
    const at = pointAt(e.clientX);
    const hit = (e.target as HTMLElement).closest<HTMLElement>("[data-su-part]")?.dataset.suPart as Part | undefined;
    const part: Part = hit ?? "window";
    const cur = latest.current;
    const L = cur[1] - cur[0];
    const grab = part === "start" ? at - S.s.x : part === "end" ? at - S.e.x : hit ? at - S.s.x : L / 2;
    e.currentTarget.setPointerCapture(e.pointerId);
    const d: Drag = { id: e.pointerId, part, grab, glide: !hit, samples: [{ t: e.timeStamp, p: S.s.x }] };
    drag.current = d;
    setHandling(true);
    focusPart(part);
    if (!hit) {
      S.s.cfg = S.e.cfg = GLIDE_SPRING;
      follow(d, at, e.timeStamp);
    } else paint();
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    follow(d, pointAt(e.clientX), e.timeStamp);
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const S = springs.current;
    const cur = latest.current;
    if (d.part === "window") {
      const L = cur[1] - cur[0];
      // Only the last 80ms of samples count: a hand that stopped before letting go threw nothing.
      const lastS = d.samples.at(-1);
      const oldest = d.samples.find((p) => lastS && lastS.t - p.t <= 80);
      const elapsed = oldest && lastS ? (lastS.t - oldest.t) / 1000 : 0;
      // Capped at a hard flick, and none with reduced motion: the window then stays where it was let go.
      const cap = (MAX_FLICK / inner()) * domain;
      const thrown = !d.glide && !prefersReducedMotion() && e.type === "pointerup" && oldest && lastS && elapsed > 0.016 && e.timeStamp - lastS.t < 60;
      const flung = thrown ? clamp((lastS.p - oldest.p) / elapsed, -cap, cap) : 0;
      // The landing is where a scroll view would stop from this speed (0.995 per ms), snapped and kept inside.
      // A press that is still gliding lands where it was heading.
      const from = d.glide ? S.s.to : S.s.x;
      const landing = clamp(snap(clamp(from, min, max - L) + (flung / 1000) * 199), min, max - L);
      // A flick cut short by an end keeps only enough speed to bump softly into it (a critically damped spring
      // overshoots once its speed passes its natural frequency times the distance).
      const reach = Math.abs(landing - from) * Math.sqrt(COAST_SPRING.stiffness) * 1.3;
      const speed = clamp(flung, -reach, reach);
      S.s.cfg = S.e.cfg = speed ? COAST_SPRING : GLIDE_SPRING;
      S.s.to = landing;
      S.e.to = landing + L;
      if (speed) {
        S.s.v = S.e.v = speed;
        coasting.current = true;
        kick();
        return;
      }
      commit([landing, landing + L]);
    } else {
      const s = d.part === "start" ? S.s : S.e;
      s.cfg = EDGE_SPRING;
      s.to = d.part === "start" ? cur[0] : cur[1];
    }
    kick();
    setHandling(false);
    onValueCommit?.(latest.current);
  };

  const onKeyDown = (part: Part, e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const moves: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 2, PageDown: -2 };
    if (!(e.key in moves) && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const cur = latest.current;
    const L = cur[1] - cur[0];
    const by = e.key in moves ? Math.sign(moves[e.key]!) * (Math.abs(moves[e.key]!) === 2 || e.shiftKey ? big : step) : 0;
    let next: WindowRangeValue;
    let wanted: number;
    if (part === "window") {
      wanted = e.key === "Home" ? min : e.key === "End" ? max - L : cur[0] + by;
      const s0 = clamp(snap(wanted), min, max - L);
      next = [s0, s0 + L];
    } else if (part === "start") {
      const lo = Math.max(min, cur[1] - maxSpan);
      const hi = cur[1] - minSpan;
      wanted = e.key === "Home" ? lo : e.key === "End" ? hi : cur[0] + by;
      next = [clamp(snap(wanted), lo, hi), cur[1]];
    } else {
      const lo = cur[0] + minSpan;
      const hi = Math.min(max, cur[0] + maxSpan);
      wanted = e.key === "Home" ? lo : e.key === "End" ? hi : cur[1] + by;
      next = [cur[0], clamp(snap(wanted), lo, hi)];
    }
    const S = springs.current;
    if (next[0] === cur[0] && next[1] === cur[1]) {
      // A key that cannot move anything gives the frame a small push toward the limit, so the press visibly registers.
      const toward = Math.sign(wanted - (part === "end" ? cur[1] : cur[0]));
      if (toward && !prefersReducedMotion()) {
        if (part !== "end") S.s.v = toward * BUMP * domain;
        if (part !== "start") S.e.v = toward * BUMP * domain;
        S.s.cfg = S.e.cfg = EDGE_SPRING;
        kick();
      }
      return;
    }
    commit(next);
    onValueCommit?.(next);
  };

  // Tick labels sit under their values; one that would collide with the last shown label, or leave the box, is skipped.
  const shownTicks = useMemo(() => {
    if (!ticks?.length || !boxW) return [];
    const W = Math.max(1, boxW - EDGE * 2);
    const out: { tick: WindowRangeTick; x: number }[] = [];
    let edge = -Infinity;
    for (const tick of [...ticks].sort((a, b) => a.value - b.value)) {
      if (tick.value < min || tick.value > max) continue;
      // A label at either end is nudged inside the box rather than dropped.
      const half = (tick.label.length * 7 + 8) / 2;
      const x = clamp(EDGE + ((tick.value - min) / domain) * W, half, boxW - half);
      if (x - half < edge + 6) continue;
      out.push({ tick, x });
      edge = x + half;
    }
    return out;
  }, [ticks, boxW, min, max, domain]);

  const color = SERIES_COLORS[0];
  const line = linePath(points, true);
  const area = areaPath(points, 100, true);
  const [initial] = useState(() => ({ s: values[0], e: values[1] }));
  const startText = format(values[0]);
  const endText = format(values[1]);
  const startLo = Math.max(min, values[1] - maxSpan);
  const endHi = Math.min(max, values[0] + maxSpan);
  const still = handling;
  // The target is 24px wide and transparent; the visible 12px handle sits on its inner side and carries the focus ring.
  const edgeClass = cn("group absolute top-0 left-0 z-10 h-full w-6 outline-none will-change-transform", disabled ? "cursor-not-allowed" : "cursor-ew-resize");
  const handleClass = cn(
    "absolute inset-y-0 grid w-3 place-items-center bg-primary dark:bg-(--su-frame-dark)",
    "group-focus-visible:outline-solid group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring",
  );
  // Before the first measure the frame is placed by percentages, so the server render already shows it.
  const pctOf = (v: number) => ((v - min) / domain) * 100;
  const at = (v: number) => `calc(${EDGE}px + (100% - ${EDGE * 2}px) * ${(v - min) / domain})`;

  return (
    <div
      id={id}
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={cn("grid w-full min-w-0 gap-2 text-[13px] select-none", disabled && "opacity-50", className)}
    >
      <div aria-hidden="true" className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-3">
        <RollText value={values[0]} text={startText} still={still} className="justify-self-start font-medium" />
        {formatSpan ? <RollText value={span} text={formatSpan(span)} still={still} className="text-muted-foreground" /> : <span />}
        <RollText value={values[1]} text={endText} still={still} className="justify-self-end font-medium" />
      </div>
      {/* The chart is a time axis: it runs left to right in every writing direction. */}
      <div
        ref={boxRef}
        dir="ltr"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        onMouseDown={(e) => e.preventDefault()}
        className={cn("relative touch-pan-y [-webkit-tap-highlight-color:transparent]", disabled ? "cursor-not-allowed" : "cursor-pointer")}
        // The line color, a lighter mix of it that holds contrast on dark surfaces, and a dark-mode frame softer than full foreground.
        style={{ height, "--su-line": color, "--su-line-dark": `color-mix(in oklab, ${color} 72%, white)`, "--su-frame-dark": "color-mix(in srgb, var(--foreground) 62%, var(--card))" } as CSSProperties}
      >
        <div aria-hidden="true" className="absolute inset-y-0 inset-x-3">
          <svg viewBox={`0 0 ${VIEW_W} 100`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <path ref={(el) => void (paths.current[0] = el)} d={area} className="fill-(--su-line) [fill-opacity:0.07] dark:[fill-opacity:0.1]" />
            <path
              ref={(el) => void (paths.current[1] = el)}
              d={line}
              fill="none"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              className="stroke-(--su-line) [stroke-opacity:0.4] dark:stroke-(--su-line-dark) dark:[stroke-opacity:0.5]"
            />
          </svg>
        </div>
        <div
          ref={lit}
          aria-hidden="true"
          className="absolute inset-0"
          style={{ clipPath: `inset(0 calc(${100 - pctOf(initial.e)}% - ${EDGE}px + ${(pctOf(initial.e) / 100) * EDGE * 2}px) 0 calc(${pctOf(initial.s)}% + ${EDGE}px - ${(pctOf(initial.s) / 100) * EDGE * 2}px))` }}
        >
          <div className="absolute inset-y-0 inset-x-3">
            <svg viewBox={`0 0 ${VIEW_W} 100`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              <path ref={(el) => void (paths.current[2] = el)} d={area} className="fill-(--su-line) [fill-opacity:0.18] dark:[fill-opacity:0.24]" />
              <path ref={(el) => void (paths.current[3] = el)} d={line} fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" className="stroke-(--su-line) dark:stroke-(--su-line-dark)" />
            </svg>
          </div>
        </div>
        {live && points.length > 0 && (
          <span ref={dot} aria-hidden="true" className="pointer-events-none absolute right-3 z-20 size-2 translate-x-1/2 -translate-y-1/2" style={{ top: `${lastY}%` }}>
            {onScreen && !disabled && <span className="absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping motion-reduce:hidden" style={{ background: color }} />}
            <span className="absolute inset-0 rounded-full ring-2 ring-card" style={{ background: color }} />
          </span>
        )}
        {/* The frame, in tab order: the start edge (resize), the window body (pan), the end edge (resize). */}
        <div
          ref={startEl}
          role="slider"
          data-su-part="start"
          tabIndex={disabled ? -1 : 0}
          aria-label={`${label}, start`}
          aria-valuemin={startLo}
          aria-valuemax={values[1] - minSpan}
          aria-valuenow={values[0]}
          aria-valuetext={startText}
          aria-orientation="horizontal"
          aria-disabled={disabled || undefined}
          onKeyDown={(e) => onKeyDown("start", e)}
          className={edgeClass}
          style={boxW ? { left: 0 } : { left: `calc(${at(initial.s)} - ${HIT}px)` }}
        >
          <span aria-hidden="true" className={cn(handleClass, "right-0 rounded-l-[10px]")}>
            <span className="h-4 w-0.5 rounded-full bg-primary-foreground/85" />
          </span>
        </div>
        <div
          ref={body}
          role="slider"
          data-su-part="window"
          tabIndex={disabled ? -1 : 0}
          aria-label={`${label}, window`}
          aria-valuemin={min}
          aria-valuemax={max - span}
          aria-valuenow={values[0]}
          aria-valuetext={`${startText} to ${endText}`}
          aria-orientation="horizontal"
          aria-disabled={disabled || undefined}
          onKeyDown={(e) => onKeyDown("window", e)}
          className={cn("absolute top-0 left-0 h-full border-y-2 border-primary will-change-transform dark:border-(--su-frame-dark)", disabled ? "cursor-not-allowed" : handling ? "cursor-grabbing" : "cursor-grab", focusRing)}
          style={boxW ? { left: 0 } : { left: at(initial.s), width: `calc((100% - ${EDGE * 2}px) * ${(initial.e - initial.s) / domain})` }}
        />
        <div
          ref={endEl}
          role="slider"
          data-su-part="end"
          tabIndex={disabled ? -1 : 0}
          aria-label={`${label}, end`}
          aria-valuemin={values[0] + minSpan}
          aria-valuemax={endHi}
          aria-valuenow={values[1]}
          aria-valuetext={endText}
          aria-orientation="horizontal"
          aria-disabled={disabled || undefined}
          onKeyDown={(e) => onKeyDown("end", e)}
          className={edgeClass}
          style={boxW ? { left: 0 } : { left: at(initial.e) }}
        >
          <span aria-hidden="true" className={cn(handleClass, "left-0 rounded-r-[10px]")}>
            <span className="h-4 w-0.5 rounded-full bg-primary-foreground/85" />
          </span>
        </div>
      </div>
      {ticks && ticks.length > 0 && (
        <div aria-hidden="true" className="relative h-4 text-[12px] leading-4 text-muted-foreground">
          {shownTicks.map(({ tick, x }) => (
            <span key={`${tick.value}-${tick.label}`} className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: x }}>
              {tick.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default WindowRange;

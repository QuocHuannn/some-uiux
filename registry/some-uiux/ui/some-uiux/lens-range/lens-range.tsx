"use client";
/** @registry name="lens-range" type="ui" title="Lens Range" description="Two-thumb range over a comb of ticks with a fisheye under each thumb, magnetic named stops, and value pills that merge into one when the thumbs get close." */
/**
 * Two thumbs over a comb of fine ticks. Each thumb carries a fisheye: ticks close to it fan out and grow taller while
 * the order never changes. The effect is faint when idle, stronger under the mouse or keyboard focus, and strongest in
 * a drag; ticks between the thumbs are tinted with the primary color. Named stops pull a dragged thumb in, pin the value
 * to the stop, then release it with a little hop once the pointer has moved far enough. Each thumb has a pill above it
 * that lags behind on a spring and resizes to its text; when the two pills would collide they melt into a single pill
 * showing the whole span. A single requestAnimationFrame loop runs all springs and idles once everything is still.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, isSettled, prefersReducedMotion, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion";

export type LensRangeValue = [number, number];

export interface LensRangePreset {
  value: number;
  label: string;
}

export interface LensRangeProps {
  /** Heading shown over the ticks; also the group's accessible name and the base of the default thumb names. */
  label?: string;
  value?: LensRangeValue;
  /** Default: from a quarter to three quarters of min…max. */
  defaultValue?: LensRangeValue;
  /** Fires for every new pair of values, while dragging too. */
  onValueChange?: (value: LensRangeValue) => void;
  /** Fires when an interaction ends: pointer up, a key press or a stop button. */
  onValueCommit?: (value: LensRangeValue) => void;
  min?: number;
  max?: number;
  /** Grid spacing measured from min. Stops are exempt: a stop between grid values is kept as is. */
  step?: number;
  /** Jump used by PageUp, PageDown and Shift+arrow. Default: one tenth of max − min, rounded to the grid. */
  largeStep?: number;
  /** Minimum gap between the thumbs, counted in grid steps. Default 0, so they can touch. */
  minStepsBetweenThumbs?: number;
  /** Named stops: a dot on the track, a button below it, and a magnetic pull while dragging. */
  presets?: readonly LensRangePreset[];
  /** Radius of each stop's pull in px; 0 disables the pull but keeps the buttons. */
  magnet?: number;
  /** Text for the pills, the stop buttons and aria-valuetext; short strings such as "5:10" fit best. */
  formatValue?: (value: number) => string;
  /** Screen reader names for the low and high thumb. Default "<label>, minimum" and "<label>, maximum". */
  thumbLabels?: [string, string];
  /** Adds two hidden inputs for forms, `name[0]` and `name[1]`. */
  name?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** Tick pitch (px), the reach of the spread and of the swell (px, a Gaussian sigma each), and how strong each one gets at full lens. */
const PITCH = 7;
const SPREAD_SIGMA = 22;
const SWELL_SIGMA = 14;
const SPREAD = 0.8;
const SWELL = 1.5;
/** Lens strength at rest, on hover or keyboard focus, and while dragging. */
const LENS_REST = 0.3;
const LENS_HOVER = 0.65;
const LENS_DRAG = 1;
/** The pill height, its cap (half the height), its side padding and the gap below which two pills fuse (with a wider gap to split again). */
const PILL_H = 26;
const CAP = PILL_H / 2;
const PILL_PAD = 10;
const FUSE_AT = 4;
const SPLIT_AT = 12;
/** Half the thumb: the track is inset by it so a thumb at either end stays inside. */
const INSET = 11;
/** The speed (% of the track per second) a key press at a limit nudges the thumb with. */
const BUMP = 60;

/** Thumbs: critically damped, settle in about 200ms. */
const THUMB_SPRING: SpringConfig = { stiffness: 685, damping: 52 };
/** The lens opening and closing. */
const LENS_SPRING: SpringConfig = { stiffness: 260, damping: 30, rest: 0.002 };
/** Bubbles trail their thumb a little underdamped, so they lag and settle with a hint of sway. */
const BUBBLE_SPRING: SpringConfig = { stiffness: 520, damping: 34, rest: 0.05 };
/** Fusing and splitting, and a pill's width finding its new text. */
const FUSE_SPRING: SpringConfig = { stiffness: 420, damping: 38, rest: 0.002 };
const WIDTH_SPRING: SpringConfig = { stiffness: 380, damping: 34, rest: 0.05 };

type Spring = { x: number; v: number; to: number; cfg: SpringConfig };
const spring = (x: number, cfg: SpringConfig): Spring => ({ x, v: 0, to: x, cfg });
const place = (s: Spring, x: number) => {
  s.x = x;
  s.to = x;
  s.v = 0;
};

/** How many ticks a scale `w` px wide draws: about one per PITCH px, never fewer than 13. */
const tickCount = (w: number) => (w ? Math.max(12, Math.round(w / PITCH)) + 1 : 0);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const decimalsOf = (v: number) => {
  const s = String(v);
  return s.includes("e-") ? Number(s.split("e-")[1]) : (s.split(".")[1] ?? "").length;
};

type Drag = { id: number; index: number | null; grab: number; x: number; glide: boolean; held: number | null; touch: boolean };

export function LensRange({
  label = "Range",
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max: maxProp = 100,
  step: stepProp = 1,
  largeStep,
  minStepsBetweenThumbs = 0,
  presets = [],
  magnet = 16,
  formatValue,
  thumbLabels,
  name,
  disabled = false,
  id,
  className,
}: LensRangeProps) {
  const labelId = `${useId()}-label`;
  const max = Math.max(maxProp, min);
  const span = max - min || 1;
  const step = stepProp > 0 ? stepProp : 1;
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const gap = Math.min(Math.max(0, minStepsBetweenThumbs) * step, max - min);
  const big = Math.max(step, Math.round((largeStep ?? span / 10) / step) * step);
  const snap = (v: number) => Number((min + Math.round((v - min) / step) * step).toFixed(decimals));
  const lowOf = (i: number, cur: LensRangeValue) => (i === 1 ? cur[0] + gap : min);
  const highOf = (i: number, cur: LensRangeValue) => (i === 0 ? cur[1] - gap : max);
  const limit = (i: number, v: number, cur: LensRangeValue) => clamp(v, lowOf(i, cur), highOf(i, cur));
  const settle = (i: number, v: number, cur: LensRangeValue) => limit(i, snap(clamp(v, min, max)), cur);
  const normal = (v: LensRangeValue | undefined): LensRangeValue => {
    const a = clamp(v?.[0] ?? snap(min + span / 4), min, max);
    const b = clamp(v?.[1] ?? snap(min + (span * 3) / 4), min, max);
    return a <= b ? [a, b] : [b, a];
  };
  const [own, setOwn] = useState<LensRangeValue>(() => normal(defaultValue));
  const values = value === undefined ? own : normal(value);
  const format = formatValue ?? ((v: number) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const pct = (v: number) => ((v - min) / span) * 100;
  const names = thumbLabels ?? [`${label}, minimum`, `${label}, maximum`];
  const texts = [format(values[0]), format(values[1]), values[0] === values[1] ? format(values[0]) : `${format(values[0])} – ${format(values[1])}`];
  const textKey = texts.join("\u0000");

  const inner = useRef<HTMLDivElement>(null);
  const width = useRef(0);
  const [measured, setMeasured] = useState(0);
  const ticks = useRef<(HTMLSpanElement | null)[]>([]);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const thumbs = useRef<(HTMLDivElement | null)[]>([]);
  const fill = useRef<HTMLDivElement>(null);
  /** Per pill (0, 1): left cap, middle, right cap, tail; then the three texts (0, 1, fused). */
  const pills = useRef<(HTMLElement | SVGSVGElement | null)[][]>([[], []]);
  const textEls = useRef<(HTMLSpanElement | null)[]>([]);
  const textW = useRef([0, 0, 0]);
  const presetEls = useRef<(HTMLButtonElement | null)[]>([]);

  const [initial] = useState(() => [pct(values[0]), pct(values[1])]);
  const springs = useRef({
    pos: [spring(initial[0]!, THUMB_SPRING), spring(initial[1]!, THUMB_SPRING)],
    lens: [spring(LENS_REST, LENS_SPRING), spring(LENS_REST, LENS_SPRING)],
    bubble: [spring(0, BUBBLE_SPRING), spring(0, BUBBLE_SPRING)],
    fuse: spring(0, FUSE_SPRING),
    width: [spring(0, WIDTH_SPRING), spring(0, WIDTH_SPRING), spring(0, WIDTH_SPRING)],
  });
  const goal = useRef(initial.slice());
  const latest = useRef(values);
  const drag = useRef<Drag | null>(null);
  const hover = useRef<number | null>(null);
  const keyFocus = useRef<number | null>(null);
  const raf = useRef(0);
  const last = useRef(0);
  const ready = useRef(false);
  const [dragging, setDragging] = useState<number | null>(null);
  const [front, setFront] = useState(1);

  const px = (p: number) => (p / 100) * width.current;

  /** Every DOM write of a frame, from the springs' current values. */
  const paint = () => {
    const W = width.current;
    if (!W) return;
    const S = springs.current;
    const t = [px(S.pos[0]!.x), px(S.pos[1]!.x)];
    const k = [S.lens[0]!.x, S.lens[1]!.x];
    layers.current.forEach((el, i) => {
      if (el) el.style.transform = `translate3d(${(S.pos[i]!.x - 100).toFixed(3)}%, 0, 0)`;
    });
    const lo = Math.min(t[0]!, t[1]!);
    const hi = Math.max(t[0]!, t[1]!);
    if (fill.current) fill.current.style.transform = `translate3d(${lo.toFixed(2)}px, 0, 0) scaleX(${Math.max(0, hi - lo).toFixed(2)})`;

    // The lens: each tick is pushed away from each thumb by a Gaussian weighted offset (spreading those near it, gathering
    // those further out, never reordering them) and swells on a narrower Gaussian.
    const n = tickCount(W);
    for (let j = 0; j < n; j++) {
      const el = ticks.current[j];
      if (!el) continue;
      const x = n > 1 ? (j / (n - 1)) * W : 0;
      let dx = 0;
      let swell = 0;
      for (let i = 0; i < 2; i++) {
        const u = x - t[i]!;
        dx += k[i]! * SPREAD * u * Math.exp((-u * u) / (2 * SPREAD_SIGMA * SPREAD_SIGMA));
        swell = Math.max(swell, k[i]! * Math.exp((-u * u) / (2 * SWELL_SIGMA * SWELL_SIGMA)));
      }
      const at = x + dx;
      const inside = at >= lo - 0.5 && at <= hi + 0.5;
      el.style.transform = `translate3d(${dx.toFixed(2)}px, 0, 0) scaleY(${(1 + SWELL * swell).toFixed(3)})`;
      el.style.opacity = inside ? "1" : (0.3 + 0.55 * swell).toFixed(3);
      if (inside !== (el.dataset.in === "")) {
        if (inside) el.dataset.in = "";
        else delete el.dataset.in;
      }
    }

    // Bubbles: two pills of a left cap, a stretched middle and a right cap each, kept inside the component, that slide
    // into one pill around the fused text while `fuse` runs from 0 to 1.
    const w = [S.width[0]!.x, S.width[1]!.x, S.width[2]!.x];
    const lim = (c: number, pw: number) => clamp(c, pw / 2 - INSET, W + INSET - pw / 2);
    const c = [lim(S.bubble[0]!.x, w[0]!), lim(S.bubble[1]!.x, w[1]!)];
    const cm = lim((c[0]! + c[1]!) / 2, w[2]!);
    const m = clamp(S.fuse.x, 0, 1);
    const edges: [number, number][] = [
      [lerp(c[0]! - w[0]! / 2, cm - w[2]! / 2, m), lerp(c[0]! + w[0]! / 2, cm + CAP, m)],
      [lerp(c[1]! - w[1]! / 2, cm - CAP, m), lerp(c[1]! + w[1]! / 2, cm + w[2]! / 2, m)],
    ];
    edges.forEach(([l, r], i) => {
      const [capL, mid, capR, tail] = pills.current[i] ?? [];
      const right = Math.max(r, l + PILL_H);
      if (capL) capL.style.transform = `translate3d(${l.toFixed(2)}px, 0, 0)`;
      // The middle reaches 2px into each cap (where a cap is still nearly full height) so no antialiased seam shows.
      if (mid) mid.style.transform = `translate3d(${(l + CAP - 2).toFixed(2)}px, 0, 0) scaleX(${Math.max(0, right - l - PILL_H + 4).toFixed(2)})`;
      if (capR) capR.style.transform = `translate3d(${(right - CAP).toFixed(2)}px, 0, 0)`;
      if (tail) tail.style.transform = `translate3d(${(clamp(t[i]!, l + CAP - 2, right - CAP + 2) - 5).toFixed(2)}px, 0, 0)`;
    });
    const fade = [clamp(1 - 2 * m, 0, 1), clamp(2 * m - 1, 0, 1)];
    textEls.current.forEach((el, i) => {
      if (!el) return;
      const center = i === 2 ? cm : ((edges[i]![0] + edges[i]![1]) / 2) * (1 - m) + cm * m;
      // Whole pixels keep the text crisp on its layer.
      el.style.transform = `translate3d(${Math.round(center - textW.current[i]! / 2)}px, 0, 0)`;
      el.style.opacity = String(i === 2 ? fade[1] : fade[0]);
    });
  };

  const lensGoal = (i: number) => (disabled ? LENS_REST : drag.current?.index === i ? LENS_DRAG : hover.current === i || keyFocus.current === i ? LENS_HOVER : LENS_REST);

  /** One frame of every spring. The bubbles chase where the thumbs are drawn, and the pills fuse from that geometry. */
  const frame = (now: number) => {
    const S = springs.current;
    const W = width.current;
    const reduced = prefersReducedMotion();
    const dt = Math.min(64, now - last.current);
    last.current = now;
    let moving = false;
    const advance = (s: Spring) => {
      if (reduced) return place(s, s.to);
      const next = stepSpring(s, s.to, dt, s.cfg);
      if (isSettled(next, s.to, s.cfg)) return place(s, s.to);
      s.x = next.x;
      s.v = next.v;
      moving = true;
    };
    S.pos.forEach((s, i) => {
      advance(s);
      const d = drag.current;
      // A press away from a thumb glides it under the finger; once it has caught up it follows 1:1.
      if (d?.glide && d.index === i && Math.abs(s.x - s.to) < 0.4) d.glide = false;
    });
    S.lens.forEach((s, i) => {
      s.to = lensGoal(i);
      advance(s);
    });
    S.bubble.forEach((s, i) => {
      s.to = px(S.pos[i]!.x);
      advance(s);
    });
    S.width.forEach(advance);
    if (W) {
      const w = [S.width[0]!.x, S.width[1]!.x];
      const lim = (c: number, pw: number) => clamp(c, pw / 2 - INSET, W + INSET - pw / 2);
      const space = lim(S.bubble[1]!.to, w[1]!) - w[1]! / 2 - (lim(S.bubble[0]!.to, w[0]!) + w[0]! / 2);
      if (space < FUSE_AT) S.fuse.to = 1;
      else if (space > SPLIT_AT) S.fuse.to = 0;
    }
    advance(S.fuse);
    paint();
    raf.current = moving || drag.current?.index != null ? requestAnimationFrame(frame) : 0;
  };

  const kick = () => {
    if (raf.current || typeof window === "undefined") return;
    last.current = performance.now();
    raf.current = requestAnimationFrame(frame);
  };

  // Width: ticks follow it (about one every 7px) and the preset labels are laid out again.
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const read = () => {
      const W = el.clientWidth;
      if (W === width.current) return;
      const first = !width.current;
      width.current = W;
      setMeasured(W);
      const S = springs.current;
      if (first) S.bubble.forEach((s, i) => place(s, px(S.pos[i]!.x)));
      else S.bubble.forEach((s, i) => place(s, px(S.pos[i]!.to)));
      paint();
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
    // paint and px read refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  // New text: read the three text widths once and spring each pill to fit (at once the first time).
  useLayoutEffect(() => {
    const S = springs.current;
    textEls.current.forEach((el, i) => {
      const tw = el?.offsetWidth ?? 0;
      textW.current[i] = tw;
      const target = Math.max(PILL_H + 12, tw + PILL_PAD * 2);
      if (ready.current) S.width[i]!.to = target;
      else place(S.width[i]!, target);
    });
    if (!ready.current) {
      ready.current = true;
      const W = width.current;
      if (W) {
        const w = S.width.map((s) => s.x);
        const lim = (c: number, pw: number) => clamp(c, pw / 2 - INSET, W + INSET - pw / 2);
        const space = lim(S.bubble[1]!.x, w[1]!) - w[1]! / 2 - (lim(S.bubble[0]!.x, w[0]!) + w[0]! / 2);
        place(S.fuse, space < FUSE_AT ? 1 : 0);
      }
    }
    // Paint before the browser does, so new ticks never show a frame without the lens.
    paint();
    kick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textKey, measured]);

  // Values from outside a drag (keys, presets, props, a reset) glide each thumb there from wherever it is drawn.
  useLayoutEffect(() => {
    latest.current = values;
    values.forEach((v, i) => {
      const target = pct(v);
      if (drag.current?.index === i || goal.current[i] === target) return;
      goal.current[i] = target;
      springs.current.pos[i]!.to = target;
      kick();
    });
  });

  // Preset labels sit under their stops and are nudged apart (and inside the component) when they would overlap. Until
  // measured they are centred on their stops by CSS; once measured their places are written to the DOM.
  const presetKey = presets.map((p) => `${p.value}:${p.label}`).join("|");
  useLayoutEffect(() => {
    const W = measured;
    if (!W || !presets.length) return;
    const ws = presets.map((_, i) => presetEls.current[i]?.offsetWidth ?? 0);
    const order = presets.map((p, i) => ({ i, c: (pct(clamp(p.value, min, max)) / 100) * W })).sort((a, b) => a.c - b.c);
    const left = new Array<number>(presets.length).fill(0);
    let edge = -Infinity;
    for (const { i, c } of order) {
      left[i] = Math.max(c - ws[i]! / 2, edge + 6);
      edge = left[i]! + ws[i]!;
    }
    edge = W + INSET;
    for (const { i } of [...order].reverse()) {
      left[i] = Math.min(left[i]!, edge - ws[i]!);
      edge = left[i]! - 6;
    }
    edge = -INSET;
    for (const { i } of order) {
      left[i] = Math.max(left[i]!, edge);
      edge = left[i]! + ws[i]! + 6;
    }
    presetEls.current.forEach((el, i) => {
      if (!el || left[i] === undefined) return;
      el.style.left = `${left[i]}px`;
      el.style.translate = "0";
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measured, presetKey, min, max, textKey]);

  const commit = (next: LensRangeValue) => {
    const cur = latest.current;
    if (cur[0] === next[0] && cur[1] === next[1]) return;
    latest.current = next;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const setOne = (i: number, v: number) => commit(i === 0 ? [v, latest.current[1]] : [latest.current[0], v]);

  /** A short pop on a preset label and its stop when a thumb is caught by it or sent to it. */
  const pulse = (k: number) => {
    const el = presetEls.current[k];
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
    el.animate([{ transform: "scale(1)" }, { transform: "scale(1.1)", offset: 0.35 }, { transform: "scale(1)" }], { duration: 320, easing: EASE.out }).finished?.catch(() => {});
  };

  const pointAt = (clientX: number) => {
    const r = inner.current?.getBoundingClientRect();
    return r ? ((clientX - r.left) / (r.width || 1)) * 100 : 0;
  };

  /** The dragged thumb's place for raw position `at` (%): inside a preset's reach it lingers near it and takes its exact value. */
  const follow = (d: Drag, at: number) => {
    const i = d.index;
    if (i === null) return;
    const cur = latest.current;
    const W = width.current || 1;
    const raw = clamp(at - d.grab, pct(lowOf(i, cur)), pct(highOf(i, cur)));
    let placed = raw;
    let held: number | null = null;
    if (magnet > 0) {
      let best = Infinity;
      presets.forEach((p, k) => {
        if (p.value < lowOf(i, cur) || p.value > highOf(i, cur)) return;
        const u = ((raw - pct(p.value)) / 100) * W;
        if (Math.abs(u) < magnet && Math.abs(u) < best) {
          best = Math.abs(u);
          held = k;
          placed = pct(p.value) + ((Math.sign(u) * magnet * 0.55 * (Math.abs(u) / magnet) ** 2) / W) * 100;
        }
      });
    }
    const s = springs.current.pos[i]!;
    if (d.glide && !prefersReducedMotion()) s.to = placed;
    else place(s, placed);
    if (held !== null && held !== d.held) {
      pulse(held);
      if (d.touch) navigator.vibrate?.(8);
    }
    d.held = held;
    const next = held !== null ? presets[held]!.value : settle(i, (raw / 100) * span + min, cur);
    goal.current[i] = pct(next);
    setOne(i, next);
    kick();
  };

  const begin = (d: Drag, i: number, at: number, press: boolean) => {
    const s = springs.current.pos[i]!;
    d.index = i;
    d.grab = press ? 0 : at - s.x;
    d.glide = press;
    setDragging(i);
    setFront(i);
    grabFocus(i);
    follow(d, at);
  };

  /** A pressed thumb takes focus without a ring; one still holding keyboard focus is blurred first so its ring goes. */
  const grabFocus = (i: number) => {
    const el = thumbs.current[i];
    if (!el) return;
    if (document.activeElement === el) el.blur();
    el.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  };

  const nearest = (at: number, cur: LensRangeValue) => {
    const a = Math.abs(at - pct(cur[0]));
    const b = Math.abs(at - pct(cur[1]));
    return a === b ? (at < pct(cur[0]) ? 0 : 1) : a < b ? 0 : 1;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // The stop buttons sit inside this area but are plain buttons: a press on one must not start a drag.
    if (disabled || e.button !== 0 || !e.isPrimary || (e.target as Element).closest("button")) return;
    const at = pointAt(e.clientX);
    const grabbed = (e.target as HTMLElement).closest<HTMLElement>("[data-su-thumb]");
    const cur = latest.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    const d: Drag = { id: e.pointerId, index: null, grab: 0, x: e.clientX, glide: false, held: null, touch: e.pointerType === "touch" };
    drag.current = d;
    // Stacked thumbs wait for the first movement to decide which one the pointer means.
    if (grabbed && cur[1] - cur[0] <= gap) {
      grabFocus(Number(grabbed.dataset.suIndex));
      return;
    }
    begin(d, grabbed ? Number(grabbed.dataset.suIndex) : nearest(at, cur), at, !grabbed);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const at = pointAt(e.clientX);
    if (d.index === null) {
      const dx = e.clientX - d.x;
      if (Math.abs(dx) < 2) return;
      const i = dx < 0 ? 0 : 1;
      d.index = i;
      d.grab = at - (dx / (width.current || 1)) * 100 - springs.current.pos[i]!.x;
      setDragging(i);
      setFront(i);
      grabFocus(i);
    }
    follow(d, at);
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.index === null) return;
    // The thumb settles onto the value it chose: the grid, or the exact preset that held it.
    const i = d.index;
    const target = pct(latest.current[i]!);
    goal.current[i] = target;
    springs.current.pos[i]!.to = target;
    setDragging(null);
    kick();
    onValueCommit?.(latest.current);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const cur = latest.current;
    const now = cur[i];
    const moves: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 2, PageDown: -2 };
    let wanted: number;
    if (e.key === "Home") wanted = lowOf(i, cur);
    else if (e.key === "End") wanted = highOf(i, cur);
    else if (e.key in moves) {
      const dir = Math.sign(moves[e.key]!);
      // From a preset off the grid, one step lands on the next grid value that way.
      const base = snap(now) === now ? now : dir > 0 ? snap(now - step / 2 + 1e-9) : snap(now + step / 2 - 1e-9);
      wanted = base + dir * (Math.abs(moves[e.key]!) === 2 || e.shiftKey ? big : step);
    } else return;
    e.preventDefault();
    setFront(i);
    const next = e.key === "Home" || e.key === "End" ? limit(i, wanted, cur) : settle(i, wanted, cur);
    if (next === now) {
      const toward = Math.sign(wanted - now);
      const s = springs.current.pos[i]!;
      if (toward && !prefersReducedMotion()) {
        s.v = toward * BUMP;
        kick();
      }
      return;
    }
    setOne(i, next);
    onValueCommit?.(latest.current);
  };

  const choose = (k: number) => {
    if (disabled) return;
    const p = presets[k];
    if (!p) return;
    const cur = latest.current;
    const i = nearest(pct(p.value), cur);
    setFront(i);
    pulse(k);
    setOne(i, limit(i, p.value, cur));
    onValueCommit?.(latest.current);
  };

  const n = tickCount(measured);
  const overlap = measured > 0 && ((pct(values[1]) - pct(values[0])) / 100) * measured < 22;
  const pill = "absolute top-0 left-0 h-[26px] bg-foreground will-change-transform";

  return (
    <div
      id={id}
      role="group"
      aria-labelledby={labelId}
      aria-disabled={disabled || undefined}
      className={cn("grid w-full min-w-0 gap-1.5 text-[13px] select-none", disabled && "opacity-50", className)}
    >
      <span id={labelId} className="min-w-0 font-medium">
        {label}
      </span>
      {/* The scale is a value axis: it runs left to right in every writing direction. */}
      <div
        dir="ltr"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        onMouseDown={(e) => {
          if (!(e.target as Element).closest("button")) e.preventDefault();
        }}
        className={cn("relative touch-pan-y [-webkit-tap-highlight-color:transparent]", disabled ? "cursor-not-allowed" : dragging !== null ? "cursor-grabbing" : "cursor-pointer")}
      >
        <div ref={inner} className="relative mx-[11px]">
          {/* Bubbles */}
          <div aria-hidden="true" className={cn("relative h-[34px]", !measured && "invisible")}>
            {[0, 1].map((i) => (
              <div key={i} className="contents">
                <span ref={(el) => void (pills.current[i]![0] = el)} className={cn(pill, "w-[13px] rounded-l-full")} />
                <span ref={(el) => void (pills.current[i]![1] = el)} className={cn(pill, "w-px origin-left")} />
                <span ref={(el) => void (pills.current[i]![2] = el)} className={cn(pill, "w-[13px] rounded-r-full")} />
                <svg ref={(el) => void (pills.current[i]![3] = el)} viewBox="0 0 10 6" className="absolute top-[25px] left-0 h-1.5 w-2.5 fill-foreground will-change-transform">
                  <path d="M0 0h10L5.8 5.2a1 1 0 0 1-1.6 0z" />
                </svg>
              </div>
            ))}
            {texts.map((t, i) => (
              <span
                key={i}
                ref={(el) => void (textEls.current[i] = el)}
                className="absolute top-0 left-0 text-[12.5px] leading-[26px] font-medium whitespace-nowrap text-background tabular-nums will-change-[transform,opacity]"
              >
                {t}
              </span>
            ))}
          </div>
          {/* Ticks */}
          <div aria-hidden="true" className="relative h-7">
            {Array.from({ length: n }, (_, j) => (
              <span
                key={`${n}-${j}`}
                ref={(el) => void (ticks.current[j] = el)}
                className="absolute bottom-1 h-2.5 w-0.5 origin-bottom -translate-x-1/2 rounded-full bg-foreground will-change-transform data-[in]:bg-primary"
                style={{ left: `${n > 1 ? (j / (n - 1)) * 100 : 0}%` }}
              />
            ))}
          </div>
          {/* Track, stops and thumbs */}
          <div className="relative h-8">
            <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-[color-mix(in_srgb,var(--foreground)_14%,transparent)]" />
            <div ref={fill} aria-hidden="true" className="absolute top-1/2 left-0 h-0.5 w-px origin-left -translate-y-1/2 bg-primary will-change-transform" style={{ transform: "scaleX(0)" }} />
            {presets.map((p, k) => {
              const on = values[0] === p.value || values[1] === p.value;
              return (
                <span
                  key={`${p.value}-${k}`}
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1/2 size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[scale,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                    on ? "scale-[1.4] bg-primary" : "bg-[color-mix(in_srgb,var(--foreground)_45%,transparent)]",
                  )}
                  style={{ left: `${pct(clamp(p.value, min, max))}%` }}
                />
              );
            })}
            {values.map((v, i) => (
              <div
                key={i}
                ref={(el) => void (layers.current[i] = el)}
                className="pointer-events-none absolute inset-0 will-change-transform"
                style={{ transform: `translate3d(${initial[i]! - 100}%, 0, 0)`, zIndex: front === i ? 2 : 1 }}
              >
                <div
                  ref={(el) => void (thumbs.current[i] = el)}
                  role="slider"
                  data-su-thumb=""
                  data-su-index={i}
                  tabIndex={disabled ? -1 : 0}
                  aria-label={names[i]}
                  aria-valuemin={lowOf(i, values)}
                  aria-valuemax={highOf(i, values)}
                  aria-valuenow={v}
                  aria-valuetext={format(v)}
                  aria-orientation="horizontal"
                  aria-disabled={disabled || undefined}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse" || disabled) return;
                    hover.current = i;
                    kick();
                  }}
                  onPointerLeave={() => {
                    if (hover.current !== i) return;
                    hover.current = null;
                    kick();
                  }}
                  onFocus={(e) => {
                    if (!e.currentTarget.matches(":focus-visible")) return;
                    keyFocus.current = i;
                    kick();
                  }}
                  onBlur={() => {
                    if (keyFocus.current !== i) return;
                    keyFocus.current = null;
                    kick();
                  }}
                  className={cn(
                    "pointer-events-auto absolute top-1/2 right-0 size-[22px] translate-x-1/2 -translate-y-1/2 touch-pan-y rounded-full bg-card dark:bg-[color-mix(in_srgb,var(--foreground)_94%,var(--card))]",
                    "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent),0_1px_3px_rgb(0_0_0/0.18),0_2px_8px_rgb(0_0_0/0.08)]",
                    "transition-[scale,box-shadow] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
                    "before:absolute before:-inset-[11px] before:rounded-full",
                    disabled
                      ? "cursor-not-allowed"
                      : dragging === i
                        ? "scale-[1.12] cursor-grabbing shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--foreground)_55%,transparent),0_2px_6px_rgb(0_0_0/0.2)] motion-reduce:scale-100"
                        : "cursor-grab",
                    // Thumbs closer than their own size read as one: the one behind drops its ring so no double outline shows.
                    overlap && front !== i && dragging !== i && "shadow-none",
                    focusRing,
                  )}
                />
              </div>
            ))}
          </div>
          {presets.length > 0 && (
            <div className="relative h-7">
              {presets.map((p, k) => (
                <button
                  key={`${p.value}-${k}`}
                  ref={(el) => void (presetEls.current[k] = el)}
                  type="button"
                  disabled={disabled}
                  aria-label={`${p.label}, ${format(p.value)}`}
                  onClick={() => choose(k)}
                  className={cn(
                    "absolute top-0 h-7 rounded-md px-1.5 text-[12.5px] whitespace-nowrap text-muted-foreground transition-colors duration-(--su-dur) hover:text-foreground disabled:cursor-not-allowed disabled:hover:text-muted-foreground",
                    (values[0] === p.value || values[1] === p.value) && "text-foreground",
                    "focus:outline-none",
                    focusRing,
                  )}
                  style={{ left: `${pct(clamp(p.value, min, max))}%`, translate: "-50% 0" }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {name && values.map((v, i) => <input key={i} type="hidden" name={`${name}[${i}]`} value={v} disabled={disabled} />)}
    </div>
  );
}

export default LensRange;

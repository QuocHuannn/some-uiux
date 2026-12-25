"use client";
/** @registry name="elastic-slider" type="ui" title="Elastic Slider" description="A single value slider made of something that gives: the thumb swells under the finger, the track stretches like rubber past either end and springs back with the release speed, a value tag sways off the thumb and marks act as detents the thumb clicks into. Horizontal or vertical." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/elastic-slider/elastic-slider.tsx via https://uiarc.dev/r/elastic-slider.json (fetched 2026-12-15).

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, createSpring, prefersReducedMotion, rubberBand, type SpringHandle } from "@/lib/some-uiux/motion";

export interface ElasticSliderMark {
  value: number;
  /** Printed under the track (beside a vertical one). A mark without a label is a detent and a dot only. */
  label?: ReactNode;
}

export interface ElasticSliderProps {
  /** Visible label above the track; it also names the thumb. */
  label: ReactNode;
  value?: number;
  defaultValue?: number;
  /** Every change, each step of a drag included. */
  onValueChange?: (value: number) => void;
  /** Once a drag is released, a key changes the value or a mark label is clicked. */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** PageUp, PageDown and Shift with an arrow move this far. Default a tenth of the range, on the step grid. */
  largeStep?: number;
  /** Detents: a dragged thumb clicks into each one and holds for a few pixels before letting go. Labels print under the track. */
  marks?: (number | ElasticSliderMark)[];
  /** The readout, the value tag and the spoken value. */
  formatValue?: (value: number) => string;
  /** Hide the readout beside the label. The tag by the thumb still shows while dragging or using keys. */
  hideValue?: boolean;
  /** "vertical" stands the track up: up raises the value, the tag sits beside the thumb and mark labels on the other side. Default "horizontal". */
  orientation?: "horizontal" | "vertical";
  /** Length of a vertical track with its ends (px or any CSS length). Default 180. A horizontal slider fills its width. */
  length?: number | string;
  /** Icons at either end (the start is the bottom of a vertical slider). The one on the side being pulled past its limit is pushed outward with the band. */
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  /** Adds a hidden input for forms. */
  name?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** Most px the band stretches past a limit, the px reach of a detent, and the speed (px/s) a key press at a limit hits the wall with. */
const STRETCH = 26;
const DETENT_PX = 7;
const BUMP = 260;
/** The thumb (24px) and how long the tag lingers after a release. */
const THUMB = 24;
const LINGER = 700;
/** From the middle of a vertical track to the tag beside the thumb, px. */
const TAG_GAP = 24;
/** The thumb and the catch-up glide: critically damped, settles in about 200ms, no overshoot. */
const THUMB_SPRING = { stiffness: 685, damping: 52 };
/** The stretch lets go with more life than anything else: it is the one thing the hand threw, and the bounce is the point. */
const SNAP_BACK = { stiffness: 110, damping: 12, rest: 0.05 };
/** The tag trails the thumb on a soft spring, so it lags more the faster the thumb goes. */
const TAG_SPRING = { stiffness: 420, damping: 30, mass: 0.7 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const decimalsOf = (v: number) => {
  const s = String(v);
  return s.includes("e-") ? Number(s.split("e-")[1]) : (s.split(".")[1] ?? "").length;
};

/** Values in a right-to-left script read in their own direction; numbers and Latin text stay left to right in any page. */
const RTL_TEXT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

type Drag = { id: number; grab: number; samples: { t: number; p: number; o: number }[]; detent: number | null; edge: number; touch: boolean };

/**
 * A single value slider that stretches. The thumb follows the pointer 1:1; pulled past an end the band stretches (and
 * thins) with growing resistance and springs back with the release speed; marks are detents the thumb clicks into with a
 * pop of the tick (and a short vibration on touch); a value tag hangs over the thumb while dragging or keying and sways
 * with its speed. Arrows step, Shift+arrows, PageUp and PageDown take large steps, Home and End go to the ends; a key at
 * a limit bumps the band. `orientation="vertical"` turns the same slider upright. Every moving part is written as a transform from closed-form springs, never React state per frame.
 */
export function ElasticSlider({
  label,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step: stepProp = 1,
  largeStep,
  marks,
  formatValue,
  hideValue = false,
  orientation = "horizontal",
  length = 180,
  startIcon,
  endIcon,
  name,
  disabled = false,
  id,
  className,
}: ElasticSliderProps) {
  const labelId = `${useId()}-label`;
  const vertical = orientation === "vertical";
  const step = stepProp > 0 ? stepProp : 1;
  const hi = Math.max(min, max);
  const span = hi - min || 1;
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const snap = (v: number) => clamp(Number((min + Math.round((v - min) / step) * step).toFixed(decimals)), min, hi);
  const [own, setOwn] = useState(() => snap(defaultValue ?? min));
  const current = value === undefined ? own : clamp(value, min, hi);
  const format = formatValue ?? ((v: number) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  // A locked slider (min equal to max) shows its one value as full, not as an empty track that reads like zero.
  const pct = (v: number) => (hi === min ? 100 : ((v - min) / span) * 100);
  const valueAt = (p: number) => min + (p / 100) * span;
  const markList = (marks ?? []).map((m) => (typeof m === "number" ? { value: m } : m)).filter((m) => m.value >= min && m.value <= hi);

  const root = useRef<HTMLDivElement>(null);
  const labelEl = useRef<HTMLSpanElement>(null);
  /** Right to left: the control is mirrored as a whole, so all the motion below stays in logical terms; only the pointer, the arrows and the outside icons need flipping. */
  const rtl = useRef(false);
  const tagShown = useRef(false);
  const rail = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const thumbLayer = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const tagAnchor = useRef<HTMLSpanElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const startEl = useRef<HTMLSpanElement>(null);
  const endEl = useRef<HTMLSpanElement>(null);
  const ticks = useRef(new Map<number, HTMLSpanElement>());
  /** The axis, for the painting below, which the springs call long after the render that made them. */
  const upright = useRef(vertical);
  /** The rail's length along the axis, and the tag's. */
  const rails = useRef(1);
  const tagSize = useRef(0);
  /** A vertical slider's tag sits at the end side, unless the page edge is there. */
  const [tagBefore, setTagBefore] = useState(false);
  const latest = useRef(current);
  // The server and first paint place the thumb here; afterwards only the springs write these transforms, so React never rewrites them mid drag.
  const [initialPct] = useState(() => pct(current));
  const goal = useRef(initialPct);
  const drag = useRef<Drag | null>(null);
  const linger = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const springs = useRef<{ pos: SpringHandle; lag: SpringHandle; over: SpringHandle; press: SpringHandle; tag: SpringHandle } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [keyed, setKeyed] = useState(false);
  const [lingering, setLingering] = useState(false);

  /** A move along the axis, in px or %: to the right, or up. */
  const along = (v: string) => (upright.current ? `translate3d(0, calc(-1 * ${v}), 0)` : `translate3d(calc(${v}), 0, 0)`);

  /** The tag: centred on the trailing position, held inside the component at both ends, swinging with its own speed. */
  const paintTag = () => {
    const s = springs.current;
    const anchor = tagAnchor.current;
    if (!s || !anchor) return;
    const w = rails.current;
    const half = tagSize.current / 2;
    const lo = half - THUMB / 2;
    const top = w + THUMB / 2 - half;
    const cx = lo > top ? w / 2 : clamp((s.tag.value / 100) * w, lo, top);
    anchor.style.transform = along(`${(cx - half + s.over.value).toFixed(2)}px`);
    // Its free end lags: above the thumb it leans back, beside it it droops on the way up.
    const lean = upright.current && anchor.hasAttribute("data-before") === rtl.current ? 1 : -1;
    if (tag.current) tag.current.style.rotate = `${clamp(((lean * s.tag.velocity) / 100) * w * 0.009, -11, 11).toFixed(2)}deg`;
    // The tag rides over the label row; where it would cover the label, the label steps back like the readout does.
    const label = labelEl.current;
    if (label) {
      let cover = false;
      if (tagShown.current && tag.current) {
        const a = tag.current.getBoundingClientRect();
        const b = label.getBoundingClientRect();
        cover = a.left < b.right + 8 && a.right > b.left - 8 && a.top < b.bottom && a.bottom > b.top;
      }
      label.style.opacity = cover ? "0" : "";
    }
  };

  /** Everything that moves with the thumb, from the springs' current values. */
  const paint = () => {
    const s = springs.current;
    if (!s) return;
    const at = s.pos.value + s.lag.value;
    const over = s.over.value;
    const w = rails.current;
    const pull = Math.min(1, Math.abs(over) / STRETCH);
    if (band.current) {
      const long = (1 + Math.abs(over) / w).toFixed(4);
      const thick = ((1 + s.press.value * 0.45) * (1 - pull * 0.32)).toFixed(4);
      band.current.style.transformOrigin = upright.current ? (over < 0 ? "50% 0%" : "50% 100%") : over < 0 ? "100% 50%" : "0% 50%";
      band.current.style.transform = upright.current ? `scale(${thick}, ${long})` : `scale(${long}, ${thick})`;
    }
    if (fill.current) fill.current.style.transform = along(`${(clamp(at, 0, 100) - 100).toFixed(3)}%`);
    if (thumbLayer.current) thumbLayer.current.style.transform = along(`(${(at - 100).toFixed(3)}% + ${over.toFixed(2)}px)`);
    // The icons sit outside the mirrored control, so their push outward flips with the direction.
    const side = rtl.current && !upright.current ? -1 : 1;
    if (startEl.current) startEl.current.style.transform = along(`${(side * Math.min(0, over)).toFixed(2)}px`);
    if (endEl.current) endEl.current.style.transform = along(`${(side * Math.max(0, over)).toFixed(2)}px`);
    s.tag.set(at);
    paintTag();
  };

  useLayoutEffect(() => {
    upright.current = vertical;
    paint();
    // paint reads refs only; React rewrote the first transforms for the new axis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vertical]);

  useLayoutEffect(() => {
    const start = goal.current;
    const pos = createSpring(start, { config: THUMB_SPRING, onUpdate: () => paint() });
    const lag = createSpring(0, { config: THUMB_SPRING, onUpdate: () => paint() });
    const over = createSpring(0, { config: SNAP_BACK, onUpdate: () => paint() });
    const press = createSpring(0, { config: THUMB_SPRING, onUpdate: () => paint() });
    const tagSpring = createSpring(start, { config: TAG_SPRING, onUpdate: () => paintTag() });
    springs.current = { pos, lag, over, press, tag: tagSpring };
    if (root.current) rtl.current = getComputedStyle(root.current).direction === "rtl";
    paint();
    return () => {
      for (const s of [pos, lag, over, press, tagSpring]) s.stop();
      springs.current = null;
    };
    // The springs live for the component's life; paint reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = rail.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      rails.current = (upright.current ? entry?.contentRect.height : entry?.contentRect.width) || 1;
      paint();
    });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vertical]);
  useEffect(() => () => clearTimeout(linger.current), []);

  // A value from outside a drag (keys, props, a mark) springs the thumb there from wherever it is drawn.
  useLayoutEffect(() => {
    latest.current = current;
    const s = springs.current;
    const target = pct(current);
    if (!s || drag.current || goal.current === target) return;
    goal.current = target;
    const from = s.pos.value + s.lag.value;
    s.lag.jump(0);
    s.pos.jump(from);
    s.pos.set(target);
  });

  const text = format(current);
  const showTag = dragging || keyed || lingering;
  // The tag's width decides how far it may slide before it holds at an edge.
  useLayoutEffect(() => {
    const size = tag.current?.offsetWidth ?? 0;
    tagSize.current = vertical ? (tag.current?.offsetHeight ?? 0) : size;
    tagShown.current = showTag;
    const r = vertical && showTag ? rail.current?.getBoundingClientRect() : undefined;
    if (r) {
      const out = r.width / 2 + TAG_GAP + size + 8;
      const mid = r.left + r.width / 2;
      const end = getComputedStyle(rail.current!).direction === "rtl" ? mid - out < 0 : mid + out > document.documentElement.clientWidth;
      const start = getComputedStyle(rail.current!).direction === "rtl" ? mid + out > document.documentElement.clientWidth : mid - out < 0;
      setTagBefore(end && !start);
    }
    paintTag();
    // paintTag reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, showTag, vertical, tagBefore]);

  const emit = (next: number) => {
    if (latest.current === next) return;
    latest.current = next;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  /** A detent answers with a pop of its tick and, on touch, a short tap of vibration. */
  const pulse = (mark: number, haptic: boolean) => {
    const el = ticks.current.get(mark);
    if (el && typeof el.animate === "function" && !prefersReducedMotion()) {
      el.animate([{ transform: "scale(1)" }, { transform: "scale(2.1)" }, { transform: "scale(1)" }], { duration: 360, easing: EASE.out }).finished?.catch(() => {});
    }
    if (haptic && typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(6);
  };

  /** Moves the thumb to a new resting spot through the catch-up offset, so a jump reads as travel while the pointer keeps moving it 1:1. */
  const glide = (placed: number) => {
    const s = springs.current;
    if (!s) return;
    const from = s.pos.value + s.lag.value;
    s.pos.jump(placed);
    if (prefersReducedMotion()) return s.lag.jump(0);
    s.lag.jump(from - placed);
    s.lag.set(0);
  };

  const detentAt = (p: number) => {
    let best: number | null = null;
    let gap = DETENT_PX + 1;
    for (const m of markList) {
      const d = Math.abs(((p - pct(m.value)) / 100) * rails.current);
      if (d <= DETENT_PX && d < gap) {
        best = m.value;
        gap = d;
      }
    }
    return best;
  };

  const follow = (d: Drag, at: number, time: number, first = false) => {
    const s = springs.current;
    if (!s) return;
    const raw = at - d.grab;
    const edge = clamp(raw, 0, 100);
    const over = prefersReducedMotion() ? 0 : rubberBand((((raw - edge) / 100) * rails.current) * 0.55, STRETCH);
    s.over.jump(over);
    const detent = detentAt(edge);
    const placed = detent === null ? edge : pct(detent);
    if (first || detent !== d.detent) {
      if (detent !== null && !first) pulse(detent, d.touch);
      glide(placed);
    } else s.pos.jump(placed);
    d.detent = detent;
    d.edge = edge;
    d.samples.push({ t: time, p: placed, o: over });
    if (d.samples.length > 6) d.samples.shift();
    emit(detent ?? snap(valueAt(edge)));
  };

  const pointAt = ({ clientX, clientY }: PointerEvent) => {
    const r = rail.current?.getBoundingClientRect();
    if (!r) return 0;
    rails.current = (vertical ? r.height : r.width) || 1;
    return ((vertical ? r.bottom - clientY : rtl.current ? r.right - clientX : clientX - r.left) / rails.current) * 100;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const s = springs.current;
    if (disabled || !s || e.button !== 0 || !e.isPrimary) return;
    if (root.current) rtl.current = getComputedStyle(root.current).direction === "rtl";
    const at = pointAt(e);
    const grabbed = !!(e.target as HTMLElement).closest("[data-thumb]");
    e.currentTarget.setPointerCapture(e.pointerId);
    const from = s.pos.value + s.lag.value;
    s.lag.jump(0);
    s.pos.jump(from);
    const d: Drag = { id: e.pointerId, grab: grabbed ? at - from : 0, samples: [], detent: null, edge: from, touch: e.pointerType === "touch" };
    drag.current = d;
    setDragging(true);
    clearTimeout(linger.current);
    setLingering(false);
    thumb.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    s.press.set(1);
    // A grabbed thumb stays under the finger; a pressed track pulls the thumb over on a spring.
    follow(d, grabbed ? from + d.grab : at, e.timeStamp, true);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    follow(d, pointAt(e), e.timeStamp);
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const s = springs.current;
    if (!d || !s || d.id !== e.pointerId) return;
    drag.current = null;
    const first = d.samples[0];
    const last = d.samples.at(-1);
    const elapsed = first && last ? (last.t - first.t) / 1000 : 0;
    const fresh = !!last && e.timeStamp - last.t < 60 && elapsed > 0.008;
    const velocity = (fresh ? (last.p - first!.p) / elapsed : 0) + s.lag.velocity;
    const overVelocity = fresh && d.samples.length > 1 ? (last.o - d.samples.at(-2)!.o) / Math.max(0.008, (last.t - d.samples.at(-2)!.t) / 1000) : 0;
    const next = d.detent ?? snap(valueAt(d.edge));
    const from = s.pos.value + s.lag.value;
    const target = pct(next);
    s.lag.jump(0);
    s.pos.jump(from);
    goal.current = target;
    s.pos.set(target, { velocity });
    s.over.set(0, { velocity: overVelocity });
    s.press.set(0);
    emit(next);
    setDragging(false);
    setLingering(true);
    linger.current = setTimeout(() => setLingering(false), LINGER);
    onValueCommit?.(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const now = latest.current;
    const large = largeStep ?? Math.max(step, snap(min + span / 10) - min);
    if (root.current) rtl.current = getComputedStyle(root.current).direction === "rtl";
    // In a right-to-left page the track runs from the right, so ArrowLeft moves toward the end. Up is up in any page.
    const forward = rtl.current && !vertical ? -step : step;
    const moves: Record<string, number> = { ArrowRight: forward, ArrowUp: step, ArrowLeft: -forward, ArrowDown: -step, PageUp: large, PageDown: -large };
    let wanted: number;
    if (e.key === "Home") wanted = min;
    else if (e.key === "End") wanted = hi;
    else if (e.key in moves) wanted = now + (e.shiftKey && e.key.startsWith("Arrow") ? Math.sign(moves[e.key]!) * large : moves[e.key]!);
    else return;
    e.preventDefault();
    setKeyed(true);
    const next = snap(wanted);
    // At a limit the band still stretches toward the press and snaps back, so the key visibly lands on something.
    if (next === now) {
      const toward = Math.sign(wanted - now);
      if (toward) springs.current?.over.set(0, { velocity: toward * BUMP });
      return;
    }
    emit(next);
    if (markList.some((m) => m.value === next)) pulse(next, false);
    onValueCommit?.(next);
  };

  const pickMark = (v: number) => {
    if (disabled || v === latest.current) return;
    emit(v);
    pulse(v, false);
    onValueCommit?.(v);
  };

  const labelled = markList.filter((m) => m.label !== undefined);
  const initialMove = vertical ? `translate3d(0, ${100 - initialPct}%, 0)` : `translate3d(${initialPct - 100}%, 0, 0)`;

  return (
    // role=group + aria-disabled marks the dimmed readout as inactive UI (WCAG exempts it from contrast).
    <div
      ref={root}
      id={id}
      role={disabled ? "group" : undefined}
      aria-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      data-orientation={orientation}
      className={cn(vertical ? "inline-grid justify-items-center" : "grid w-full min-w-0", "gap-2 text-[13px] select-none", disabled && "opacity-50", className)}
    >
      <div className={cn("flex min-w-0", vertical ? "flex-col items-center gap-0.5 text-center" : "flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5")}>
        <span ref={labelEl} id={labelId} className="min-w-0 font-medium transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)">
          {label}
        </span>
        {!hideValue && (
          <span aria-hidden="true" dir={RTL_TEXT.test(text) ? "rtl" : "ltr"} className="grid justify-items-center text-muted-foreground tabular-nums">
            <span className={cn("col-start-1 row-start-1 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)", showTag && "opacity-0")}>{text}</span>
            {/* A vertical slider is as wide as its text: the widest end is held open, so a row of them does not shift. */}
            {vertical &&
              [min, hi].map((v, i) => (
                <span key={i} className="invisible col-start-1 row-start-1 h-0">
                  {format(v)}
                </span>
              ))}
          </span>
        )}
      </div>
      {/* Right to left, the icons swap sides through the grid and the control is mirrored, so the fill grows from the right. */}
      <div className={cn("grid", vertical ? "grid-cols-[1fr_auto_1fr] justify-items-center" : "grid-cols-[auto_minmax(0,1fr)_auto] items-center")}>
        {startIcon && (
          <span ref={startEl} aria-hidden="true" className={cn("flex text-muted-foreground will-change-transform [&_svg]:size-4 rtl:[&_svg]:-scale-x-100", vertical ? "col-start-2 row-start-3 mt-2" : "col-start-1 row-start-1 me-3")}>
            {startIcon}
          </span>
        )}
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          onMouseDown={(e) => e.preventDefault()}
          className={cn(
            "relative col-start-2 [-webkit-tap-highlight-color:transparent]",
            vertical ? "row-start-2 w-9 touch-pan-x" : "row-start-1 h-9 touch-pan-y rtl:-scale-x-100",
            disabled ? "cursor-not-allowed" : dragging ? "cursor-grabbing" : "cursor-pointer",
          )}
          style={vertical ? { height: length } : undefined}
        >
          <div ref={rail} className={cn("absolute", vertical ? "inset-y-3 left-1/2 w-2 -translate-x-1/2" : "inset-x-3 top-1/2 h-2 -translate-y-1/2")}>
            <div ref={band} className="absolute inset-0 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_11%,transparent)] will-change-transform">
              <div ref={fill} className="absolute inset-0 rounded-full bg-primary will-change-transform" style={{ transform: initialMove }} />
            </div>
            {markList
              .filter((m) => m.value > min && m.value < hi)
              .map((m) => (
                <span
                  key={m.value}
                  ref={(el) => {
                    if (el) ticks.current.set(m.value, el);
                    else ticks.current.delete(m.value);
                  }}
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute size-1 rounded-full transition-[background-color] duration-(--su-dur-fast) ease-(--su-ease-out)",
                    vertical ? "left-1/2 -mb-0.5 -ml-0.5" : "top-1/2 -mt-0.5 -ml-0.5",
                    m.value <= current ? "bg-primary-foreground/70" : "bg-[color-mix(in_srgb,var(--foreground)_32%,transparent)]",
                  )}
                  style={vertical ? { bottom: `${pct(m.value)}%` } : { left: `${pct(m.value)}%` }}
                />
              ))}
          </div>
          <div className={cn("pointer-events-none absolute", vertical ? "inset-x-0 inset-y-3" : "inset-x-3 inset-y-0")}>
            <span
              ref={tagAnchor}
              aria-hidden="true"
              data-before={tagBefore || undefined}
              className={cn("absolute z-10 flex will-change-transform", vertical ? (tagBefore ? "end-[calc(50%+24px)] bottom-0" : "start-[calc(50%+24px)] bottom-0") : "bottom-[calc(50%+22px)] left-0 pointer-coarse:bottom-[calc(50%+32px)]")}
            >
              <span
                ref={tag}
                data-show={showTag || undefined}
                className={cn(
                  "inline-flex h-7 items-center rounded-full bg-foreground px-3 text-[12.5px] font-medium whitespace-nowrap text-background tabular-nums shadow-[0_2px_8px_rgb(0_0_0/0.18)]",
                  vertical ? (tagBefore ? "origin-[calc(100%+12px)_50%] rtl:origin-[-12px_50%]" : "origin-[-12px_50%] rtl:origin-[calc(100%+12px)_50%]") : "origin-[50%_130%] translate-y-1",
                  "scale-[.85] opacity-0 blur-[2px] transition-[opacity,scale,translate,filter] duration-100 ease-(--su-ease-out)",
                  "data-show:translate-y-0 data-show:scale-100 data-show:opacity-100 data-show:blur-none data-show:duration-(--su-dur-glide) data-show:ease-(--su-ease-glide)",
                  "motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:blur-none",
                )}
              >
                {/* Counter-mirrored, so the value reads normally inside the mirrored control. */}
                <span dir={RTL_TEXT.test(text) ? "rtl" : "ltr"} className={cn("inline-block", !vertical && "rtl:-scale-x-100")}>{text}</span>
              </span>
            </span>
            <div ref={thumbLayer} className="absolute inset-0 will-change-transform" style={{ transform: initialMove }}>
              <div
                ref={thumb}
                role="slider"
                data-thumb=""
                tabIndex={disabled ? -1 : 0}
                aria-labelledby={labelId}
                aria-valuemin={min}
                aria-valuemax={hi}
                aria-valuenow={current}
                aria-valuetext={text}
                aria-orientation={orientation}
                aria-disabled={disabled || undefined}
                onKeyDown={onKeyDown}
                onBlur={() => setKeyed(false)}
                className={cn(
                  "pointer-events-auto absolute size-6 rounded-full bg-card dark:bg-[color-mix(in_srgb,var(--foreground)_94%,var(--card))]",
                  "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_3px_rgb(0_0_0/0.2),0_2px_8px_rgb(0_0_0/0.08)]",
                  vertical ? "top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 touch-pan-x" : "top-1/2 right-0 translate-x-1/2 -translate-y-1/2 touch-pan-y",
                  "transition-[scale] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
                  // A generous invisible hit area for fingertips.
                  "before:absolute before:-inset-3 before:rounded-full",
                  disabled ? "cursor-not-allowed" : dragging ? "scale-[1.28] cursor-grabbing motion-reduce:scale-100" : "cursor-grab",
                  focusRing,
                )}
              />
            </div>
          </div>
        </div>
        {endIcon && (
          <span ref={endEl} aria-hidden="true" className={cn("flex text-muted-foreground will-change-transform [&_svg]:size-4 rtl:[&_svg]:-scale-x-100", vertical ? "col-start-2 row-start-1 mb-2" : "col-start-3 row-start-1 ms-3")}>
            {endIcon}
          </span>
        )}
        {labelled.length > 0 && (
          <div aria-hidden="true" className={cn("relative text-[11.5px] text-muted-foreground tabular-nums", vertical ? "col-start-1 row-start-2 my-3 me-1.5 justify-self-end" : "col-start-2 row-start-2 mx-3 h-5")}>
            {/* Holds the column open at the widest label. */}
            {vertical && (
              <span className="invisible flex h-0 flex-col overflow-hidden whitespace-nowrap">
                {labelled.map((m) => (
                  <span key={m.value}>{m.label}</span>
                ))}
              </span>
            )}
            {labelled.map((m) => (
              <span
                key={m.value}
                onClick={() => pickMark(m.value)}
                className={cn(
                  "absolute whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                  vertical ? "end-0 translate-y-1/2" : "top-0.5",
                  vertical
                    ? undefined
                    : m.value === min
                    ? "[translate:max(-50%,-12px)_0] rtl:[translate:min(50%,12px)_0]"
                    : m.value === hi
                      ? "[translate:min(-50%,calc(-100%+12px))_0] rtl:[translate:max(50%,calc(100%-12px))_0]"
                      : "-translate-x-1/2 rtl:translate-x-1/2",
                  m.value === current && "text-foreground",
                  disabled ? "cursor-not-allowed" : "cursor-pointer [@media(hover:hover)]:hover:text-foreground",
                )}
                style={vertical ? { bottom: `${pct(m.value)}%` } : { insetInlineStart: `${pct(m.value)}%` }}
              >
                <span dir={typeof m.label === "string" ? (RTL_TEXT.test(m.label) ? "rtl" : "ltr") : undefined}>{m.label}</span>
              </span>
            ))}
          </div>
        )}
      </div>
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
    </div>
  );
}

export default ElasticSlider;

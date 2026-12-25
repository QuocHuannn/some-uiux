"use client";
/** @registry name="range-histogram-slider" type="ui" title="Range Histogram Slider" description="A two thumb range over a histogram of the data it filters: bars inside the range light up, cut exactly at each thumb on the frame it moves; thumbs follow the pointer, never cross, rubber-band at the ends and settle on bar edges with the release speed." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/range-histogram-slider/range-histogram-slider.tsx via https://uiarc.dev/r/range-histogram-slider.json (fetched 2026-12-15).

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, rubberBand, type SpringHandle } from "@/lib/some-uiux/motion";

export type RangeHistogramValue = [number, number];

export interface RangeHistogramSliderProps {
  /** Visible label. The thumbs are named from it ("Price, minimum") unless `thumbLabels` says otherwise. */
  label: string;
  /** The raw values the histogram counts, such as every listing's price. */
  data: number[];
  value?: RangeHistogramValue;
  defaultValue?: RangeHistogramValue;
  /** Every change, each step of a drag included. */
  onValueChange?: (value: RangeHistogramValue) => void;
  /** Once a drag is released or a key changes the value. */
  onValueCommit?: (value: RangeHistogramValue) => void;
  /** Default the smallest data value, rounded down. */
  min?: number;
  /** Default the largest data value, rounded up. */
  max?: number;
  step?: number;
  /** How many bars the histogram draws. */
  bins?: number;
  /** A released thumb that lands near a bar edge settles on it, so a range never cuts a bar in half. */
  snapToBins?: boolean;
  /** The closest the two thumbs may sit, in steps. */
  minStepsBetweenThumbs?: number;
  /** The readout and the spoken values. */
  formatValue?: (value: number) => string;
  /** Names of the two thumbs for screen readers. */
  thumbLabels?: [string, string];
  /** Shown over the empty chart when no value falls in the range. */
  emptyLabel?: string;
  /** Adds two hidden inputs for forms, `name[0]` and `name[1]`. */
  name?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** Px of rubber-band travel past a limit, px reach of a bar edge on release, and the speed (px/s) a key press at a limit strains with. */
const STRETCH = 10;
const BIN_SNAP_PX = 9;
const BUMP = 260;
/** Critically damped, about 200ms: thumbs land with no overshoot. */
const THUMB_SPRING = { stiffness: 685, damping: 52 };
/** Where a release is heading, from a scroll-like deceleration, in the units of the speed. */
const project = (velocity: number) => velocity * 0.099;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const decimalsOf = (v: number) => {
  const s = String(v);
  return s.includes("e-") ? Number(s.split("e-")[1]) : (s.split(".")[1] ?? "").length;
};

/** Counts values into `bins` equal bars between `min` and `max`; the last bar keeps `max` itself. Values outside are ignored. */
export function histogram(data: readonly number[], min: number, max: number, bins: number): number[] {
  const n = Math.max(1, Math.round(bins));
  const counts = new Array<number>(n).fill(0);
  const width = (max - min) / n || 1;
  for (const v of data) if (v >= min && v <= max) counts[Math.min(n - 1, Math.floor((v - min) / width))]!++;
  return counts;
}

/** The smallest and largest finite value, without spreading a large array into Math.min. Empty data gives null. */
export function dataExtent(data: readonly number[]): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of data) {
    if (!Number.isFinite(v)) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return lo <= hi ? [lo, hi] : null;
}

/** Values in a right-to-left script read in their own direction; numbers and Latin text stay left to right in any page. */
const RTL_TEXT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

type Drag = { id: number; index: number | null; grab: number; x: number; raw: number; samples: { t: number; p: number }[] };
type ThumbSprings = { pos: SpringHandle; lag: SpringHandle };

/**
 * A price-filter style range. Bars are drawn twice: a quiet copy and a lit copy revealed between the thumbs by one
 * clip, so a bar a thumb stops in is cut exactly there, on the same frame as the track fill. Thumbs follow the pointer
 * 1:1, never cross (held `minStepsBetweenThumbs` apart), strain past the ends, and settle on a nearby bar edge with the
 * release speed. A press anywhere on the chart or track springs the nearest thumb there; two stacked thumbs wait for the
 * first movement to decide which one the pointer means. Arrows step, Shift+arrows, PageUp and PageDown walk bar edge to
 * bar edge, Home and End go to a thumb's limit, and a key at a limit makes the thumb strain.
 */
export function RangeHistogramSlider({
  label,
  data,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min: minProp,
  max: maxProp,
  step: stepProp = 1,
  bins: binsProp = 32,
  snapToBins = true,
  minStepsBetweenThumbs = 1,
  formatValue,
  thumbLabels,
  emptyLabel = "No data yet",
  name,
  disabled = false,
  id,
  className,
}: RangeHistogramSliderProps) {
  const labelId = `${useId()}-label`;
  const step = stepProp > 0 ? stepProp : 1;
  const bins = Math.max(1, Math.round(binsProp));
  const extent = useMemo(() => dataExtent(data), [data]);
  // Data where every value is the same gets a range of one step per bar centred on it, so its one bar stands in the middle
  // and the thumbs have room; empty data gets 0–100. An explicit min and max always win.
  const flat = extent !== null && Math.ceil(extent[1]) <= Math.floor(extent[0]);
  const autoMin = extent ? (flat ? Math.max(extent[0] >= 0 ? 0 : -Infinity, Math.floor(extent[0] - (bins * step) / 2)) : Math.floor(extent[0])) : 0;
  const min = minProp ?? autoMin;
  const max = Math.max(maxProp ?? (extent ? (flat ? autoMin + bins * step : Math.ceil(extent[1])) : min + 100), min);
  const span = max - min || 1;
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const gap = Math.min(Math.max(0, minStepsBetweenThumbs) * step, max - min);
  const snap = (v: number) => Number((min + Math.round((v - min) / step) * step).toFixed(decimals));
  const lowOf = (i: number, cur: RangeHistogramValue) => (i === 1 ? cur[0] + gap : min);
  const highOf = (i: number, cur: RangeHistogramValue) => (i === 0 ? cur[1] - gap : max);
  const settle = (i: number, v: number, cur: RangeHistogramValue) => clamp(snap(clamp(v, min, max)), lowOf(i, cur), highOf(i, cur));
  const normal = (v: RangeHistogramValue | undefined): RangeHistogramValue => {
    const a = clamp(v?.[0] ?? min, min, max);
    const b = clamp(v?.[1] ?? max, min, max);
    return a <= b ? [a, b] : [b, a];
  };
  // Until a thumb moves, the range is the default one of the data there is: it can come after mount.
  const [own, setOwn] = useState(defaultValue);
  const values = normal(value ?? own);
  const format = formatValue ?? ((v: number) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const counts = useMemo(() => histogram(data, min, max, bins), [data, min, max, bins]);
  const tallest = Math.max(1, ...counts);
  const empty = counts.every((c) => c === 0);
  const binSpan = span / bins;
  const pct = (v: number) => ((v - min) / span) * 100;
  const valueAt = (p: number) => min + (p / 100) * span;

  const track = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const lit = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const thumbs = useRef<(HTMLDivElement | null)[]>([]);
  const springs = useRef<ThumbSprings[] | null>(null);
  const latest = useRef(values);
  const [initial] = useState(() => [pct(values[0]), pct(values[1])]);
  const goal = useRef(initial.slice());
  const drag = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [front, setFront] = useState(1);

  const shown = (i: number) => {
    const s = springs.current?.[i];
    return s ? s.pos.value + s.lag.value : (goal.current[i] ?? 0);
  };

  /** One clip reveals the lit bars and one transform the fill, so both cut at the thumbs on the same frame. */
  const paint = () => {
    const a = shown(0);
    const b = shown(1);
    layers.current.forEach((el, i) => {
      if (el) el.style.transform = `translate3d(${((i === 0 ? a : b) - 100).toFixed(3)}%, 0, 0)`;
    });
    const lo = clamp(a, 0, 100);
    const hi = clamp(b, 0, 100);
    if (lit.current) lit.current.style.clipPath = `inset(0 ${(100 - hi).toFixed(3)}% 0 ${lo.toFixed(3)}%)`;
    if (fill.current) fill.current.style.transform = `translate3d(${lo.toFixed(3)}%, 0, 0) scaleX(${(Math.max(0, hi - lo) / 100).toFixed(4)})`;
  };

  useLayoutEffect(() => {
    springs.current = [0, 1].map((i) => ({
      pos: createSpring(goal.current[i] ?? 0, { config: THUMB_SPRING, onUpdate: () => paint() }),
      lag: createSpring(0, { config: THUMB_SPRING, onUpdate: () => paint() }),
    }));
    paint();
    return () => {
      springs.current?.forEach((s) => {
        s.pos.stop();
        s.lag.stop();
      });
      springs.current = null;
    };
    // The springs live for the component's life; paint reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Values from outside a drag (keys, props, a reset) spring each thumb there from wherever it is drawn.
  useLayoutEffect(() => {
    latest.current = values;
    values.forEach((v, i) => {
      const s = springs.current?.[i];
      const target = pct(v);
      if (!s || drag.current?.index === i || goal.current[i] === target) return;
      goal.current[i] = target;
      const from = s.pos.value + s.lag.value;
      s.lag.jump(0);
      s.pos.jump(from);
      s.pos.set(target);
    });
  });
  useEffect(() => {
    if (typeof ResizeObserver === "undefined" || !track.current) return;
    const ro = new ResizeObserver(() => paint());
    ro.observe(track.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commit = (i: number, next: number) => {
    const cur = latest.current;
    if (cur[i] === next) return;
    const updated: RangeHistogramValue = i === 0 ? [next, cur[1]] : [cur[0], next];
    latest.current = updated;
    if (value === undefined) setOwn(updated);
    onValueChange?.(updated);
  };

  const trackWidth = () => track.current?.getBoundingClientRect().width || 1;
  const nearest = (at: number, cur: RangeHistogramValue) => {
    const a = Math.abs(at - pct(cur[0]));
    const b = Math.abs(at - pct(cur[1]));
    return a === b ? (at < pct(cur[0]) ? 0 : 1) : a < b ? 0 : 1;
  };

  const follow = (d: Drag, at: number, time: number, press = false) => {
    const i = d.index;
    const s = i === null ? undefined : springs.current?.[i];
    if (i === null || !s) return;
    const cur = latest.current;
    const w = trackWidth();
    const raw = at - d.grab;
    const edge = clamp(raw, pct(lowOf(i, cur)), pct(highOf(i, cur)));
    const placed = prefersReducedMotion() ? edge : edge + (rubberBand((((raw - edge) / 100) * w) * 0.55, STRETCH) / w) * 100;
    if (press && !prefersReducedMotion()) {
      // A press away from the thumb pulls it over on a spring while the pointer keeps moving it 1:1.
      const from = s.pos.value + s.lag.value;
      s.pos.jump(placed);
      s.lag.jump(from - placed);
      s.lag.set(0);
    } else s.pos.jump(placed);
    d.raw = raw;
    d.samples.push({ t: time, p: placed });
    if (d.samples.length > 6) d.samples.shift();
    commit(i, settle(i, valueAt(raw), cur));
  };

  const begin = (d: Drag, i: number, at: number, press: boolean, time: number) => {
    const s = springs.current?.[i];
    if (!s) return;
    const from = s.pos.value + s.lag.value;
    d.index = i;
    d.grab = press ? 0 : at - from;
    s.lag.jump(0);
    s.pos.jump(from);
    setDragging(i);
    setFront(i);
    thumbs.current[i]?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    d.samples = [{ t: time, p: from }];
    if (press) follow(d, at, time, true);
  };

  const pointAt = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    return r ? ((clientX - r.left) / (r.width || 1)) * 100 : 0;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || !e.isPrimary) return;
    const at = pointAt(e.clientX);
    const grabbed = (e.target as HTMLElement).closest<HTMLElement>("[data-thumb]");
    const cur = latest.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    const d: Drag = { id: e.pointerId, index: null, grab: 0, x: e.clientX, raw: at, samples: [] };
    drag.current = d;
    // Stacked thumbs wait for the first movement to decide which one the pointer means.
    if (grabbed && cur[1] - cur[0] <= gap) {
      thumbs.current[Number(grabbed.dataset.index)]?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
      return;
    }
    begin(d, grabbed ? Number(grabbed.dataset.index) : nearest(at, cur), at, !grabbed, e.timeStamp);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const at = pointAt(e.clientX);
    if (d.index === null) {
      const dx = e.clientX - d.x;
      if (Math.abs(dx) < 2) return;
      begin(d, dx < 0 ? 0 : 1, at - (dx / trackWidth()) * 100, false, e.timeStamp);
    }
    follow(d, at, e.timeStamp);
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const i = d.index;
    const s = i === null ? undefined : springs.current?.[i];
    if (i === null || !s) return;
    const cur = latest.current;
    const w = trackWidth();
    const first = d.samples[0];
    const last = d.samples.at(-1);
    const elapsed = first && last ? (last.t - first.t) / 1000 : 0;
    const velocity = (last && first && elapsed > 0.008 && e.timeStamp - last.t < 60 ? (last.p - first.p) / elapsed : 0) + s.lag.velocity;
    // Momentum carries the thumb at most one bar further; then a nearby bar edge claims it, so the range lines up with the data.
    const binPct = 100 / bins;
    const landing = clamp(d.raw + (e.type === "pointerup" ? clamp(project(velocity), -binPct, binPct) : 0), 0, 100);
    let target = valueAt(landing);
    if (snapToBins) {
      const edgeValue = min + Math.round((target - min) / binSpan) * binSpan;
      if ((Math.abs(pct(edgeValue) - landing) / 100) * w <= BIN_SNAP_PX) target = edgeValue;
    }
    const next = settle(i, target, cur);
    const from = s.pos.value + s.lag.value;
    s.lag.jump(0);
    s.pos.jump(from);
    goal.current[i] = pct(next);
    s.pos.set(pct(next), { velocity });
    commit(i, next);
    setDragging(null);
    onValueCommit?.(latest.current);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const cur = latest.current;
    const now = cur[i];
    // A large move goes to the next bar edge that way, so keys walk the histogram bar by bar. An edge that rounds back
    // onto the current value (bars narrower than a step, or off the step grid) is skipped for the one after it.
    const edgeFrom = (dir: number) => {
      const at = (now - min) / binSpan;
      let n = dir > 0 ? Math.floor(at + 1e-6) + 1 : Math.ceil(at - 1e-6) - 1;
      for (let guard = 0; guard <= bins; guard++, n += dir) {
        const edge = min + n * binSpan;
        if (settle(i, edge, cur) !== now || edge <= min || edge >= max) return edge;
      }
      return dir > 0 ? max : min;
    };
    const moves: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 2, PageDown: -2 };
    let wanted: number;
    if (e.key === "Home") wanted = lowOf(i, cur);
    else if (e.key === "End") wanted = highOf(i, cur);
    else if (e.key in moves) {
      const dir = Math.sign(moves[e.key]!);
      wanted = Math.abs(moves[e.key]!) === 2 || e.shiftKey ? edgeFrom(dir) : now + dir * step;
    } else return;
    e.preventDefault();
    setFront(i);
    const next = settle(i, wanted, cur);
    if (next === now) {
      const toward = Math.sign(wanted - now);
      if (toward) springs.current?.[i]?.pos.set(goal.current[i] ?? 0, { velocity: ((toward * BUMP) / trackWidth()) * 100 });
      return;
    }
    commit(i, next);
    onValueCommit?.(latest.current);
  };

  const names = thumbLabels ?? [`${label}, minimum`, `${label}, maximum`];
  const bars = (on: boolean) =>
    counts.map((count, i) => (
      <span
        key={i}
        className={cn("min-w-0 flex-1 rounded-t-[3px] rounded-b-[1px]", on ? "bg-primary" : "bg-[color-mix(in_srgb,var(--foreground)_11%,transparent)]")}
        // Any non-empty bar keeps 4% so a single value never vanishes next to a tall neighbour.
        style={{ height: `${count ? Math.max(4, (count / tallest) * 100) : 0}%` }}
      />
    ));

  return (
    <div
      id={id}
      role={disabled ? "group" : undefined}
      aria-disabled={disabled || undefined}
      className={cn("grid w-full min-w-0 gap-3 text-[13px] select-none", disabled && "opacity-50", className)}
    >
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <span id={labelId} className="min-w-0 font-medium">
          {label}
        </span>
        {/* The range reads in the chart's direction (minimum first, on the left), unless the values are in a right-to-left script. */}
        <span
          aria-hidden="true"
          dir={RTL_TEXT.test(format(values[0]) + format(values[1])) ? "rtl" : "ltr"}
          className="inline-flex items-baseline gap-[.3em] text-muted-foreground tabular-nums"
        >
          {format(values[0])}
          <span className="opacity-70">–</span>
          {format(values[1])}
        </span>
      </div>
      {/* The chart is a value axis: it runs left to right in every writing direction. */}
      <div
        dir="ltr"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        onMouseDown={(e) => e.preventDefault()}
        className={cn("relative grid touch-pan-y [-webkit-tap-highlight-color:transparent]", disabled ? "cursor-not-allowed" : dragging !== null ? "cursor-grabbing" : "cursor-pointer")}
      >
        <div aria-hidden="true" className="relative mx-[11px] h-[76px]">
          <div className="absolute inset-0 flex items-end gap-0.5">{bars(false)}</div>
          {empty && <span className="absolute inset-0 grid place-items-center border-b border-dashed text-[12.5px] text-muted-foreground">{emptyLabel}</span>}
          <div ref={lit} className="absolute inset-0 flex items-end gap-0.5" style={{ clipPath: `inset(0 ${100 - initial[1]!}% 0 ${initial[0]}%)` }}>
            {bars(true)}
          </div>
        </div>
        <div className="relative h-8">
          <div ref={track} className="absolute inset-x-[11px] top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_11%,transparent)]">
            <div
              ref={fill}
              className="absolute inset-0 origin-left rounded-full bg-primary will-change-transform"
              style={{ transform: `translate3d(${initial[0]}%, 0, 0) scaleX(${(initial[1]! - initial[0]!) / 100})` }}
            />
          </div>
          <div className="pointer-events-none absolute inset-y-0 inset-x-[11px]">
            {values.map((v, i) => (
              <div
                key={i}
                ref={(el) => void (layers.current[i] = el)}
                className="absolute inset-0 will-change-transform"
                style={{ transform: `translate3d(${initial[i]! - 100}%, 0, 0)`, zIndex: front === i ? 2 : 1 }}
              >
                {/* While a thumb is held, a hairline rises from it through the chart to show exactly where the range cuts. */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute right-0 bottom-1/2 h-[calc(76px+50%+2px)] w-px origin-bottom translate-x-1/2 bg-[color-mix(in_srgb,var(--foreground)_40%,transparent)]",
                    "transition-[opacity,scale] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                    dragging === i ? "scale-y-100 opacity-100" : "scale-y-[.6] opacity-0",
                  )}
                />
                <div
                  ref={(el) => void (thumbs.current[i] = el)}
                  role="slider"
                  data-thumb=""
                  data-index={i}
                  tabIndex={disabled ? -1 : 0}
                  aria-label={names[i]}
                  aria-valuemin={lowOf(i, values)}
                  aria-valuemax={highOf(i, values)}
                  aria-valuenow={v}
                  aria-valuetext={format(v)}
                  aria-orientation="horizontal"
                  aria-disabled={disabled || undefined}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  className={cn(
                    "pointer-events-auto absolute top-1/2 right-0 size-[22px] translate-x-1/2 -translate-y-1/2 touch-pan-y rounded-full bg-card dark:bg-[color-mix(in_srgb,var(--foreground)_94%,var(--card))]",
                    "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_3px_rgb(0_0_0/0.2),0_2px_8px_rgb(0_0_0/0.08)]",
                    "transition-[scale] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
                    "before:absolute before:-inset-[11px] before:rounded-full",
                    disabled ? "cursor-not-allowed" : dragging === i ? "scale-[1.18] cursor-grabbing motion-reduce:scale-100" : "cursor-grab",
                    focusRing,
                  )}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      {name && values.map((v, i) => <input key={i} type="hidden" name={`${name}[${i}]`} value={v} disabled={disabled} />)}
    </div>
  );
}

export default RangeHistogramSlider;

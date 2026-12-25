"use client";
/** @registry name="race-bar-chart" type="ui" title="Race Bar Chart" description="A ranking that plays through time: values are blended between periods so every bar widens smoothly and each figure counts, rows overtake each other on their own springs, the period rolls in large type over a running total, and a timeline plays, pauses, steps and scrubs. Bars past the cut slide out of view, a highlighted item stands out, and a polite live region, keyboard reading by rank and a screen-reader table carry the data." */

/*
 * Race Bar Chart. Time is one continuous clock in frame units. While playing it advances linearly; otherwise it follows
 * the requested frame on a critically damped spring, so a step glides and replaying visibly rewinds through the earlier periods.
 * Every frame of the loop reads each item's value at the clock, ranks them, and writes straight to the DOM: each row's
 * translateY on its own spring (so an overtake is one slide), each bar as a translateX inside a clipped track (so the
 * rounded end never distorts), the value label beside the bar end, the tick positions, the total and the timeline
 * thumb. React renders only when the shown period, the tick set or the reading changes. The loop stops when nothing
 * moves, pauses off screen and in hidden tabs. Reduced motion: no autoplay, periods step without interpolation and rows
 * land at once.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { isSettled, prefersReducedMotion, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SERIES_COLORS, compact } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, useWidth } from "../chart/chart-parts";
import { periodAt, raceTicks, rankOrder, valueMatrix, valuesAt, type RaceFrame, type RaceGroup, type RaceItem } from "./race-bar-chart-utils";

export type { RaceFrame, RaceGroup, RaceItem } from "./race-bar-chart-utils";

export interface RaceBarChartProps {
  /** What is ranked. A stable id keeps a bar across periods. */
  items: RaceItem[];
  /** One frame per period, oldest first. */
  frames: RaceFrame[];
  /** Names the chart for assistive tech and captions the table: "Bookings by studio, 2026". */
  label: string;
  /** Colour families, in legend order. Up to four get a chart hue and the rest share a neutral; leave it out and every bar uses the accent. */
  groups?: RaceGroup[];
  /** Values on bars, in the total, the tooltip and the table. Default: compact numbers. */
  formatValue?: (value: number) => string;
  /** Labels on the value axis. Default: formatValue. */
  formatTick?: (value: number) => string;
  /** Bars shown at once; the rest wait below the cut. Default 8. */
  bars?: number;
  /** Index of the period on screen (controlled); changing it animates the bars to that period. */
  frame?: number;
  defaultFrame?: number;
  /** The period on screen changed (nearest frame to the clock). */
  onFrameChange?: (index: number) => void;
  playing?: boolean;
  defaultPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** Start playing the first time the chart is mostly on screen. Never with reduced motion. Default true. */
  autoPlay?: boolean;
  /** Milliseconds per period while playing. Default 1400. */
  frameDuration?: number;
  /** After the last period, sweep back to the first and keep playing. Default false. */
  loop?: boolean;
  /** Item id drawn with a stronger name, value and bar: your own product, team or region. */
  highlight?: string;
  /** Word before the running sum. Default "Total". */
  totalLabel?: string;
  /** Shown when there are no items or frames. */
  empty?: ReactNode;
  className?: string;
}

/** The clock following a requested frame: critically damped, so a step never overshoots into the next period. */
const CLOCK: SpringConfig = { stiffness: 90, damping: 19, rest: 0.0005 };
/** A row moving to its new rank: a touch of give so an overtake reads as a slide, not a jump. */
const ROW: SpringConfig = { stiffness: 220, damping: 27, rest: 0.05 };
const AXIS = 22;
const GUTTER = 64;
const HUES = [0, 2, 3, 1].map((i) => SERIES_COLORS[i]!);
const hueOf = (i: number) => (i < 0 ? HUES[0]! : (HUES[i] ?? "var(--muted-foreground)"));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });

interface Sim {
  clock: SpringState;
  target: number;
  playing: boolean;
  visible: boolean;
  rewinding: boolean;
  dragging: boolean;
  raf: number;
  last: number;
  ys: Map<string, SpringState>;
  vals: Float64Array;
  order: number[];
  period: number;
  tickKey: string;
  max: number;
  reported: number;
}

interface Tip {
  id: string;
  value: string;
  rank: number;
  share: string;
}

/** A bar chart race with a play, pause and scrub timeline. */
export function RaceBarChart({
  items,
  frames,
  label,
  groups,
  formatValue = compact,
  formatTick,
  bars = 8,
  frame,
  defaultFrame = 0,
  onFrameChange,
  playing: playingProp,
  defaultPlaying = false,
  onPlayingChange,
  autoPlay = true,
  frameDuration = 1400,
  loop = false,
  highlight,
  totalLabel = "Total",
  empty = "No data yet",
  className,
}: RaceBarChartProps) {
  const uid = useId();
  const figure = useRef<HTMLElement>(null);
  const [plotRef, width] = useWidth<HTMLDivElement>();
  const n = items.length;
  const count = frames.length;
  const last = Math.max(0, count - 1);
  const shown = Math.max(1, Math.min(bars, n));
  const matrix = useMemo(() => valueMatrix(items, frames), [items, frames]);
  const start = clamp(Math.round(frame ?? defaultFrame), 0, last);
  const tick = formatTick ?? formatValue;

  const [ownPlaying, setOwnPlaying] = useState(defaultPlaying);
  const playing = playingProp ?? ownPlaying;
  const [periodState, setPeriod] = useState(start);
  const period = Math.min(periodState, last);
  const [ticks, setTicks] = useState<{ v: number; leaving: boolean }[]>([]);
  const [reading, setReading] = useState<string | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [keyRead, setKeyRead] = useState(false);
  const [announce, setAnnounce] = useState("");

  const sim = useRef<Sim>({ clock: { x: start, v: 0 }, target: start, playing: false, visible: true, rewinding: false, dragging: false, raf: 0, last: 0, ys: new Map(), vals: new Float64Array(0), order: [], period: start, tickKey: "", max: 0, reported: start });
  const rows = useRef(new Map<string, { row: HTMLDivElement; bar: HTMLDivElement; value: HTMLSpanElement }>());
  const tickEls = useRef(new Map<number, HTMLSpanElement>());
  const totalEl = useRef<HTMLSpanElement>(null);
  const thumbEl = useRef<HTMLDivElement>(null);
  const fillEl = useRef<HTMLDivElement>(null);
  const trackEl = useRef<HTMLDivElement>(null);
  const sliderEl = useRef<HTMLDivElement>(null);

  // Geometry from the measured width: a name column, the bar area and a gutter for the value after the longest bar.
  const narrow = width > 0 && width < 480;
  const nameW = clamp(Math.round(width * (narrow ? 0.3 : 0.27)), 84, 168);
  const x0 = nameW + 8;
  const gutter = narrow ? GUTTER - 10 : GUTTER;
  const barMax = Math.max(40, width - x0 - gutter);
  const rowH = narrow ? 32 : 36;
  const barH = narrow ? 20 : 22;
  const plotH = shown * rowH;
  const groupIndex = useMemo(() => new Map((groups ?? []).map((g, i) => [g.id, i])), [groups]);
  const colorOf = (it: RaceItem) => hueOf(it.group !== undefined ? (groupIndex.get(it.group) ?? 99) : -1);
  const usedGroups = (groups ?? []).filter((g) => items.some((it) => it.group === g.id));

  const setPlaying = (next: boolean) => {
    if (playingProp === undefined) setOwnPlaying(next);
    onPlayingChange?.(next);
  };
  const leaderAt = (f: number) => {
    const row = matrix[f];
    if (!row || !n) return null;
    let best = 0;
    for (let i = 1; i < n; i++) if (row[i]! > row[best]!) best = i;
    return { item: items[best]!, value: row[best]! };
  };

  /** Writes one frame to the DOM. dt < 0 places every row at once. Returns true while a row is still moving. */
  const paint = (dt: number) => {
    const s = sim.current;
    if (!width || !n || !count) return false;
    if (s.vals.length !== n) s.vals = new Float64Array(n);
    valuesAt(matrix, s.clock.x, s.vals);
    const order = rankOrder(s.vals);
    s.order = order;
    const max = s.vals[order[0]!] ?? 0;
    s.max = max;
    const rank = new Int32Array(n);
    order.forEach((idx, r) => (rank[idx] = r));
    const reduced = prefersReducedMotion();
    let moving = false;
    let total = 0;
    items.forEach((it, i) => {
      const v = s.vals[i]!;
      total += v;
      const goal = rank[i]! < shown ? rank[i]! * rowH : shown * rowH + rowH * 0.25;
      let y = s.ys.get(it.id);
      if (!y || dt < 0 || reduced) y = { x: goal, v: 0 };
      else {
        y = stepSpring(y, goal, dt, ROW);
        if (isSettled(y, goal, ROW)) y = { x: goal, v: 0 };
        else moving = true;
      }
      s.ys.set(it.id, y);
      const el = rows.current.get(it.id);
      if (!el) return;
      const o = clamp(1 - (y.x - (shown - 1) * rowH) / rowH, 0, 1);
      el.row.style.transform = `translateY(${y.x.toFixed(2)}px)`;
      el.row.style.opacity = o.toFixed(3);
      el.row.style.visibility = o < 0.02 ? "hidden" : "visible";
      let p = max > 0 ? v / max : 0;
      if (v > 0) p = Math.max(p, 3 / barMax);
      el.bar.style.transform = `translateX(${((p - 1) * 100).toFixed(3)}%)`;
      el.value.style.transform = `translate(${(x0 + p * barMax + 7).toFixed(1)}px, -50%)`;
      const text = formatValue(v);
      if (el.value.textContent !== text) el.value.textContent = text;
    });

    const next = raceTicks(max, narrow ? 3 : 5);
    const key = next.join(",");
    if (key !== s.tickKey) {
      s.tickKey = key;
      setTicks((prev) => [...next.map((v) => ({ v, leaving: false })), ...prev.filter((t) => !next.includes(t.v) && !t.leaving).map((t) => ({ v: t.v, leaving: true }))]);
    }
    for (const [v, el] of tickEls.current) {
      const x = max > 0 ? x0 + (v / max) * barMax : x0;
      el.style.transform = `translateX(${x.toFixed(1)}px)`;
    }
    if (totalEl.current) {
      const t = formatValue(total);
      if (totalEl.current.textContent !== t) totalEl.current.textContent = t;
    }
    const pos = last ? clamp(s.clock.x / last, 0, 1) : 0;
    if (thumbEl.current) thumbEl.current.style.transform = `translateX(${(pos * 100).toFixed(3)}%)`;
    if (fillEl.current) fillEl.current.style.transform = `scaleX(${pos.toFixed(4)})`;
    if (sliderEl.current) {
      const pi = periodAt(s.clock.x, count);
      sliderEl.current.setAttribute("aria-valuenow", String(pi));
      sliderEl.current.setAttribute("aria-valuetext", frames[pi]?.period ?? "");
    }
    const pi = periodAt(s.clock.x, count);
    if (pi !== s.period) {
      s.period = pi;
      s.reported = pi;
      setPeriod(pi);
      onFrameChange?.(pi);
    }

    const id = readingRef.current;
    const ri = id ? items.findIndex((it) => it.id === id) : -1;
    if (ri >= 0) {
      const v = s.vals[ri]!;
      const y = s.ys.get(id!)?.x ?? 0;
      const p = max > 0 ? Math.max(v / max, v > 0 ? 3 / barMax : 0) : 0;
      const ax = x0 + p * barMax;
      const ay = AXIS + y + rowH / 2;
      setAnchor((a) => (a && Math.abs(a.x - ax) < 0.5 && Math.abs(a.y - ay) < 0.5 ? a : { x: ax, y: ay }));
      const nextTip = { id: id!, value: formatValue(v), rank: rank[ri]! + 1, share: percent.format(total ? v / total : 0) };
      setTip((t) => (t && t.id === nextTip.id && t.value === nextTip.value && t.rank === nextTip.rank && t.share === nextTip.share ? t : nextTip));
    }
    return moving;
  };
  const paintRef = useRef(paint);
  const readingRef = useRef<string | null>(null);
  const cfg = useRef({ last, frameDuration, loop, finish: () => {} });

  const finish = () => {
    const s = sim.current;
    s.playing = false;
    setPlaying(false);
    const lead = leaderAt(last);
    setAnnounce(`Finished at ${frames[last]?.period}.${lead ? ` ${lead.item.label} leads with ${formatValue(lead.value)}.` : ""}`);
  };
  useLayoutEffect(() => {
    paintRef.current = paint;
    readingRef.current = reading;
    cfg.current = { last, frameDuration, loop, finish };
  });

  // A new reading is placed (tooltip anchor and content) as soon as it renders, even when nothing moves.
  useLayoutEffect(() => {
    if (reading) paintRef.current(0);
  }, [reading]);

  const loopFrame = useRef<(now: number) => void>(() => {});
  useLayoutEffect(() => {
    loopFrame.current = (now: number) => {
      const s = sim.current;
      const { last: end, frameDuration: per, loop: again } = cfg.current;
      const dt = s.last ? Math.min(64, now - s.last) : 16;
      s.last = now;
      const reduced = prefersReducedMotion();
      let clockMoving = false;
      if (s.playing && s.visible && !s.dragging && !s.rewinding) {
        s.target = Math.min(end, s.target + dt / Math.max(120, per));
        s.clock = { x: reduced ? Math.floor(s.target + 1e-6) : s.target, v: 0 };
        clockMoving = true;
        if (s.target >= end) {
          if (again && end > 0) {
            s.rewinding = true;
            s.target = 0;
          } else cfg.current.finish();
        }
      } else {
        if (reduced) s.clock = { x: s.target, v: 0 };
        else {
          s.clock = stepSpring(s.clock, s.target, dt, CLOCK);
          if (isSettled(s.clock, s.target, CLOCK)) s.clock = { x: s.target, v: 0 };
          else clockMoving = true;
        }
        if (s.rewinding && !clockMoving) s.rewinding = false;
      }
      const rowsMoving = paintRef.current(dt);
      if ((s.playing && s.visible) || clockMoving || rowsMoving || s.rewinding) s.raf = requestAnimationFrame((t) => loopFrame.current(t));
      else {
        s.raf = 0;
        s.last = 0;
      }
    };
  });
  const kick = () => {
    const s = sim.current;
    if (s.raf) return;
    s.last = 0;
    s.raf = requestAnimationFrame((t) => loopFrame.current(t));
  };
  useEffect(() => {
    const s = sim.current;
    return () => {
      if (s.raf) cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  // Place everything before the first paint, and again when the data or the size changes (rows spring to new ranks).
  const placed = useRef(false);
  const drawable = n > 0 && count > 0;
  useLayoutEffect(() => {
    if (!width) return;
    // Fewer frames than before: never index past the new data.
    const s = sim.current;
    s.target = clamp(s.target, 0, last);
    s.clock = { x: clamp(s.clock.x, 0, last), v: s.clock.v };
    // Springs of items that are gone are dropped.
    for (const id of s.ys.keys()) if (!items.some((it) => it.id === id)) s.ys.delete(id);
    // The first data can come after mount, and is placed where it would have been.
    if (!placed.current) {
      s.target = start;
      s.clock = { x: start, v: 0 };
    }
    paintRef.current(placed.current ? 0 : -1);
    placed.current = drawable;
    kick();
  }, [width, matrix, shown, rowH, last]); // eslint-disable-line react-hooks/exhaustive-deps

  // Playback follows the resolved playing state. Starting at the end replays from the first period.
  useEffect(() => {
    const s = sim.current;
    s.playing = playing;
    if (playing) {
      if (s.clock.x >= last - 1e-3 && last > 0) {
        s.rewinding = true;
        s.target = 0;
      } else if (!s.rewinding) s.target = s.clock.x;
    } else if (s.rewinding) {
      // Paused mid-replay: stay where the sweep is.
      s.rewinding = false;
      s.target = s.clock.x;
    }
    kick();
  }, [playing, last]);

  // A controlled frame glides the race there (the frame it reports back is already where the clock is heading).
  useEffect(() => {
    if (frame === undefined) return;
    const s = sim.current;
    const f = clamp(Math.round(frame), 0, last);
    // A frame we just reported while gliding or playing is an echo of the parent following along, not a new request.
    if (periodAt(s.target, count) === f || f === s.reported) return;
    s.target = f;
    kick();
  }, [frame, last, count]);

  // Leaving ticks fade out, then go.
  useEffect(() => {
    if (!ticks.some((t) => t.leaving)) return;
    const id = window.setTimeout(() => setTicks((prev) => prev.filter((t) => !t.leaving)), 260);
    return () => window.clearTimeout(id);
  }, [ticks]);

  // Off screen or in a hidden tab the loop rests; the first time it is mostly in view, autoplay starts.
  const autoDone = useRef(false);
  const auto = useRef({ autoPlay, start: () => setPlaying(true) });
  useLayoutEffect(() => {
    auto.current = { autoPlay, start: () => setPlaying(true) };
  });
  useEffect(() => {
    const el = figure.current;
    if (!el) return;
    const s = sim.current;
    let inView = true;
    const sync = () => {
      s.visible = inView && !document.hidden;
      if (s.visible) kick();
    };
    document.addEventListener("visibilitychange", sync);
    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          const e = entries[entries.length - 1];
          if (!e) return;
          inView = e.isIntersecting;
          sync();
          if (drawable && e.intersectionRatio >= 0.35 && !autoDone.current) {
            autoDone.current = true;
            if (auto.current.autoPlay && !prefersReducedMotion() && !s.playing) auto.current.start();
          }
        },
        { threshold: [0, 0.35] },
      );
      io.observe(el);
    }
    return () => {
      document.removeEventListener("visibilitychange", sync);
      io?.disconnect();
    };
  }, [drawable]);

  const toggle = () => {
    const s = sim.current;
    autoDone.current = true;
    if (playing) {
      setPlaying(false);
      setAnnounce(`Paused at ${frames[periodAt(s.clock.x, count)]?.period}.`);
    } else {
      setPlaying(true);
      setAnnounce(s.clock.x >= last - 1e-3 ? `Replaying from ${frames[0]?.period}.` : "Playing.");
    }
  };
  const goTo = (f: number) => {
    const s = sim.current;
    autoDone.current = true;
    const to = clamp(f, 0, last);
    if (playing) setPlaying(false);
    s.playing = false;
    s.rewinding = false;
    s.target = to;
    kick();
    const lead = leaderAt(to);
    setAnnounce(`${frames[to]?.period}.${lead ? ` Leading: ${lead.item.label}, ${formatValue(lead.value)}.` : ""}`);
  };
  const read = (id: string | null, spoken: boolean) => {
    setReading(id);
    if (!id) {
      setAnchor(null);
      return;
    }
    if (spoken) {
      const s = sim.current;
      const i = items.findIndex((it) => it.id === id);
      const r = s.order.indexOf(i);
      setAnnounce(`${items[i]?.label}, rank ${r + 1} of ${n}, ${formatValue(s.vals[i] ?? 0)} in ${frames[periodAt(s.clock.x, count)]?.period}.`);
    }
  };
  const readRank = (d: number) => {
    const s = sim.current;
    const cur = reading ? s.order.indexOf(items.findIndex((it) => it.id === reading)) : -1;
    const r = cur < 0 ? (d > 0 ? 0 : shown - 1) : clamp(cur + d, 0, shown - 1);
    const id = items[s.order[r]!]?.id;
    if (id) {
      setKeyRead(true);
      read(id, true);
    }
  };

  const onPlotKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      toggle();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      goTo(periodAt(sim.current.target, count) + (e.key === "ArrowRight" ? 1 : -1));
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      readRank(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      goTo(e.key === "Home" ? 0 : last);
    } else if (e.key === "Escape" && reading) {
      e.preventDefault();
      read(null, false);
    }
  };
  const onSliderKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -3, PageUp: 3 };
    if (e.key in moves) {
      e.preventDefault();
      goTo(periodAt(sim.current.target, count) + moves[e.key]!);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      goTo(e.key === "Home" ? 0 : last);
    } else if (e.key === " ") {
      e.preventDefault();
      toggle();
    }
  };

  const fromTrack = (e: PointerEvent<HTMLDivElement>) => {
    const r = trackEl.current?.getBoundingClientRect();
    if (!r) return 0;
    return clamp(((e.clientX - r.left) / Math.max(1, r.width)) * last, 0, last);
  };
  const onScrubDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !last) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    sliderEl.current?.focus({ preventScroll: true });
    autoDone.current = true;
    const s = sim.current;
    if (playing) setPlaying(false);
    s.playing = false;
    s.rewinding = false;
    s.dragging = true;
    s.target = fromTrack(e);
    kick();
  };
  const onScrubMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    if (!s.dragging) return;
    s.target = fromTrack(e);
    kick();
  };
  const onScrubUp = () => {
    const s = sim.current;
    if (!s.dragging) return;
    s.dragging = false;
    goTo(Math.round(s.target));
  };

  const onPlotPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.buttons) return;
    const r = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - r.top - AXIS;
    const rank = Math.floor(y / rowH);
    if (y < 0 || rank >= shown) {
      if (reading) read(null, false);
      return;
    }
    const id = items[sim.current.order[rank]!]?.id ?? null;
    if (id !== reading) {
      setKeyRead(false);
      read(id, false);
    }
  };

  if (!n || !count) {
    return (
      <figure ref={figure} className={cn("m-0 min-w-0", className)}>
        <ChartEmpty label={label} height={200}>
          {empty}
        </ChartEmpty>
      </figure>
    );
  }

  const tipItem = tip ? items.find((it) => it.id === tip.id) : undefined;
  const atEnd = !playing && period === last && last > 0;
  const playLabel = playing ? "Pause" : atEnd ? "Replay" : "Play";
  const initial = matrix[start]!;

  return (
    <figure ref={figure} data-slot="race-bar-chart" className={cn("relative m-0 grid min-w-0 gap-3", className)}>
      <div className="flex min-w-0 items-end justify-between gap-3">
        <p aria-hidden="true" className="m-0 h-9 min-w-0 overflow-hidden text-[28px] leading-9 font-semibold tracking-[-0.02em]">
          <span key={period} className="block truncate animate-[su-race-period-in_var(--su-dur-slow)_var(--su-ease-out)] motion-reduce:animate-none">
            {frames[period]?.period}
          </span>
        </p>
        <p className="m-0 mb-1 flex-none text-[13px] text-muted-foreground">
          {totalLabel}{" "}
          <span ref={totalEl} className="font-medium text-foreground tabular-nums">
            {formatValue(initial.reduce((a, v) => a + v, 0))}
          </span>
        </p>
      </div>

      <div
        ref={plotRef}
        role="group"
        tabIndex={0}
        aria-roledescription="bar chart race"
        aria-label={`${label}, ${frames[0]?.period} to ${frames[last]?.period}. Space plays or pauses, Left and Right step through periods, Up and Down read the bars by rank.`}
        onKeyDown={onPlotKey}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && reading && read(null, false)}
        onPointerMove={onPlotPointer}
        onPointerDown={(e) => e.pointerType !== "mouse" && onPlotPointer(e)}
        onPointerLeave={(e) => e.pointerType === "mouse" && reading && read(null, false)}
        className={cn("relative min-w-0 touch-pan-y overflow-hidden rounded-md select-none", PLOT_FOCUS)}
        style={{ height: AXIS + plotH + 4 }}
      >
        {width > 0 && (
          <>
            <span aria-hidden="true" className="absolute w-px bg-border" style={{ left: x0, top: AXIS - 4, height: plotH + 4 }} />
            {ticks.map((t) => (
              <span
                key={t.v}
                ref={(el) => {
                  if (el) tickEls.current.set(t.v, el);
                  else tickEls.current.delete(t.v);
                }}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 h-full"
              >
                {/* The label rolls in and out of its own clipped line (full contrast at every frame); the gridline fades. */}
                <span className="absolute top-0 left-0 h-4 -translate-x-1/2 overflow-hidden">
                  <span className={cn("block text-[11.5px] leading-4 whitespace-nowrap text-muted-foreground tabular-nums motion-reduce:animate-none", t.leaving ? "animate-[su-race-tick-out_var(--su-dur)_var(--su-ease-out)_forwards]" : "animate-[su-race-tick-in_var(--su-dur)_var(--su-ease-out)]")}>{tick(t.v)}</span>
                </span>
                <span className={cn("absolute left-0 w-px bg-border/70 motion-reduce:animate-none", t.leaving ? "animate-[su-fade-out_var(--su-dur)_var(--su-ease-out)_forwards]" : "animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]")} style={{ top: AXIS - 4, height: plotH + 4 }} />
              </span>
            ))}
            <div className="absolute inset-x-0" style={{ top: AXIS, height: plotH }}>
              {items.map((it, i) => {
                const hue = colorOf(it);
                const mine = it.id === highlight;
                const on = reading === it.id;
                return (
                  <div
                    key={it.id}
                    ref={(el) => {
                      if (!el) return void rows.current.delete(it.id);
                      const bar = el.querySelector<HTMLDivElement>("[data-su-race-bar]");
                      const value = el.querySelector<HTMLSpanElement>("[data-su-race-value]");
                      if (bar && value) rows.current.set(it.id, { row: el, bar, value });
                    }}
                    aria-hidden="true"
                    className="invisible absolute top-0 left-0 w-full will-change-transform"
                    style={{ height: rowH }}
                  >
                    <span
                      className={cn("absolute top-1/2 left-0 -translate-y-1/2 truncate pr-1 text-right leading-5", narrow ? "text-[12.5px]" : "text-[13px]", mine ? "font-medium text-foreground" : "text-muted-foreground", on && "text-foreground")}
                      style={{ width: nameW }}
                    >
                      {it.label}
                    </span>
                    <div className="absolute overflow-hidden" style={{ left: x0, width: barMax, top: (rowH - barH) / 2, height: barH }}>
                      <div
                        data-su-race-bar=""
                        className="size-full rounded-r-[5px] border-r-[3px] transition-[filter] duration-(--su-dur-fast) ease-(--su-ease-out)"
                        style={{
                          transform: "translateX(-100%)",
                          background: `color-mix(in oklab, ${hue} ${mine ? 46 : 30}%, ${CHART_SURFACE})`,
                          borderColor: hue,
                          filter: on ? "brightness(0.94)" : undefined,
                        }}
                      />
                    </div>
                    <span data-su-race-value="" className={cn("absolute top-1/2 left-0 text-[12.5px] leading-4 whitespace-nowrap tabular-nums", mine ? "font-semibold" : "font-medium")}>
                      {formatValue(initial[i] ?? 0)}
                    </span>
                  </div>
                );
              })}
            </div>
            <ChartTooltip anchor={reading && anchor && tipItem && tipItem.id === reading ? anchor : null} bounds={{ width, height: AXIS + plotH + 4 }} instant={keyRead} gap={gutter - 6}>
              {tipItem && tip && (
                <>
                  <div className="flex min-w-0 items-center gap-2 font-medium">
                    <span className="size-2 flex-none rounded-[3px]" style={{ background: colorOf(tipItem) }} />
                    <span className="min-w-0 truncate">{tipItem.label}</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-3">
                    <span className="text-muted-foreground">Rank {tip.rank} of {n}</span>
                    <span className="font-medium tabular-nums">{tip.value}</span>
                  </div>
                  <div className="text-[11.5px] text-muted-foreground tabular-nums">
                    {tip.share} of {totalLabel.toLowerCase()}
                    {tipItem.group && groupIndex.has(tipItem.group) ? ` · ${groups!.find((g) => g.id === tipItem.group)!.label}` : ""}
                  </div>
                </>
              )}
            </ChartTooltip>
          </>
        )}
      </div>

      {usedGroups.length > 0 && (
        <ul aria-label="Groups" className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[12.5px] text-muted-foreground">
          {usedGroups.map((g) => {
            const hue = hueOf(groupIndex.get(g.id) ?? 99);
            return (
              <li key={g.id} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-3 rounded-r-[3px] border-r-2" style={{ background: `color-mix(in oklab, ${hue} 30%, ${CHART_SURFACE})`, borderColor: hue }} />
                {g.label}
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex min-w-0 items-center gap-3">
        <Button variant="secondary" size="md" onClick={toggle} aria-label={playLabel} className="rounded-full pointer-coarse:min-h-10" icon={playing ? <PauseGlyph /> : atEnd ? <ReplayGlyph /> : <PlayGlyph />} />
        <div className="min-w-0 flex-1 py-3" onPointerDown={onScrubDown} onPointerMove={onScrubMove} onPointerUp={onScrubUp} onPointerCancel={onScrubUp} style={{ touchAction: "pan-y" }}>
          <div
            ref={sliderEl}
            role="slider"
            tabIndex={0}
            aria-label="Period"
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={start}
            aria-valuetext={frames[start]?.period}
            onKeyDown={onSliderKey}
            className="group relative h-1.5 w-full cursor-pointer rounded-full bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-offset-4 focus-visible:ring-offset-card"
          >
            <div ref={trackEl} className="absolute inset-0">
              <div ref={fillEl} className="absolute inset-0 origin-left rounded-full bg-foreground/60" style={{ transform: `scaleX(${last ? start / last : 0})` }} />
              {last > 0 &&
                frames.map((f, i) =>
                  i > 0 && i < last ? <span key={i} aria-hidden="true" className="absolute top-1/2 size-[3px] -translate-1/2 rounded-full bg-foreground/35" style={{ left: `${(i / last) * 100}%` }} /> : null,
                )}
              <div ref={thumbEl} aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${last ? (start / last) * 100 : 0}%)` }}>
                <span className="absolute top-1/2 left-0 size-4 -translate-1/2 rounded-full border border-border bg-card shadow-sm transition-[scale] duration-(--su-dur-fast) group-focus-visible:scale-125 group-active:scale-110" />
              </div>
            </div>
          </div>
          <div aria-hidden="true" className="mt-3 flex justify-between gap-3 text-[12px] text-muted-foreground">
            <span className="truncate">{frames[0]?.period}</span>
            <span className="truncate">{frames[last]?.period}</span>
          </div>
        </div>
      </div>

      <p id={`${uid}-live`} className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <ChartDataTable
        caption={label}
        head={["Item", ...frames.map((f) => f.period)]}
        rows={items.map((it, i) => ({ key: it.id, cells: [it.label, ...matrix.map((row) => formatValue(row[i] ?? 0))] }))}
      />
    </figure>
  );
}

function PlayGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 3.5v9l7.5-4.5z" fill="currentColor" stroke="currentColor" strokeWidth={1} strokeLinejoin="round" />
    </svg>
  );
}
function PauseGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5.5 3.5v9M10.5 3.5v9" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}
function ReplayGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8a5 5 0 1 0 1.5-3.55M3 2.75v2.5h2.5" />
    </svg>
  );
}

export default RaceBarChart;

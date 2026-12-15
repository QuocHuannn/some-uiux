"use client";
/** @registry name="brush-chart" type="ui" title="Brush Chart" description="A long, dense time series with an overview strip in plain SVG: drag a window over the strip to zoom, resize it by its handles, pan it, tap to recentre and double-click to reset. The value axis springs to the tallest point in view, a seven-day trend replaces the raw line when zoomed out, and events read in place. Every handle is a keyboard slider." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/brush-chart/brush-chart.tsx via https://uiarc.dev/r/brush-chart.json (fetched 2026-12-15).

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SERIES_COLORS } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, REVEAL_SPRING, playSpring, useSeen, useWidth } from "../chart/chart-parts";
import { DAY, lowerBound, niceTop, timeLine, timeTicks, trendOf, type TimePoint } from "./brush-chart-utils";

export interface BrushChartDatum {
  /** A point in time, as a Date or epoch ms. Points must be in ascending order. */
  date: Date | number;
  value: number;
}

export interface BrushChartAnnotation {
  date: Date | number;
  /** Short label printed beside the marker when there is room, such as "v2 launch". */
  label: string;
  /** Longer note for the tooltip and screen readers. */
  description?: string;
}

export interface BrushChartProps {
  data: BrushChartDatum[];
  /** What is measured, such as "Daily active users". Names the chart for assistive tech and captions the table. */
  label: string;
  /** Unit after each value, such as "users". */
  unit?: string;
  /** A value in the tooltip, live region and table. Default: grouped numbers. */
  format?: (value: number) => string;
  /** The value axis. Default: compact numbers (12K). */
  formatTick?: (value: number) => string;
  /** A date in the tooltip and announcements. Default: "Mon, Sep 14, 2026" (UTC). */
  formatDate?: (date: Date) => string;
  /** Events drawn as markers on the plot and the strip. */
  annotations?: BrushChartAnnotation[];
  /** Controlled window as [start, end] epoch ms. A new value glides the window there. */
  range?: [number, number];
  /** First window when uncontrolled. Default: the whole series. */
  defaultRange?: [number, number];
  /** Called while the window is dragged, resized, stepped or reset. */
  onRangeChange?: (range: [number, number]) => void;
  /** The narrowest window in ms. Default seven days. */
  minSpan?: number;
  /** Main plot height in px. Default 240. */
  height?: number;
  /** Overview strip height in px. Default 52. */
  overviewHeight?: number;
  /** Shown when there are fewer than two points. */
  empty?: ReactNode;
  className?: string;
}

type Drag = { mode: "start" | "end" | "pan" | "new"; pointerX: number; from: [number, number]; anchor: number; moved: boolean };

const ACCENT = SERIES_COLORS[0]!;
const EVENT = SERIES_COLORS[3]!;
const TOP = 28;
const GRIP = 14;
const compactFmt = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const utc = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o });
const fullDate = utc({ weekday: "short", month: "short", day: "numeric", year: "numeric" });
const shortDate = utc({ month: "short", day: "numeric", year: "numeric" });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const time = (d: Date | number) => (typeof d === "number" ? d : d.getTime());
const FADE = "transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/**
 * A long time series with an overview strip. Drag across the strip to draw a window, drag the window to pan, drag its
 * handles to resize; the main plot zooms to it and its value axis follows the tallest point in view.
 */
export function BrushChart({
  data,
  label,
  unit = "",
  format: formatValue = (v) => grouped.format(v),
  formatTick = (v) => compactFmt.format(v),
  formatDate = (d) => fullDate.format(d),
  annotations = [],
  range,
  defaultRange,
  onRangeChange,
  minSpan = 7 * DAY,
  height = 240,
  overviewHeight = 52,
  empty: emptyText = "No data yet",
  className,
}: BrushChartProps) {
  const uid = `su-brush${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [plot, width] = useWidth<HTMLDivElement>();
  const [strip, stripWidth] = useWidth<HTMLDivElement>();

  const points = useMemo<TimePoint[]>(() => data.map((d) => ({ t: time(d.date), value: Number.isFinite(d.value) ? d.value : 0 })), [data]);
  const trend = useMemo(() => trendOf(points), [points]);
  const events = useMemo(() => annotations.map((a) => ({ ...a, t: time(a.date) })).sort((a, b) => a.t - b.t), [annotations]);
  const empty = points.length < 2;
  const first = points[0]?.t ?? 0;
  const lastT = points[points.length - 1]?.t ?? 1;
  const whole: [number, number] = [first, lastT];
  const fit = ([s0, e0]: [number, number]): [number, number] => {
    const span = clamp(e0 - s0, Math.min(minSpan, lastT - first), lastT - first);
    const s = clamp(s0, first, lastT - span);
    return [s, s + span];
  };

  // The window: follows the finger 1:1 while dragged, glides on a spring when set from outside, recentred or reset.
  // null: no window chosen yet, so it is defaultRange or the whole series of whatever data is there now. A chart mounted
  // empty (a fetch in flight) therefore opens on the whole series when the data arrives, and empties back to that default.
  const [chosen, setView] = useState<[number, number] | null>(range ?? null);
  const [wasEmpty, setWasEmpty] = useState(empty);
  if (wasEmpty !== empty) {
    setWasEmpty(empty);
    if (empty && !range) setView(null);
  }
  const view = chosen ?? defaultRange ?? whole;
  const viewRef = useRef(view);
  const flight = useRef<(() => void) | null>(null);
  const place = (next: [number, number]) => {
    viewRef.current = next;
    setView(next);
  };
  const glideTo = (next: [number, number]) => {
    flight.current?.();
    const from = viewRef.current;
    flight.current = playSpring((t) => place([from[0] + (next[0] - from[0]) * t, from[1] + (next[1] - from[1]) * t]));
  };
  const commit = (next: [number, number], smooth: boolean) => {
    const target = fit(next);
    if (smooth) glideTo(target);
    else {
      flight.current?.();
      place(target);
    }
    onRangeChange?.(target);
  };
  const rangeKey = range ? `${range[0]}:${range[1]}` : "";
  useEffect(() => {
    if (!range || empty) return;
    const target = fit(range);
    const now = viewRef.current;
    if (Math.abs(target[0] - now[0]) + Math.abs(target[1] - now[1]) > 1000) glideTo(target);
  }, [rangeKey, empty]); // eslint-disable-line react-hooks/exhaustive-deps

  // The window drawn: always inside the data (new data that no longer covers the window pulls it back in), and what
  // gestures and keys start from.
  const [start, end] = empty ? [0, 1] : fit(view);
  useLayoutEffect(() => {
    if (!empty) viewRef.current = [start, end];
  });
  const span = Math.max(1, end - start);
  const from = Math.max(0, lowerBound(points, start) - 1);
  const to = Math.min(points.length, lowerBound(points, end) + 1);
  let peak = 0;
  for (let i = from; i < to; i++) peak = Math.max(peak, points[i]!.value);
  const scale = niceTop(peak * 1.04);

  // The value axis springs to the tallest point in view, so zooming into a quiet stretch fills the plot.
  const [top, setTop] = useState(scale.top);
  const topRef = useRef(scale.top);
  const aimed = useRef(scale.top);
  useEffect(() => {
    if (aimed.current === scale.top) return;
    aimed.current = scale.top;
    const a = topRef.current;
    const b = scale.top;
    return playSpring((t) => {
      topRef.current = a + (b - a) * t;
      setTop(topRef.current);
    });
  }, [scale.top]);
  useEffect(() => () => flight.current?.(), []);

  const x = (t: number) => ((t - start) / span) * width;
  const y = (v: number) => TOP + (1 - v / (top || 1)) * (height - TOP);
  const line = width && !empty ? timeLine(points, from, to, x, y, width) : "";
  const area = line ? `${line}L${x(points[to - 1]!.t).toFixed(1)},${height}L${x(points[from]!.t).toFixed(1)},${height}Z` : "";
  const trendLine = width && !empty ? timeLine(trend, from, to, x, y, width * 4) : "";
  const band = trendLine
    ? `${timeLine(trend.map((p) => ({ t: p.t, value: p.high })), from, to, x, y, width * 4)}L${timeLine(trend.map((p) => ({ t: p.t, value: p.low })), from, to, x, y, width * 4).slice(1).split("L").reverse().join("L")}Z`
    : "";
  // How much of the raw line shows: all of it from 3.75px a point, none under 3.25px, so the cross-fade between trend and raw line is brief.
  const pxPerPoint = empty ? width : (width * (lastT - first)) / (points.length - 1) / span;
  const detail = clamp((pxPerPoint - 3.25) / 0.5, 0, 1);
  const ticks = scale.top > 0 ? Array.from({ length: Math.round(scale.top / scale.step) + 1 }, (_, i) => Number((i * scale.step).toPrecision(12))) : [];
  const xTicks = width && !empty ? timeTicks(start, end, width) : [];

  // Overview: the whole series, drawn once per width.
  const ox = (t: number) => ((t - first) / (lastT - first || 1)) * stripWidth;
  const overview = useMemo(() => {
    if (!stripWidth || empty) return { line: "", area: "", marks: [] as { t: number; x: number; y: number }[] };
    const max = niceTop(trend.reduce((m, p) => Math.max(m, p.value), 0)).top || 1;
    const oy = (v: number) => 4 + (1 - v / max) * (overviewHeight - 4);
    const sx = (t: number) => ((t - first) / (lastT - first || 1)) * stripWidth;
    const path = timeLine(trend, 0, trend.length, sx, oy, stripWidth * 4);
    const marks = events.map((ev) => ({ t: ev.t, x: sx(ev.t), y: oy(trend[clamp(lowerBound(trend, ev.t), 0, trend.length - 1)]!.value) }));
    return { line: path, area: `${path}L${stripWidth},${overviewHeight}L0,${overviewHeight}Z`, marks };
  }, [trend, events, stripWidth, overviewHeight, empty, first, lastT]);
  const wx0 = ox(start);
  const wx1 = ox(end);
  // Keyboard targets stay at least 24px wide and side by side even when the window is a sliver: the window's box grows
  // around its centre and each handle's box sits just outside it (overhanging the strip by at most 12px); the grips stay on the real edges.
  const target = (() => {
    const winW = Math.max(24, wx1 - wx0);
    const winL = clamp((wx0 + wx1) / 2 - winW / 2, 0, Math.max(0, stripWidth - winW));
    return { winW, winL, startL: Math.max(-12, winL - 24), endL: Math.min(stripWidth - 12, winL + winW) };
  })();

  // The line draws in from the left once, the first time it is seen.
  const [reveal, setReveal] = useState(0);
  useEffect(() => {
    if (empty || !seen) return;
    return playSpring(setReveal, REVEAL_SPRING);
  }, [empty, seen]);

  // The crosshair sits on the nearest point in view; the tooltip glides above it and never leaves the plot.
  const [active, setActive] = useState<{ i: number; keyed: boolean } | null>(null);
  const [hoverEvent, setHoverEvent] = useState<number | null>(null);
  const index = active !== null && active.i >= from && active.i < to ? active.i : null;
  const nearest = (clientX: number) => {
    const rect = plot.current?.getBoundingClientRect();
    if (!rect?.width || empty) return null;
    const t = start + ((clientX - rect.left) / rect.width) * span;
    const at = clamp(lowerBound(points, t), 1, points.length - 1);
    return clamp(t - points[at - 1]!.t < points[at]!.t - t ? at - 1 : at, Math.max(0, from), to - 1);
  };
  const readAt = (clientX: number) => {
    const i = nearest(clientX);
    setActive(i === null ? null : { i, keyed: false });
  };
  const cx = index === null ? 0 : x(points[index]!.t);
  const cy = index === null ? 0 : y(trend[index]!.value + (points[index]!.value - trend[index]!.value) * detail);
  const eventAt = index === null ? null : (events.find((ev) => Math.abs(ev.t - points[index]!.t) < DAY / 2) ?? null);
  const shownEvent = hoverEvent !== null ? (events[hoverEvent] ?? null) : null;
  const anchor = shownEvent ? { x: x(shownEvent.t), y: TOP } : index !== null ? { x: cx, y: cy } : null;

  const onPlotMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || e.buttons) readAt(e.clientX);
  };
  const onPlotKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (e.key === "Escape") {
      if (index !== null) {
        e.preventDefault();
        setActive(null);
      }
      return;
    }
    const current = index ?? to - 1;
    const page = Math.max(1, Math.round((to - from) / 8));
    const next = ({ ArrowLeft: current - 1, ArrowRight: index === null ? to - 1 : current + 1, PageDown: current - page, PageUp: current + page, Home: from, End: to - 1 } as Record<string, number>)[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActive({ i: clamp(next, Math.max(0, from), to - 1), keyed: true });
  };

  // Overview gestures: grab an edge to resize, the window to pan, or empty track to draw a new window. A tap recentres.
  const drag = useRef<Drag | null>(null);
  const toTime = (clientX: number) => {
    const rect = strip.current?.getBoundingClientRect();
    return rect?.width ? first + clamp((clientX - rect.left) / rect.width, 0, 1) * (lastT - first) : first;
  };
  const onStripDown = (e: PointerEvent<HTMLDivElement>) => {
    if (empty || e.button > 0 || !strip.current) return;
    const rect = strip.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const mode: Drag["mode"] = Math.abs(px - wx0) <= GRIP && px <= (wx0 + wx1) / 2 ? "start" : Math.abs(px - wx1) <= GRIP ? "end" : px > wx0 && px < wx1 ? "pan" : "new";
    drag.current = { mode, pointerX: e.clientX, from: viewRef.current, anchor: toTime(e.clientX), moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    flight.current?.();
  };
  const onStripMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.pointerX) < 3) return;
    d.moved = true;
    const t = toTime(e.clientX);
    const shift = t - d.anchor;
    const [s, en] = d.from;
    const least = Math.min(minSpan, lastT - first);
    const next: [number, number] =
      d.mode === "pan" ? [s + shift, en + shift] : d.mode === "start" ? [clamp(t, first, en - least), en] : d.mode === "end" ? [s, clamp(t, s + least, lastT)] : [Math.min(d.anchor, t), Math.max(d.anchor, t)];
    if (d.mode === "new" && next[1] - next[0] < least) {
      if (t >= d.anchor) next[1] = next[0] + least;
      else next[0] = next[1] - least;
    }
    commit(next, false);
  };
  const onStripUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || d.mode !== "new") return;
    const half = (viewRef.current[1] - viewRef.current[0]) / 2;
    commit([d.anchor - half, d.anchor + half], true);
  };
  const reset = () => commit(whole, true);

  const stepSize = Math.max(DAY, (lastT - first) / Math.max(1, points.length - 1));
  const onHandleKey = (e: KeyboardEvent<HTMLDivElement>, edge: "start" | "end" | "window") => {
    const [s, en] = viewRef.current;
    const win = en - s;
    const big = e.shiftKey || e.key.startsWith("Page");
    const delta = ({ ArrowLeft: -1, ArrowDown: -1, PageDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 1 } as Record<string, number>)[e.key];
    const least = Math.min(minSpan, lastT - first);
    let next: [number, number] | null = null;
    if (e.key === "Escape" || e.key === "0") next = whole;
    else if (edge === "window" && (e.key === "+" || e.key === "=")) next = [s + win / 4, en - win / 4];
    else if (edge === "window" && (e.key === "-" || e.key === "_")) next = [s - win / 2, en + win / 2];
    else if (e.key === "Home") next = edge === "end" ? [s, s + least] : [first, edge === "window" ? first + win : en];
    else if (e.key === "End") next = edge === "start" ? [en - least, en] : [edge === "window" ? lastT - win : s, lastT];
    else if (delta) {
      const move = delta * (edge === "window" ? win * (big ? 0.5 : 0.1) : stepSize * (big ? 10 : 1));
      next = edge === "window" ? [s + move, en + move] : edge === "start" ? [Math.min(s + move, en - least), en] : [s, Math.max(en + move, s + least)];
    }
    if (!next) return;
    e.preventDefault();
    commit(next, e.key === "Escape" || e.key === "0");
  };

  const format = (v: number) => `${formatValue(v)}${unit ? ` ${unit}` : ""}`;
  const reading = index === null ? null : points[index]!;
  const previous = index !== null && index >= 7 ? points[index - 7] : null;
  const change = reading && previous && previous.value ? (reading.value - previous.value) / previous.value : null;
  const windowText = `${shortDate.format(start)} to ${shortDate.format(end)}`;
  const inWindow = events.filter((ev) => ev.t >= start && ev.t <= end);
  // Event labels are placed left to right and skipped when they would collide with the one before.
  const labelled = new Map<number, boolean>();
  let edge = -Infinity;
  inWindow.forEach((ev, at) => {
    const px = x(ev.t);
    const w = ev.label.length * 6.2 + 4;
    const next = at + 1 < inWindow.length ? x(inWindow[at + 1]!.t) - 10 : width;
    if (px + 14 >= edge && px + 14 + w <= next) {
      labelled.set(ev.t, false);
      edge = px + 14 + w + 8;
      return;
    }
    if (px - 14 - w >= Math.max(0, edge) && (at === 0 || px - 14 - w >= x(inWindow[at - 1]!.t) + 40)) {
      labelled.set(ev.t, true);
      edge = px + 12;
      return;
    }
    edge = Math.max(edge, px + 12);
  });
  const announce = reading ? `${formatDate(new Date(reading.t))}, ${format(reading.value)}${eventAt ? `. ${eventAt.label}` : ""}` : "";
  const summary = empty ? `${label}. No data.` : `${label}, ${shortDate.format(first)} to ${shortDate.format(lastT)}. Showing ${windowText}.`;

  if (empty)
    return (
      <figure ref={figure} className={cn("relative m-0 min-w-0", className)} aria-label={label}>
        <ChartEmpty label={label} height={height}>
          {emptyText}
        </ChartEmpty>
      </figure>
    );

  return (
    <figure ref={figure} className={cn("relative m-0 grid min-w-0 grid-cols-[minmax(0,1fr)_44px] grid-rows-[auto_28px_auto]", className)} aria-label={label}>
      <div
        ref={plot}
        role="group"
        tabIndex={0}
        aria-roledescription="chart"
        aria-label={`${label}, ${windowText}. Left and right arrows read values.`}
        className={cn("relative col-start-1 row-start-1 min-w-0 cursor-crosshair touch-pan-y select-none rounded-md", PLOT_FOCUS)}
        style={{ height }}
        onPointerMove={onPlotMove}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            readAt(e.clientX);
          }
        }}
        onPointerUp={(e) => e.pointerType !== "mouse" && setActive(null)}
        onPointerCancel={() => setActive(null)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        onKeyDown={onPlotKey}
        onBlur={() => setActive(null)}
        onDoubleClick={reset}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) setActive((a) => a ?? { i: to - 1, keyed: true });
        }}
      >
        {width > 0 && (
          <svg width={width} height={height} className="block overflow-visible text-foreground" aria-hidden="true" focusable="false">
            <defs>
              <clipPath id={`${uid}-plot`}>
                <rect x={0} y={-8} width={Math.max(0, width * reveal)} height={height + 16} />
              </clipPath>
            </defs>
            {ticks.slice(1).map((v) => (
              <line key={v} x1={0} x2={width} y1={Math.round(y(v)) + 0.5} y2={Math.round(y(v)) + 0.5} stroke="currentColor" strokeOpacity={0.1} shapeRendering="crispEdges" />
            ))}
            <line x1={0} x2={width} y1={height - 0.5} y2={height - 0.5} stroke="currentColor" strokeOpacity={0.3} shapeRendering="crispEdges" />
            {inWindow.map((ev) => {
              const on = shownEvent?.t === ev.t || eventAt?.t === ev.t;
              return <line key={ev.t} x1={Math.round(x(ev.t)) + 0.5} x2={Math.round(x(ev.t)) + 0.5} y1={TOP - 10} y2={height} stroke={on ? EVENT : "currentColor"} strokeOpacity={on ? 1 : 0.25} shapeRendering="crispEdges" />;
            })}
            <g clipPath={`url(#${uid}-plot)`}>
              <path d={band} fill={ACCENT} fillOpacity={0.14} style={{ opacity: 1 - detail }} />
              <path d={area} fill={ACCENT} fillOpacity={0.1} style={{ opacity: detail }} />
              <path d={trendLine} fill="none" stroke={ACCENT} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 1 - detail }} />
              <path d={line} fill="none" stroke={ACCENT} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ opacity: detail }} />
            </g>
            <line x1={Math.round(cx) + 0.5} x2={Math.round(cx) + 0.5} y1={TOP - 10} y2={height} stroke="currentColor" strokeOpacity={0.45} shapeRendering="crispEdges" className={cn("pointer-events-none", FADE)} style={{ opacity: index === null ? 0 : 1 }} />
            <circle cx={cx} cy={cy} r={4} fill={ACCENT} stroke={CHART_SURFACE} strokeWidth={2} className={cn("pointer-events-none", FADE)} style={{ opacity: index === null ? 0 : 1 }} />
          </svg>
        )}
        {width > 0 &&
          inWindow.map((ev) => {
            const px = x(ev.t);
            const i = events.indexOf(ev);
            const flip = labelled.get(ev.t);
            const on = shownEvent?.t === ev.t || eventAt?.t === ev.t;
            return (
              <span
                key={ev.t}
                aria-hidden="true"
                className={cn("absolute top-1.5 flex h-6 items-center gap-1.5 whitespace-nowrap text-[11.5px] leading-none text-muted-foreground", flip ? "flex-row-reverse pl-1.5" : "-ml-3 pr-1.5")}
                style={{ left: px, translate: flip ? "calc(-100% + 12px) 0" : undefined }}
                onPointerEnter={() => setHoverEvent(i)}
                onPointerLeave={() => setHoverEvent(null)}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <span className="grid size-6 flex-none place-items-center">
                  <span className={cn("size-[7px] rounded-full transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", on && "scale-[1.3]")} style={{ background: EVENT, boxShadow: `0 0 0 2px ${CHART_SURFACE}` }} />
                </span>
                {/* Only a placed label takes space: an unplaced one near the edge would widen the page on a phone. It fades in when it gets room. */}
                {labelled.has(ev.t) && <span className={cn("animate-[su-fade-in_var(--su-dur-fast)_var(--su-ease-out)] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:animate-none", on && "text-foreground")}>{ev.label}</span>}
              </span>
            );
          })}
        <ChartTooltip anchor={anchor} bounds={{ width, height }} placement="above" instant={active?.keyed && !shownEvent} className="min-w-32 max-w-56">
          {shownEvent ? (
            <>
              <div className="text-[11.5px] text-muted-foreground">{formatDate(new Date(shownEvent.t))}</div>
              <div className="font-medium">{shownEvent.label}</div>
              {shownEvent.description && <div className="text-[11.5px] text-muted-foreground">{shownEvent.description}</div>}
            </>
          ) : reading ? (
            <>
              <div className="text-[11.5px] text-muted-foreground">{formatDate(new Date(reading.t))}</div>
              <div className="text-[14px] font-medium">{format(reading.value)}</div>
              {detail < 1 && index !== null && <div className="text-[11.5px] text-muted-foreground">{formatValue(Math.round(trend[index]!.value))} seven-day average</div>}
              {change !== null && <div className="text-[11.5px] text-muted-foreground">{`${change >= 0 ? "+" : "\u2212"}${Math.abs(change * 100).toFixed(1)}% vs a week earlier`}</div>}
              {eventAt && (
                <div className="mt-1 flex items-center gap-1.5 text-[11.5px]">
                  <span className="size-[7px] flex-none rounded-full" style={{ background: EVENT }} />
                  {eventAt.label}
                </div>
              )}
            </>
          ) : null}
        </ChartTooltip>
      </div>
      <div className="relative col-start-2 row-start-1 min-w-0" aria-hidden="true">
        {ticks.map((v) => (
          <span key={v} className="pointer-events-none absolute left-2.5 -translate-y-1/2 whitespace-nowrap text-[11px] leading-none text-muted-foreground tabular-nums" style={{ top: y(v) }}>
            {formatTick(v)}
          </span>
        ))}
      </div>
      <div className="relative col-start-1 row-start-2 min-w-0" aria-hidden="true">
        {xTicks.map((tk) => {
          const px = x(tk.t);
          return (
            <span key={tk.t} className="absolute top-[9px] whitespace-nowrap text-[11px] leading-none text-muted-foreground tabular-nums" style={{ left: px, translate: `${px < 24 ? 0 : px > width - 24 ? -100 : -50}% 0` }}>
              {tk.label}
            </span>
          );
        })}
      </div>
      <div
        ref={strip}
        className="relative col-start-1 row-start-3 mt-2 min-w-0 cursor-crosshair touch-pan-y select-none rounded-[10px] bg-foreground/[0.03]"
        style={{ height: overviewHeight }}
        onPointerDown={onStripDown}
        onPointerMove={onStripMove}
        onPointerUp={onStripUp}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onDoubleClick={reset}
      >
        <svg width={stripWidth || undefined} height={overviewHeight} className="block text-foreground [clip-path:inset(0_round_10px)]" aria-hidden="true" focusable="false">
          <defs>
            <clipPath id={`${uid}-window`}>
              <rect x={wx0} y={-2} width={Math.max(0, wx1 - wx0)} height={overviewHeight + 4} />
            </clipPath>
          </defs>
          <path d={overview.area} fill="currentColor" fillOpacity={0.04} />
          <path d={overview.line} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeWidth={1} strokeLinejoin="round" />
          <g clipPath={`url(#${uid}-window)`}>
            <path d={overview.area} fill={ACCENT} fillOpacity={0.14} />
            <path d={overview.line} fill="none" stroke={ACCENT} strokeWidth={1} strokeLinejoin="round" />
          </g>
          {overview.marks.map((mk) => (
            <circle key={mk.t} cx={mk.x} cy={mk.y} r={2.5} fill={EVENT} stroke={CHART_SURFACE} strokeWidth={1.5} />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-y-0 left-0 rounded-l-[10px] bg-[color-mix(in_oklab,var(--card)_45%,transparent)]" style={{ width: Math.max(0, wx0) }} />
        <div className="pointer-events-none absolute inset-y-0 right-0 rounded-r-[10px] bg-[color-mix(in_oklab,var(--card)_45%,transparent)]" style={{ left: wx1 }} />
        <div className="pointer-events-none absolute inset-y-0 rounded-[10px] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--chart-1,var(--primary))_45%,transparent)]" style={{ left: wx0, width: Math.max(0, wx1 - wx0) }} />
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${label} window`}
          aria-roledescription="range window"
          aria-valuemin={first}
          aria-valuemax={lastT}
          aria-valuenow={Math.round(start)}
          aria-valuetext={windowText}
          onKeyDown={(e) => onHandleKey(e, "window")}
          className="absolute inset-y-0 cursor-grab rounded-[10px] outline-none transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out) active:cursor-grabbing focus-visible:shadow-[inset_0_0_0_2px_var(--ring)] motion-reduce:transition-none"
          style={{ left: target.winL, width: target.winW }}
        />
        {(["start", "end"] as const).map((edgeKey) => (
          <div
            key={edgeKey}
            role="slider"
            tabIndex={0}
            aria-label={edgeKey === "start" ? "Window start" : "Window end"}
            aria-valuemin={edgeKey === "start" ? first : Math.round(start)}
            aria-valuemax={edgeKey === "start" ? Math.round(end) : lastT}
            aria-valuenow={Math.round(edgeKey === "start" ? start : end)}
            aria-valuetext={shortDate.format(edgeKey === "start" ? start : end)}
            onKeyDown={(e) => onHandleKey(e, edgeKey)}
            className="group absolute top-1/2 h-11 w-6 -translate-y-1/2 cursor-ew-resize touch-none outline-none"
            style={{ left: edgeKey === "start" ? target.startL : target.endL }}
          >
            <span
              className="pointer-events-none absolute top-1/2 h-[22px] w-1.5 -translate-y-1/2 rounded-[3px] bg-popover shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_26%,transparent),0_1px_2px_rgb(0_0_0/0.12)] transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) group-active:scale-y-[1.12] group-focus-visible:shadow-[0_0_0_2px_var(--ring)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-y-[1.12]"
              // The grip sits on the window's edge but stays 4px inside the strip's rounded ends when the window touches them.
              style={{ left: clamp(edgeKey === "start" ? wx0 : wx1, 7, Math.max(7, stripWidth - 7)) - (edgeKey === "start" ? target.startL : target.endL) - 3 }}
            />
          </div>
        ))}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <p className="sr-only">{summary}</p>
      <ChartDataTable
        caption={`${label}, ${windowText}`}
        head={["Date", label, "Event"]}
        rows={points.slice(lowerBound(points, start), lowerBound(points, end + 1)).map((p) => {
          const ev = events.find((it) => Math.abs(it.t - p.t) < DAY / 2);
          return { key: String(p.t), cells: [shortDate.format(p.t), format(p.value), ev ? `${ev.label}${ev.description ? `. ${ev.description}` : ""}` : ""] };
        })}
      />
    </figure>
  );
}

export default BrushChart;

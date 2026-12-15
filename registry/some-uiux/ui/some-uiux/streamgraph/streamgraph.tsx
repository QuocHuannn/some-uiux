"use client";
/** @registry name="streamgraph" type="ui" title="Streamgraph" description="Layers stacked on a wiggle baseline that flow over time, in plain SVG: a new range morphs every layer, a hidden layer thins away while the rest close over it, and hovering a layer isolates it and reads every layer at that point. Arrow keys scrub time and change layer, with a live region and a screen-reader data table." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/streamgraph/streamgraph.tsx via https://uiarc.dev/r/streamgraph.json (fetched 2026-12-15).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { SERIES_COLORS } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, LegendToggle, MORPH_SPRING, PLOT_FOCUS, REVEAL_SPRING, TipRow, playSpring, useSeen, useWidth } from "../chart/chart-parts";
import { SAMPLES, axisPicks, baseline, resample, stackOrder, type StreamOffset } from "./streamgraph-utils";

export type { StreamOffset } from "./streamgraph-utils";

export interface StreamgraphSeries {
  /** Stable identity. A layer keeps its place and colour across data changes, so switching datasets morphs it. */
  key: string;
  /** Name in the legend, the direct label, the tooltip and the data table. */
  label: string;
  /** Any CSS colour. Defaults to --chart-1..5 for the first five layers, then neutral steps. */
  color?: string;
}

export interface StreamgraphDatum {
  /** Stable identity, such as an ISO week. */
  key: string;
  /** Full label for the tooltip and screen readers, such as "Week of Sep 14". */
  label: string;
  /** Short label on the time axis. Leave it out to keep the axis quiet at that point. */
  axisLabel?: string;
  /** One value per series key. Missing values count as zero; negatives as zero. */
  values: Record<string, number | undefined>;
}

export interface StreamgraphProps {
  data: StreamgraphDatum[];
  /** Layers from the centre out: the first runs through the middle of the stream, the rest alternate above and below it. */
  series: StreamgraphSeries[];
  /** What is measured, such as "Support tickets by topic". Names the chart for assistive tech and captions the table. */
  label: string;
  /** Unit after each value, such as "tickets". */
  unit?: string;
  /** Plot height in px. The width follows the container. Default 260. */
  height?: number;
  /** "wiggle" minimises layer slopes for a flowing stream, "silhouette" centres the stack, "zero" stacks from a flat baseline. Default "wiggle". */
  offset?: StreamOffset;
  /** Formats a value in the tooltip, the live region and the table; `series` is left out for the total of a point. Default: grouped numbers. */
  format?: (value: number, series?: StreamgraphSeries) => string;
  /** Controlled hidden layer keys. A hidden layer thins to nothing and the rest close over it. */
  hiddenSeries?: string[];
  defaultHiddenSeries?: string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** Called as the reading moves, and with nulls when it leaves. */
  onActiveChange?: (index: number | null, seriesKey: string | null) => void;
  /** Layer toggles under the plot. Default true when there is more than one layer. */
  legend?: boolean;
  /** Names each layer inside its widest stretch when it is thick enough to hold the text. Default true. */
  directLabels?: boolean;
  /** Header of the first column of the screen-reader table. Default "Date". */
  categoryLabel?: string;
  /** Shown when there are no points. */
  empty?: ReactNode;
  className?: string;
}

type Hover = { index: number; key: string | null; y: number | null; keyed: boolean };
type Frame = { lower: number[][]; upper: number[][]; toY: (v: number) => number };

const PAD = 10;
/** Neutral steps for layers past the fifth, alternating in lightness so neighbours stay apart. */
const SHADES = [30, 18, 24, 14];
const colorOf = (s: StreamgraphSeries, i: number) => s.color ?? (i < SERIES_COLORS.length ? SERIES_COLORS[i]! : `color-mix(in oklab, var(--foreground) ${SHADES[(i - SERIES_COLORS.length) % SHADES.length]}%, ${CHART_SURFACE})`);
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const FADE = "transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/**
 * Layers stacked on a wiggle baseline that flow over time. A new dataset morphs every layer from what is on screen
 * (any length into any length); hovering a layer isolates it; the legend hides and shows layers.
 */
export function Streamgraph({
  data,
  series,
  label,
  unit = "",
  height = 260,
  offset = "wiggle",
  format: formatProp,
  hiddenSeries,
  defaultHiddenSeries,
  onHiddenSeriesChange,
  onActiveChange,
  legend,
  directLabels = true,
  categoryLabel = "Date",
  empty: emptyText = "No data for this range",
  className,
}: StreamgraphProps) {
  const figure = useRef<HTMLElement>(null);
  const [plot, width] = useWidth<HTMLDivElement>();
  const paths = useRef(new Map<string, SVGPathElement>());
  const labels = useRef(new Map<string, SVGTextElement>());
  const crossEl = useRef<SVGLineElement>(null);
  const seen = useSeen(figure);
  const last = data.length - 1;
  const empty = data.length === 0 || series.length === 0;

  const [ownHidden, setOwnHidden] = useState<string[]>(defaultHiddenSeries ?? []);
  const hidden = hiddenSeries ?? ownHidden;
  const toggle = (key: string) => {
    const next = hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key];
    if (hiddenSeries === undefined) setOwnHidden(next);
    onHiddenSeriesChange?.(next);
  };
  const visible = series.filter((s) => !hidden.includes(s.key));

  // Each layer as a dense curve on the shared grid; the painter blends from what is on screen to it.
  const signature = `${series.map((s) => s.key).join(",")}|${data.map((d) => series.map((s) => d.values[s.key] ?? 0).join(",")).join(";")}`;
  const targets = useMemo(() => new Map(series.map((s) => [s.key, resample(data.map((d) => d.values[s.key] ?? 0))])), [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  const [hover, setHover] = useState<Hover | null>(null);
  const [seenSig, setSeenSig] = useState(signature);
  if (seenSig !== signature) {
    setSeenSig(signature);
    if (hover && hover.index > last) setHover(last < 0 ? null : { ...hover, index: last });
  }
  const index = hover && !empty ? Math.min(hover.index, last) : null;
  const [legendKey, setLegendKey] = useState<string | null>(null);
  const wanted = hover?.key ?? legendKey;
  const activeKey = wanted && visible.some((s) => s.key === wanted) ? wanted : null;

  const widthRef = useRef(0);
  const shapes = useRef(new Map<string, number[]>());
  const presence = useRef(new Map<string, { value: number; spring: SpringHandle | null }>());
  const frame = useRef<Frame | null>(null);
  const spots = useRef(new Map<string, number>());
  /** The first swell, 0 to 1: the stream grows out of a hairline along its centre. */
  const grow = useRef(0);
  const live = useRef({ series, offset, height });
  useLayoutEffect(() => {
    live.current = { series, offset, height };
  });

  // One writer for every drawn attribute: morphs, toggles, the first swell and resizes all repaint through here.
  const paint = useCallback(() => {
    const w = widthRef.current;
    if (!w) return;
    const { series: order, offset: mode, height: h } = live.current;
    const layers = order.map((s) => {
      const shape = shapes.current.get(s.key);
      const p = presence.current.get(s.key)?.value ?? 1;
      return shape ? shape.map((v) => v * p) : new Array<number>(SAMPLES).fill(0);
    });
    const stack = stackOrder(order.length, mode);
    const g = baseline(stack.map((i) => layers[i]!), mode);
    const lower: number[][] = new Array(order.length);
    const upper: number[][] = new Array(order.length);
    let running = g.slice();
    for (const i of stack) {
      const layer = layers[i]!;
      lower[i] = running;
      running = running.map((v, j) => v + layer[j]!);
      upper[i] = running;
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (let j = 0; j < SAMPLES; j++) {
      lo = Math.min(lo, g[j]!);
      hi = Math.max(hi, running[j]!);
    }
    if (!Number.isFinite(lo) || hi - lo < 1e-9) {
      lo = -1;
      hi = 1;
    }
    const span = hi - lo;
    const s = grow.current;
    const centre = g.map((v, j) => (v + running[j]!) / 2);
    const toY = (v: number) => PAD + (1 - (v - lo) / span) * (h - PAD * 2);
    const yAt = (v: number, j: number) => toY(centre[j]! + (v - centre[j]!) * s);
    frame.current = { lower, upper, toY };
    const xs = Array.from({ length: SAMPLES }, (_, j) => (j / (SAMPLES - 1)) * w);
    const placed: { text: SVGTextElement; x: number; y: number; room: number; thick: number }[] = [];
    order.forEach((line, i) => {
      const top = upper[i]!;
      const bottom = lower[i]!;
      const node = paths.current.get(line.key);
      if (node) {
        let d = "";
        for (let j = 0; j < SAMPLES; j++) d += `${j ? "L" : "M"}${xs[j]!.toFixed(1)},${yAt(top[j]!, j).toFixed(1)}`;
        for (let j = SAMPLES - 1; j >= 0; j--) d += `L${xs[j]!.toFixed(1)},${yAt(bottom[j]!, j).toFixed(1)}`;
        node.setAttribute("d", `${d}Z`);
      }
      // The label sits where its layer is thickest, and keeps its spot until another stretch is clearly thicker.
      const text = labels.current.get(line.key);
      if (!text) return;
      let best = 4;
      for (let j = 4; j < SAMPLES - 4; j++) if (top[j]! - bottom[j]! > top[best]! - bottom[best]!) best = j;
      const held = spots.current.get(line.key);
      const j = held !== undefined && top[held]! - bottom[held]! >= (top[best]! - bottom[best]!) * 0.8 ? held : best;
      spots.current.set(line.key, j);
      const thick = ((top[j]! - bottom[j]!) / span) * (h - PAD * 2) * s;
      const room = text.getComputedTextLength?.() ?? 60;
      const lx = clamp(xs[j]!, room / 2 + 6, w - room / 2 - 6);
      const ly = yAt((top[j]! + bottom[j]!) / 2, j);
      text.setAttribute("x", lx.toFixed(1));
      text.setAttribute("y", ly.toFixed(1));
      // The band must hold the text everywhere under it (a wiggling band can slip out from under a wide label), with 3px to spare.
      let inside = thick >= 19 && room < w * 0.45;
      for (let k = Math.max(0, Math.floor(((lx - room / 2) / w) * (SAMPLES - 1))), end = Math.min(SAMPLES - 1, Math.ceil(((lx + room / 2) / w) * (SAMPLES - 1))); inside && k <= end; k++) {
        inside = yAt(top[k]!, k) <= ly - 10 && yAt(bottom[k]!, k) >= ly + 10;
      }
      placed.push({ text, x: lx, y: ly, room, thick: inside ? thick : 0 });
    });
    // Thickest layers claim their label first; a label that would touch one already shown stays hidden.
    const shown: typeof placed = [];
    for (const p of placed.sort((a, b) => b.thick - a.thick)) {
      const clear = p.thick > 0 && shown.every((q) => Math.abs(q.x - p.x) > (q.room + p.room) / 2 + 8 || Math.abs(q.y - p.y) > 19);
      if (clear) {
        shown.push(p);
        p.text.dataset.fits = "";
      } else delete p.text.dataset.fits;
    }
  }, []);

  useLayoutEffect(() => {
    widthRef.current = width;
    paint();
  }, [width, height, offset, paint]);

  // New data blends every layer from the shape on screen, so a range switch mid-morph turns from where it is.
  useEffect(() => {
    const moves: { key: string; from: number[]; to: number[] }[] = [];
    for (const [key, to] of targets) {
      const from = shapes.current.get(key);
      if (!from || prefersReducedMotion()) shapes.current.set(key, to);
      else moves.push({ key, from: from.slice(), to });
    }
    for (const key of [...shapes.current.keys()]) if (!targets.has(key)) shapes.current.delete(key);
    if (!moves.length) {
      paint();
      return;
    }
    return playSpring((t) => {
      for (const m of moves) shapes.current.set(m.key, m.from.map((v, j) => v + (m.to[j]! - v) * t));
      paint();
    });
  }, [targets, paint]);

  // A hidden layer thins to nothing while the others close over it.
  const hiddenKey = hidden.join("\u0000");
  useEffect(() => {
    for (const s of series) {
      const to = hidden.includes(s.key) ? 0 : 1;
      const track = presence.current.get(s.key);
      if (!track) {
        presence.current.set(s.key, { value: to, spring: null });
        continue;
      }
      if (!track.spring && track.value === to) continue;
      const t = track;
      t.spring ??= createSpring(t.value, {
        config: MORPH_SPRING,
        onUpdate: (v) => {
          t.value = Math.max(0, v);
          paint();
        },
      });
      t.spring.set(to);
    }
    paint();
  }, [hiddenKey, series.length, paint]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => presence.current.forEach((t) => t.spring?.stop()), []);

  // The first time the chart is seen, the stream swells out of a hairline along its centre.
  useEffect(() => {
    if (empty || !seen || grow.current >= 1) return;
    return playSpring((t) => {
      grow.current = t;
      paint();
    }, REVEAL_SPRING);
  }, [empty, seen, paint]);

  // The crosshair glides between points on a spring; it lands at once when it first shows.
  const cross = useRef<SpringHandle | null>(null);
  const crossOn = useRef(false);
  useLayoutEffect(() => {
    cross.current ??= createSpring(0, { config: { stiffness: 520, damping: 44, rest: 0.05 }, onUpdate: (v) => crossEl.current?.setAttribute("transform", `translate(${v.toFixed(1)} 0)`) });
    if (index === null || !width) {
      crossOn.current = false;
      return;
    }
    const x = last > 0 ? (index / last) * width : width / 2;
    if (!crossOn.current || hover?.keyed) cross.current.jump(x);
    else cross.current.set(x);
    crossOn.current = true;
  });
  useEffect(() => () => cross.current?.stop(), []);

  const onActive = useRef(onActiveChange);
  useLayoutEffect(() => {
    onActive.current = onActiveChange;
  });
  useEffect(() => {
    onActive.current?.(index, activeKey);
  }, [index, activeKey]);

  // The layer under the pointer, found in the frame that is on screen.
  const read = (clientX: number, clientY: number): Hover | null => {
    const rect = plot.current?.getBoundingClientRect();
    const f = frame.current;
    if (!rect?.width || empty) return null;
    const share = clamp((clientX - rect.left) / rect.width, 0, 1);
    const y = clientY - rect.top;
    const at = last > 0 ? Math.round(share * last) : 0;
    const j = Math.round(share * (SAMPLES - 1));
    let key: string | null = null;
    if (f)
      series.forEach((s, i) => {
        if (hidden.includes(s.key)) return;
        if (y >= f.toY(f.upper[i]![j]!) - 1 && y <= f.toY(f.lower[i]![j]!) + 1) key = s.key;
      });
    return { index: at, key, y, keyed: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || e.buttons) setHover(read(e.clientX, e.clientY));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture?.(e.pointerId);
    setHover(read(e.clientX, e.clientY));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (e.key === "Escape") {
      if (hover) {
        e.preventDefault();
        setHover(null);
      }
      return;
    }
    const from = index ?? last;
    // The visible layers bottom to top as drawn (wiggle and silhouette put the first in the middle), so Up and Down follow the stack and the tooltip.
    const keys = stackOrder(series.length, offset)
      .map((i) => series[i]!)
      .filter((s) => !hidden.includes(s.key))
      .map((s) => s.key);
    const at = activeKey ? keys.indexOf(activeKey) : -1;
    const page = Math.max(1, Math.round(data.length / 6));
    // A key read places the tooltip at the middle of the isolated layer, measured in the frame on screen now.
    const to = (i: number, key: string | null = activeKey): Hover => {
      const idx = clamp(i, 0, last);
      const f = frame.current;
      const si = key ? series.findIndex((s) => s.key === key) : -1;
      const j = Math.round((last > 0 ? idx / last : 0.5) * (SAMPLES - 1));
      const y = f && si >= 0 ? f.toY((f.upper[si]![j]! + f.lower[si]![j]!) / 2) : null;
      return { index: idx, key, y, keyed: true };
    };
    const moves: Record<string, () => Hover> = {
      ArrowLeft: () => to(from - 1),
      ArrowRight: () => to(index === null ? last : from + 1),
      PageDown: () => to(from - page),
      PageUp: () => to(from + page),
      Home: () => to(0),
      End: () => to(last),
      // Up moves to the layer above, Down to the layer below; from no layer, Up starts at the top and Down at the bottom.
      ArrowUp: () => to(from, keys[at < 0 ? keys.length - 1 : Math.min(keys.length - 1, at + 1)] ?? null),
      ArrowDown: () => to(from, keys[at < 0 ? 0 : Math.max(0, at - 1)] ?? null),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    setHover(move());
  };

  const format = (v: number, s?: StreamgraphSeries) => `${formatProp ? formatProp(v, s) : grouped.format(v)}${unit ? ` ${unit}` : ""}`;
  const reading = index === null ? null : data[index];
  const total = (d: StreamgraphDatum) => visible.reduce((sum, s) => sum + Math.max(0, d.values[s.key] ?? 0), 0);
  const activeSeries = activeKey ? series.find((s) => s.key === activeKey) : undefined;
  const announce = reading ? `${reading.label}. ${activeSeries ? `${activeSeries.label} ${format(reading.values[activeSeries.key] ?? 0, activeSeries)}, ` : ""}${visible.length} layers, ${format(total(reading))} in total` : "";
  const summary = empty ? `${label}. No data.` : `${label}, ${data[0]!.label} to ${data[last]!.label}. ${visible.map((s) => `${s.label}, latest ${format(data[last]!.values[s.key] ?? 0, s)}`).join(". ")}.`;
  const picks = axisPicks(data.map((d) => !!d.axisLabel), width);
  const showLegend = legend ?? series.length > 1;

  // Tooltip anchor: the point in time, beside the pointer or the middle of the isolated layer (measured when the key was pressed).
  const anchor = index !== null && width ? { x: last > 0 ? (index / last) * width : width / 2, y: hover?.y ?? height / 2 } : null;
  // Rows in the order the layers are stacked on screen, top first.
  const tipOrder = stackOrder(series.length, offset).reverse().map((i) => series[i]!).filter((s) => !hidden.includes(s.key));

  return (
    <figure ref={figure} className={cn("relative m-0 flex min-w-0 flex-col gap-3", className)} aria-label={label}>
      {empty ? (
        <ChartEmpty label={label} height={height}>
          {emptyText}
        </ChartEmpty>
      ) : (
        <div className="relative min-w-0">
          <div
            ref={plot}
            role="group"
            tabIndex={0}
            aria-roledescription="stream graph"
            aria-label={`${label}. Left and right arrows move through time, up and down change layer.`}
            data-active={index !== null ? "" : undefined}
            className={cn("relative min-w-0 cursor-crosshair touch-pan-y select-none rounded-md", PLOT_FOCUS)}
            style={{ height }}
            onPointerMove={onPointerMove}
            onPointerDown={onPointerDown}
            onPointerUp={(e) => e.pointerType !== "mouse" && setHover(null)}
            onPointerCancel={() => setHover(null)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
            onKeyDown={onKeyDown}
            onBlur={() => setHover(null)}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible")) setHover((h) => h ?? { index: last, key: null, y: null, keyed: true });
            }}
          >
            {width > 0 && (
              <svg width={width} height={height} className="block overflow-visible" aria-hidden="true" focusable="false">
                {series.map((s, i) => {
                  const c = colorOf(s, i);
                  const on = activeKey === s.key;
                  return (
                    <path
                      key={s.key}
                      ref={(n) => {
                        if (n) paths.current.set(s.key, n);
                        else paths.current.delete(s.key);
                      }}
                      data-layer={s.key}
                      className="transition-[opacity,fill] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"
                      style={{ fill: on ? c : `color-mix(in oklab, ${c} 82%, ${CHART_SURFACE})`, stroke: CHART_SURFACE, strokeWidth: 2, strokeLinejoin: "round", opacity: activeKey && !on ? 0.34 : 1 }}
                    />
                  );
                })}
                <line
                  ref={crossEl}
                  x1={0}
                  x2={0}
                  y1={0}
                  y2={height}
                  stroke="currentColor"
                  strokeOpacity={0.5}
                  shapeRendering="crispEdges"
                  className={cn("pointer-events-none text-foreground", FADE)}
                  style={{ opacity: index === null ? 0 : 1 }}
                />
                {directLabels &&
                  series.map((s) => (
                    <text
                      key={s.key}
                      ref={(n) => {
                        if (n) labels.current.set(s.key, n);
                        else labels.current.delete(s.key);
                      }}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="pointer-events-none fill-foreground text-[11.5px] font-medium opacity-0 transition-opacity duration-(--su-dur) ease-(--su-ease-out) [paint-order:stroke] data-[fits]:opacity-100 motion-reduce:transition-none"
                      style={{ stroke: CHART_SURFACE, strokeWidth: 3, strokeOpacity: 0.85, strokeLinejoin: "round", ...(hidden.includes(s.key) || (activeKey !== null && activeKey !== s.key) ? { opacity: 0 } : null) }}
                    >
                      {s.label}
                    </text>
                  ))}
              </svg>
            )}
            {visible.length === 0 && <p className="pointer-events-none absolute inset-0 m-0 grid place-items-center text-[13px] text-muted-foreground">Choose a layer to show</p>}
            <ChartTooltip anchor={anchor} bounds={{ width, height }} instant={hover?.keyed}>
              <div className="mb-1.5 font-medium">{reading?.label ?? ""}</div>
              <div className="flex flex-col gap-1">
                {tipOrder.map((s) => (
                  <TipRow key={s.key} color={colorOf(s, series.indexOf(s))} name={s.label} value={reading ? format(reading.values[s.key] ?? 0, s) : ""} active={activeKey === s.key} dim={activeKey !== null && activeKey !== s.key} />
                ))}
                {tipOrder.length > 1 && reading && (
                  <div className="mt-0.5 flex items-center gap-2 border-t border-border pt-1.5">
                    <span className="text-muted-foreground">Total</span>
                    <span className="ml-auto flex-none pl-3 font-medium tabular-nums">{format(total(reading))}</span>
                  </div>
                )}
              </div>
            </ChartTooltip>
          </div>
          <div className="relative h-6 min-w-0" aria-hidden="true">
            {picks.map((at) => {
              const share = last > 0 ? at / last : 0.5;
              const d = data[at]!;
              return (
                <span key={d.key} className="absolute top-2 animate-[su-fade-in_var(--su-dur-slow)_var(--su-ease-out)] whitespace-nowrap text-[11px] leading-none text-muted-foreground tabular-nums motion-reduce:animate-none" style={{ left: `${share * 100}%`, translate: `${-share * 100}% 0` }}>
                  {d.axisLabel}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {showLegend && !empty && (
        <ul className="m-0 flex min-w-0 list-none flex-wrap gap-x-3 gap-y-1.5 p-0 text-[12.5px]" aria-label={`${label} layers`} onPointerLeave={() => setLegendKey(null)}>
          {series.map((s, i) => {
            const on = !hidden.includes(s.key);
            return (
              <li key={s.key} className="min-w-0 max-w-full">
                <LegendToggle
                  color={colorOf(s, i)}
                  label={s.label}
                  on={on}
                  active={activeKey === s.key}
                  dim={activeKey !== null && activeKey !== s.key}
                  onToggle={() => toggle(s.key)}
                  onPreview={(p) => setLegendKey(p && on ? s.key : null)}
                />
              </li>
            );
          })}
        </ul>
      )}

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <p className="sr-only">{summary}</p>
      {!empty && (
        <ChartDataTable
          caption={label}
          head={[categoryLabel, ...series.map((s) => s.label)]}
          rows={data.map((d) => ({ key: d.key, cells: [d.label, ...series.map((s) => format(d.values[s.key] ?? 0, s))] }))}
        />
      )}
    </figure>
  );
}

export default Streamgraph;

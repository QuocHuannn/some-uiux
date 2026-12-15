"use client";
/** @registry name="ridgeline" type="ui" title="Ridgeline" description="Overlapping distributions in plain SVG, one smoothed ridge per group on a shared axis: point at a ridge to lift it over its neighbours and read its median, middle half and range, scrub along the values to read the share at or below, and switch datasets to morph every curve. Ridges roll in once on first view; keyboard, live region and a screen-reader table." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/ridgeline/ridgeline.tsx via https://uiarc.dev/r/ridgeline.json (fetched 2026-12-15).

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SERIES_COLORS } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, MORPH_SPRING, PLOT_FOCUS, REVEAL_SPRING, playSpring, useSeen, useWidth } from "../chart/chart-parts";
import { SAMPLES, density, heightAt, mix, niceStep, silverman, statsOf, type RidgeShape, type RidgeStats } from "./ridgeline-utils";

export interface RidgelineSeries {
  /** Stable identity. A ridge that survives a data change morphs into its new shape. */
  id: string;
  label: string;
  /** Raw observations. The ridge is a smoothed density of these values. */
  values: number[];
}

export interface RidgelineProps {
  /** One ridge per series, top to bottom. */
  series: RidgelineSeries[];
  /** What is measured, such as "Response time by region". Names the chart for assistive tech and captions the table. */
  label: string;
  /** Written after each value, such as "ms" or "°C". */
  unit?: string;
  format?: (value: number) => string;
  /** The value range of the axis. Default: the data with a little room each side, on round steps. */
  domain?: [number, number];
  /** How far a ridge may rise into the rows above, in row heights. Default 2.4. */
  overlap?: number;
  /** Height of one row in px. Default 30. */
  rowHeight?: number;
  /** Kernel width in value units. Default: Silverman's rule per series. */
  bandwidth?: number;
  /** Shade each ridge by its median, from a light tint of the accent to full strength, with the scale under the axis. Default true. */
  tint?: boolean;
  /** Controlled id of the lifted ridge. */
  active?: string | null;
  defaultActive?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** Shown when there is no data. */
  empty?: ReactNode;
  className?: string;
}

const AXIS = 28;
const LIFT = 6;
const ACCENT = SERIES_COLORS[0]!;
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Ridge tone: one hue, from a light tint (low median) to full strength (high median), never through a muddy middle. */
const toneOf = (t: number) => `color-mix(in oklab, ${ACCENT} ${Math.round(38 + clamp(t, 0, 1) * 62)}%, ${CHART_SURFACE})`;

/** Overlapping distributions, one ridge per group: point at a ridge to lift it and read its quartiles; new data morphs every curve. */
export function Ridgeline({ series, label, unit = "", format: formatProp, domain, overlap = 2.4, rowHeight = 30, bandwidth, tint = true, active, defaultActive = null, onActiveChange, empty: emptyText = "No data yet", className }: RidgelineProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [plot, width] = useWidth<HTMLDivElement>();
  const fills = useRef(new Map<string, SVGPathElement>());
  const lines = useRef(new Map<string, SVGPathElement>());
  const medians = useRef(new Map<string, SVGLineElement>());
  const lens = useRef<{ fill: SVGPathElement | null; band: SVGPathElement | null; line: SVGPathElement | null; median: SVGLineElement | null }>({ fill: null, band: null, line: null, median: null });
  const tickRefs = useRef(new Map<number, HTMLDivElement>());
  const cross = useRef<HTMLDivElement>(null);
  // A true minus sign keeps negative values tight and lined up with the tabular digits.
  const format = (v: number) => (formatProp ? formatProp(v) : `${grouped.format(v).replace("-", "\u2212")}${unit}`);

  // Targets: one density per series on a shared domain, scaled so the tallest peak of all rises `overlap` rows.
  const signature = JSON.stringify([series, domain, bandwidth]);
  const model = useMemo(() => {
    const stats = series.map((s) => statsOf(s.values));
    const widths = stats.map((s) => bandwidth ?? silverman(s));
    const filled = stats.map((s, i) => ({ s, room: 2.5 * widths[i]! })).filter(({ s }) => s.n);
    let lo = domain?.[0] ?? Math.min(...filled.map(({ s, room }) => s.min - room));
    let hi = domain?.[1] ?? Math.max(...filled.map(({ s, room }) => s.max + room));
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo === hi) {
      lo = 0;
      hi = 1;
    }
    if (!domain) {
      const step = niceStep(hi - lo, 5);
      lo = Math.floor(lo / step) * step;
      hi = Math.ceil(hi / step) * step;
    }
    const curves = stats.map((s, i) => (s.n ? density(s, lo, hi, widths[i]!) : { xs: Array.from({ length: SAMPLES }, (_, k) => lo + ((hi - lo) * k) / (SAMPLES - 1)), ys: new Array<number>(SAMPLES).fill(0) }));
    const peak = Math.max(1e-9, ...curves.flatMap((c) => c.ys));
    const shapes = new Map<string, RidgeShape>(series.map((s, i) => [s.id, { xs: curves[i]!.xs, ys: curves[i]!.ys.map((y) => y / peak), row: i, q1: stats[i]!.q1, median: stats[i]!.median, q3: stats[i]!.q3 }]));
    return { stats: new Map<string, RidgeStats>(series.map((s, i) => [s.id, stats[i]!])), shapes, lo, hi };
  }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  const [ownActive, setOwnActive] = useState<string | null>(defaultActive);
  const current = active !== undefined ? active : ownActive;
  const setCurrent = (id: string | null) => {
    if (active === undefined) setOwnActive(id);
    if (id !== current) onActiveChange?.(id);
  };
  const [cursor, setCursor] = useState<{ value: number; pointerY: number | null } | null>(null);

  const narrow = width > 0 && width < 420;
  const gutter = narrow ? 64 : 96;
  const top = Math.ceil((overlap - 1) * rowHeight) + LIFT + 8;
  const height = top + series.length * rowHeight + AXIS;
  const plotWidth = Math.max(40, width - gutter - 8);
  const baselineOf = (row: number) => top + (row + 1) * rowHeight;

  // Drawn geometry lives outside React; a spring interpolates it from what is on screen to the new targets.
  const drawn = useRef({ shapes: new Map<string, RidgeShape>(), lo: 0, hi: 1 });
  const live = useRef({ gutter, plotWidth, rowHeight, overlap, top, current });
  useLayoutEffect(() => {
    live.current = { gutter, plotWidth, rowHeight, overlap, top, current };
  });
  const xOf = (v: number) => {
    const d = drawn.current;
    return gutter + ((v - d.lo) / (d.hi - d.lo || 1)) * plotWidth;
  };

  const paint = () => {
    const d = drawn.current;
    const L = live.current;
    const sx = (v: number) => L.gutter + ((v - d.lo) / (d.hi - d.lo || 1)) * L.plotWidth;
    const lift = L.rowHeight * L.overlap;
    const curve = (shape: RidgeShape, closed: boolean, from = -Infinity, to = Infinity) => {
      const base = L.top + (shape.row + 1) * L.rowHeight;
      const pts: string[] = [];
      const push = (x: number, y: number) => pts.push(`${sx(x).toFixed(2)},${(base - y * lift).toFixed(2)}`);
      if (from > -Infinity) push(from, heightAt(shape, from));
      shape.xs.forEach((x, i) => {
        if (x > from && x < to) push(x, shape.ys[i]!);
      });
      if (to < Infinity) push(to, heightAt(shape, to));
      if (!pts.length) return "";
      const first = from > -Infinity ? from : shape.xs[0]!;
      const last = to < Infinity ? to : shape.xs[shape.xs.length - 1]!;
      return closed ? `M${sx(first).toFixed(2)},${base}L${pts.join("L")}L${sx(last).toFixed(2)},${base}Z` : `M${pts.join("L")}`;
    };
    const medianLine = (el: SVGLineElement, shape: RidgeShape) => {
      const x = sx(shape.median).toFixed(2);
      const base = L.top + (shape.row + 1) * L.rowHeight;
      el.setAttribute("x1", x);
      el.setAttribute("x2", x);
      el.setAttribute("y1", String(base));
      el.setAttribute("y2", (base - heightAt(shape, shape.median) * lift).toFixed(2));
    };
    for (const [id, shape] of d.shapes) {
      fills.current.get(id)?.setAttribute("d", curve(shape, true));
      lines.current.get(id)?.setAttribute("d", curve(shape, false));
      const m = medians.current.get(id);
      if (m) medianLine(m, shape);
    }
    const shape = L.current ? d.shapes.get(L.current) : undefined;
    const ln = lens.current;
    if (shape && ln.fill && ln.line && ln.band && ln.median) {
      ln.fill.setAttribute("d", curve(shape, true));
      ln.line.setAttribute("d", curve(shape, false));
      ln.band.setAttribute("d", curve(shape, true, shape.q1, shape.q3));
      medianLine(ln.median, shape);
    }
    for (const [v, tick] of tickRefs.current) tick.style.translate = `${sx(v).toFixed(2)}px 0`;
  };
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
  });

  // First view: ridges roll in from flat, top row first. Later data: every ridge morphs from what is drawn.
  useEffect(() => {
    if (!seen) return;
    const d = drawn.current;
    const first = d.shapes.size === 0;
    const from = new Map<string, RidgeShape>();
    for (const [id, to] of model.shapes) {
      const now = d.shapes.get(id);
      from.set(id, now ? { ...now, xs: [...now.xs], ys: [...now.ys] } : { ...to, ys: to.ys.map(() => 0), q1: to.median, q3: to.median });
    }
    const fromLo = first ? model.lo : d.lo;
    const fromHi = first ? model.hi : d.hi;
    d.shapes = new Map([...from].map(([id, s]) => [id, { ...s, xs: [...s.xs], ys: [...s.ys] }]));
    const n = model.shapes.size;
    return playSpring((t) => {
      d.lo = mix(fromLo, model.lo, t);
      d.hi = mix(fromHi, model.hi, t);
      for (const [id, to] of model.shapes) {
        const f = from.get(id)!;
        const out = d.shapes.get(id)!;
        const local = first ? clamp((t - to.row * 0.025) / (1 - Math.min(0.5, n * 0.025)), 0, 1) : t;
        for (let i = 0; i < SAMPLES; i++) {
          out.xs[i] = mix(f.xs[i]!, to.xs[i]!, local);
          out.ys[i] = mix(f.ys[i]!, to.ys[i]!, local);
        }
        out.row = mix(f.row, to.row, local);
        out.q1 = mix(f.q1, to.q1, local);
        out.median = mix(f.median, to.median, local);
        out.q3 = mix(f.q3, to.q3, local);
      }
      paintRef.current();
    }, first ? REVEAL_SPRING : MORPH_SPRING);
  }, [seen, model]);
  useLayoutEffect(() => {
    paintRef.current();
  });

  // Axis ticks for the target domain; their positions follow the drawn domain every frame.
  // As many ticks as their widest label allows (with room between), on a round step.
  const labelW = Math.max(format(model.lo).length, format(model.hi).length) * 6.6 + 18;
  const tickCount = Math.max(2, Math.floor(plotWidth / labelW));
  let step = niceStep(model.hi - model.lo, tickCount);
  // Too many for the room: climb the 1, 2, 2.5, 5 ladder until they fit (strictly larger each time).
  while ((model.hi - model.lo) / step > tickCount) {
    const p = 10 ** Math.floor(Math.log10(step));
    step = ([1, 2, 2.5, 5, 10].find((f) => f > step / p + 1e-9) ?? 10) * p;
  }
  const ticks: number[] = [];
  for (let v = Math.ceil(model.lo / step) * step; v <= model.hi + 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6 || 0);

  const activeStats = current ? model.stats.get(current) : undefined;
  const activeSeries = current ? series.find((s) => s.id === current) : undefined;
  const belowOf = (s: RidgeStats, v: number) => (s.n ? s.sorted.filter((x) => x <= v).length / s.n : 0);
  const reading = cursor && activeStats ? { value: cursor.value, below: belowOf(activeStats, cursor.value) } : null;
  // The tooltip keeps its last content while it fades out.
  const [held, setHeld] = useState<{ id: string; value: number | null } | null>(null);
  if (current && (held?.id !== current || held.value !== (reading?.value ?? null))) setHeld({ id: current, value: reading?.value ?? null });
  const tipSeries = held ? series.find((s) => s.id === held.id) : undefined;
  const tipStats = held ? model.stats.get(held.id) : undefined;

  const shape = current ? model.shapes.get(current) : undefined;
  // The tooltip shows while someone reads the chart (pointer or keys); a ridge lifted from outside only rises.
  // Placed on the target domain (what the chart settles on), so render never reads the drawn frame.
  const xTarget = (v: number) => gutter + ((v - model.lo) / (model.hi - model.lo || 1)) * plotWidth;
  const anchor = shape && width && cursor ? { x: reading ? xTarget(reading.value) : xTarget(shape.median), y: cursor?.pointerY ?? baselineOf(shape.row) - heightAt(shape, shape.median) * rowHeight * overlap - LIFT } : null;
  useLayoutEffect(() => {
    if (cross.current) cross.current.style.translate = `${reading ? xOf(reading.value).toFixed(2) : 0}px 0`;
  });

  const valueAt = (x: number) => {
    const d = drawn.current;
    return d.lo + clamp((x - gutter) / plotWidth, 0, 1) * (d.hi - d.lo);
  };
  const pick = (x: number, y: number) => {
    const v = valueAt(x);
    const lift = rowHeight * overlap;
    let best: RidgeShape | null = null;
    let bestId: string | null = null;
    for (const [id, s] of drawn.current.shapes) {
      const base = baselineOf(s.row);
      const h = heightAt(s, v) * lift;
      if (y <= base + 2 && y >= base - h - 4 && (!best || s.row > best.row)) {
        best = s;
        bestId = id;
      }
    }
    if (!bestId) bestId = series[clamp(Math.floor((y - top) / rowHeight), 0, series.length - 1)]?.id ?? null;
    return { id: bestId, value: v };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < gutter - 8 || y > height - AXIS + 4) {
      if (e.pointerType === "mouse") {
        setCurrent(null);
        setCursor(null);
      }
      return;
    }
    const hit = pick(x, y);
    setCurrent(hit.id);
    setCursor({ value: hit.value, pointerY: y });
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = current ? series.findIndex((s) => s.id === current) : -1;
    const statsFor = (id: string | undefined) => (id ? model.stats.get(id) : undefined);
    const choose = (i: number) => {
      e.preventDefault();
      const next = series[clamp(i, 0, series.length - 1)];
      if (!next) return;
      setCurrent(next.id);
      setCursor({ value: cursor?.value ?? statsFor(next.id)?.median ?? model.lo, pointerY: null });
    };
    const nudge = (dir: number) => {
      e.preventDefault();
      if (!current) return choose(0);
      const base = cursor?.value ?? statsFor(current)?.median ?? model.lo;
      setCursor({ value: clamp((Math.round(base / step) + dir) * step, model.lo, model.hi), pointerY: null });
    };
    if (e.key === "ArrowDown") choose(at + 1);
    else if (e.key === "ArrowUp") choose(at < 0 ? 0 : at - 1);
    else if (e.key === "Home") choose(0);
    else if (e.key === "End") choose(series.length - 1);
    else if (e.key === "ArrowRight") nudge(1);
    else if (e.key === "ArrowLeft") nudge(-1);
    else if (e.key === "Escape" && current) {
      e.preventDefault();
      setCurrent(null);
      setCursor(null);
    }
  };

  const empty = !series.length || series.every((s) => !s.values.some(Number.isFinite));
  // The tint runs from the lowest median to the highest (not the whole axis), so ridges whose medians sit close on a
  // wide axis still read apart; the scale under the chart prints the same two ends. One median: the middle tone.
  const medianValues = series.flatMap((s) => {
    const st = model.stats.get(s.id);
    return st?.n ? [st.median] : [];
  });
  const mLo = medianValues.length ? Math.min(...medianValues) : model.lo;
  const mHi = medianValues.length ? Math.max(...medianValues) : model.hi;
  const ridgeColor = (v: number) => (tint ? toneOf(mHi - mLo > 1e-9 ? (v - mLo) / (mHi - mLo) : 0.6) : ACCENT);
  const describe = (s: RidgelineSeries) => {
    const st = model.stats.get(s.id)!;
    return st.n ? `${s.label}: median ${format(st.median)}, middle half ${format(st.q1)} to ${format(st.q3)}, range ${format(st.min)} to ${format(st.max)}, ${st.n} values` : `${s.label}: no values`;
  };

  return (
    <figure ref={figure} className={cn("relative m-0 grid min-w-0 gap-3", className)} aria-label={label}>
      {empty ? (
        <ChartEmpty label={label}>{emptyText}</ChartEmpty>
      ) : (
        <div
          ref={plot}
          role="group"
          tabIndex={0}
          aria-roledescription="ridgeline chart"
          aria-label={`${label}. Up and down arrows choose a ridge, left and right arrows move along the values.`}
          className={cn("relative min-w-0 cursor-crosshair touch-pan-y select-none rounded-md", PLOT_FOCUS)}
          style={{ height }}
          onPointerMove={onPointerMove}
          onPointerDown={onPointerMove}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") {
              setCurrent(null);
              setCursor(null);
            }
          }}
          onKeyDown={onKeyDown}
          onBlur={() => {
            setCurrent(null);
            setCursor(null);
          }}
        >
          <div className="pointer-events-none absolute inset-x-0 top-0" aria-hidden="true" style={{ height: height - AXIS + 22 }}>
            {ticks.map((v) => (
              <div
                key={v}
                ref={(n) => {
                  if (n) tickRefs.current.set(v, n);
                  else tickRefs.current.delete(v);
                }}
                className="absolute bottom-0 left-0 w-px animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)] bg-foreground/[0.08] motion-reduce:animate-none"
                style={{ top: top - rowHeight * 0.5 }}
              >
                {/* The last label ends at its tick so it never runs past the plot (a phone would scroll sideways). */}
                <span className={cn("absolute bottom-0 left-0 whitespace-nowrap text-[11px] leading-none text-muted-foreground tabular-nums", (v - model.lo) / (model.hi - model.lo || 1) > 0.97 ? "-translate-x-full" : "-translate-x-1/2")}>{format(v)}</span>
              </div>
            ))}
          </div>
          <div
            ref={cross}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 w-px bg-foreground transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"
            style={{ top: top - rowHeight * 0.5, height: height - AXIS - top + rowHeight * 0.5, opacity: reading ? 0.35 : 0 }}
          />
          <svg width={width || undefined} height={height} viewBox={`0 0 ${Math.max(1, width)} ${height}`} className="absolute inset-0 block overflow-visible [--su-ridge-fill:34%] dark:[--su-ridge-fill:52%]" aria-hidden="true" focusable="false">
            {series.map((s) => {
              const c = ridgeColor(model.stats.get(s.id)?.median ?? model.lo);
              const lifted = current === s.id;
              return (
                <g key={s.id} data-ridge={s.id} className="transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ opacity: lifted ? 0 : current !== null ? 0.38 : 1, transitionDuration: lifted ? "0ms" : undefined }}>
                  <path
                    ref={(n) => {
                      if (n) fills.current.set(s.id, n);
                      else fills.current.delete(s.id);
                    }}
                    style={{ fill: `color-mix(in oklab, ${c} var(--su-ridge-fill), ${CHART_SURFACE})` }}
                  />
                  <line
                    ref={(n) => {
                      if (n) medians.current.set(s.id, n);
                      else medians.current.delete(s.id);
                    }}
                    strokeWidth={1}
                    style={{ stroke: `color-mix(in oklab, ${c} 55%, ${CHART_SURFACE})` }}
                  />
                  <path
                    ref={(n) => {
                      if (n) lines.current.set(s.id, n);
                      else lines.current.delete(s.id);
                    }}
                    fill="none"
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    style={{ stroke: c }}
                  />
                </g>
              );
            })}
            <g
              aria-hidden="true"
              className="pointer-events-none [transition:opacity_120ms_var(--su-ease-out),translate_var(--su-dur-glide)_var(--su-ease-glide)] motion-reduce:[transition:none]"
              style={{ opacity: current ? 1 : 0, translate: current ? `0 ${-LIFT}px` : "0 0" }}
            >
              <path
                ref={(n) => {
                  lens.current.fill = n;
                }}
                style={{ fill: `color-mix(in oklab, ${tipStats ? ridgeColor(tipStats.median) : ACCENT} 18%, ${CHART_SURFACE})` }}
              />
              <path
                ref={(n) => {
                  lens.current.band = n;
                }}
                style={{ fill: `color-mix(in oklab, ${tipStats ? ridgeColor(tipStats.median) : ACCENT} 48%, ${CHART_SURFACE})` }}
              />
              <line
                ref={(n) => {
                  lens.current.median = n;
                }}
                stroke="var(--foreground)"
                strokeWidth={1.5}
                strokeLinecap="round"
              />
              <path
                ref={(n) => {
                  lens.current.line = n;
                }}
                fill="none"
                strokeWidth={2.25}
                strokeLinejoin="round"
                strokeLinecap="round"
                style={{ stroke: tipStats ? ridgeColor(tipStats.median) : ACCENT }}
              />
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {series.map((s, i) => (
              <span
                key={s.id}
                className={cn("absolute left-0 truncate text-[11.5px] leading-[18px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", current === s.id ? "font-medium text-foreground" : "text-muted-foreground")}
                style={{ top: baselineOf(i) - 18, width: gutter - 12 }}
              >
                {s.label}
              </span>
            ))}
          </div>
          <ChartTooltip anchor={anchor} bounds={{ width, height }} instant={cursor?.pointerY === null} className="min-w-40">
            {tipSeries && tipStats && (
              <>
                <div className="mb-1 text-[11.5px] text-muted-foreground">{tipSeries.label}</div>
                {tipStats.n ? (
                  <>
                    <div className="flex items-baseline justify-between gap-3 font-medium">
                      <span className="text-[11.5px] font-normal text-muted-foreground">Median</span>
                      {format(tipStats.median)}
                    </div>
                    <div className="flex items-baseline justify-between gap-3 text-[11.5px]">
                      <span className="text-muted-foreground">Middle half</span>
                      <span className="whitespace-nowrap">
                        {format(tipStats.q1)} to {format(tipStats.q3)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 text-[11.5px]">
                      <span className="text-muted-foreground">Range</span>
                      <span className="whitespace-nowrap">
                        {format(tipStats.min)} to {format(tipStats.max)}
                      </span>
                    </div>
                    {held?.value != null && (
                      <div className="mt-1 text-[11.5px] text-muted-foreground">
                        {percent.format(belowOf(tipStats, held.value))} at or below {format(held.value)}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-muted-foreground">No values</div>
                )}
              </>
            )}
          </ChartTooltip>
        </div>
      )}
      {tint && !empty && mHi - mLo > 1e-9 && (
        <div className="flex flex-wrap items-center justify-end gap-2 text-[11.5px] text-muted-foreground tabular-nums" aria-hidden="true">
          <span className="mr-1 text-foreground/70">Median</span>
          <span>{format(mLo)}</span>
          <span className="inline-flex gap-0.5">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <span key={t} className="h-2.5 w-[18px] rounded-[3px]" style={{ background: toneOf(t) }} />
            ))}
          </span>
          <span>{format(mHi)}</span>
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {activeSeries ? `${describe(activeSeries)}${reading ? `. ${percent.format(reading.below)} at or below ${format(reading.value)}` : ""}` : ""}
      </p>
      {!empty && (
        <ChartDataTable
          caption={label}
          head={["Series", "Median", "First quartile", "Third quartile", "Lowest", "Highest", "Count"]}
          rows={series.map((s) => {
            const st = model.stats.get(s.id)!;
            return { key: s.id, cells: [s.label, ...(st.n ? [format(st.median), format(st.q1), format(st.q3), format(st.min), format(st.max)] : ["", "", "", "", ""]), st.n] };
          })}
        />
      )}
    </figure>
  );
}

export default Ridgeline;

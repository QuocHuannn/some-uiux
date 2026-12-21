"use client";
/** @registry name="box-plot-chart" type="ui" title="Box Plot Chart" description="Distributions side by side in plain SVG: each group is a box for the middle half, a median bar, whiskers to the last point within 1.5 IQR and dots for outliers. Pass raw values or ready quartiles, upright or sideways; boxes grow from the median on first view and glide on new data. Arrow keys walk the groups with a live region and a screen-reader table." */
// Box geometry adapted from chartory/charts (MIT, © 2026 BEY AGENCY LTD) registry/chartory/charts/plots/box-plot.ts @d164438.

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SERIES_COLORS, niceTicks } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, TipRow, playSpring, useHeld, useSeen, useWidth } from "../chart/chart-parts";

export interface BoxStats {
  /** Lower whisker end: the smallest value that is not an outlier. */
  min: number;
  q1: number;
  median: number;
  q3: number;
  /** Upper whisker end: the largest value that is not an outlier. */
  max: number;
  /** Points past the whiskers. */
  outliers?: number[];
  /** How many observations the box summarises (shown in the tooltip). */
  count?: number;
  mean?: number;
}

export interface BoxGroup {
  /** Stable identity: a group keeps its box across datasets, so switching glides it. */
  key: string;
  label: string;
  /** Raw observations; quartiles, whiskers and outliers are worked out for you. */
  values?: number[];
  /** Ready-made summary, used when `values` is not given. */
  stats?: BoxStats;
}

export interface BoxPlotChartProps {
  data: BoxGroup[];
  /** What is measured, such as "Response time by region". Names the chart and captions the table. */
  label: string;
  /** "vertical": boxes stand on a value axis, names under them. "horizontal": one row per group, names on the left (better for long names and many groups). */
  orientation?: "vertical" | "horizontal";
  format?: (value: number) => string;
  /** A small diamond at the mean. Default false. */
  showMean?: boolean;
  /** The group drawn in the accent; the rest are neutral. Without it every box uses the accent. */
  highlightKey?: string | null;
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Plot height in px. Default 260 upright; 40px per row sideways. */
  height?: number;
  empty?: ReactNode;
  className?: string;
}

/** Tukey's box: quartiles by linear interpolation, whiskers to the furthest points within 1.5 IQR of the box, the rest outliers. null when there is nothing finite. */
export function boxStats(values: number[]): Required<BoxStats> | null {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const at = (p: number) => {
    const i = (v.length - 1) * p;
    const lo = Math.floor(i);
    const a = v[lo]!;
    return a + ((v[Math.ceil(i)] ?? a) - a) * (i - lo);
  };
  const q1 = at(0.25);
  const median = at(0.5);
  const q3 = at(0.75);
  const fence = 1.5 * (q3 - q1);
  const inside = v.filter((x) => x >= q1 - fence && x <= q3 + fence);
  return {
    min: inside[0] ?? q1,
    q1,
    median,
    q3,
    max: inside[inside.length - 1] ?? q3,
    outliers: v.filter((x) => x < q1 - fence || x > q3 + fence),
    count: v.length,
    mean: v.reduce((s, x) => s + x, 0) / v.length,
  };
}

/** min, q1, median, q3, max, mean in px along the value axis, then the outliers. */
type Geo = number[];
type Row = { group: BoxGroup; s: BoxStats; i: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const FADE = "transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none";
const AXIS_W = 44;
const FOOT = 26;

/** Slides every number from what is drawn to the target on a spring; keys new to the chart land in place. */
function useMorph(target: Map<string, Geo>, width: number): Map<string, Geo> {
  const drawnRef = useRef(new Map<string, Geo>());
  const [drawn, setDrawn] = useState(target);
  const sig = JSON.stringify([...target]);
  useEffect(() => {
    const from = new Map(drawnRef.current);
    const commit = (t: number) => {
      const next = new Map<string, Geo>();
      for (const [k, b] of target) {
        const a = from.get(k);
        next.set(k, a && a.length === b.length ? b.map((v, j) => a[j]! + (v - a[j]!) * t) : b);
      }
      drawnRef.current = next;
      setDrawn(next);
    };
    if (![...target.keys()].some((k) => from.has(k)) || !width) return commit(1);
    return playSpring(commit);
  }, [sig, width]); // eslint-disable-line react-hooks/exhaustive-deps
  return drawn;
}

/** Distributions side by side: a box for the middle half, a median bar, whiskers and outlier dots per group. */
export function BoxPlotChart({ data, label, orientation = "vertical", format: formatProp, showMean = false, highlightKey = null, activeKey, onActiveChange, height, empty: emptyText = "No data", className }: BoxPlotChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [stage, width] = useWidth<HTMLDivElement>();
  const format = (v: number) => (formatProp ? formatProp(v) : grouped.format(v));

  const rows: Row[] = [];
  for (const group of data) {
    const s = group.values ? boxStats(group.values) : group.stats ?? null;
    if (s && [s.min, s.q1, s.median, s.q3, s.max].every(Number.isFinite)) rows.push({ group, s, i: rows.length });
  }
  const empty = rows.length === 0;
  const vertical = orientation === "vertical";
  const narrow = width < 440;

  // Value axis: round ticks over every whisker and outlier.
  const all = rows.flatMap((r) => [r.s.min, r.s.max, ...(r.s.outliers ?? [])]);
  const ticks = niceTicks(all.length ? Math.min(...all) : 0, all.length ? Math.max(...all) : 1, vertical ? 4 : narrow ? 3 : 5);
  const lo = ticks[0]!;
  const hi = ticks[ticks.length - 1]!;
  const span = hi - lo || 1;

  // Layout. Upright: value axis on the left, names under the boxes. Sideways: names on the left, value axis along the foot.
  const n = Math.max(1, rows.length);
  const plotH = vertical ? (height ?? 260) : (height ?? Math.max(120, n * 40));
  const nameW = vertical ? 0 : narrow ? (width < 340 ? 84 : 104) : 148;
  const bandStart = vertical ? AXIS_W + 8 : 0;
  const bandLen = vertical ? Math.max(1, width - bandStart - 4) : plotH;
  const band = bandLen / n;
  const boxW = Math.max(6, Math.min(vertical ? 52 : 22, band * (vertical ? 0.5 : 0.56)));
  const valFrom = vertical ? plotH - 8 : nameW + 12;
  const valTo = vertical ? 10 : Math.max(nameW + 40, width - 12);
  const val = (v: number) => valFrom + ((v - lo) / span) * (valTo - valFrom);
  const mid = (i: number) => bandStart + band * (i + 0.5);
  const totalH = plotH + FOOT;

  const target = new Map<string, Geo>(rows.map((r) => [r.group.key, [r.s.min, r.s.q1, r.s.median, r.s.q3, r.s.max, r.s.mean ?? r.s.median, ...(r.s.outliers ?? [])].map(val)]));
  const drawn = useMorph(target, width);
  const geo = (r: Row) => {
    const g = drawn.get(r.group.key);
    const t = target.get(r.group.key)!;
    return g && g.length === t.length ? g : t;
  };
  // Upright maps (band, value) to (x, y); sideways to (y, x).
  const pt = (b: number, v: number) => (vertical ? { x: b, y: v } : { x: v, y: b });

  const [ownActive, setOwnActive] = useState<string | null>(null);
  const wanted = activeKey !== undefined ? activeKey : ownActive;
  const activeRow = rows.find((r) => r.group.key === wanted) ?? null;
  const active = activeRow ? activeRow.group.key : null;
  const [keyed, setKeyed] = useState(false);
  const setActive = (key: string | null, byKey = false) => {
    setKeyed(byKey);
    if (activeKey === undefined) setOwnActive(key);
    if (key !== active) onActiveChange?.(key);
  };
  const heldKey = useHeld(active);
  const tipRow = activeRow ?? rows.find((r) => r.group.key === heldKey) ?? null;

  const pick = (clientX: number, clientY: number) => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || empty) return null;
    const along = vertical ? clientX - rect.left : clientY - rect.top;
    const i = Math.floor((along - bandStart) / band);
    return i >= 0 && i < rows.length ? rows[i]!.group.key : null;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || e.buttons) setActive(pick(e.clientX, e.clientY));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (e.key === "Escape") {
      if (active) {
        e.preventDefault();
        setActive(null, true);
      }
      return;
    }
    const at = activeRow ? activeRow.i : -1;
    const moves: Record<string, number> = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at < 0 ? 0 : at - 1, ArrowLeft: at < 0 ? 0 : at - 1, Home: 0, End: rows.length - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setActive(rows[clamp(moves[e.key]!, 0, rows.length - 1)]!.group.key, true);
  };

  const outText = (o: number[] | undefined) => (!o?.length ? "none" : o.length > 4 ? `${o.slice(0, 4).map(format).join(", ")} and ${o.length - 4} more` : o.map(format).join(", "));
  // With outliers the whiskers are not the extremes, so they are never called min and max.
  const describe = (r: Row) => `${r.group.label}: median ${format(r.s.median)}, middle half ${format(r.s.q1)} to ${format(r.s.q3)}, ${r.s.outliers?.length ? `whiskers ${format(r.s.min)} to ${format(r.s.max)}, ${r.s.outliers.length} ${r.s.outliers.length === 1 ? "outlier" : "outliers"}` : `range ${format(r.s.min)} to ${format(r.s.max)}`}`;
  const announce = activeRow ? describe(activeRow) : "";
  const byMedian = [...rows].sort((a, b) => a.s.median - b.s.median);
  const summary = empty
    ? `${label}. No data.`
    : rows.length === 1
      ? `${label}. ${describe(rows[0]!)}.`
      : `${label}, ${rows.length} groups. Lowest median ${byMedian[0]!.group.label} at ${format(byMedian[0]!.s.median)}, highest ${byMedian[byMedian.length - 1]!.group.label} at ${format(byMedian[byMedian.length - 1]!.s.median)}.`;
  const anchor = activeRow ? (() => {
    const g = geo(activeRow);
    return pt(mid(activeRow.i), (g[1]! + g[3]!) / 2);
  })() : null;
  const ink = (key: string) => (highlightKey === null || highlightKey === key ? SERIES_COLORS[0]! : `color-mix(in oklab, var(--foreground) 42%, ${CHART_SURFACE})`);

  return (
    <figure ref={figure} className={cn("relative m-0 min-w-0", className)} aria-label={label}>
      {empty ? (
        <ChartEmpty label={label}>{emptyText}</ChartEmpty>
      ) : (
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-roledescription="box plot"
          aria-label={`${label}. Arrow keys move between groups.`}
          className={cn("relative min-w-0 touch-pan-y select-none rounded-md", PLOT_FOCUS)}
          style={{ height: totalH }}
          onPointerMove={onPointerMove}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setActive(pick(e.clientX, e.clientY));
            }
          }}
          onPointerUp={(e) => e.pointerType !== "mouse" && setActive(null)}
          onPointerCancel={() => setActive(null)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible") && !active) setActive(rows[0]!.group.key, true);
          }}
        >
          {width > 0 && (
            <svg width={width} height={totalH} className="block overflow-visible text-foreground" aria-hidden="true" focusable="false">
              {ticks.map((t) => {
                const p = val(t);
                return (
                  <g key={t}>
                    {vertical ? (
                      <line x1={AXIS_W} x2={width} y1={p} y2={p} stroke="currentColor" strokeOpacity={0.08} shapeRendering="crispEdges" />
                    ) : (
                      <line x1={p} x2={p} y1={0} y2={plotH} stroke="currentColor" strokeOpacity={0.08} shapeRendering="crispEdges" />
                    )}
                    <text
                      x={vertical ? AXIS_W - 6 : p}
                      y={vertical ? p : plotH + 17}
                      textAnchor={vertical ? "end" : "middle"}
                      dominantBaseline={vertical ? "middle" : "auto"}
                      className="fill-muted-foreground text-[11px] tabular-nums"
                    >
                      {format(t)}
                    </text>
                  </g>
                );
              })}
              {rows.map((r) => {
                const key = r.group.key;
                const g = geo(r);
                const [mn, q1, md, q3, mx, mean] = g as [number, number, number, number, number, number];
                const outs = g.slice(6);
                const c = ink(key);
                const b = mid(r.i);
                const half = boxW / 2;
                const dim = active !== null && active !== key;
                const d = r.i * 60;
                const box = vertical
                  ? { x: b - half, y: Math.min(q1, q3), width: boxW, height: Math.max(1, Math.abs(q1 - q3)) }
                  : { x: Math.min(q1, q3), y: b - half, width: Math.max(1, Math.abs(q1 - q3)), height: boxW };
                const grow = { scale: seen ? "1" : vertical ? "1 0" : "0 1", transitionDelay: `${d}ms` };
                const a = pt(b, mn);
                const z = pt(b, mx);
                return (
                  <g key={key} className={FADE} style={{ opacity: dim ? 0.3 : 1 }}>
                    <g
                      className="[transform-box:view-box] [transition:scale_520ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                      style={{ ...grow, transformOrigin: vertical ? `0 ${md}px` : `${md}px 0` }}
                    >
                      <line x1={a.x} y1={a.y} x2={z.x} y2={z.y} stroke={c} strokeOpacity={0.7} strokeWidth={1.25} />
                      {[mn, mx].map((v, k) => {
                        const p = pt(b, v);
                        const cap = Math.min(7, half);
                        return vertical ? (
                          <line key={k} x1={p.x - cap} x2={p.x + cap} y1={p.y} y2={p.y} stroke={c} strokeOpacity={0.7} strokeWidth={1.25} />
                        ) : (
                          <line key={k} x1={p.x} x2={p.x} y1={p.y - cap} y2={p.y + cap} stroke={c} strokeOpacity={0.7} strokeWidth={1.25} />
                        );
                      })}
                      <rect {...box} rx={3} fill={`color-mix(in oklab, ${c} 22%, ${CHART_SURFACE})`} stroke={c} strokeWidth={1.25} />
                    </g>
                    {vertical ? (
                      <line x1={b - half} x2={b + half} y1={md} y2={md} stroke="var(--foreground)" strokeWidth={2.5} className={FADE} style={{ opacity: seen ? 1 : 0, transitionDelay: `${d + 300}ms` }} />
                    ) : (
                      <line x1={md} x2={md} y1={b - half} y2={b + half} stroke="var(--foreground)" strokeWidth={2.5} className={FADE} style={{ opacity: seen ? 1 : 0, transitionDelay: `${d + 300}ms` }} />
                    )}
                    {showMean && (
                      <path
                        d={(() => {
                          const p = pt(b, mean);
                          return `M${p.x},${p.y - 4}l4,4l-4,4l-4,-4z`;
                        })()}
                        fill={CHART_SURFACE}
                        stroke="var(--foreground)"
                        strokeWidth={1.25}
                        className={FADE}
                        style={{ opacity: seen ? 1 : 0, transitionDelay: `${d + 360}ms` }}
                      />
                    )}
                    {outs.map((v, k) => {
                      const p = pt(b, v);
                      return (
                        <circle
                          key={k}
                          cx={p.x}
                          cy={p.y}
                          r={3}
                          fill={CHART_SURFACE}
                          stroke={c}
                          strokeWidth={1.25}
                          className="origin-center [transform-box:fill-box] [transition:scale_200ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                          style={{ scale: seen ? 1 : 0, transitionDelay: `${d + 420}ms` }}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          )}
          {width > 0 &&
            rows.map((r) => {
              const on = active === r.group.key;
              const dim = active !== null && !on;
              const b = mid(r.i);
              return vertical ? (
                <span
                  key={r.group.key}
                  aria-hidden="true"
                  className={cn("pointer-events-none absolute -translate-x-1/2 truncate px-0.5 text-center text-[12px] leading-5", on ? "text-foreground" : "text-muted-foreground", FADE)}
                  style={{ left: b, top: plotH + 2, maxWidth: Math.max(28, band - 4), opacity: dim ? 0.45 : 1 }}
                >
                  {r.group.label}
                </span>
              ) : (
                <span
                  key={r.group.key}
                  aria-hidden="true"
                  className={cn("pointer-events-none absolute left-0 -translate-y-1/2 truncate text-[12.5px] leading-5", on ? "text-foreground" : "text-muted-foreground", FADE)}
                  style={{ top: b, maxWidth: nameW, opacity: dim ? 0.45 : 1 }}
                >
                  {r.group.label}
                </span>
              );
            })}
          <ChartTooltip anchor={anchor} bounds={{ width, height: totalH }} placement={vertical ? "side" : "above"} gap={vertical ? boxW / 2 + 12 : boxW / 2 + 10} instant={keyed} className="min-w-44">
            <div className="mb-1 line-clamp-2 font-medium">{tipRow?.group.label ?? ""}</div>
            {tipRow && (
              <>
                <TipRow name={tipRow.s.outliers?.length ? "Upper whisker" : "Max"} value={format(tipRow.s.max)} />
                <TipRow name="Q3" value={format(tipRow.s.q3)} />
                <TipRow name="Median" value={format(tipRow.s.median)} active />
                <TipRow name="Q1" value={format(tipRow.s.q1)} />
                <TipRow name={tipRow.s.outliers?.length ? "Lower whisker" : "Min"} value={format(tipRow.s.min)} />
                {showMean && tipRow.s.mean !== undefined && <TipRow name="Mean" value={format(tipRow.s.mean)} />}
                {!!tipRow.s.outliers?.length && <div className="mt-1 text-[11.5px] text-muted-foreground">Outliers: {outText(tipRow.s.outliers)}</div>}
                {tipRow.s.count !== undefined && <div className="mt-1 text-[11.5px] text-muted-foreground">{tipRow.s.count} {tipRow.s.count === 1 ? "value" : "values"}</div>}
              </>
            )}
          </ChartTooltip>
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <p className="sr-only">{summary}</p>
      {!empty && (
        <ChartDataTable
          caption={label}
          head={["Group", "Lower whisker", "Q1", "Median", "Q3", "Upper whisker", "Outliers"]}
          rows={rows.map((r) => ({ key: r.group.key, cells: [r.group.label, format(r.s.min), format(r.s.q1), format(r.s.median), format(r.s.q3), format(r.s.max), outText(r.s.outliers)] }))}
        />
      )}
    </figure>
  );
}

export default BoxPlotChart;

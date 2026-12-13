"use client";
/** @registry name="spark-chart" type="ui" title="Spark Chart" description="Line, area and bar sparklines for table rows and stat tiles, with one or more series, stacking, a cursor and tooltip that follow the pointer and the arrow keys, and a screen-reader data table." */
/* Adapted from tremorlabs/tremor (Apache-2.0, © Tremor Labs) src/components/SparkChart/SparkChart.tsx @ca4d588. Modified by some-uiux. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { areaPath, bandPath, compact, linePath, seriesColor, stackRows, valueAt, valueDomain, type ChartDatum, type ChartSeries } from "@/components/ui/some-uiux/chart/chart-utils";

export type { ChartDatum, ChartSeries } from "@/components/ui/some-uiux/chart/chart-utils";

export interface SparkChartProps {
  /** Default "line". */
  type?: "line" | "area" | "bar";
  data: ChartDatum[];
  /** The field that names each point in the tooltip: "day", "date". */
  x: string;
  /** One or more series: { key, label, color?, dashed? }. Colours default to the chart palette. */
  series: ChartSeries[];
  /** Names the chart for assistive tech: "Requests, last 14 days". */
  label: string;
  /** Areas and bars: stack the series instead of overlaying (areas) or grouping (bars) them. */
  stack?: boolean;
  /** "zero" starts the scale at 0; "auto" fits it to the data so a line shows its shape. Default: auto for lines, zero for areas and bars. */
  baseline?: "zero" | "auto";
  /** A value as text in the tooltip and for screen readers. Default: compact numbers (1.2k). */
  format?: (n: number) => string;
  /** The x value as text in the tooltip. */
  formatX?: (x: string) => string;
  /** Lines and areas: a smooth curve. Default false. */
  smooth?: boolean;
  /** Lines and areas: a dot on the last point. Default true. */
  endDot?: boolean;
  /** Height in px; the width follows the container. Default 40. */
  height?: number;
  className?: string;
}

const PAD = 3;
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max min-w-28 max-w-60 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";
const FADE = "transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/**
 * A chart with no axes. The width follows the container: lines and areas are SVG stretched to it with crisp strokes,
 * bars are boxes, and the dots and cursor are positioned in percent, so nothing is distorted and nothing is measured
 * before the first paint. One tab stop: Left and Right move the cursor, Home and End jump to the ends.
 */
export function SparkChart({ type = "line", data, x, series, label, stack = false, baseline, format = compact, formatX = (v) => v, smooth = false, endDot = true, height = 40, className }: SparkChartProps) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const [tip, setTip] = useState<{ x: number; above: boolean } | null>(null);

  const n = data.length;
  const keys = useMemo(() => series.map((s) => s.key), [series]);
  const stacked = stack && type !== "line";
  const zero = (baseline ?? (type === "line" ? "auto" : "zero")) === "zero";
  const domain = useMemo(() => valueDomain(data, keys, { stacked, zero }), [data, keys, stacked, zero]);
  const stacks = useMemo(() => (stacked ? stackRows(data, keys) : null), [stacked, data, keys]);

  const [lo, hi] = domain ?? [0, 1];
  const span = hi - lo || 1;
  // y in px from the top, inside PAD; a flat series sits in the middle.
  const y = (v: number) => (hi === lo ? height / 2 : PAD + (1 - (v - lo) / span) * (height - PAD * 2));
  const isBar = type === "bar";
  /** The centre of point i, in percent of the width. */
  const xPct = (i: number) => (isBar ? ((i + 0.5) / n) * 100 : n === 1 ? 50 : (i / (n - 1)) * 100);

  const raw = hover ?? focus;
  const active = !hidden && raw !== null && raw < n ? raw : null;
  // The tooltip keeps its last point while it fades out.
  const [tipAt, setTipAt] = useState<number | null>(null);
  if (active !== null && active !== tipAt) setTipAt(active);
  const shownAt = tipAt !== null && tipAt < n ? tipAt : null;

  const anchor = active === null ? null : xPct(active);
  useLayoutEffect(() => {
    const el = box.current;
    const t = tipRef.current;
    if (anchor === null || !el || !t) return;
    const w = t.offsetWidth;
    const width = el.clientWidth;
    const px = Math.max(0, Math.min(width - w, (anchor / 100) * width - w / 2));
    // Above the chart, or below it when the chart sits at the top of the viewport.
    const above = el.getBoundingClientRect().top > t.offsetHeight + 8;
    setTip((p) => (p && p.x === px && p.above === above ? p : { x: px, above }));
  }, [anchor, shownAt, series.length]);

  const labelAt = (i: number) => formatX(String(data[i]?.[x] ?? ""));
  const valueText = (i: number) =>
    series
      .map((s) => {
        const v = data[i] ? valueAt(data[i], s.key) : null;
        return `${s.label} ${v === null ? "no value" : format(v)}`;
      })
      .join(", ");

  const summary = useMemo(() => {
    if (!domain) return `${label}: no data`;
    const parts = series.map((s) => {
      const vs = data.map((d) => valueAt(d, s.key)).filter((v): v is number => v !== null);
      if (!vs.length) return `${s.label}: no data`;
      return `${s.label} from ${format(vs[0]!)} to ${format(vs[vs.length - 1]!)}, low ${format(Math.min(...vs))}, high ${format(Math.max(...vs))}`;
    });
    return `${label}. ${type} sparkline, ${n} points. ${parts.join(". ")}. Arrow keys read each point; the data table follows.`;
  }, [domain, series, data, format, label, type, n]);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!n) return;
    const r = e.currentTarget.getBoundingClientRect();
    const fx = Math.min(1, Math.max(0, (e.clientX - r.left) / (r.width || 1)));
    setHidden(false);
    setHover(isBar ? Math.min(n - 1, Math.floor(fx * n)) : Math.round(fx * (n - 1)));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const cur = focus ?? -1;
    const next = e.key === "ArrowRight" ? Math.min(n - 1, cur + 1) : e.key === "ArrowLeft" ? Math.max(0, cur - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setHidden(true);
      return;
    }
    if (next === null || !n) return;
    e.preventDefault();
    setHidden(false);
    setFocus(next);
  };

  if (!domain) {
    return (
      <div role="img" aria-label={summary} className={cn("relative w-full", className)} style={{ height }}>
        <span aria-hidden="true" className="absolute inset-x-0 top-1/2 border-t border-dashed border-muted-foreground/40" />
      </div>
    );
  }

  const lines = !isBar
    ? series.map((s, si) => {
        const color = seriesColor(s, si);
        const top = data.map((d, i) => {
          const v = stacks ? (valueAt(d, s.key) === null ? null : stacks[i]![si]!.to) : valueAt(d, s.key);
          return { x: xPct(i), y: v === null ? null : y(v) };
        });
        let fill = "";
        if (type === "area") {
          if (stacks) {
            const ok = top.every((p) => p.y !== null);
            fill = ok ? bandPath(top as { x: number; y: number }[], data.map((_, i) => ({ x: xPct(i), y: y(stacks[i]![si]!.from) }))) : "";
          } else fill = areaPath(top, y(zero ? Math.max(lo, Math.min(hi, 0)) : lo), smooth);
        }
        const last = [...top].reverse().find((p) => p.y !== null);
        return { s, si, color, top, d: linePath(top, smooth && !stacks), fill, last };
      })
    : [];

  return (
    <div className={cn("relative w-full", className)} data-slot="spark-chart">
      <div
        ref={box}
        role="img"
        tabIndex={0}
        aria-label={summary}
        aria-describedby={`${uid}-live`}
        className={cn("relative w-full rounded-[4px] touch-pan-y", focusRing)}
        style={{ height }}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
        onKeyDown={onKeyDown}
        onFocus={(e) => {
          setHidden(false);
          if (e.currentTarget.matches(":focus-visible")) setFocus((f) => f ?? n - 1);
        }}
        onBlur={() => {
          setFocus(null);
          setHover(null);
        }}
      >
        {!isBar && (
          <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
            <defs>
              {lines.map((l) => (
                <linearGradient key={l.s.key} id={`${uid}-g${l.si}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={l.color} stopOpacity={stacks ? 0.45 : 0.28} />
                  <stop offset="100%" stopColor={l.color} stopOpacity={stacks ? 0.3 : 0.02} />
                </linearGradient>
              ))}
            </defs>
            {lines.map((l) => (
              <g key={l.s.key}>
                {l.fill && <path d={l.fill} fill={`url(#${uid}-g${l.si})`} />}
                <path d={l.d} fill="none" stroke={l.color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={l.s.dashed ? "3 3" : undefined} vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
        )}

        {isBar && (
          <div aria-hidden="true" className={cn("absolute inset-0 flex", n > 40 ? "gap-px" : "gap-0.5")}>
            {data.map((d, i) => (
              <div key={i} className={cn("relative h-full min-w-0 flex-1", FADE, active !== null && active !== i && "opacity-40")}>
                {series.map((s, si) => {
                  const v = valueAt(d, s.key);
                  if (v === null) return null;
                  const from = stacks ? stacks[i]![si]!.from : zero ? Math.max(lo, Math.min(hi, 0)) : lo;
                  const to = stacks ? stacks[i]![si]!.to : v;
                  const top = Math.min(y(from), y(to));
                  const h = Math.max(1, Math.abs(y(to) - y(from)));
                  const grouped = !stacks && series.length > 1;
                  const isTop = stacks ? si === series.length - 1 || stacks[i]!.slice(si + 1).every((c) => !c.value) : true;
                  return (
                    <span
                      key={s.key}
                      className={cn("absolute", isTop && (to >= from ? "rounded-t-[2px]" : "rounded-b-[2px]"))}
                      style={{
                        top,
                        height: h,
                        left: grouped ? `${(si / series.length) * 100}%` : 0,
                        width: grouped ? `calc(${100 / series.length}% - ${si < series.length - 1 ? 1 : 0}px)` : "100%",
                        background: seriesColor(s, si),
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {!isBar && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className={cn("absolute inset-y-0 w-px -translate-x-1/2 bg-muted-foreground/45", FADE, active === null ? "opacity-0" : "opacity-100")} style={{ left: `${xPct(shownAt ?? 0)}%` }} />
            {lines.map((l) => {
              const at = active === null ? null : l.top[active];
              const p = at && at.y !== null ? at : endDot && active === null ? l.last : undefined;
              if (!p || p.y === null) return null;
              return <span key={l.s.key} className="absolute size-1.5 -translate-1/2 rounded-full" style={{ left: `${p.x}%`, top: p.y, background: l.color, boxShadow: "0 0 0 2px var(--sc-bg, var(--card))" }} />;
            })}
          </div>
        )}
      </div>

      <div id={`${uid}-live`} className="sr-only" aria-live="polite">
        {focus !== null && !hidden ? `${labelAt(focus)}: ${valueText(focus)}` : ""}
      </div>

      <div
        ref={tipRef}
        aria-hidden="true"
        className={cn(TIP, active !== null && tip ? "opacity-100" : "opacity-0")}
        style={{ transform: `translate(${tip?.x ?? 0}px, ${tip?.above === false ? `${height + 6}px` : "calc(-100% - 6px)"})` }}
      >
        {shownAt !== null && (
          <>
            <div className={cn("font-medium", series.length > 1 && "mb-1")}>{labelAt(shownAt)}</div>
            <ul className="flex flex-col gap-0.5">
              {series.map((s, si) => {
                const v = data[shownAt] ? valueAt(data[shownAt], s.key) : null;
                return (
                  <li key={s.key} className="flex items-center gap-2">
                    {series.length > 1 && <span className="size-2 flex-none rounded-[3px]" style={{ background: seriesColor(s, si) }} />}
                    {series.length > 1 && <span className="text-muted-foreground">{s.label}</span>}
                    <span className={cn("font-medium tabular-nums", series.length > 1 && "ml-auto pl-3")}>{v === null ? "-" : format(v)}</span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{x}</th>
              {series.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <th scope="row">{labelAt(i)}</th>
                {series.map((s) => {
                  const v = valueAt(d, s.key);
                  return <td key={s.key}>{v === null ? "" : format(v)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default SparkChart;

"use client";
/** @registry name="candlestick-chart" type="ui" title="Candlestick Chart" description="Open, high, low and close per period in plain SVG: a wick for the range and a body from open to close, hollow when the price rose and solid when it fell, an optional volume strip and a dashed moving average. A guide follows the pointer; arrow keys step through the periods with a live region and a screen-reader table." */
// Candle, volume strip and moving-average layout adapted from chartory/charts (MIT, © 2026 BEY AGENCY LTD) registry/chartory/charts/plots/candles.ts @d164438.

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { niceTicks } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, TipRow, playSpring, useHeld, useSeen, useWidth } from "../chart/chart-parts";

export interface Candle {
  /** Stable identity, such as the period's ISO date. A candle keeps its place across updates, so a window that moves on slides. */
  key: string;
  /** Short period name under the axis and in the tooltip, such as "Mar 4" or "14:00". */
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface CandlestickChartProps {
  data: Candle[];
  /** What is traded or measured, such as "Spot price, hourly". Names the chart and captions the table. */
  label: string;
  format?: (value: number) => string;
  formatVolume?: (value: number) => string;
  /** Periods in a dashed simple moving average of the close, drawn from the first period with a full window; 0 hides it. Default 0. */
  average?: number;
  /** A volume strip under the candles when any candle has a volume. Default true. */
  volume?: boolean;
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Price area height in px. Default 240. */
  height?: number;
  empty?: ReactNode;
  className?: string;
}

const UP = "var(--chart-3, oklch(0.66 0.14 160))";
const DOWN = "var(--chart-5, oklch(0.62 0.19 20))";
const AVG = "var(--chart-1, oklch(0.585 0.2 277))";
const AXIS_W = 52;
const VOL_H = 40;
const FOOT = 24;
const AVG_KEY = "\u0000average";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const compactVol = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** Slides every number from what is drawn to the target on a spring; keys new to the chart land in place. */
function useMorph(target: Map<string, number[]>, width: number): Map<string, number[]> {
  const drawnRef = useRef(new Map<string, number[]>());
  const [drawn, setDrawn] = useState(target);
  const sig = JSON.stringify([...target]);
  useEffect(() => {
    const from = new Map(drawnRef.current);
    const commit = (t: number) => {
      const next = new Map<string, number[]>();
      for (const [k, b] of target) {
        const a = from.get(k);
        next.set(k, a && a.length === b.length ? b.map((v, j) => a[j]! + (v - a[j]!) * t) : b);
      }
      drawnRef.current = next;
      setDrawn(next);
    };
    if (![...target.keys()].some((k) => k !== AVG_KEY && from.has(k)) || !width) return commit(1);
    return playSpring(commit);
  }, [sig, width]); // eslint-disable-line react-hooks/exhaustive-deps
  return drawn;
}

/** Price per period as candles: a wick for the range, a hollow body when it rose and a solid one when it fell. */
export function CandlestickChart({ data: input, label, format: formatProp, formatVolume, average = 0, volume = true, activeKey, onActiveChange, height = 240, empty: emptyText = "No data", className }: CandlestickChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [stage, width] = useWidth<HTMLDivElement>();
  const format = (v: number) => (formatProp ? formatProp(v) : grouped.format(v));
  const fmtVol = (v: number) => (formatVolume ? formatVolume(v) : compactVol.format(v));

  // Keep only complete candles, make each wick span its body even when the feed disagrees, and drop unusable volumes.
  const data = input
    .filter((c) => [c.open, c.high, c.low, c.close].every(Number.isFinite))
    .map((c) => ({ ...c, high: Math.max(c.high, c.open, c.close), low: Math.min(c.low, c.open, c.close), volume: Number.isFinite(c.volume) && c.volume! >= 0 ? c.volume : undefined }));
  const empty = data.length === 0;
  const n = Math.max(1, data.length);
  const hasVol = volume && data.some((c) => Number.isFinite(c.volume) && c.volume! > 0);
  const priceH = height;
  const volTop = priceH + 8;
  const totalH = priceH + (hasVol ? VOL_H + 8 : 0) + FOOT;

  const ticks = niceTicks(empty ? 0 : Math.min(...data.map((c) => c.low)), empty ? 1 : Math.max(...data.map((c) => c.high)), 4);
  const lo = ticks[0]!;
  const hi = ticks[ticks.length - 1]!;
  const y = (v: number) => 8 + (1 - (v - lo) / (hi - lo || 1)) * (priceH - 16);
  // Scaled to the largest volume itself, so fractional volumes (0.4 of a unit) still fill the strip.
  const vmax = Math.max(0, ...data.map((c) => c.volume ?? 0)) || 1;
  const plotX = AXIS_W + 6;
  const plotW = Math.max(1, width - plotX - 4);
  const band = plotW / n;
  const bodyW = Math.max(1, Math.min(14, band * 0.62));
  const cx = (i: number) => plotX + band * (i + 0.5);

  // Simple moving average: only periods with a full window of closes get a value.
  const avgAt = average > 1 ? data.map((_, i) => (i + 1 < average ? null : data.slice(i + 1 - average, i + 1).reduce((s, c) => s + c.close, 0) / average)) : [];
  const avgPts = avgAt.flatMap((v, i) => (v === null ? [] : [cx(i), y(v)]));
  const target = new Map<string, number[]>(data.map((c, i) => [c.key, [cx(i), y(c.open), y(c.high), y(c.low), y(c.close), hasVol ? ((c.volume ?? 0) / vmax) * VOL_H : 0]]));
  if (avgPts.length) target.set(AVG_KEY, avgPts);
  const drawn = useMorph(target, width);
  const geo = (key: string) => {
    const g = drawn.get(key);
    const t = target.get(key)!;
    return g && g.length === t.length ? g : t;
  };

  const [ownActive, setOwnActive] = useState<string | null>(null);
  const wanted = activeKey !== undefined ? activeKey : ownActive;
  const activeIndex = data.findIndex((c) => c.key === wanted);
  const active = activeIndex >= 0 ? data[activeIndex]!.key : null;
  const [keyed, setKeyed] = useState(false);
  const setActive = (key: string | null, byKey = false) => {
    setKeyed(byKey);
    if (activeKey === undefined) setOwnActive(key);
    if (key !== active) onActiveChange?.(key);
  };
  const heldKey = useHeld(active);
  const tip = data.find((c) => c.key === (active ?? heldKey)) ?? null;

  const pick = (clientX: number) => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || empty) return null;
    const i = Math.floor((clientX - rect.left - plotX) / band);
    return data[clamp(i, 0, data.length - 1)]!.key;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || e.buttons) setActive(pick(e.clientX));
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
    const at = activeIndex;
    const moves: Record<string, number> = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at < 0 ? 0 : at - 1, ArrowUp: at < 0 ? 0 : at - 1, PageDown: at + 10, PageUp: at < 0 ? 0 : at - 10, Home: 0, End: data.length - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setActive(data[clamp(moves[e.key]!, 0, data.length - 1)]!.key, true);
  };

  const pct = (c: Candle) => (c.open === 0 ? null : ((c.close - c.open) / Math.abs(c.open)) * 100);
  const move = (c: Candle) => {
    const p = pct(c);
    return c.close === c.open ? "unchanged" : p === null ? (c.close > c.open ? "up" : "down") : `${p >= 0 ? "up" : "down"} ${Math.abs(p).toFixed(2)}%`;
  };
  const tipIndex = tip ? data.indexOf(tip) : -1;
  const tipAvg = tipIndex >= 0 ? (avgAt[tipIndex] ?? null) : null;
  const announce = tip && active ? `${tip.label}: open ${format(tip.open)}, high ${format(tip.high)}, low ${format(tip.low)}, close ${format(tip.close)}, ${move(tip)}${hasVol && tip.volume !== undefined ? `, volume ${fmtVol(tip.volume)}` : ""}${tipAvg !== null ? `, ${average}-period average ${format(tipAvg)}` : ""}` : "";
  const first = data[0];
  const last = data[data.length - 1];
  const summary = !first || !last
    ? `${label}. No data.`
    : `${label}, ${data.length} ${data.length === 1 ? "period" : "periods"} from ${first.label} to ${last.label}. Opened at ${format(first.open)}, last close ${format(last.close)}, range ${format(Math.min(...data.map((c) => c.low)))} to ${format(Math.max(...data.map((c) => c.high)))}.`;

  // Period names: every k-th one, so they never touch.
  const longest = Math.max(1, ...data.map((c) => c.label.length));
  const every = Math.max(1, Math.ceil((longest * 6.6 + 14) / band));
  const anchor = active ? (() => {
    const g = geo(active);
    return { x: g[0]!, y: (g[2]! + g[3]!) / 2 };
  })() : null;

  return (
    <figure ref={figure} className={cn("relative m-0 min-w-0", className)} aria-label={label}>
      {empty ? (
        <ChartEmpty label={label}>{emptyText}</ChartEmpty>
      ) : (
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-roledescription="candlestick chart"
          aria-label={`${label}. Left and right arrows move between periods.`}
          className={cn("relative min-w-0 touch-pan-y select-none rounded-md", PLOT_FOCUS)}
          style={{ height: totalH }}
          onPointerMove={onPointerMove}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setActive(pick(e.clientX));
            }
          }}
          onPointerUp={(e) => e.pointerType !== "mouse" && setActive(null)}
          onPointerCancel={() => setActive(null)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible") && !active) setActive(data[data.length - 1]!.key, true);
          }}
        >
          {width > 0 && (
            <svg width={width} height={totalH} className="block overflow-visible text-foreground" aria-hidden="true" focusable="false">
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={AXIS_W} x2={width} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={0.08} shapeRendering="crispEdges" />
                  <text x={AXIS_W - 6} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-[11px] tabular-nums">
                    {format(t)}
                  </text>
                </g>
              ))}
              {hasVol && <line x1={plotX} x2={width} y1={volTop + VOL_H} y2={volTop + VOL_H} stroke="currentColor" strokeOpacity={0.12} shapeRendering="crispEdges" />}
              {anchor && <line x1={anchor.x} x2={anchor.x} y1={0} y2={hasVol ? volTop + VOL_H : priceH} stroke="currentColor" strokeOpacity={0.25} strokeDasharray="3 3" />}
              {data.map((c, i) => {
                const [x, yo, yh, yl, yc, vh] = geo(c.key) as [number, number, number, number, number, number];
                const up = c.close >= c.open;
                const col = up ? UP : DOWN;
                const dim = active !== null && active !== c.key;
                const top = Math.min(yo, yc);
                const d = Math.min(600, i * 18);
                return (
                  <g key={c.key} className="transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ opacity: !seen ? 0 : dim ? 0.4 : 1, transitionDelay: seen && active === null ? `${d}ms` : "0ms" }}>
                    <line x1={x} x2={x} y1={yh} y2={yl} stroke={col} strokeWidth={1} />
                    <rect
                      x={x - bodyW / 2 + (up ? 0.5 : 0)}
                      y={top + (up ? 0.5 : 0)}
                      width={Math.max(1, bodyW - (up ? 1 : 0))}
                      height={Math.max(1, Math.abs(yo - yc) - (up ? 1 : 0))}
                      rx={bodyW > 4 ? 1.5 : 0}
                      fill={up ? `color-mix(in oklab, ${col} 16%, ${CHART_SURFACE})` : col}
                      stroke={up ? col : "none"}
                      strokeWidth={1}
                    />
                    {hasVol && vh > 0 && (
                      <rect
                        x={x - bodyW / 2}
                        y={volTop + VOL_H - vh}
                        width={bodyW}
                        height={vh}
                        fill={col}
                        fillOpacity={0.38}
                        className="[transform-box:fill-box] [transform-origin:bottom] [transition:scale_420ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                        style={{ scale: seen ? "1" : "1 0", transitionDelay: `${d}ms` }}
                      />
                    )}
                  </g>
                );
              })}
              {avgPts.length > 0 && (
                <path
                  d={(() => {
                    const g = geo(AVG_KEY);
                    let p = "";
                    for (let k = 0; k < g.length; k += 2) p += `${k ? "L" : "M"}${g[k]!.toFixed(1)},${g[k + 1]!.toFixed(1)}`;
                    return p;
                  })()}
                  fill="none"
                  stroke={AVG}
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                  className="transition-opacity duration-500 ease-(--su-ease-out) motion-reduce:transition-none"
                  style={{ opacity: seen ? (active ? 0.5 : 0.9) : 0, transitionDelay: seen && !active ? "500ms" : "0ms" }}
                />
              )}
              {data.map((c, i) =>
                i % every === 0 ? (
                  <text key={c.key} x={geo(c.key)[0]} y={totalH - 8} textAnchor="middle" className={cn("text-[11px]", active === c.key ? "fill-foreground" : "fill-muted-foreground")}>
                    {c.label}
                  </text>
                ) : null,
              )}
            </svg>
          )}
          <ChartTooltip anchor={anchor} bounds={{ width, height: totalH }} gap={bodyW / 2 + 14} instant={keyed} className="min-w-44">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="truncate font-medium">{tip?.label ?? ""}</span>
              {tip && (
                <span className={cn("flex-none text-[11.5px] tabular-nums", tip.close === tip.open ? "text-muted-foreground" : tip.close > tip.open ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>
                  {tip.close === tip.open ? "Unchanged" : pct(tip) === null ? (tip.close > tip.open ? "Up" : "Down") : `${pct(tip)! >= 0 ? "+" : "\u2212"}${Math.abs(pct(tip)!).toFixed(2)}%`}
                </span>
              )}
            </div>
            {tip && (
              <>
                <TipRow name="Open" value={format(tip.open)} />
                <TipRow name="High" value={format(tip.high)} />
                <TipRow name="Low" value={format(tip.low)} />
                <TipRow name="Close" value={format(tip.close)} active />
                {hasVol && tip.volume !== undefined && <TipRow name="Volume" value={fmtVol(tip.volume)} />}
                {tipAvg !== null && <TipRow color={AVG} name={`${average}-period avg`} value={format(tipAvg)} />}
              </>
            )}
          </ChartTooltip>
        </div>
      )}
      {!empty && avgPts.length > 0 && (
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground" aria-hidden="true">
          <svg width="18" height="6" className="flex-none" focusable="false">
            <line x1="1" x2="17" y1="3" y2="3" stroke={AVG} strokeWidth="1.5" strokeDasharray="4 3" />
          </svg>
          {average}-period average
        </p>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <p className="sr-only">{summary}</p>
      {!empty && (
        <ChartDataTable
          caption={label}
          head={["Period", "Open", "High", "Low", "Close", ...(hasVol ? ["Volume"] : []), ...(avgPts.length ? [`${average}-period average`] : [])]}
          rows={data.map((c, i) => ({ key: c.key, cells: [c.label, format(c.open), format(c.high), format(c.low), format(c.close), ...(hasVol ? [c.volume !== undefined ? fmtVol(c.volume) : "none"] : []), ...(avgPts.length ? [avgAt[i] !== null && avgAt[i] !== undefined ? format(avgAt[i]!) : "none"] : [])] }))}
        />
      )}
    </figure>
  );
}

export default CandlestickChart;

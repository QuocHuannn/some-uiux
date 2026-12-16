"use client";
/** @registry part-of="template-trading-desk" */
/**
 * PriceChart: candles, volume and two moving averages as one SVG that fits its box. A crosshair follows the pointer or
 * the arrow keys and reads the candle; + and − zoom around the newest candles and 0 resets. The live price is a dashed
 * line with its label on the right edge.
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { SERIES_COLORS } from "../../../chart/chart-utils";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { formatUsd, movingAverage, type Candle } from "./trading-desk-data";

export const MA_COLORS = { ma20: SERIES_COLORS[0], ma50: SERIES_COLORS[3] ?? SERIES_COLORS[1] } as const;

const PAD = { top: 12, right: 58, bottom: 22, left: 8 };
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export interface PriceChartProps {
  candles: Candle[];
  ticker: string;
  rangeLabel: string;
  averages: { ma20: boolean; ma50: boolean };
  /** Called with the text of the candle under the crosshair, for a live region. */
  onRead?: (text: string) => void;
}

export function PriceChart({ candles, ticker, rangeLabel, averages, onRead }: PriceChartProps) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 640, h: 320 });
  const [visible, setVisible] = useState(candles.length);
  const [cross, setCross] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (!e) return;
      setSize({ w: Math.max(240, Math.round(e.contentRect.width)), h: Math.max(200, Math.round(e.contentRect.height)) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A new series (range or symbol) starts zoomed out with no crosshair; the clamp below covers live updates.
  const [seriesKey, setSeriesKey] = useState(`${ticker}:${rangeLabel}`);
  if (seriesKey !== `${ticker}:${rangeLabel}`) {
    setSeriesKey(`${ticker}:${rangeLabel}`);
    setVisible(candles.length);
    setCross(null);
  }
  const count = Math.min(candles.length, Math.max(12, visible));
  const start = candles.length - count;
  const shown = candles.slice(start);
  const ma20 = useMemo(() => movingAverage(candles, 20).slice(start), [candles, start]);
  const ma50 = useMemo(() => movingAverage(candles, 50).slice(start), [candles, start]);

  const plotW = size.w - PAD.left - PAD.right;
  const priceH = (size.h - PAD.top - PAD.bottom) * 0.78;
  const volTop = PAD.top + priceH + 8;
  const volH = size.h - PAD.bottom - volTop;
  const lows = shown.map((c) => c.low);
  const highs = shown.map((c) => c.high);
  const extra = [...(averages.ma20 ? ma20 : []), ...(averages.ma50 ? ma50 : [])].filter((v): v is number => v !== null);
  let lo = Math.min(...lows, ...extra);
  let hi = Math.max(...highs, ...extra);
  const pad = (hi - lo) * 0.06 || 1;
  lo -= pad;
  hi += pad;
  const maxVol = Math.max(...shown.map((c) => c.volume), 1);
  const step = plotW / Math.max(1, shown.length);
  const x = (i: number) => PAD.left + step * (i + 0.5);
  const y = (p: number) => PAD.top + ((hi - p) / (hi - lo)) * priceH;
  const bodyW = Math.max(1.5, Math.min(14, step * 0.62));
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / 5);
  const line = (vals: (number | null)[]) => vals.reduce<string>((d, v, i) => (v === null ? d : `${d}${d ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`), "");
  const last = shown[shown.length - 1];
  const at = cross === null ? null : Math.min(cross, shown.length - 1);
  const read = at === null ? null : shown[at]!;
  const describe = (c: Candle) => `${c.label}: open ${formatUsd(c.open)}, high ${formatUsd(c.high)}, low ${formatUsd(c.low)}, close ${formatUsd(c.close)}, volume ${compact.format(c.volume)}`;

  const move = (to: number | null) => {
    setCross(to);
    if (to !== null && shown[to]) onRead?.(describe(shown[to]!));
  };
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const lastI = shown.length - 1;
    const now = at ?? lastI;
    const big = e.shiftKey ? 10 : 1;
    if (e.key === "ArrowLeft") move(Math.max(0, (at === null ? lastI + 1 : now) - big));
    else if (e.key === "ArrowRight") move(Math.min(lastI, (at === null ? lastI - 1 : now) + big));
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(lastI);
    else if (e.key === "+" || e.key === "=") {
      setVisible(Math.max(12, Math.round(count * 0.7)));
      setCross(null);
    } else if (e.key === "-" || e.key === "_") {
      setVisible(Math.min(candles.length, Math.round(count / 0.7)));
      setCross(null);
    } else if (e.key === "0") {
      setVisible(candles.length);
      setCross(null);
    } else if (e.key === "Escape" && at !== null) setCross(null);
    else return;
    e.preventDefault();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className="h-5 truncate px-1 text-[11.5px] text-muted-foreground tabular-nums" aria-hidden="true">
        {read ? (
          <>
            <span className="text-foreground">{read.label}</span> O {read.open.toFixed(2)} H {read.high.toFixed(2)} L {read.low.toFixed(2)} C <span className={read.close >= read.open ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>{read.close.toFixed(2)}</span> Vol {compact.format(read.volume)}
          </>
        ) : (
          "Point at a candle, or focus the chart and use the arrow keys"
        )}
      </p>
      <div
        ref={box}
        tabIndex={0}
        role="img"
        aria-roledescription="price chart"
        aria-label={`${ticker}, ${rangeLabel}, ${shown.length} candles. Last ${last ? formatUsd(last.close) : ""}.`}
        aria-describedby={`${uid}-keys`}
        onKeyDown={onKey}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.floor((e.clientX - r.left - PAD.left) / step);
          if (i >= 0 && i < shown.length && i !== at) setCross(i);
        }}
        onPointerLeave={() => setCross(null)}
        onBlur={() => setCross(null)}
        className={cn("relative min-h-[220px] flex-1 overflow-hidden rounded-[10px] outline-none", focusRing)}
      >
        <span id={`${uid}-keys`} className="sr-only">
          Left and right move one candle, with Shift ten. Home and End jump to the first and newest. Plus and minus zoom, 0 resets.
        </span>
        <svg width={size.w} height={size.h} className="absolute inset-0 block" aria-hidden="true">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={PAD.left + plotW} y1={y(t)} y2={y(t)} className="stroke-border" strokeDasharray="2 4" />
              <text x={size.w - PAD.right + 6} y={y(t) + 3.5} className="fill-muted-foreground text-[10.5px] tabular-nums">
                {t.toFixed(t >= 100 ? 0 : 2)}
              </text>
            </g>
          ))}
          {shown.map((c, i) => {
            const up = c.close >= c.open;
            const cls = up ? "fill-emerald-500 stroke-emerald-500" : "fill-red-500 stroke-red-500";
            const top = y(Math.max(c.open, c.close));
            const h = Math.max(1, Math.abs(y(c.open) - y(c.close)));
            return (
              <g key={i} className={cn(at !== null && at !== i && "opacity-60")}>
                <line x1={x(i)} x2={x(i)} y1={y(c.high)} y2={y(c.low)} className={cls} strokeWidth={1} />
                <rect x={x(i) - bodyW / 2} y={top} width={bodyW} height={h} className={cls} rx={bodyW > 4 ? 1 : 0} />
                <rect x={x(i) - bodyW / 2} y={volTop + volH * (1 - c.volume / maxVol)} width={bodyW} height={(volH * c.volume) / maxVol} className={up ? "fill-emerald-500/30" : "fill-red-500/30"} />
              </g>
            );
          })}
          {averages.ma20 && <path d={line(ma20)} fill="none" stroke={MA_COLORS.ma20} strokeWidth={1.5} />}
          {averages.ma50 && <path d={line(ma50)} fill="none" stroke={MA_COLORS.ma50} strokeWidth={1.5} />}
          {last && (
            <g>
              <line x1={PAD.left} x2={PAD.left + plotW} y1={y(last.close)} y2={y(last.close)} className="stroke-foreground/50" strokeDasharray="4 3" />
              <rect x={size.w - PAD.right + 2} y={y(last.close) - 9} width={PAD.right - 4} height={18} rx={4} className="fill-foreground" />
              <text x={size.w - PAD.right + 6} y={y(last.close) + 4} className="fill-background text-[10.5px] font-medium tabular-nums">
                {last.close.toFixed(2)}
              </text>
            </g>
          )}
          {at !== null && (
            <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={size.h - PAD.bottom} className="stroke-foreground/40" strokeDasharray="3 3" />
          )}
          {(size.w < 480 ? [0, Math.floor(shown.length / 2), shown.length - 1] : [0, Math.floor(shown.length / 3), Math.floor((2 * shown.length) / 3), shown.length - 1]).map((i) => (
            <text key={i} x={Math.min(Math.max(x(i), PAD.left + 24), PAD.left + plotW - 24)} y={size.h - 6} textAnchor="middle" className="fill-muted-foreground text-[10.5px]">
              {shown[i]?.label}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

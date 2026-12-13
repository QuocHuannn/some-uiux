"use client";
/** @registry name="latency-cdf" type="ui" title="Latency CDF" description="Latency distributions as cumulative curves, one per series, on a log or linear axis, or as the tail view (share slower than x): p50 to p99 markers and guides, an SLO line with each series' share under it, a crosshair that reads both ways, arrow keys through the percentiles, and a percentile table with the change between two series." */
/* Adapted from klar-run/klar (MIT, © 2026 The Klar authors) src/components/charts/tech/LatencyCDF.tsx @dff08d8. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { niceTicks, SERIES_COLORS } from "@/components/ui/some-uiux/chart/chart-utils";

export interface LatencySeries {
  /** Unique key. Default: the label. */
  key?: string;
  /** A version, a region, a model, an endpoint. */
  label: string;
  /** Raw latency samples in any order. Non-finite values are dropped (and values of 0 or less on a log axis). */
  values: number[];
  /** Any CSS colour. Default: the chart palette in order. */
  color?: string;
}

export interface LatencyCdfProps {
  series: LatencySeries[];
  /** Names the chart for assistive tech and captions the table: "Time to first token, last 24 hours". */
  label: string;
  /** "cdf": the share at or under x. "tail": the share slower than x on a log scale, to read the tail. Default "cdf". */
  mode?: "cdf" | "tail";
  /** A log latency axis. Default true. */
  logX?: boolean;
  /** Percentile markers as fractions. Default p50, p90, p95, p99. */
  percentiles?: number[];
  /** A latency objective: a vertical line with each series' share at or under it, and a row in the table. */
  slo?: number;
  /** The name on the SLO line. Default "SLO". */
  sloLabel?: string;
  /** The unit after a value; "ms" switches to seconds from 1,000. Default "ms". */
  unit?: string;
  /** A latency as text (overrides unit). */
  format?: (v: number) => string;
  /** The percentile table under the chart. Default true. */
  table?: boolean;
  /** Series buttons that hide a series. Default true with two or more series. */
  legend?: boolean;
  /** Height of the drawing in px. Default 280. */
  height?: number;
  /** Shown when no series has a sample. Default "No samples". */
  empty?: string;
  className?: string;
}

/** Finite samples sorted ascending; with `positive`, values of 0 or less are dropped too. */
export function sortSamples(values: number[], positive = false): number[] {
  return values.filter((v) => Number.isFinite(v) && (!positive || v > 0)).sort((a, b) => a - b);
}

/** The p-quantile (0 to 1) of ascending samples, linear between order statistics (type 7). NaN when empty. */
export function quantile(sorted: ArrayLike<number>, p: number): number {
  const n = sorted.length;
  if (!n) return Number.NaN;
  const h = (n - 1) * Math.min(1, Math.max(0, p));
  const lo = Math.floor(h);
  const a = sorted[lo]!;
  const b = sorted[Math.min(n - 1, lo + 1)]!;
  return a + (b - a) * (h - lo);
}

/** The share of ascending samples at or under x (0 when empty). */
export function ecdf(sorted: ArrayLike<number>, x: number): number {
  const n = sorted.length;
  if (!n) return 0;
  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sorted[mid]! <= x) lo = mid + 1;
    else hi = mid;
  }
  return lo / n;
}

/** "p99.9" for 0.999. */
export const percentileName = (p: number) => `p${Number((p * 100).toFixed(2))}`;

const groupInt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const MINUS = "\u2212";
const SLO_COLOR = "var(--chart-5, oklch(0.62 0.19 20))";
const PAD = { l: 44, r: 38, t: 14, b: 34 };
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max min-w-52 max-w-72 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** What the tooltip reads: the pointer's latency and percentile, or one percentile marker (index). */
type Tip = { kind: "hover"; v: number; p: number } | { kind: "key"; j: number };

/** 1, 2, 5 x 10^n inside [lo, hi]; thinned to 1 and 3 or decades when the axis is short. */
function logTicks(lo: number, hi: number, px: number): number[] {
  const out: number[] = [];
  const e0 = Math.floor(Math.log10(lo));
  const e1 = Math.ceil(Math.log10(hi));
  const per = px / Math.max(1, e1 - e0);
  const mult = per > 150 ? [1, 2, 5] : per > 70 ? [1, 3] : [1];
  for (let e = e0; e <= e1; e++)
    for (const m of mult) {
      const v = Number((m * 10 ** e).toPrecision(6));
      if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
    }
  return out;
}

/** A latency CDF. One tab stop: Left and Right step through the percentile markers, each read for every series. */
export function LatencyCdf({
  series,
  label,
  mode = "cdf",
  logX = true,
  percentiles = [0.5, 0.9, 0.95, 0.99],
  slo,
  sloLabel = "SLO",
  unit = "ms",
  format: formatProp,
  table = true,
  legend,
  height = 280,
  empty = "No samples",
  className,
}: LatencyCdfProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hiddenKeys, setHiddenKeys] = useState<Set<string>>(() => new Set());
  const [hover, setHover] = useState<{ v: number; p: number; x: number; y: number } | null>(null);
  const [key, setKey] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const tail = mode === "tail";

  // The table scrolls sideways inside its own box when it is wider than the card; only then is that box a tab stop.
  const tableBox = useRef<HTMLDivElement>(null);
  const [tableScrolls, setTableScrolls] = useState(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => {
      setWidth(el.clientWidth);
      const t = tableBox.current;
      setTableScrolls(!!t && t.scrollWidth > t.clientWidth + 1);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [series.length]);

  const fmt =
    formatProp ??
    ((v: number) => {
      if (unit === "ms" && v >= 1000) return `${Number((v / 1000).toFixed(v >= 10000 ? 1 : 2))} s`;
      const d = v >= 100 ? 0 : v >= 10 ? 1 : 2;
      return `${Number(v.toFixed(d))}${unit ? ` ${unit}` : ""}`;
    });
  const tickText = (v: number) => (formatProp ? formatProp(v) : unit === "ms" && v >= 1000 ? `${Number((v / 1000).toPrecision(3))}s` : String(Number(v.toPrecision(3))));
  const share = (f: number) => `${f > 0.99 && f < 1 ? Number((f * 100).toFixed(2)) : Number((f * 100).toFixed(1))}%`;
  /** The percentile a share reaches, never rounded up to p100 below the maximum. */
  const reach = (f: number) => (f >= 1 ? "p100" : `p${Math.floor(f * (f > 0.99 ? 10000 : 1000)) / (f > 0.99 ? 100 : 10)}`);

  const positive = logX && series.some((s) => s.values.some((v) => v > 0));
  const useLog = logX && positive;
  const sorted = useMemo(() => series.map((s) => sortSamples(s.values, positive)), [series, positive]);
  // Hidden series are remembered by key, count only while that key is still in `series`, and never hide every curve.
  const keyOf = (s: LatencySeries) => s.key ?? s.label;
  const off = useMemo(() => {
    const idx = new Set(series.flatMap((s, i) => (hiddenKeys.has(keyOf(s)) ? [i] : [])));
    return sorted.some((s, i) => s.length > 0 && !idx.has(i)) ? idx : new Set<number>();
  }, [hiddenKeys, series, sorted]);
  const shown = sorted.map((s, i) => s.length > 0 && !off.has(i));
  const qs = useMemo(() => sorted.map((s) => percentiles.map((p) => quantile(s, p))), [sorted, percentiles]);
  const colorOf = (i: number) => series[i]?.color ?? SERIES_COLORS[i % SERIES_COLORS.length]!;
  const showLegend = legend ?? series.length > 1;

  // Scales.
  const live = sorted.filter((s, i) => s.length && !off.has(i));
  const lo0 = live.length ? Math.min(...live.map((s) => s[0]!)) : 1;
  const hi0 = live.length ? Math.max(...live.map((s) => s[s.length - 1]!)) : 10;
  const plotW = Math.max(10, width - PAD.l - PAD.r);
  const plotH = Math.max(40, height - PAD.t - PAD.b);
  const y0 = PAD.t + plotH;
  const linTicks = useLog ? [] : niceTicks(0, Math.max(hi0, slo ?? 0), Math.max(3, Math.floor(plotW / 90)));
  const xLo = useLog ? Math.min(lo0, slo ?? lo0) / 1.25 : 0;
  const xHi = useLog ? Math.max(hi0, slo ?? hi0) * 1.25 : (linTicks[linTicks.length - 1] ?? hi0);
  const lx0 = Math.log10(Math.max(xLo, 1e-9));
  const lx1 = Math.log10(Math.max(xHi, xLo * 1.01, 1e-9));
  const X = (v: number) => PAD.l + (useLog ? (Math.log10(Math.max(v, 1e-12)) - lx0) / (lx1 - lx0 || 1) : (v - xLo) / (xHi - xLo || 1)) * plotW;
  const invX = (px: number) => (useLog ? 10 ** (lx0 + ((px - PAD.l) / plotW) * (lx1 - lx0)) : xLo + ((px - PAD.l) / plotW) * (xHi - xLo));
  const xTicks = useLog ? logTicks(xLo, xHi, plotW) : linTicks;
  // The tail view: log10 of the share slower, down to 1 / n.
  const nMax = Math.max(1, ...sorted.map((s) => s.length));
  const k = Math.min(5, Math.max(1, Math.ceil(Math.log10(nMax) - 1e-9)));
  const floor = 10 ** -k;
  const Y = (f: number) => (tail ? PAD.t + plotH * (-Math.log10(Math.min(1, Math.max(floor, 1 - f))) / k) : PAD.t + plotH * (1 - Math.min(1, Math.max(0, f))));
  const pAtY = (py: number) => {
    const r = Math.min(1, Math.max(0, (py - PAD.t) / plotH));
    return tail ? 1 - 10 ** (-k * r) : 1 - r;
  };
  const yTicks = tail ? Array.from({ length: k + 1 }, (_, i) => 1 - 10 ** -i) : [0, 0.25, 0.5, 0.75, 1];
  const inTail = (p: number) => !tail || 1 - p >= floor * 0.999;
  /** Label positions for the percentile guides, pushed apart to at least 11 px (p90, p95, p99 crowd the top edge). */
  const guideY = (() => {
    const list = percentiles.map((p, j) => ({ j, y: Y(p) })).filter((g) => inTail(percentiles[g.j]!)).sort((a, b) => a.y - b.y);
    for (let i = 1; i < list.length; i++) list[i]!.y = Math.max(list[i]!.y, list[i - 1]!.y + 11);
    const over = (list[list.length - 1]?.y ?? 0) - (y0 + 4);
    if (over > 0) for (const g of list) g.y -= over;
    for (let i = 0; i < list.length && list[i]!.y < PAD.t - 6; i++) list[i]!.y = PAD.t - 6 + i * 11;
    return new Map(list.map((g) => [g.j, g.y]));
  })();

  const curves = useMemo(
    () =>
      sorted.map((s) => {
        if (!s.length || !width) return "";
        let d = "";
        for (let px = 0; px <= plotW; px++) {
          const x = PAD.l + px;
          const f = ecdf(s, invX(x));
          d += `${d ? "L" : "M"}${x.toFixed(1)},${Y(f).toFixed(1)}`;
          if (tail && 1 - f <= 0) break;
        }
        return d;
      }),
    [sorted, width, height, useLog, tail, xLo, xHi], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const sloShare = slo !== undefined ? sorted.map((s) => (s.length ? ecdf(s, slo) : Number.NaN)) : [];
  const sloIn = slo !== undefined && X(slo) >= PAD.l && X(slo) <= PAD.l + plotW;
  const two = series.length === 2 && sorted[0]!.length > 0 && sorted[1]!.length > 0;

  const active = hidden ? null : hover ? "hover" : key !== null ? "key" : null;
  const keyP = key !== null ? percentiles[key] : undefined;
  // The tooltip keeps its last content while it fades out.
  const [tipState, setTipState] = useState<Tip | null>(null);
  const nextTip: Tip | null = active === "hover" && hover ? { kind: "hover", v: hover.v, p: hover.p } : active === "key" && key !== null ? { kind: "key", j: key } : null;
  if (nextTip && JSON.stringify(nextTip) !== JSON.stringify(tipState)) setTipState(nextTip);
  const tipKeyP = tipState?.kind === "key" ? percentiles[tipState.j] : undefined;

  useLayoutEffect(() => {
    const el = root.current;
    const t = tipRef.current;
    if (!active || !el || !t || !box.current) return;
    const off0 = box.current.offsetTop;
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    let ax: number;
    let ay: number;
    if (hover) {
      ax = hover.x;
      ay = hover.y;
    } else {
      const xs = qs.map((q) => q[key!]).filter((v, i): v is number => shown[i]! && Number.isFinite(v));
      ax = xs.length ? X(Math.max(...xs)) : PAD.l + plotW / 2;
      ay = keyP !== undefined ? Y(keyP) : PAD.t;
    }
    const x = Math.max(0, Math.min(el.clientWidth - w, ax + 14 + w <= el.clientWidth ? ax + 14 : ax - 14 - w));
    const y = off0 + Math.max(0, Math.min(height - h, ay - h / 2));
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, hover, key, width, height, qs, off, mode, logX]); // eslint-disable-line react-hooks/exhaustive-deps -- X and Y derive from these

  const fromPointer = (e: ReactPointerEvent<SVGSVGElement>) => {
    const R = e.currentTarget.getBoundingClientRect();
    const s = box.current ? layoutScale(box.current) : { x: 1, y: 1 };
    const px = (e.clientX - R.left) / s.x;
    const py = (e.clientY - R.top) / s.y;
    if (px < PAD.l || px > PAD.l + plotW || py < PAD.t - 4 || py > y0 + 4) {
      if (e.pointerType !== "touch") setHover(null);
      return;
    }
    setHidden(false);
    setKey(null);
    setHover({ v: invX(px), p: pAtY(py), x: px, y: py });
  };

  if (!sorted.some((s) => s.length)) {
    return (
      <div role="img" aria-label={`${label}: no samples`} className={cn("grid place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)} style={{ height: Math.min(height, 200) }}>
        {empty}
      </div>
    );
  }

  const summary = series.map((s, i) => (sorted[i]!.length ? `${s.label} p50 ${fmt(quantile(sorted[i]!, 0.5))}, p99 ${fmt(quantile(sorted[i]!, 0.99))}` : `${s.label} no samples`)).join("; ");
  const liveText = keyP !== undefined && key !== null ? `${percentileName(keyP)}: ${series.map((s, i) => (shown[i] ? `${s.label} ${fmt(qs[i]![key]!)}` : null)).filter(Boolean).join(", ")}` : "";
  const delta = (a: number, b: number) => {
    if (!(a > 0) || !Number.isFinite(b)) return null;
    const r = (b - a) / a;
    return { r, text: r === 0 ? "0%" : `${r > 0 ? "+" : MINUS}${Math.round(Math.abs(r) * 100)}%` };
  };

  return (
    <figure ref={root} data-slot="latency-cdf" className={cn("relative m-0 flex w-full flex-col gap-3", className)}>
      {showLegend && (
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px]" aria-label="Series">
          {series.map((s, i) => {
            const on = !off.has(i);
            return (
              <li key={s.key ?? s.label}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={on && shown.filter(Boolean).length === 1}
                  onClick={() =>
                    setHiddenKeys(() => {
                      // Start from the keys that still apply, so stale ones from older data drop out.
                      const nx = new Set(series.flatMap((x, j) => (off.has(j) ? [keyOf(x)] : [])));
                      if (on) nx.add(keyOf(s));
                      else nx.delete(keyOf(s));
                      return nx;
                    })
                  }
                  className={cn("inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", on ? "text-foreground" : "text-muted-foreground line-through", "enabled:hover:bg-muted", focusRing)}
                >
                  <span className="h-0.5 w-3.5 flex-none rounded-full" style={{ background: colorOf(i), opacity: on ? 1 : 0.35 }} />
                  {s.label}
                  <span className="text-muted-foreground tabular-nums">{groupInt.format(sorted[i]!.length)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div ref={box} className="relative w-full" style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            tabIndex={0}
            aria-label={`${label}. ${tail ? "Tail view: share of requests slower than each latency" : "Cumulative share of requests at or under each latency"}${useLog ? ", log latency axis" : ""}. ${summary}.${slo !== undefined ? ` ${sloLabel} ${fmt(slo)}: ${series.map((s, i) => (Number.isFinite(sloShare[i]) ? `${s.label} ${share(sloShare[i]!)} at or under` : null)).filter(Boolean).join(", ")}.` : ""} Left and Right arrows step through the percentiles${table ? "; the table follows" : ""}.`}
            aria-describedby={`${uid}-live`}
            className={cn("block touch-pan-y overflow-visible rounded-md text-muted-foreground select-none", focusRing)}
            style={{ cursor: "crosshair" }}
            onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons ? fromPointer(e) : undefined)}
            onPointerDown={fromPointer}
            onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
            onFocus={(e) => {
              if (!e.currentTarget.matches(":focus-visible")) return;
              setHidden(false);
              setKey((k0) => k0 ?? 0);
            }}
            onBlur={() => {
              setKey(null);
              setHover(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                if (active) {
                  e.preventDefault();
                  setHidden(true);
                }
                return;
              }
              const n = percentiles.length;
              const cur = key ?? -1;
              const next = e.key === "ArrowRight" || e.key === "ArrowUp" ? Math.min(n - 1, cur + 1) : e.key === "ArrowLeft" || e.key === "ArrowDown" ? Math.max(0, cur - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
              if (next === null) return;
              e.preventDefault();
              setHover(null);
              setHidden(false);
              setKey(next);
            }}
          >
            {yTicks.map((f) => {
              const base = tail ? f === 1 - floor : f === 0;
              return (
                <g key={`y${f}`}>
                  <line x1={PAD.l} x2={PAD.l + plotW} y1={Y(f)} y2={Y(f)} stroke="currentColor" strokeOpacity={base ? 0.35 : 0.14} />
                  <text x={PAD.l - 8} y={Y(f)} dy="0.32em" textAnchor="end" fontSize={11} fill="currentColor" className="tabular-nums">
                    {tail ? `${Number(((1 - f) * 100).toPrecision(2))}%` : `${Math.round(f * 100)}%`}
                  </text>
                </g>
              );
            })}
            {xTicks.map((v) => (
              <g key={`x${v}`}>
                <line x1={X(v)} x2={X(v)} y1={PAD.t} y2={y0} stroke="currentColor" strokeOpacity={0.1} />
                <text x={X(v)} y={y0 + 16} textAnchor="middle" fontSize={11} fill="currentColor" className="tabular-nums">
                  {tickText(v)}
                </text>
              </g>
            ))}
            <text x={PAD.l + plotW} y={height - 2} textAnchor="end" fontSize={11} fill="currentColor">
              {formatProp ? "Latency" : `Latency${unit ? `, ${unit}` : ""}`}
              {useLog ? " (log)" : ""}
            </text>
            <text x={2} y={height - 2} fontSize={11} fill="currentColor">
              {tail ? "Slower than x" : "At or under x"}
            </text>

            {percentiles.map((p, j) =>
              inTail(p) ? (
                <g key={`g${p}`}>
                  <line x1={PAD.l} x2={PAD.l + plotW} y1={Y(p)} y2={Y(p)} stroke="currentColor" strokeOpacity={key === j ? 0.6 : 0.3} strokeDasharray="1 3" />
                  <text x={PAD.l + plotW + 6} y={guideY.get(j) ?? Y(p)} dy="0.32em" fontSize={10.5} fontWeight={key === j ? 600 : 400} fill={key === j ? "var(--foreground)" : "currentColor"} className="tabular-nums">
                    {percentileName(p)}
                  </text>
                </g>
              ) : null,
            )}

            {slo !== undefined && sloIn && (
              <g pointerEvents="none">
                <rect x={X(slo)} y={PAD.t} width={Math.max(0, PAD.l + plotW - X(slo))} height={plotH} fill={SLO_COLOR} fillOpacity={0.05} />
                <line x1={X(slo)} x2={X(slo)} y1={PAD.t} y2={y0} stroke={SLO_COLOR} strokeWidth={1.25} strokeDasharray="4 3" />
              </g>
            )}

            {series.map((s, i) => (shown[i] ? <path key={s.key ?? s.label} d={curves[i]} fill="none" stroke={colorOf(i)} strokeWidth={2} strokeLinejoin="round" /> : null))}

            {series.map((s, i) =>
              shown[i]
                ? percentiles.map((p, j) => {
                    const q = qs[i]![j]!;
                    if (!Number.isFinite(q) || !inTail(p)) return null;
                    const on = key === j && !hidden;
                    return <circle key={`${s.key ?? s.label}-${p}`} cx={X(q)} cy={Y(p)} r={on ? 4.5 : 3} fill={on ? colorOf(i) : "var(--su-chart-bg, var(--card))"} stroke={colorOf(i)} strokeWidth={1.75} />;
                  })
                : null,
            )}

            {slo !== undefined &&
              sloIn &&
              series.map((s, i) =>
                shown[i] && Number.isFinite(sloShare[i]) ? <circle key={`slo-${s.key ?? s.label}`} cx={X(slo)} cy={Y(sloShare[i]!)} r={3.5} fill={colorOf(i)} stroke="var(--su-chart-bg, var(--card))" strokeWidth={1.5} /> : null,
              )}
            {slo !== undefined && sloIn && (
              <text x={X(slo) + 90 > PAD.l + plotW ? X(slo) - 6 : X(slo) + 6} y={tail ? PAD.t + 12 : y0 - 8} textAnchor={X(slo) + 90 > PAD.l + plotW ? "end" : "start"} fontSize={11} fontWeight={600} fill={SLO_COLOR} stroke="var(--su-chart-bg, var(--card))" strokeWidth={3} paintOrder="stroke">
                {sloLabel} {fmt(slo)}
              </text>
            )}

            {hover && !hidden && (
              <g pointerEvents="none">
                <line x1={X(hover.v)} x2={X(hover.v)} y1={PAD.t} y2={y0} stroke="var(--foreground)" strokeOpacity={0.45} strokeDasharray="3 3" />
                <line x1={PAD.l} x2={PAD.l + plotW} y1={Y(hover.p)} y2={Y(hover.p)} stroke="var(--foreground)" strokeOpacity={0.25} strokeDasharray="3 3" />
                {series.map((s, i) => (shown[i] ? <circle key={`h-${s.key ?? s.label}`} cx={X(hover.v)} cy={Y(ecdf(sorted[i]!, hover.v))} r={3.5} fill="var(--su-chart-bg, var(--card))" stroke={colorOf(i)} strokeWidth={2} /> : null))}
              </g>
            )}
          </svg>
        )}
      </div>

      <div id={`${uid}-live`} className="sr-only" aria-live="polite">
        {liveText}
      </div>

      <div ref={tipRef} aria-hidden="true" className={cn(TIP, active && pos ? "opacity-100" : "opacity-0")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
        {tipState?.kind === "hover" ? (
          <>
            <div className="mb-1 font-medium tabular-nums">At {fmt(tipState.v)}</div>
            {series.map((s, i) => {
              if (!shown[i]) return null;
              const f = ecdf(sorted[i]!, tipState.v);
              return (
                <div key={`a-${s.key ?? s.label}`} className="flex items-center gap-2">
                  <span className="h-0.5 w-2.5 flex-none rounded-full" style={{ background: colorOf(i) }} />
                  <span className="min-w-0 truncate text-muted-foreground">{s.label}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{tail ? (f >= 1 ? "none slower" : `${share(1 - f)} slower`) : reach(f)}</span>
                </div>
              );
            })}
            <div className="mt-1.5 border-t border-border pt-1.5 text-[11.5px] text-muted-foreground tabular-nums">At {reach(tipState.p)}</div>
            {series.map((s, i) =>
              shown[i] ? (
                <div key={`b-${s.key ?? s.label}`} className="flex items-center gap-2">
                  <span className="h-0.5 w-2.5 flex-none rounded-full" style={{ background: colorOf(i) }} />
                  <span className="min-w-0 truncate text-muted-foreground">{s.label}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{fmt(quantile(sorted[i]!, tipState.p))}</span>
                </div>
              ) : null,
            )}
          </>
        ) : tipState?.kind === "key" && tipKeyP !== undefined ? (
          <>
            <div className="mb-1 font-medium">{percentileName(tipKeyP)}</div>
            {series.map((s, i) =>
              shown[i] ? (
                <div key={`k-${s.key ?? s.label}`} className="flex items-center gap-2">
                  <span className="h-0.5 w-2.5 flex-none rounded-full" style={{ background: colorOf(i) }} />
                  <span className="min-w-0 truncate text-muted-foreground">{s.label}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{fmt(qs[i]![tipState.j]!)}</span>
                </div>
              ) : null,
            )}
          </>
        ) : null}
      </div>

      {table && (
        <div
          ref={tableBox}
          className={cn("relative overflow-x-auto rounded-md", focusRing)}
          tabIndex={tableScrolls ? 0 : undefined}
          role={tableScrolls ? "region" : undefined}
          aria-label={tableScrolls ? "Percentile table, scrolls sideways" : undefined}
        >
          <table className="w-full min-w-max border-collapse text-[12.5px] tabular-nums">
            <caption className="sr-only">{label}: percentiles per series</caption>
            <thead>
              <tr className="text-left text-[11.5px] text-muted-foreground">
                <th scope="col" className="py-1.5 pr-3 font-medium">
                  Percentile
                </th>
                {series.map((s, i) => (
                  <th key={s.key ?? s.label} scope="col" className={cn("py-1.5 pl-3 text-right font-medium", !shown[i] && "opacity-50")}>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-0.5 w-2.5 flex-none rounded-full" style={{ background: colorOf(i) }} />
                      {s.label}
                    </span>
                  </th>
                ))}
                {two && (
                  <th scope="col" className="py-1.5 pl-3 text-right font-medium">
                    Change
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {percentiles.map((p, j) => {
                const d = two ? delta(qs[0]![j]!, qs[1]![j]!) : null;
                return (
                  <tr key={p} className={cn("border-t border-border transition-colors duration-(--su-dur-fast)", key === j && !hidden && "bg-muted/60")}>
                    <th scope="row" className="py-1.5 pr-3 text-left font-medium">
                      {percentileName(p)}
                    </th>
                    {series.map((s, i) => (
                      <td key={s.key ?? s.label} className={cn("py-1.5 pl-3 text-right", !shown[i] && "opacity-50")}>
                        {Number.isFinite(qs[i]![j]) ? fmt(qs[i]![j]!) : "-"}
                      </td>
                    ))}
                    {two && <td className={cn("py-1.5 pl-3 text-right font-medium", d && d.r > 0 ? "text-red-700 dark:text-red-400" : d && d.r < 0 ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>{d?.text ?? "-"}</td>}
                  </tr>
                );
              })}
              {slo !== undefined && (
                <tr className="border-t border-border">
                  <th scope="row" className="py-1.5 pr-3 text-left font-medium">
                    At or under {fmt(slo)}
                  </th>
                  {series.map((s, i) => (
                    <td key={s.key ?? s.label} className={cn("py-1.5 pl-3 text-right font-semibold", !shown[i] && "opacity-50")}>
                      {Number.isFinite(sloShare[i]) ? share(sloShare[i]!) : "-"}
                    </td>
                  ))}
                  {two && (
                    <td className="py-1.5 pl-3 text-right text-muted-foreground">
                      {Number.isFinite(sloShare[0]) && Number.isFinite(sloShare[1]) ? `${sloShare[1]! >= sloShare[0]! ? "+" : MINUS}${Number((Math.abs(sloShare[1]! - sloShare[0]!) * 100).toFixed(1))} pt` : "-"}
                    </td>
                  )}
                </tr>
              )}
              <tr className="border-t border-border text-muted-foreground">
                <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                  Samples
                </th>
                {series.map((s, i) => (
                  <td key={s.key ?? s.label} className="py-1.5 pl-3 text-right">
                    {groupInt.format(sorted[i]!.length)}
                  </td>
                ))}
                {two && <td />}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}

export default LatencyCdf;

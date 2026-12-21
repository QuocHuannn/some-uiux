"use client";
/** @registry name="bump-chart" type="ui" title="Bump Chart" description="Rank over time in plain SVG: one row per place, a smooth line per item through its rank in each period, ringed points and names at the line ends. Ranks are worked out from values, highest or lowest first, and gaps stay gaps. Lines draw in on first view and slide on new data; arrow keys walk items and periods with a live region and a screen-reader table." */
// Rank rows, line and end-name layout adapted from chartory/charts (MIT, © 2026 BEY AGENCY LTD) registry/chartory/charts/plots/bump.ts @d164438.

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SERIES_COLORS } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, playSpring, useHeld, useSeen, useWidth } from "../chart/chart-parts";

export interface BumpSeries {
  /** Stable identity: an item keeps its line across datasets, so switching slides it. */
  key: string;
  label: string;
  /** One value per period, in `periods` order; null where the item was not measured (its line breaks). */
  values: (number | null)[];
}

export interface BumpChartProps {
  /** Period names along the foot, such as weeks or seasons. */
  periods: string[];
  series: BumpSeries[];
  /** What is ranked, such as "Most borrowed titles". Names the chart and captions the table. */
  label: string;
  /** "desc": the largest value ranks first. "asc": the smallest does (times, costs, positions). Default "desc". */
  rankBy?: "desc" | "asc";
  format?: (value: number) => string;
  /** The item drawn in the accent, thicker; the rest go neutral. Without it each item has its own colour. */
  highlightKey?: string | null;
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Px between rank rows. Default 36. */
  rowHeight?: number;
  empty?: ReactNode;
  className?: string;
}

/** `tied`: another item had the same value that period; the name decided which row it got. */
type Cell = { rank: number; value: number; tied: boolean } | null;
type Row = { s: BumpSeries; i: number; cells: Cell[]; color: string };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const FADE = "transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none";
const RANK_W = 30;
const TOP = 12;
const FOOT = 28;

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
    if (![...target.keys()].some((k) => from.has(k)) || !width) return commit(1);
    return playSpring(commit);
  }, [sig, width]); // eslint-disable-line react-hooks/exhaustive-deps
  return drawn;
}

/** A smooth path through the points; NaN breaks it. Each step is an S-curve with flat ends, so lines cross between periods. */
function bumpPath(xs: number[], ys: number[]): string {
  let d = "";
  let prev: [number, number] | null = null;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]!;
    const y = ys[i]!;
    if (!Number.isFinite(y)) {
      prev = null;
      continue;
    }
    if (!prev) d += `M${x.toFixed(1)},${y.toFixed(1)}`;
    else {
      const m = (prev[0] + x) / 2;
      d += `C${m.toFixed(1)},${prev[1].toFixed(1)} ${m.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    prev = [x, y];
  }
  return d;
}

/** Rank over time: a row per place and a line per item through its rank in each period. */
export function BumpChart({ periods, series, label, rankBy = "desc", format: formatProp, highlightKey = null, activeKey, onActiveChange, rowHeight = 36, empty: emptyText = "No data", className }: BumpChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [stage, width] = useWidth<HTMLDivElement>();
  const format = (v: number) => (formatProp ? formatProp(v) : grouped.format(v));
  const n = periods.length;

  // Ranks per period among the items measured then; ties go to the name, so every period is 1…m, and are marked as ties.
  const cellsOf = new Map<string, Cell[]>(series.map((s) => [s.key, Array.from({ length: n }, () => null)]));
  for (let p = 0; p < n; p++) {
    const here = series.filter((s) => Number.isFinite(s.values[p])).sort((a, b) => (rankBy === "desc" ? b.values[p]! - a.values[p]! : a.values[p]! - b.values[p]!) || a.label.localeCompare(b.label));
    here.forEach((s, k) => (cellsOf.get(s.key)![p] = { rank: k + 1, value: s.values[p]!, tied: here[k - 1]?.values[p] === s.values[p] || here[k + 1]?.values[p] === s.values[p] }));
  }
  const rows: Row[] = series
    .map((s, i) => ({ s, i, cells: cellsOf.get(s.key)!, color: highlightKey ? (s.key === highlightKey ? SERIES_COLORS[0]! : `color-mix(in oklab, var(--foreground) 34%, ${CHART_SURFACE})`) : SERIES_COLORS[i % SERIES_COLORS.length]! }))
    .filter((r) => r.cells.some(Boolean));
  const empty = rows.length === 0 || n === 0;
  const places = Math.max(1, ...rows.flatMap((r) => r.cells.map((c) => c?.rank ?? 0)));

  const narrow = width < 440;
  const nameW = narrow ? (width < 340 ? 76 : 92) : 132;
  const x0 = RANK_W + 10;
  const x1 = Math.max(x0 + 20, width - nameW - 14);
  const xOf = (p: number) => (n <= 1 ? (x0 + x1) / 2 : x0 + (p * (x1 - x0)) / (n - 1));
  const yOf = (rank: number) => TOP + (rank - 1) * rowHeight;
  const plotH = TOP + (places - 1) * rowHeight + 12;
  const totalH = plotH + FOOT;
  const xs = periods.map((_, p) => xOf(p));

  const target = new Map<string, number[]>(rows.map((r) => [r.s.key, r.cells.map((c) => (c ? yOf(c.rank) : NaN))]));
  const drawn = useMorph(target, width);
  const ysOf = (r: Row) => {
    const g = drawn.get(r.s.key);
    const t = target.get(r.s.key)!;
    // A gap that opens or closes lands at once; the rest glide.
    return g && g.length === t.length ? g.map((v, j) => (Number.isFinite(v) && Number.isFinite(t[j]!) ? v : t[j]!)) : t;
  };
  const lastOf = (r: Row) => {
    for (let p = n - 1; p >= 0; p--) if (r.cells[p]) return p;
    return 0;
  };

  // Focus is an item and a period: Up and Down change place within the period, Left and Right move along the item.
  const [ownActive, setOwnActive] = useState<string | null>(null);
  const [period, setPeriod] = useState(n - 1);
  const wanted = activeKey !== undefined ? activeKey : ownActive;
  const activeRow = rows.find((r) => r.s.key === wanted) ?? null;
  const active = activeRow ? activeRow.s.key : null;
  const at = activeRow ? (activeRow.cells[clamp(period, 0, n - 1)] ? clamp(period, 0, n - 1) : lastOf(activeRow)) : clamp(period, 0, Math.max(0, n - 1));
  const [keyed, setKeyed] = useState(false);
  const setActive = (key: string | null, p: number, byKey = false) => {
    setKeyed(byKey);
    setPeriod(p);
    if (activeKey === undefined) setOwnActive(key);
    if (key !== active) onActiveChange?.(key);
  };
  const heldKey = useHeld(active);
  const tipRow = activeRow ?? rows.find((r) => r.s.key === heldKey) ?? null;
  const tipAt = tipRow ? (tipRow.cells[clamp(period, 0, n - 1)] ? clamp(period, 0, n - 1) : lastOf(tipRow)) : 0;

  const pick = (clientX: number, clientY: number): [string, number] | null => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || empty) return null;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    // Over the names: the item whose name is nearest.
    if (px > x1 + 6) {
      let best: Row | null = null;
      let dist = Infinity;
      for (const r of rows) {
        const d = Math.abs(yOf(r.cells[lastOf(r)]!.rank) - py);
        if (d < dist) {
          dist = d;
          best = r;
        }
      }
      return best && dist <= rowHeight / 2 ? [best.s.key, lastOf(best)] : null;
    }
    const p = n <= 1 ? 0 : clamp(Math.round(((px - x0) / (x1 - x0)) * (n - 1)), 0, n - 1);
    const rank = Math.round((py - TOP) / rowHeight) + 1;
    const hit = rows.find((r) => r.cells[p]?.rank === rank);
    return hit ? [hit.s.key, p] : null;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" && !e.buttons) return;
    const hit = pick(e.clientX, e.clientY);
    setActive(hit?.[0] ?? null, hit?.[1] ?? period);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (e.key === "Escape") {
      if (active) {
        e.preventDefault();
        setActive(null, period, true);
      }
      return;
    }
    if (!activeRow) {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const first = rows.find((r) => r.cells[n - 1]?.rank === 1) ?? rows[0]!;
      setActive(first.s.key, lastOf(first), true);
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const rank = activeRow.cells[at]!.rank + (e.key === "ArrowDown" ? 1 : -1);
      const next = rows.find((r) => r.cells[at]?.rank === rank);
      if (next) setActive(next.s.key, at, true);
      return;
    }
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n };
    if (!(e.key in step)) return;
    e.preventDefault();
    const dir = Math.sign(step[e.key]!);
    let p = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : at + dir;
    // Skip periods where the item was not ranked.
    while (p >= 0 && p < n && !activeRow.cells[p]) p += e.key === "Home" ? 1 : e.key === "End" ? -1 : dir;
    if (p >= 0 && p < n) setActive(activeRow.s.key, p, true);
  };

  const firstOf = (r: Row) => r.cells.findIndex(Boolean);
  const moveText = (r: Row, p: number) => {
    const f = firstOf(r);
    const a = r.cells[f]!.rank;
    const b = r.cells[p]!.rank;
    return p === f ? "first ranked period" : a === b ? `same as ${periods[f]}` : b < a ? `up ${a - b} since ${periods[f]}` : `down ${b - a} since ${periods[f]}`;
  };
  const tiedWith = (r: Row, p: number) => rows.filter((o) => o !== r && r.cells[p]?.tied && o.cells[p]?.value === r.cells[p]!.value).map((o) => o.s.label).join(", ");
  const announce = activeRow ? `${activeRow.s.label}, ${periods[at]}: rank ${activeRow.cells[at]!.rank}${activeRow.cells[at]!.tied ? ` (tied with ${tiedWith(activeRow, at)})` : ""}, ${format(activeRow.cells[at]!.value)}, ${moveText(activeRow, at)}` : "";
  const tops = rows.map((r) => [r, r.cells.filter((c) => c?.rank === 1).length] as const).sort((a, b) => b[1] - a[1]);
  const summary = empty
    ? `${label}. No data.`
    : `${label}, ${rows.length} items over ${n} ${n === 1 ? "period" : "periods"}. ${tops[0]![0].s.label} ranked first in ${tops[0]![1]} of ${n}. At ${periods[n - 1]}: ${rows.filter((r) => r.cells[n - 1]).sort((a, b) => a.cells[n - 1]!.rank - b.cells[n - 1]!.rank).map((r) => `${r.cells[n - 1]!.rank}. ${r.s.label}`).join(", ")}.`;
  const anchor = activeRow ? { x: xOf(at), y: ysOf(activeRow)[at]! } : null;
  const tipCell = tipRow?.cells[tipAt] ?? null;

  return (
    <figure ref={figure} className={cn("relative m-0 min-w-0", className)} aria-label={label}>
      {empty ? (
        <ChartEmpty label={label}>{emptyText}</ChartEmpty>
      ) : (
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-roledescription="bump chart"
          aria-label={`${label}. Up and down arrows change place, left and right arrows change period.`}
          className={cn("relative min-w-0 touch-pan-y select-none rounded-md", PLOT_FOCUS)}
          style={{ height: totalH }}
          onPointerMove={onPointerMove}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              const hit = pick(e.clientX, e.clientY);
              setActive(hit?.[0] ?? null, hit?.[1] ?? period);
            }
          }}
          onPointerUp={(e) => e.pointerType !== "mouse" && setActive(null, period)}
          onPointerCancel={() => setActive(null, period)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null, period)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null, period)}
          onFocus={(e) => {
            if (!e.currentTarget.matches(":focus-visible") || active) return;
            const first = rows.find((r) => r.cells[n - 1]?.rank === 1) ?? rows[0]!;
            setActive(first.s.key, lastOf(first), true);
          }}
        >
          {width > 0 && (
            <svg width={width} height={totalH} className="block overflow-visible text-foreground" aria-hidden="true" focusable="false">
              {Array.from({ length: places }, (_, k) => (
                <g key={k}>
                  <line x1={x0} x2={x1} y1={yOf(k + 1)} y2={yOf(k + 1)} stroke="currentColor" strokeOpacity={0.08} shapeRendering="crispEdges" />
                  <text x={0} y={yOf(k + 1)} dominantBaseline="middle" className="fill-muted-foreground text-[11px] tabular-nums">
                    #{k + 1}
                  </text>
                </g>
              ))}
              {anchor && <line x1={anchor.x} x2={anchor.x} y1={0} y2={plotH} stroke="currentColor" strokeOpacity={0.14} strokeDasharray="3 3" />}
              {/* The highlighted and the active item draw last, over the others. */}
              {[...rows].sort((a, b) => Number(a.s.key === highlightKey || a.s.key === active) - Number(b.s.key === highlightKey || b.s.key === active)).map((r) => {
                const key = r.s.key;
                const ys = ysOf(r);
                const dim = active !== null && active !== key;
                const strong = key === highlightKey || key === active;
                const d = r.i * 70;
                return (
                  <g key={key} className={FADE} style={{ opacity: dim ? 0.18 : 1 }}>
                    <path
                      d={bumpPath(xs, ys)}
                      fill="none"
                      stroke={r.color}
                      strokeWidth={strong ? 3 : 2}
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray="1 1"
                      strokeDashoffset={seen ? 0 : 1}
                      className="[transition:stroke-dashoffset_800ms_var(--su-ease-inout),stroke-width_120ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                      style={{ transitionDelay: `${d}ms, 0ms` }}
                    />
                    {ys.map((y, p) =>
                      Number.isFinite(y) ? (
                        <circle
                          key={p}
                          cx={xs[p]}
                          cy={y}
                          r={active === key && p === at ? 6 : 4}
                          fill={CHART_SURFACE}
                          stroke={r.color}
                          strokeWidth={2}
                          className="origin-center [transform-box:fill-box] [transition:scale_200ms_var(--su-ease-out),r_120ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                          style={{ scale: seen ? 1 : 0, transitionDelay: `${d + (n <= 1 ? 0 : (p / (n - 1)) * 800)}ms, 0ms` }}
                        />
                      ) : null,
                    )}
                  </g>
                );
              })}
              {periods.map((p, i) => {
                const every = Math.max(1, Math.ceil((Math.max(...periods.map((q) => q.length)) * 6.6 + 12) / Math.max(1, n <= 1 ? 999 : (x1 - x0) / (n - 1))));
                return i % every === 0 || i === n - 1 ? (
                  <text key={i} x={xs[i]} y={totalH - 8} textAnchor="middle" className={cn("text-[11px]", activeRow && i === at ? "fill-foreground" : "fill-muted-foreground")}>
                    {i === n - 1 && i % every !== 0 && n > 1 && (x1 - x0) / (n - 1) < 40 ? "" : p}
                  </text>
                ) : null;
              })}
            </svg>
          )}
          {width > 0 &&
            rows.map((r) => {
              const key = r.s.key;
              const last = lastOf(r);
              const y = ysOf(r)[last]!;
              const on = active === key;
              const dim = active !== null && !on;
              return (
                <span
                  key={key}
                  aria-hidden="true"
                  className={cn("pointer-events-none absolute top-0 -mt-2.5 flex h-5 items-center truncate whitespace-nowrap text-[12.5px] leading-5", on || key === highlightKey ? "font-medium text-foreground" : "text-muted-foreground", FADE)}
                  style={{ left: xOf(last) + 12, maxWidth: Math.max(40, width - xOf(last) - 12), translate: `0 ${y}px`, opacity: !seen ? 0 : dim ? 0.3 : 1, transitionDelay: seen && active === null ? `${r.i * 70 + 700}ms` : "0ms" }}
                >
                  <span className="truncate">{r.s.label}</span>
                </span>
              );
            })}
          <ChartTooltip anchor={anchor} bounds={{ width, height: totalH }} placement="above" gap={14} instant={keyed} className="min-w-40">
            <div className="flex items-baseline justify-between gap-3">
              <span className="line-clamp-2 min-w-0 font-medium">{tipRow?.s.label ?? ""}</span>
              <span className="flex-none font-medium tabular-nums">{tipCell ? `#${tipCell.rank}` : ""}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{periods[tipAt] ?? ""}</span>
              <span className="tabular-nums">{tipCell ? format(tipCell.value) : ""}</span>
            </div>
            {tipRow && tipCell?.tied && <div className="line-clamp-2 text-[11.5px] text-muted-foreground">Tied with {tiedWith(tipRow, tipAt)}</div>}
            <div className="mt-1 text-[11.5px] text-muted-foreground">{tipRow && tipCell ? moveText(tipRow, tipAt) : ""}</div>
          </ChartTooltip>
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <p className="sr-only">{summary}</p>
      {!empty && (
        <ChartDataTable
          caption={`${label}, rank and value per period`}
          head={["Item", ...periods]}
          rows={rows.map((r) => ({ key: r.s.key, cells: [r.s.label, ...r.cells.map((c) => (c ? `#${c.rank}${c.tied ? ", tied" : ""} (${format(c.value)})` : "not ranked"))] }))}
        />
      )}
    </figure>
  );
}

export default BumpChart;

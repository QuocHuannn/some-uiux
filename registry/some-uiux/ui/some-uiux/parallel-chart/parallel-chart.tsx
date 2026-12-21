"use client";
/** @registry name="parallel-chart" type="ui" title="Parallel Coordinates Chart" description="Many measures per item in plain SVG: one vertical axis per measure, each with its own scale (flip it when lower is better), and one line per item crossing every axis at its value. Point at a line to lift it and read all its values; lines draw in on first view and glide on new data. Arrow keys walk items and axes with a live region and a screen-reader table." */
// Axis and polyline layout (one 0-to-max axis per measure, focus line drawn last with ringed points, outer names aligned to the edges) adapted from chartory/charts (MIT, © 2026 BEY AGENCY LTD) registry/chartory/charts/plots/parallel.ts @d164438.

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SERIES_COLORS, niceTicks } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, TipRow, playSpring, useHeld, useSeen, useWidth } from "../chart/chart-parts";

export interface ParallelAxis {
  key: string;
  label: string;
  /** Ends of the axis. Default: round numbers around the data. */
  min?: number;
  max?: number;
  /** Put the lowest value at the top, for measures where less is better (cost, latency). */
  invert?: boolean;
  format?: (value: number) => string;
}

export interface ParallelItem {
  /** Stable identity: an item keeps its line across datasets, so switching glides it. */
  key: string;
  label: string;
  /** Values by axis key; a missing or null value breaks the line at that axis. */
  values: Record<string, number | null | undefined>;
}

export interface ParallelChartProps {
  axes: ParallelAxis[];
  data: ParallelItem[];
  /** What is compared, such as "Laptops on five measures". Names the chart and captions the table. */
  label: string;
  /** The item drawn in the accent, thicker and with points; the rest go neutral. Without it each item has its own colour. */
  highlightKey?: string | null;
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Axis height in px. Default 240. */
  height?: number;
  empty?: ReactNode;
  className?: string;
}

const TOP = 22;
const FOOT = 44;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const FADE = "transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none";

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
        next.set(k, a && a.length === b.length ? b.map((v, j) => (Number.isFinite(a[j]!) && Number.isFinite(v) ? a[j]! + (v - a[j]!) * t : v)) : b);
      }
      drawnRef.current = next;
      setDrawn(next);
    };
    if (![...target.keys()].some((k) => from.has(k)) || !width) return commit(1);
    return playSpring(commit);
  }, [sig, width]); // eslint-disable-line react-hooks/exhaustive-deps
  return drawn;
}

/** Many measures per item: an axis per measure with its own scale and a line per item across them. */
export function ParallelChart({ axes, data, label, highlightKey = null, activeKey, onActiveChange, height = 240, empty: emptyText = "No data", className }: ParallelChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [stage, width] = useWidth<HTMLDivElement>();
  const n = axes.length;
  const val = (d: ParallelItem, a: ParallelAxis) => {
    const v = d.values[a.key];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  };
  const items = data.filter((d) => axes.some((a) => val(d, a) !== null));
  const empty = items.length === 0 || n === 0;
  const fmt = (a: ParallelAxis, v: number) => (a.format ? a.format(v) : grouped.format(v));

  // Each axis gets round ends around its data unless given.
  const scales = axes.map((a) => {
    const vs = items.map((d) => val(d, a)).filter((v): v is number => v !== null);
    const t = niceTicks(vs.length ? Math.min(...vs) : 0, vs.length ? Math.max(...vs) : 1, 4);
    const lo = a.min ?? t[0]!;
    const hi = a.max ?? t[t.length - 1]!;
    return { lo, hi: hi > lo ? hi : lo + 1 };
  });
  const yAt = (j: number, v: number) => {
    const s = scales[j]!;
    const t = clamp((v - s.lo) / (s.hi - s.lo), 0, 1);
    return TOP + (axes[j]!.invert ? t : 1 - t) * height;
  };
  const padX = 8;
  const xOf = (j: number) => (n <= 1 ? width / 2 : padX + (j * (width - padX * 2)) / (n - 1));
  const gap = n <= 1 ? width : (width - padX * 2) / (n - 1);
  const totalH = TOP + height + FOOT;

  const target = new Map<string, number[]>(items.map((d) => [d.key, axes.map((a, j) => {
    const v = val(d, a);
    return v === null ? NaN : yAt(j, v);
  })]));
  const drawn = useMorph(target, width);
  const ysOf = (key: string) => {
    const g = drawn.get(key);
    const t = target.get(key)!;
    return g && g.length === t.length ? g : t;
  };
  const colorOf = (d: ParallelItem, i: number) => (highlightKey ? (d.key === highlightKey ? SERIES_COLORS[0]! : `color-mix(in oklab, var(--foreground) 30%, ${CHART_SURFACE})`) : SERIES_COLORS[i % SERIES_COLORS.length]!);
  const pathOf = (ys: number[]) => {
    let d = "";
    let pen = false;
    ys.forEach((y, j) => {
      if (!Number.isFinite(y)) return void (pen = false);
      d += `${pen ? "L" : "M"}${xOf(j).toFixed(1)},${y.toFixed(1)}`;
      pen = true;
    });
    return d;
  };

  const [ownActive, setOwnActive] = useState<string | null>(null);
  const [axis, setAxis] = useState(0);
  const wanted = activeKey !== undefined ? activeKey : ownActive;
  const activeIndex = items.findIndex((d) => d.key === wanted);
  const activeItem = activeIndex >= 0 ? items[activeIndex]! : null;
  const active = activeItem ? activeItem.key : null;
  const at = clamp(axis, 0, Math.max(0, n - 1));
  const [keyed, setKeyed] = useState(false);
  const setActive = (key: string | null, j: number, byKey = false) => {
    setKeyed(byKey);
    setAxis(j);
    if (activeKey === undefined) setOwnActive(key);
    if (key !== active) onActiveChange?.(key);
  };
  const heldKey = useHeld(active);
  const tip = activeItem ?? items.find((d) => d.key === heldKey) ?? null;

  // The line nearest the pointer, measured between the two axes either side of it.
  const pick = (clientX: number, clientY: number): [string, number] | null => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || empty) return null;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const f = n <= 1 ? 0 : clamp((px - padX) / gap, 0, n - 1);
    const j0 = Math.floor(f);
    const j1 = Math.min(n - 1, j0 + 1);
    const t = f - j0;
    let best: string | null = null;
    let dist = Infinity;
    for (const d of items) {
      const ys = ysOf(d.key);
      const a = ys[j0]!;
      const b = ys[j1]!;
      const y = Number.isFinite(a) && Number.isFinite(b) ? a + (b - a) * t : Number.isFinite(a) && t < 0.5 ? a : Number.isFinite(b) && t >= 0.5 ? b : NaN;
      if (!Number.isFinite(y)) continue;
      if (Math.abs(y - py) < dist) {
        dist = Math.abs(y - py);
        best = d.key;
      }
    }
    return best !== null && dist <= 14 ? [best, Math.round(f)] : null;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" && !e.buttons) return;
    const hit = pick(e.clientX, e.clientY);
    setActive(hit?.[0] ?? null, hit?.[1] ?? at);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (e.key === "Escape") {
      if (active) {
        e.preventDefault();
        setActive(null, at, true);
      }
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const i = activeIndex < 0 ? 0 : clamp(activeIndex + (e.key === "ArrowDown" ? 1 : -1), 0, items.length - 1);
      return setActive(items[i]!.key, at, true);
    }
    const moves: Record<string, number> = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: n - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setActive(activeItem ? activeItem.key : items[0]!.key, clamp(moves[e.key]!, 0, n - 1), true);
  };

  const valueText = (d: ParallelItem, a: ParallelAxis) => {
    const v = val(d, a);
    return v === null ? "no value" : fmt(a, v);
  };
  const announce = activeItem ? `${activeItem.label}, ${axes[at]!.label} ${valueText(activeItem, axes[at]!)}. ${axes.filter((_, j) => j !== at).map((a) => `${a.label} ${valueText(activeItem, a)}`).join(", ")}` : "";
  const summary = empty ? `${label}. No data.` : `${label}, ${items.length} items on ${n} measures: ${axes.map((a) => `${a.label}${a.invert ? " (lower is better, drawn at the top)" : ""}`).join(", ")}.`;
  const anchor = activeItem && Number.isFinite(ysOf(activeItem.key)[at]!) ? { x: xOf(at), y: ysOf(activeItem.key)[at]! } : null;
  // Draw the highlighted and the active line last, over the others.
  const order = items.map((d, i) => ({ d, i })).sort((a, b) => Number(a.d.key === highlightKey || a.d.key === active) - Number(b.d.key === highlightKey || b.d.key === active));

  return (
    <figure ref={figure} className={cn("relative m-0 min-w-0", className)} aria-label={label}>
      {empty ? (
        <ChartEmpty label={label}>{emptyText}</ChartEmpty>
      ) : (
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-roledescription="parallel coordinates chart"
          aria-label={`${label}. Up and down arrows move between items, left and right arrows between measures.`}
          className={cn("relative min-w-0 touch-pan-y select-none rounded-md", PLOT_FOCUS)}
          style={{ height: totalH }}
          onPointerMove={onPointerMove}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              const hit = pick(e.clientX, e.clientY);
              setActive(hit?.[0] ?? null, hit?.[1] ?? at);
            }
          }}
          onPointerUp={(e) => e.pointerType !== "mouse" && setActive(null, at)}
          onPointerCancel={() => setActive(null, at)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null, at)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null, at)}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible") && !active) setActive((items.find((d) => d.key === highlightKey) ?? items[0]!).key, 0, true);
          }}
        >
          {width > 0 && (
            <svg width={width} height={totalH} className="block overflow-visible text-foreground" aria-hidden="true" focusable="false">
              {axes.map((a, j) => (
                <line key={a.key} x1={xOf(j)} x2={xOf(j)} y1={TOP} y2={TOP + height} stroke="currentColor" strokeOpacity={activeItem && j === at ? 0.45 : 0.18} strokeWidth={activeItem && j === at ? 1.5 : 1} />
              ))}
              {order.map(({ d, i }) => {
                const ys = ysOf(d.key);
                const c = colorOf(d, i);
                const on = active === d.key;
                const strong = on || d.key === highlightKey;
                const dim = active !== null && !on;
                return (
                  <g key={d.key} className={FADE} style={{ opacity: dim ? 0.15 : strong || !highlightKey ? 1 : 0.8 }}>
                    <path
                      d={pathOf(ys)}
                      fill="none"
                      stroke={c}
                      strokeWidth={strong ? 2.75 : 1.5}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray="1 1"
                      strokeDashoffset={seen ? 0 : 1}
                      className="[transition:stroke-dashoffset_900ms_var(--su-ease-inout),stroke-width_120ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                      style={{ transitionDelay: `${Math.min(600, i * 50)}ms, 0ms` }}
                    />
                    {strong &&
                      ys.map((y, j) =>
                        Number.isFinite(y) ? (
                          <circle
                            key={j}
                            cx={xOf(j)}
                            cy={y}
                            r={on && j === at ? 5.5 : 4}
                            fill={CHART_SURFACE}
                            stroke={c}
                            strokeWidth={2}
                            className="origin-center [transform-box:fill-box] [transition:scale_200ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                            style={{ scale: seen ? 1 : 0, transitionDelay: `${n <= 1 ? 0 : (j / (n - 1)) * 900}ms` }}
                          />
                        ) : null,
                      )}
                  </g>
                );
              })}
            </svg>
          )}
          {width > 0 &&
            axes.map((a, j) => {
              const edge = n > 1 && j === 0 ? "start" : n > 1 && j === n - 1 ? "end" : "center";
              const place = edge === "start" ? { left: 0 } : edge === "end" ? { right: 0 } : { left: xOf(j), translate: "-50% 0" };
              const w = Math.max(36, edge === "center" ? gap - 6 : gap / 2 + padX - 4);
              const s = scales[j]!;
              const align = edge === "start" ? "text-start" : edge === "end" ? "text-end" : "text-center";
              return (
                <div key={a.key} aria-hidden="true">
                  <span className={cn("pointer-events-none absolute top-0 truncate text-[11px] leading-4 text-muted-foreground tabular-nums", align)} style={{ ...place, maxWidth: w }}>
                    {fmt(a, a.invert ? s.lo : s.hi)}
                  </span>
                  <span className={cn("pointer-events-none absolute truncate text-[11px] leading-4 text-muted-foreground tabular-nums", align)} style={{ ...place, top: TOP + height + 4, maxWidth: w }}>
                    {fmt(a, a.invert ? s.hi : s.lo)}
                  </span>
                  <span
                    className={cn("pointer-events-none absolute truncate text-[12px] leading-4", align, activeItem && j === at ? "font-medium text-foreground" : "text-foreground/80")}
                    style={{ ...place, top: TOP + height + 22, maxWidth: w }}
                  >
                    {a.label}
                    {a.invert ? " ↓" : ""}
                  </span>
                </div>
              );
            })}
          <ChartTooltip anchor={anchor} bounds={{ width, height: totalH }} instant={keyed} className="min-w-44">
            <div className="mb-1 line-clamp-2 font-medium">{tip?.label ?? ""}</div>
            {tip && axes.map((a, j) => <TipRow key={a.key} name={a.label} value={valueText(tip, a)} active={j === at} dim={j !== at} />)}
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
          head={["Item", ...axes.map((a) => a.label)]}
          rows={items.map((d) => ({ key: d.key, cells: [d.label, ...axes.map((a) => valueText(d, a))] }))}
        />
      )}
    </figure>
  );
}

export default ParallelChart;

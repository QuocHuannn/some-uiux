"use client";
/** @registry name="quadrant-chart" type="ui" title="Quadrant Chart" description="A scatter split into four named quadrants in plain SVG: two dividers (at the medians or your thresholds), points coloured by quadrant and sized by a third measure, and labels placed beside their points so they never overlap each other or the quadrant names. Points pop in on first view and glide on new data; arrow keys move left, right, up and down through the points with a live region and a screen-reader table." */
// Quadrant split and label placement (first free spot right, left, below, above) adapted from chartory/charts (MIT, © 2026 BEY AGENCY LTD) registry/chartory/charts/plots/quadrant.ts @d164438.

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SERIES_COLORS, niceTicks } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, TipRow, playSpring, useHeld, useSeen, useWidth } from "../chart/chart-parts";

export interface QuadrantPoint {
  /** Stable identity: a point keeps its dot across datasets, so switching glides it. */
  key: string;
  label: string;
  x: number;
  y: number;
  /** A third measure drawn as the dot's area. */
  size?: number;
}

export interface QuadrantChartProps {
  data: QuadrantPoint[];
  /** What is plotted, such as "Features by usage and satisfaction". Names the chart and captions the table. */
  label: string;
  /** Names of the two axes, shown along them and in the tooltip. */
  xLabel: string;
  yLabel: string;
  /** Size measure name for the tooltip and table, when points have a size. */
  sizeLabel?: string;
  /** Where the vertical and horizontal dividers sit. Default: the medians of the data. */
  xSplit?: number;
  ySplit?: number;
  /** Quadrant names: top left, top right, bottom left, bottom right. */
  quadrants?: [string, string, string, string];
  formatX?: (value: number) => string;
  formatY?: (value: number) => string;
  formatSize?: (value: number) => string;
  /** "auto": name the points that have room, largest first. "all" tries every point; "none" names none. Default "auto". */
  labels?: "auto" | "all" | "none";
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Plot height in px. Default 320. */
  height?: number;
  empty?: ReactNode;
  className?: string;
}

type Box = { x: number; y: number; w: number; h: number };
const QUAD_COLORS = [SERIES_COLORS[0]!, SERIES_COLORS[2]!, SERIES_COLORS[4]!, SERIES_COLORS[3]!];
const AXIS_W = 44;
const TOP = 22;
const FOOT = 40;
const CHAR = 6.4;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const FADE = "transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none";
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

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

/** A scatter split into four named quadrants, points coloured by quadrant and sized by a third measure. */
export function QuadrantChart({ data: input, label, xLabel, yLabel, sizeLabel = "Size", xSplit, ySplit, quadrants, formatX: fx, formatY: fy, formatSize: fs, labels = "auto", activeKey, onActiveChange, height = 320, empty: emptyText = "No data", className }: QuadrantChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [stage, width] = useWidth<HTMLDivElement>();
  const formatX = (v: number) => (fx ? fx(v) : grouped.format(v));
  const formatY = (v: number) => (fy ? fy(v) : grouped.format(v));
  const formatSize = (v: number) => (fs ? fs(v) : grouped.format(v));

  const data = input.filter((d) => Number.isFinite(d.x) && Number.isFinite(d.y));
  const empty = data.length === 0;
  const mx = xSplit ?? (empty ? 0 : median(data.map((d) => d.x)));
  const my = ySplit ?? (empty ? 0 : median(data.map((d) => d.y)));
  // Round ticks over the data and the dividers, padded a little so no dot sits on the frame.
  const padded = (lo: number, hi: number) => {
    const p = (hi - lo || Math.abs(hi) || 1) * 0.06;
    return [lo - p, hi + p] as const;
  };
  const xt = niceTicks(...padded(Math.min(mx, ...data.map((d) => d.x)), Math.max(mx, ...data.map((d) => d.x))), width < 440 ? 3 : 5);
  const yt = niceTicks(...padded(Math.min(my, ...data.map((d) => d.y)), Math.max(my, ...data.map((d) => d.y))), 4);
  const plotL = AXIS_W;
  const plotR = Math.max(plotL + 40, width - 8);
  const plotB = TOP + height;
  const X = (v: number) => plotL + ((v - xt[0]!) / (xt[xt.length - 1]! - xt[0]! || 1)) * (plotR - plotL);
  const Y = (v: number) => plotB - ((v - yt[0]!) / (yt[yt.length - 1]! - yt[0]! || 1)) * height;
  const sizes = data.map((d) => d.size).filter((s): s is number => Number.isFinite(s) && s! > 0);
  const smax = sizes.length ? Math.max(...sizes) : 1;
  const R = (d: QuadrantPoint) => (Number.isFinite(d.size) && d.size! > 0 ? 4 + Math.sqrt(d.size! / smax) * (width < 440 ? 10 : 14) : 5);
  const quadOf = (d: QuadrantPoint) => (d.y >= my ? (d.x >= mx ? 1 : 0) : d.x >= mx ? 3 : 2);
  const names = quadrants ?? null;
  const totalH = plotB + FOOT;

  const target = new Map<string, number[]>(data.map((d) => [d.key, [X(d.x), Y(d.y), R(d)]]));
  const drawn = useMorph(target, width);
  const geo = (key: string) => drawn.get(key) ?? target.get(key)!;

  // Quadrant names sit in the corners; point labels take the first free spot beside their point, biggest points first.
  const nameBoxes: (Box & { text: string; anchor: "start" | "end" })[] = names
    ? names.map((t, q) => {
        const w = Math.min(t.length * CHAR * 0.95 + 4, (plotR - plotL) / 2 - 12);
        const right = q % 2 === 1;
        return { text: t, w, h: 14, x: right ? plotR - 8 - w : plotL + 8, y: q < 2 ? TOP + 6 : plotB - 20, anchor: right ? "end" : "start" };
      })
    : [];
  const placed = new Map<string, { x: number; y: number }>();
  if (labels !== "none" && width > 0) {
    const taken: Box[] = [{ x: plotL, y: 0, w: (yLabel.length + 2) * CHAR, h: 14 }, ...nameBoxes, ...data.map((d) => ({ x: X(d.x) - R(d), y: Y(d.y) - R(d), w: R(d) * 2, h: R(d) * 2 }))];
    for (const d of [...data].sort((a, b) => (b.size ?? 0) - (a.size ?? 0) || a.label.localeCompare(b.label))) {
      const w = Math.min(d.label.length * CHAR + 2, 160);
      const h = 14;
      const px = X(d.x);
      const py = Y(d.y);
      const r = R(d);
      const tries = [
        { x: px + r + 4, y: py - h / 2 },
        { x: px - r - 4 - w, y: py - h / 2 },
        { x: px - w / 2, y: py + r + 2 },
        { x: px - w / 2, y: py - r - 2 - h },
      ];
      // Every try sits clear of its own dot, so the dot's box in `taken` never blocks it.
      const ok = tries.find((b) => b.x >= plotL && b.x + w <= width && b.y >= 0 && b.y + h <= plotB + 2 && !taken.some((t) => overlaps({ ...b, w, h }, t)));
      if (ok) {
        placed.set(d.key, ok);
        taken.push({ ...ok, w, h });
      } else if (labels === "all") placed.set(d.key, tries[0]!);
    }
  }

  const byX = [...data].sort((a, b) => a.x - b.x || a.y - b.y);
  const byY = [...data].sort((a, b) => a.y - b.y || a.x - b.x);
  const [ownActive, setOwnActive] = useState<string | null>(null);
  const wanted = activeKey !== undefined ? activeKey : ownActive;
  const activePoint = data.find((d) => d.key === wanted) ?? null;
  const active = activePoint ? activePoint.key : null;
  const [keyed, setKeyed] = useState(false);
  const setActive = (key: string | null, byKey = false) => {
    setKeyed(byKey);
    if (activeKey === undefined) setOwnActive(key);
    if (key !== active) onActiveChange?.(key);
  };
  const heldKey = useHeld(active);
  const tip = activePoint ?? data.find((d) => d.key === heldKey) ?? null;

  const pick = (clientX: number, clientY: number) => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || empty) return null;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    let best: string | null = null;
    let dist = Infinity;
    for (const d of data) {
      const [cx, cy, r] = geo(d.key) as [number, number, number];
      const dd = Math.hypot(cx - px, cy - py) - r;
      if (dd < dist) {
        dist = dd;
        best = d.key;
      }
    }
    return dist <= 18 ? best : null;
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
    const horizontal = e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Home" || e.key === "End";
    const vertical = e.key === "ArrowUp" || e.key === "ArrowDown";
    if (!horizontal && !vertical) return;
    e.preventDefault();
    const list = vertical ? byY : byX;
    const at = activePoint ? list.indexOf(activePoint) : -1;
    const next = e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : at < 0 ? 0 : at + (e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : -1);
    setActive(list[clamp(next, 0, list.length - 1)]!.key, true);
  };

  const quadName = (d: QuadrantPoint) => names?.[quadOf(d)] ?? ["Top left", "Top right", "Bottom left", "Bottom right"][quadOf(d)]!;
  const describe = (d: QuadrantPoint) => `${d.label}, ${quadName(d)}: ${xLabel} ${formatX(d.x)}, ${yLabel} ${formatY(d.y)}${Number.isFinite(d.size) ? `, ${sizeLabel} ${formatSize(d.size!)}` : ""}`;
  const announce = activePoint ? describe(activePoint) : "";
  const counts = [0, 1, 2, 3].map((q) => data.filter((d) => quadOf(d) === q).length);
  const summary = empty
    ? `${label}. No data.`
    : `${label}, ${data.length} ${data.length === 1 ? "point" : "points"} by ${xLabel} and ${yLabel}, split at ${formatX(mx)} and ${formatY(my)}. ${[0, 1, 2, 3].map((q) => `${names?.[q] ?? ["Top left", "Top right", "Bottom left", "Bottom right"][q]}: ${counts[q]}`).join(", ")}.`;
  const anchor = activePoint ? (() => {
    const [cx, cy, r] = geo(activePoint.key) as [number, number, number];
    return { x: cx, y: cy - r + 2 };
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
          aria-roledescription="quadrant chart"
          aria-label={`${label}. Left and right arrows move along ${xLabel}, up and down along ${yLabel}.`}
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
            if (e.currentTarget.matches(":focus-visible") && !active) setActive(byX[0]!.key, true);
          }}
        >
          {width > 0 && (
            <svg width={width} height={totalH} className="block overflow-visible text-foreground" aria-hidden="true" focusable="false">
              <text x={plotL} y={11} className="fill-muted-foreground text-[11.5px]">
                {yLabel} ↑
              </text>
              {yt.map((t) => (
                <g key={`y${t}`}>
                  <line x1={plotL} x2={plotR} y1={Y(t)} y2={Y(t)} stroke="currentColor" strokeOpacity={0.07} shapeRendering="crispEdges" />
                  <text x={plotL - 6} y={Y(t)} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-[11px] tabular-nums">
                    {formatY(t)}
                  </text>
                </g>
              ))}
              {xt.map((t, i) => (
                <text key={`x${t}`} x={X(t)} y={plotB + 16} textAnchor={i === 0 ? "start" : i === xt.length - 1 ? "end" : "middle"} className="fill-muted-foreground text-[11px] tabular-nums">
                  {formatX(t)}
                </text>
              ))}
              <text x={plotR} y={plotB + 34} textAnchor="end" className="fill-muted-foreground text-[11.5px]">
                {xLabel} →
              </text>
              <line x1={X(mx)} x2={X(mx)} y1={TOP} y2={plotB} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 3" className={FADE} style={{ opacity: seen ? 1 : 0 }} />
              <line x1={plotL} x2={plotR} y1={Y(my)} y2={Y(my)} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 3" className={FADE} style={{ opacity: seen ? 1 : 0 }} />
              {nameBoxes.map((b, q) => (
                <text key={q} x={b.anchor === "end" ? b.x + b.w : b.x} y={b.y + 10} textAnchor={b.anchor} className="fill-muted-foreground text-[10.5px] font-medium uppercase tracking-wide" style={{ fill: `color-mix(in oklab, ${QUAD_COLORS[q]} 70%, var(--muted-foreground))` }}>
                  {b.text.length * CHAR * 0.95 + 4 > b.w ? `${b.text.slice(0, Math.max(1, Math.floor((b.w - 10) / (CHAR * 0.95))))}…` : b.text}
                </text>
              ))}
              {byX.map((d, order) => {
                const [cx, cy, r] = geo(d.key) as [number, number, number];
                const c = QUAD_COLORS[quadOf(d)]!;
                const on = active === d.key;
                const dim = active !== null && !on;
                return (
                  <g key={d.key} className={FADE} style={{ opacity: dim ? 0.3 : 1 }}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={`color-mix(in oklab, ${c} 72%, ${CHART_SURFACE})`}
                      stroke={on ? "var(--foreground)" : CHART_SURFACE}
                      strokeWidth={on ? 2 : 1.5}
                      className="origin-center [transform-box:fill-box] [transition:scale_260ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                      style={{ scale: seen ? 1 : 0, transitionDelay: `${150 + Math.min(700, order * 40)}ms` }}
                    />
                  </g>
                );
              })}
            </svg>
          )}
          {width > 0 &&
            data.map((d) => {
              const spot = placed.get(d.key);
              if (!spot) return null;
              const t = target.get(d.key)!;
              const g = geo(d.key);
              const on = active === d.key;
              const dim = active !== null && !on;
              return (
                <span
                  key={d.key}
                  aria-hidden="true"
                  className={cn("pointer-events-none absolute left-0 top-0 h-3.5 max-w-40 truncate whitespace-nowrap text-[11.5px] leading-3.5", on ? "font-medium text-foreground" : "text-foreground/80", FADE)}
                  style={{ translate: `${spot.x + g[0]! - t[0]!}px ${spot.y + g[1]! - t[1]!}px`, opacity: !seen ? 0 : dim ? 0.3 : 1, transitionDelay: seen && active === null ? "600ms" : "0ms" }}
                >
                  {d.label}
                </span>
              );
            })}
          <ChartTooltip anchor={anchor} bounds={{ width, height: totalH }} placement="above" gap={12} instant={keyed} className="min-w-44">
            <div className="line-clamp-2 font-medium">{tip?.label ?? ""}</div>
            <div className="mb-1 text-[11.5px] text-muted-foreground">{tip ? quadName(tip) : ""}</div>
            {tip && (
              <>
                <TipRow color={QUAD_COLORS[quadOf(tip)]} name={xLabel} value={formatX(tip.x)} />
                <TipRow color={QUAD_COLORS[quadOf(tip)]} name={yLabel} value={formatY(tip.y)} />
                {Number.isFinite(tip.size) && <TipRow color={QUAD_COLORS[quadOf(tip)]} name={sizeLabel} value={formatSize(tip.size!)} />}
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
          head={["Point", "Quadrant", xLabel, yLabel, ...(sizes.length ? [sizeLabel] : [])]}
          rows={byX.map((d) => ({ key: d.key, cells: [d.label, quadName(d), formatX(d.x), formatY(d.y), ...(sizes.length ? [Number.isFinite(d.size) ? formatSize(d.size!) : "none"] : [])] }))}
        />
      )}
    </figure>
  );
}

export default QuadrantChart;

"use client";
/** @registry name="slope-chart" type="ui" title="Slope Chart" description="Before and after on two axes in plain SVG: each item is a line from its first value to its second, lines draw in on first view, labels spread so they never overlap, rank moves sit beside each end value, and switching datasets slides every line to its new slope. Arrow keys walk the items in end order with a live region and a screen-reader table." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/slope-chart/slope-chart.tsx via https://uiarc.dev/r/slope-chart.json (fetched 2026-12-15).

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SwapText } from "@/lib/some-uiux/motion";
import { SERIES_COLORS } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, playSpring, useHeld, useSeen, useWidth } from "../chart/chart-parts";

export interface SlopeItem {
  /** Stable identity. An item keeps its line across datasets, so switching morphs it. */
  key: string;
  /** Name beside the first value, in the tooltip and the table. */
  label: string;
  /** Value in the first period. */
  start: number;
  /** Value in the second period. */
  end: number;
}

export interface SlopeChartProps {
  data: SlopeItem[];
  /** What is measured, such as "Conversion by channel". Names the chart for assistive tech and captions the table. */
  label: string;
  /** Heading of the first column, such as "Q1". */
  startLabel: string;
  /** Heading of the second column, such as "Q2". */
  endLabel: string;
  format?: (value: number) => string;
  /** The change in the tooltip. Default: the difference in `format`'s terms with a sign. */
  formatChange?: (change: number, item: SlopeItem) => string;
  /** Plot height in px. Default: 44px per item, at least 200. */
  height?: number;
  /** The item drawn in the accent: the one the story is about. */
  highlightKey?: string | null;
  /** Controlled item in focus; the others fade while one is in focus. */
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Rank movement beside each end value. Default true. */
  ranks?: boolean;
  /** Shown when there are no items. */
  empty?: ReactNode;
  className?: string;
}

type Geo = { y0: number; y1: number; l0: number; l1: number };
type Row = Geo & { item: SlopeItem; rank0: number; rank1: number; order: number };

const LABEL_GAP = 20;
const PAD = 14;
const HEAD = 28;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const FADE = "transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none";

/** Moves labels apart just enough to stop overlaps: touching labels form a group centred on where its members want to be. */
function spread(wanted: number[], gap: number, lo: number, hi: number): number[] {
  const order = wanted.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  let groups = order.map((e) => ({ members: [e], top: e.y }));
  for (let changed = true; changed; ) {
    changed = false;
    const next: typeof groups = [];
    for (const g of groups) {
      const prev = next[next.length - 1];
      if (prev && prev.top + prev.members.length * gap > g.top) {
        const members = [...prev.members, ...g.members];
        next[next.length - 1] = { members, top: members.reduce((s, m, k) => s + m.y - k * gap, 0) / members.length };
        changed = true;
      } else next.push(g);
    }
    groups = next.map((g) => ({ ...g, top: clamp(g.top, lo, Math.max(lo, hi - (g.members.length - 1) * gap)) }));
  }
  const out = new Array<number>(wanted.length);
  groups.forEach((g) => g.members.forEach((m, k) => (out[m.index] = g.top + k * gap)));
  return out;
}

/** Rank change: an arrow up or down and the number of places, "=" when level. The text settles in when it changes. */
function Rank({ move }: { move: number }) {
  const text = move === 0 ? "=" : String(Math.abs(move));
  return (
    <span aria-hidden="true" className={cn("inline-flex min-w-7 items-center gap-0.5 text-[11.5px] tabular-nums", move > 0 ? "text-foreground/70" : "text-muted-foreground")}>
      {move !== 0 && (
        <svg width="8" height="8" viewBox="0 0 8 8" className="flex-none">
          <path d={move > 0 ? "M4 7V1M1.5 3.5 4 1l2.5 2.5" : "M4 1v6M1.5 4.5 4 7l2.5-2.5"} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <SwapText value={text}>{text}</SwapText>
    </span>
  );
}

/** Before and after on two axes: lines draw in, rank moves sit beside each value, and new data slides every line to its new slope. */
export function SlopeChart({ data, label, startLabel, endLabel, format: formatProp, formatChange, height, highlightKey = null, activeKey, onActiveChange, ranks = true, empty: emptyText = "No data", className }: SlopeChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [stage, width] = useWidth<HTMLDivElement>();
  const empty = data.length === 0;
  const plotH = height ?? Math.max(200, data.length * 44);
  const narrow = width < 440;
  const leftRoom = narrow ? (width < 300 ? 112 : 132) : 168;
  const rightRoom = ranks ? (narrow ? 76 : 96) : narrow ? 52 : 64;
  const x0 = leftRoom;
  const x1 = Math.max(x0 + 40, width - rightRoom);

  // One value axis for both columns, padded so dots never touch the edges.
  const values = data.flatMap((d) => [d.start, d.end]).filter(Number.isFinite);
  let lo = values.length ? Math.min(...values) : 0;
  let hi = values.length ? Math.max(...values) : 1;
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const yOf = (v: number) => PAD + (1 - (v - lo) / (hi - lo)) * (plotH - PAD * 2);
  const rankOf = (field: "start" | "end") => {
    const sorted = [...data].sort((a, b) => b[field] - a[field]);
    return (it: SlopeItem) => sorted.indexOf(it) + 1;
  };
  const r0 = rankOf("start");
  const r1 = rankOf("end");
  const l0 = spread(data.map((d) => yOf(d.start)), LABEL_GAP, 8, plotH - 8);
  const l1 = spread(data.map((d) => yOf(d.end)), LABEL_GAP, 8, plotH - 8);
  const target: Row[] = data.map((d, i) => ({ item: d, y0: yOf(d.start), y1: yOf(d.end), l0: l0[i]!, l1: l1[i]!, rank0: r0(d), rank1: r1(d), order: 0 }));
  const byEnd = [...target].sort((a, b) => a.rank1 - b.rank1 || a.item.label.localeCompare(b.item.label));
  byEnd.forEach((r, k) => (r.order = k));

  // Drawn geometry glides from what is on screen to the targets on a spring (a dataset switch mid-glide turns from where it is).
  const sig = JSON.stringify([target.map((r) => [r.item.key, r.y0, r.y1, r.l0, r.l1])]);
  const drawnRef = useRef(new Map<string, Geo>());
  const [drawn, setDrawn] = useState<Map<string, Geo>>(new Map());
  useEffect(() => {
    const from = new Map(drawnRef.current);
    const to = new Map(target.map((r) => [r.item.key, { y0: r.y0, y1: r.y1, l0: r.l0, l1: r.l1 }]));
    const moving = [...to.keys()].filter((k) => from.has(k));
    const commit = (t: number) => {
      const next = new Map<string, Geo>();
      for (const [k, b] of to) {
        const a = from.get(k);
        next.set(k, a ? { y0: a.y0 + (b.y0 - a.y0) * t, y1: a.y1 + (b.y1 - a.y1) * t, l0: a.l0 + (b.l0 - a.l0) * t, l1: a.l1 + (b.l1 - a.l1) * t } : b);
      }
      drawnRef.current = next;
      setDrawn(next);
    };
    if (!moving.length || !width) return commit(1);
    return playSpring(commit);
  }, [sig, width]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows: Row[] = target.map((r) => ({ ...r, ...(drawn.get(r.item.key) ?? {}) }));

  const [ownActive, setOwnActive] = useState<string | null>(null);
  const wanted = activeKey !== undefined ? activeKey : ownActive;
  const active = wanted && data.some((d) => d.key === wanted) ? wanted : null;
  const [keyed, setKeyed] = useState(false);
  const setActive = (key: string | null, byKey = false) => {
    setKeyed(byKey);
    if (activeKey === undefined) setOwnActive(key);
    if (key !== active) onActiveChange?.(key);
  };
  const activeRow = rows.find((r) => r.item.key === active) ?? null;
  // The tooltip keeps the last item while it fades out, so it never collapses to an empty box mid-fade.
  const heldKey = useHeld(active);
  const tipRow = activeRow ?? rows.find((r) => r.item.key === heldKey) ?? null;

  // The line nearest the pointer, measured at the pointer's position along the plot (or the label it is over).
  const nearest = (clientX: number, clientY: number) => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || empty) return null;
    const px = clientX - rect.left;
    const x = clamp(px, x0, x1);
    const y = clientY - rect.top - HEAD;
    const t = (x - x0) / Math.max(1, x1 - x0);
    let best: Row | null = null;
    let dist = Infinity;
    for (const r of rows) {
      const inLine = Math.abs(r.y0 + (r.y1 - r.y0) * t - y);
      const onLabel = px < x0 ? Math.abs(r.l0 - y) : px > x1 ? Math.abs(r.l1 - y) : Infinity;
      const d = Math.min(inLine, onLabel);
      if (d < dist) {
        dist = d;
        best = r;
      }
    }
    return dist <= 22 ? (best?.item.key ?? null) : null;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || e.buttons) setActive(nearest(e.clientX, e.clientY));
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
    const at = activeRow ? activeRow.order : -1;
    const moves: Record<string, number> = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at < 0 ? 0 : at - 1, ArrowLeft: at < 0 ? 0 : at - 1, Home: 0, End: byEnd.length - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setActive(byEnd[clamp(moves[e.key]!, 0, byEnd.length - 1)]!.item.key, true);
  };

  const format = (v: number) => (formatProp ? formatProp(v) : grouped.format(v));
  const change = (it: SlopeItem) => (formatChange ? formatChange(it.end - it.start, it) : `${it.end >= it.start ? "+" : "\u2212"}${format(Math.abs(it.end - it.start))}`);
  const rankText = (r: Row) => (r.rank0 === r.rank1 ? "same rank" : r.rank1 < r.rank0 ? `up ${r.rank0 - r.rank1} to rank ${r.rank1}` : `down ${r.rank1 - r.rank0} to rank ${r.rank1}`);
  const announce = activeRow ? `${activeRow.item.label}, ${startLabel} ${format(activeRow.item.start)}, ${endLabel} ${format(activeRow.item.end)}, ${change(activeRow.item)}, ${rankText(activeRow)}` : "";
  const summary = empty ? `${label}. No data.` : `${label}, ${startLabel} to ${endLabel}. ${byEnd.map((r) => `${r.item.label} ${format(r.item.start)} to ${format(r.item.end)}`).join(", ")}.`;
  const anchor = activeRow ? { x: (x0 + x1) / 2, y: HEAD + (activeRow.y0 + activeRow.y1) / 2 } : null;
  const ink = (key: string) => (highlightKey === key ? SERIES_COLORS[0]! : active === key ? "var(--foreground)" : `color-mix(in oklab, var(--foreground) 36%, ${CHART_SURFACE})`);
  const text = narrow ? "text-[11.5px] gap-1.5" : "text-[13px] gap-2";

  return (
    <figure ref={figure} className={cn("relative m-0 min-w-0", className)} aria-label={label}>
      {empty ? (
        <ChartEmpty label={label}>{emptyText}</ChartEmpty>
      ) : (
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-roledescription="slope chart"
          aria-label={`${label}. Up and down arrows move between items in ${endLabel} order.`}
          className={cn("relative min-w-0 touch-pan-y select-none rounded-md", PLOT_FOCUS)}
          style={{ height: plotH + HEAD }}
          onPointerMove={onPointerMove}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setActive(nearest(e.clientX, e.clientY));
            }
          }}
          onPointerUp={(e) => e.pointerType !== "mouse" && setActive(null)}
          onPointerCancel={() => setActive(null)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible") && !active) setActive(byEnd[0]!.item.key, true);
          }}
        >
          {width > 0 && (
            <>
              <div className="relative h-7 text-[13px] leading-5 text-muted-foreground" aria-hidden="true">
                <span className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: x0 }}>
                  {startLabel}
                </span>
                <span className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: x1 }}>
                  {endLabel}
                </span>
              </div>
              <div className="relative" style={{ height: plotH }}>
                <svg width={width} height={plotH} className="block overflow-visible text-foreground" aria-hidden="true" focusable="false">
                  <line x1={x0} x2={x0} y1={0} y2={plotH} stroke="currentColor" strokeOpacity={0.12} shapeRendering="crispEdges" />
                  <line x1={x1} x2={x1} y1={0} y2={plotH} stroke="currentColor" strokeOpacity={0.12} shapeRendering="crispEdges" />
                  {rows.map((r, i) => {
                    const key = r.item.key;
                    const dim = active !== null && active !== key;
                    const c = ink(key);
                    const delay = i * 50;
                    return (
                      <g key={key} data-item={key} className={FADE} style={{ opacity: dim ? 0.14 : 1 }}>
                        <path d={`M${x0 - 6},${r.l0}L${x0 - 1},${r.y0}`} fill="none" stroke="currentColor" strokeOpacity={0.3} />
                        <path d={`M${x1 + 6},${r.l1}L${x1 + 1},${r.y1}`} fill="none" stroke="currentColor" strokeOpacity={0.3} />
                        <line
                          x1={x0}
                          x2={x1}
                          y1={r.y0}
                          y2={r.y1}
                          pathLength={1}
                          strokeDasharray="1 1"
                          strokeDashoffset={seen ? 0 : 1}
                          stroke={c}
                          strokeWidth={2}
                          strokeLinecap="round"
                          className="[transition:stroke-dashoffset_700ms_var(--su-ease-inout),stroke_120ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                          style={{ transitionDelay: `${100 + delay}ms, 0ms` }}
                        />
                        {[
                          { cx: x0, cy: r.y0, d: delay },
                          { cx: x1, cy: r.y1, d: 700 + delay },
                        ].map((dot, k) => (
                          <circle
                            key={k}
                            cx={dot.cx}
                            cy={dot.cy}
                            r={4}
                            fill={c}
                            stroke={CHART_SURFACE}
                            strokeWidth={2}
                            className="origin-center [transform-box:fill-box] [transition:scale_200ms_var(--su-ease-out),fill_120ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                            style={{ scale: seen ? 1 : 0, transitionDelay: `${dot.d}ms, 0ms` }}
                          />
                        ))}
                      </g>
                    );
                  })}
                </svg>
                {rows.map((r, i) => {
                  const key = r.item.key;
                  const on = active === key;
                  const accent = highlightKey === key;
                  const dim = active !== null && !on;
                  const delay = i * 50;
                  return (
                    <div key={key} aria-hidden="true" className={FADE} style={{ opacity: dim ? 0.3 : 1 }}>
                      <span
                        className={cn("pointer-events-none absolute top-0 -mt-2.5 flex h-5 items-center justify-end whitespace-nowrap leading-5", text, FADE)}
                        style={{ right: width - x0 + 10, maxWidth: x0 - 10, translate: `0 ${r.l0}px`, opacity: seen ? 1 : 0, transitionDelay: `${delay}ms` }}
                      >
                        <span className={cn("min-w-0 truncate", on || accent ? "text-foreground" : "text-muted-foreground")}>{r.item.label}</span>
                        <span className={cn("flex-none text-foreground tabular-nums", accent && "font-medium")}>{format(r.item.start)}</span>
                      </span>
                      <span
                        className={cn("pointer-events-none absolute top-0 -mt-2.5 flex h-5 items-center whitespace-nowrap leading-5", text, FADE)}
                        style={{ left: x1 + 10, translate: `0 ${r.l1}px`, opacity: seen ? 1 : 0, transitionDelay: `${700 + delay}ms` }}
                      >
                        <span className={cn("text-foreground tabular-nums", accent && "font-medium")}>{format(r.item.end)}</span>
                        {ranks && <Rank move={r.rank0 - r.rank1} />}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
          <ChartTooltip anchor={anchor} bounds={{ width, height: plotH + HEAD }} placement="above" gap={16} instant={keyed} className="min-w-40">
            <div className="mb-1 font-medium">{tipRow?.item.label ?? ""}</div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{startLabel}</span>
              <span className="font-medium tabular-nums">{tipRow ? format(tipRow.item.start) : ""}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{endLabel}</span>
              <span className="font-medium tabular-nums">{tipRow ? format(tipRow.item.end) : ""}</span>
            </div>
            <div className="mt-1 text-[11.5px] text-muted-foreground">{tipRow ? `${change(tipRow.item)}, ${rankText(tipRow)}` : ""}</div>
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
          head={["Item", startLabel, endLabel, "Change", "Rank"]}
          rows={byEnd.map((r) => ({ key: r.item.key, cells: [r.item.label, format(r.item.start), format(r.item.end), change(r.item), `${r.rank0} to ${r.rank1}`] }))}
        />
      )}
    </figure>
  );
}

export default SlopeChart;

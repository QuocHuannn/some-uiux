"use client";
/** @registry name="marimekko-chart" type="ui" title="Marimekko Chart" description="Two-way shares in plain SVG: each column is as wide as its share of the total and split into cells as tall as each category's share inside it, with percentages in the cells that fit them and column names that shorten or hide when narrow. Legend toggles re-split the columns; cells glide on new data. Arrow keys walk columns and categories with a live region and a screen-reader table." */
// Column and cell layout (widths by share, 2px gaps, labels only where they fit) adapted from chartory/charts (MIT, © 2026 BEY AGENCY LTD) registry/chartory/charts/plots/marimekko.ts @d164438.

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SERIES_COLORS } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, LegendToggle, PLOT_FOCUS, TipRow, playSpring, useHeld, useSeen, useWidth } from "../chart/chart-parts";

export interface MarimekkoCategory {
  key: string;
  label: string;
  /** Cell colour. Default: the chart colours in order. */
  color?: string;
}

export interface MarimekkoColumn {
  /** Stable identity: a column keeps its cells across datasets, so switching glides them. */
  key: string;
  label: string;
  /** One value per category, in `categories` order. Negative and missing values count as 0. */
  values: (number | null)[];
}

export interface MarimekkoChartProps {
  categories: MarimekkoCategory[];
  data: MarimekkoColumn[];
  /** What is split, such as "Sales by region and channel". Names the chart and captions the table. */
  label: string;
  format?: (value: number) => string;
  /** Legend buttons that hide and show categories. Default true. */
  legend?: boolean;
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Plot height in px. Default 280. */
  height?: number;
  empty?: ReactNode;
  className?: string;
}

const GAP = 2;
const FOOT = 26;
const CHAR = 6.6;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const pct = (v: number) => `${Math.round(v * 100)}%`;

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

/** Two-way shares: columns as wide as their share of the total, cells as tall as each category's share inside. */
export function MarimekkoChart({ categories, data, label, format: formatProp, legend = true, activeKey, onActiveChange, height = 280, empty: emptyText = "No data", className }: MarimekkoChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [stage, width] = useWidth<HTMLDivElement>();
  const format = (v: number) => (formatProp ? formatProp(v) : grouped.format(v));
  const colorOf = (j: number) => categories[j]?.color ?? SERIES_COLORS[j % SERIES_COLORS.length]!;

  const [hidden, setHidden] = useState<string[]>([]);
  const on = categories.map((c) => !hidden.includes(c.key));
  const valueOf = (col: MarimekkoColumn, j: number) => (on[j] ? Math.max(0, Number.isFinite(col.values[j]) ? col.values[j]! : 0) : 0);
  const cols = data.map((col) => {
    const vals = categories.map((_, j) => valueOf(col, j));
    return { col, vals, total: vals.reduce((s, v) => s + v, 0) };
  });
  const shown = cols.filter((c) => c.total > 0);
  const grand = shown.reduce((s, c) => s + c.total, 0);
  const empty = grand === 0 || categories.length === 0;
  const allEmpty = data.every((col) => categories.every((_, j) => !(Number(col.values[j]) > 0)));

  // Geometry: [x, y, w, h] per cell, keyed column:category. Hidden or zero cells keep a zero-height slot so they collapse in place.
  const target = new Map<string, number[]>();
  const colBox = new Map<string, { x: number; w: number }>();
  if (width > 0 && !empty) {
    const avail = width - GAP * (shown.length - 1);
    let x = 0;
    shown.forEach((c, i) => {
      const w = i === shown.length - 1 ? width - x : Math.max(1, (c.total / grand) * avail);
      colBox.set(c.col.key, { x, w });
      const live = c.vals.filter((v) => v > 0).length;
      const room = height - GAP * Math.max(0, live - 1);
      let y = 0;
      c.vals.forEach((v, j) => {
        const h = v > 0 ? (v / c.total) * room : 0;
        target.set(`${c.col.key}:${j}`, [x, y, w, h]);
        if (v > 0) y += h + GAP;
      });
      x += w + GAP;
    });
  }
  const drawn = useMorph(target, width);
  const geo = (k: string) => {
    const g = drawn.get(k);
    const t = target.get(k)!;
    return g && g.length === t.length ? g : t;
  };

  const [ownActive, setOwnActive] = useState<string | null>(null);
  const [cat, setCat] = useState(0);
  const wanted = activeKey !== undefined ? activeKey : ownActive;
  const colIndex = shown.findIndex((c) => c.col.key === wanted);
  const activeCol = colIndex >= 0 ? shown[colIndex]! : null;
  const active = activeCol ? activeCol.col.key : null;
  const liveCats = (c: (typeof shown)[number]) => c.vals.map((v, j) => (v > 0 ? j : -1)).filter((j) => j >= 0);
  const at = activeCol ? (activeCol.vals[cat]! > 0 ? cat : (liveCats(activeCol)[0] ?? 0)) : cat;
  const [keyed, setKeyed] = useState(false);
  const setActive = (key: string | null, j: number, byKey = false) => {
    setKeyed(byKey);
    setCat(j);
    if (activeKey === undefined) setOwnActive(key);
    if (key !== active) onActiveChange?.(key);
  };
  const heldKey = useHeld(active);
  const tipCol = activeCol ?? shown.find((c) => c.col.key === heldKey) ?? null;
  const tipCat = tipCol ? (tipCol.vals[cat]! > 0 ? cat : (liveCats(tipCol)[0] ?? 0)) : 0;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (e.key === "Escape") {
      if (active) {
        e.preventDefault();
        setActive(null, at, true);
      }
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    if (!activeCol) return setActive(shown[0]!.col.key, liveCats(shown[0]!)[0] ?? 0, true);
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const list = liveCats(activeCol);
      const k = clamp(list.indexOf(at) + (e.key === "ArrowDown" ? 1 : -1), 0, list.length - 1);
      return setActive(activeCol.col.key, list[k]!, true);
    }
    const next = e.key === "Home" ? 0 : e.key === "End" ? shown.length - 1 : clamp(colIndex + (e.key === "ArrowRight" ? 1 : -1), 0, shown.length - 1);
    const c = shown[next]!;
    setActive(c.col.key, c.vals[at]! > 0 ? at : (liveCats(c)[0] ?? 0), true);
  };

  const onCats = categories.filter((_, j) => on[j]);
  const announce = activeCol ? `${activeCol.col.label}, ${pct(activeCol.total / grand)} of the total. ${categories[at]?.label}: ${format(activeCol.vals[at]!)}, ${pct(activeCol.vals[at]! / activeCol.total)} of ${activeCol.col.label}` : "";
  const summary = empty
    ? `${label}. No data.`
    : `${label}. ${shown.map((c) => `${c.col.label} ${pct(c.total / grand)} of the total, ${c.vals.map((v, j) => (v > 0 ? `${categories[j]!.label} ${pct(v / c.total)}` : null)).filter(Boolean).join(", ")}`).join(". ")}.`;
  const anchor = activeCol && target.has(`${activeCol.col.key}:${at}`) ? (() => {
    const [x, y, w, h] = geo(`${activeCol.col.key}:${at}`) as [number, number, number, number];
    return { x: x + w / 2, y: y + h / 2 };
  })() : null;

  return (
    <figure ref={figure} className={cn("relative m-0 min-w-0", className)} aria-label={label}>
      {legend && categories.length > 0 && !allEmpty && (
        <div className="mb-3 flex flex-wrap gap-x-1 gap-y-0.5 text-[12.5px]" role="group" aria-label="Categories">
          {categories.map((c, j) => (
            <LegendToggle
              key={c.key}
              color={colorOf(j)}
              label={c.label}
              on={on[j]!}
              active={activeCol !== null && at === j}
              disabled={on[j] && onCats.length === 1}
              onToggle={() => setHidden((h) => (h.includes(c.key) ? h.filter((k) => k !== c.key) : [...h, c.key]))}
            />
          ))}
        </div>
      )}
      {empty ? (
        <ChartEmpty label={label}>{emptyText}</ChartEmpty>
      ) : (
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-roledescription="marimekko chart"
          aria-label={`${label}. Left and right arrows move between columns, up and down arrows between categories.`}
          className={cn("relative min-w-0 touch-pan-y select-none rounded-md", PLOT_FOCUS)}
          style={{ height: height + FOOT }}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null, at)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null, at)}
          onPointerMove={(e) => {
            // A touch stays captured by the cell it started on, so a slide is read from the point under the finger.
            if (e.pointerType === "mouse" || !e.buttons) return;
            const el = document.elementFromPoint(e.clientX, e.clientY);
            const col = el?.getAttribute("data-col");
            if (col) setActive(col, Number(el!.getAttribute("data-cat")));
          }}
          onPointerUp={(e) => e.pointerType !== "mouse" && setActive(null, at)}
          onPointerCancel={() => setActive(null, at)}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible") && !active) setActive(shown[0]!.col.key, liveCats(shown[0]!)[0] ?? 0, true);
          }}
        >
          {width > 0 && (
            <svg width={width} height={height + FOOT} className="block overflow-visible text-foreground" aria-hidden="true" focusable="false">
              {shown.map((c, i) =>
                categories.map((_, j) => {
                  const k = `${c.col.key}:${j}`;
                  if (!target.has(k)) return null;
                  const [x, y, w, h] = geo(k) as [number, number, number, number];
                  if (h <= 0.25) return null;
                  const lit = active === c.col.key && at === j;
                  const dim = active !== null && active !== c.col.key;
                  const share = c.vals[j]! / c.total;
                  return (
                    <g
                      key={k}
                      className="transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none"
                      style={{ opacity: !seen ? 0 : dim ? 0.4 : 1, transitionDelay: seen && active === null ? `${i * 80 + j * 40}ms` : "0ms" }}
                      onPointerMove={(e) => e.pointerType === "mouse" && setActive(c.col.key, j)}
                      onPointerDown={(e) => e.pointerType !== "mouse" && setActive(c.col.key, j)}
                    >
                      <rect data-col={c.col.key} data-cat={j} x={x} y={y} width={Math.max(0, w)} height={Math.max(0, h)} rx={3} fill={`color-mix(in oklab, ${colorOf(j)} ${lit ? 70 : 44}%, ${CHART_SURFACE})`} stroke={lit ? colorOf(j) : "none"} strokeWidth={1.5} />
                      {w >= 40 && h >= 22 && (
                        <text x={x + 8} y={y + 15} className="pointer-events-none fill-foreground text-[11.5px] font-medium tabular-nums">
                          {pct(share)}
                        </text>
                      )}
                    </g>
                  );
                }),
              )}
              {shown.map((c, i) => {
                const box = colBox.get(c.col.key);
                if (!box) return null;
                const last = i === shown.length - 1 && shown.length > 1;
                const full = `${c.col.label} ${pct(c.total / grand)}`;
                const text = full.length * CHAR <= box.w - 4 ? full : c.col.label.length * CHAR <= box.w - 4 ? c.col.label : null;
                if (!text) return null;
                return (
                  <text key={c.col.key} x={last ? box.x + box.w : box.x} y={height + 18} textAnchor={last ? "end" : "start"} className={cn("text-[11.5px]", active === c.col.key ? "fill-foreground" : "fill-muted-foreground")}>
                    {text}
                  </text>
                );
              })}
            </svg>
          )}
          <ChartTooltip anchor={anchor} bounds={{ width, height: height + FOOT }} instant={keyed} className="min-w-44">
            <div className="flex items-baseline justify-between gap-3">
              <span className="line-clamp-2 min-w-0 font-medium">{tipCol?.col.label ?? ""}</span>
              <span className="flex-none text-[11.5px] text-muted-foreground tabular-nums">{tipCol ? `${pct(tipCol.total / grand)} of total` : ""}</span>
            </div>
            {tipCol && (
              <div className="mt-1">
                {tipCol.vals.map((v, j) =>
                  v > 0 ? <TipRow key={j} color={colorOf(j)} name={categories[j]!.label} value={`${format(v)} · ${pct(v / tipCol.total)}`} active={j === tipCat} dim={j !== tipCat} /> : null,
                )}
              </div>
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
          head={["Column", "Share of total", ...categories.filter((_, j) => on[j]).map((c) => c.label)]}
          rows={shown.map((c) => ({ key: c.col.key, cells: [c.col.label, pct(c.total / grand), ...c.vals.flatMap((v, j) => (on[j] ? [`${format(v)} (${pct(v / c.total)})`] : []))] }))}
        />
      )}
    </figure>
  );
}

export default MarimekkoChart;

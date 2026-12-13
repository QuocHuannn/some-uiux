"use client";
/** @registry name="punch-card" type="ui" title="Punch Card" description="A day by hour matrix of dots sized by area and shaded by value, with row and column labels, a size legend, one tab stop and arrow keys between cells, a tooltip on hover and focus, and two-hour columns on a narrow card." */
/* Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) kit/charts/punch-card.tsx @89c1565. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn, localRect } from "@/lib/some-uiux/utils";
import { bucketColumns, moveCell, summaryText, type Aggregate, type HeatCell, type HeatValue } from "@/components/ui/some-uiux/heatmap/heatmap-utils";

export interface PunchCardProps {
  /** One label per row, top to bottom: "Mon", "Tue"... */
  rows: string[];
  /** One label per column, left to right: "00", "01"... */
  columns: string[];
  /** values[row][column]. null or a missing value is no data: no dot at all, never a zero. */
  values: HeatValue[][];
  /** Names the grid for assistive tech: "Runs started by weekday and hour". */
  label: string;
  /** The value that gets the largest dot. Default: the highest value. Pin it to compare two cards. */
  max?: number;
  /** A value as text in the tooltip, the legend and for screen readers. Default: grouped integers. */
  format?: (n: number) => string;
  /** The thing counted, after the value in the tooltip: "runs". */
  unit?: string;
  /** Any CSS colour for the dots. Default: the first chart colour. */
  color?: string;
  /** Show only every nth column label (every name is still read out). Default 1. */
  columnLabelEvery?: number;
  /** Merge every `bucket` neighbouring columns when the card is narrower than `below` px (default 480). false keeps every column. Default: pairs. */
  narrow?: { bucket: number; below?: number; columnLabelEvery?: number; aggregate?: Aggregate } | false;
  /** The Fewer to More size legend. Default true. */
  legend?: boolean;
  /** The name of a cell in the tooltip and for screen readers. columnEnd is the last column of a merged cell. Default: "Tue, 13" or "Tue, 12 to 13". */
  cellLabel?: (row: string, column: string, columnEnd: string) => string;
  /** Called on Enter, Space or a click on a cell, in the columns as shown, with the first and last source column it covers. */
  onCellSelect?: (cell: HeatCell, value: HeatValue, columns: [number, number]) => void;
  className?: string;
}

const ROW_H = 32;
const GAP = 2;
const MIN_DOT = 4;
const defaultFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n);
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max max-w-60 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** A dot's diameter for a share of the scale: its area grows with the value, so a dot twice the value looks twice as big. */
const dotSize = (t: number, maxDot: number) => MIN_DOT + Math.sqrt(Math.min(1, Math.max(0, t))) * (maxDot - MIN_DOT);

/** A punch card. One tab stop: arrow keys move between cells, Home and End to a row's ends, Ctrl+Home and Ctrl+End to the corners. */
export function PunchCard({
  rows,
  columns,
  values,
  label,
  max,
  format = defaultFormat,
  unit,
  color = "var(--chart-1, oklch(0.585 0.2 277))",
  columnLabelEvery = 1,
  narrow = { bucket: 2 },
  legend = true,
  cellLabel = (row, column, end) => (column === end ? `${row}, ${column}` : `${row}, ${column} to ${end}`),
  onCellSelect,
  className,
}: PunchCardProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [cellW, setCellW] = useState(0);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => {
      setWidth(el.clientWidth);
      setCellW(grid.current?.querySelector<HTMLElement>('[data-c="0"]')?.clientWidth ?? 0);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const bucket = narrow && narrow.bucket > 1 && width > 0 && width < (narrow.below ?? 480) ? narrow.bucket : 1;
  const shown = useMemo(() => {
    if (bucket === 1) return { names: columns, labels: columns, values, spans: columns.map((_, i): [number, number] => [i, i]) };
    return bucketColumns(columns, values, bucket, narrow ? narrow.aggregate : undefined);
  }, [bucket, columns, values, narrow]);
  const labelEvery = bucket > 1 && narrow ? (narrow.columnLabelEvery ?? columnLabelEvery) : columnLabelEvery;

  // Column width changes with the bucket too: measure again after the grid re-renders.
  useLayoutEffect(() => {
    setCellW(grid.current?.querySelector<HTMLElement>('[data-c="0"]')?.clientWidth ?? 0);
  }, [shown.names.length, width]);

  const top = useMemo(() => {
    let hi = 0;
    for (const row of shown.values) for (const v of row) if (typeof v === "number" && Number.isFinite(v)) hi = Math.max(hi, v);
    return max ?? hi;
  }, [shown.values, max]);
  const maxDot = Math.max(MIN_DOT + 2, Math.min(cellW, ROW_H) - 6);
  const summary = useMemo(() => summaryText(rows, shown.names, shown.values, format), [rows, shown, format]);

  const [tab, setTab] = useState<HeatCell>({ row: 0, col: 0 });
  const [hover, setHover] = useState<HeatCell | null>(null);
  const [focus, setFocus] = useState<HeatCell | null>(null);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const clip = (c: HeatCell | null) => (c && c.row < rows.length && c.col < shown.names.length ? c : null);
  const tabAt = { row: Math.min(tab.row, rows.length - 1), col: Math.min(tab.col, shown.names.length - 1) };
  const active = hidden ? null : clip(hover ?? focus);
  const [tipCell, setTipCell] = useState<HeatCell | null>(null);
  if (active && (active.row !== tipCell?.row || active.col !== tipCell.col)) setTipCell(active);
  const shownTip = clip(tipCell);
  const tipValue = shownTip ? shown.values[shownTip.row]?.[shownTip.col] : undefined;

  useLayoutEffect(() => {
    const el = root.current;
    const t = tipRef.current;
    if (!active || !el || !t) return;
    const cell = grid.current?.querySelector<HTMLElement>(`[data-r="${active.row}"][data-c="${active.col}"]`);
    if (!cell) return;
    const r = localRect(cell, el);
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    const x = Math.max(0, Math.min(el.clientWidth - w, r.left + r.width / 2 - w / 2));
    // Above the item, or below it when the viewport has no room above.
    const y = el.getBoundingClientRect().top + r.top - h - 4 >= 0 ? r.top - h - 4 : r.bottom + 4;
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, shownTip, cellW]);

  const focusCell = (cell: HeatCell) => {
    setTab(cell);
    grid.current?.querySelector<HTMLElement>(`[data-r="${cell.row}"][data-c="${cell.col}"]`)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, cell: HeatCell) => {
    if (e.key === "Escape" && active) {
      e.preventDefault();
      setHidden(true);
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      if (onCellSelect) {
        e.preventDefault();
        onCellSelect(cell, shown.values[cell.row]?.[cell.col], shown.spans[cell.col]!);
      }
      return;
    }
    const next = moveCell(cell, e.key, rows.length, shown.names.length, e.ctrlKey || e.metaKey);
    if (!next) return;
    e.preventDefault();
    setHidden(false);
    focusCell(next);
  };

  const labelCh = Math.max(2, ...rows.map((r) => r.length));
  const template = `calc(${labelCh}ch + 8px) repeat(${shown.names.length}, minmax(0, 1fr))`;
  const legendSteps = [0.08, 0.3, 0.6, 1];
  const legendDot = Math.min(maxDot, 16);
  const nameOf = (c: HeatCell) => {
    const [from, to] = shown.spans[c.col] ?? [0, 0];
    return cellLabel(rows[c.row] ?? "", columns[from] ?? "", columns[to] ?? "");
  };

  return (
    <div ref={root} data-slot="punch-card" className={cn("relative w-full", className)} style={{ "--pc-color": color } as React.CSSProperties}>
      <div
        ref={grid}
        role="grid"
        aria-label={label}
        aria-describedby={`${uid}-summary`}
        aria-rowcount={rows.length + 1}
        aria-colcount={shown.names.length + 1}
        className="flex flex-col"
        style={{ gap: GAP }}
        onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            setFocus(null);
            setHover(null);
        }}
      >
        <div role="row" aria-rowindex={1} className="mb-1 grid text-[12px] leading-none text-muted-foreground" style={{ gridTemplateColumns: template, columnGap: GAP }}>
          {/* The corner cell keeps its grid column; only its text is visually hidden. */}
          <span role="columnheader">
            <span className="sr-only">{label}</span>
          </span>
          {shown.labels.map((c, i) => (
            <span key={`${c}-${i}`} role="columnheader" aria-label={shown.names[i]} className={cn("text-center tabular-nums transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", active?.col === i && "text-foreground")}>
              {i % Math.max(1, labelEvery) === 0 ? c : <span aria-hidden="true">&nbsp;</span>}
            </span>
          ))}
        </div>
        {rows.map((r, ri) => (
          <div key={`${r}-${ri}`} role="row" aria-rowindex={ri + 2} className="relative grid items-center" style={{ gridTemplateColumns: template, columnGap: GAP }}>
            <span aria-hidden="true" className="absolute right-0 left-[calc(var(--pc-label)+8px)] top-1/2 h-px bg-border" style={{ "--pc-label": `${labelCh}ch` } as React.CSSProperties} />
            <span role="rowheader" className={cn("pr-2 text-[12px] leading-none text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", active?.row === ri && "text-foreground")}>
              {r}
            </span>
            {shown.labels.map((c, ci) => {
              const v = shown.values[ri]?.[ci];
              const has = typeof v === "number" && Number.isFinite(v);
              const t = has && top > 0 ? Math.max(0, v) / top : 0;
              const on = active?.row === ri && active.col === ci;
              const cell = { row: ri, col: ci };
              const size = has ? (v > 0 ? dotSize(t, maxDot) : MIN_DOT) : 0;
              return (
                <div
                  key={`${c}-${ci}`}
                  role="gridcell"
                  tabIndex={tabAt.row === ri && tabAt.col === ci ? 0 : -1}
                  aria-label={`${nameOf(cell)}: ${has ? `${format(v)}${unit ? ` ${unit}` : ""}` : "no data"}`}
                  data-r={ri}
                  data-c={ci}
                  className={cn(
                    "relative flex min-w-0 items-center justify-center rounded-[6px] outline-2 -outline-offset-2 outline-solid outline-transparent transition-[outline-color] duration-(--su-dur-fast) ease-(--su-ease-out) focus:outline-transparent focus-visible:outline-ring",
                    on && "outline-foreground/70 focus-visible:outline-foreground/70",
                    onCellSelect && "cursor-pointer",
                  )}
                  style={{ height: ROW_H }}
                  onPointerEnter={() => {
                    setHidden(false);
                    setHover(cell);
                  }}
                  onFocus={(e) => {
                    setTab(cell);
                    setHidden(false);
                    setFocus(e.currentTarget.matches(":focus-visible") ? cell : null);
                  }}
                  onClick={() => onCellSelect?.(cell, v, shown.spans[ci]!)}
                  onKeyDown={(e) => onKeyDown(e, cell)}
                >
                  {has && (
                    <span
                      aria-hidden="true"
                      className={cn("rounded-full bg-(--pc-color) transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", on && v > 0 && "scale-115")}
                      style={{ width: size, height: size, opacity: v > 0 ? 0.4 + 0.6 * t : 0.3 }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p id={`${uid}-summary`} className="sr-only">
        {summary}
      </p>

      {legend && (
        <div role="img" aria-label={`Dot size from fewer to more, ${format(0)} to ${format(top)}`} className="mt-3 flex items-center justify-end gap-2 text-[12px] leading-none text-muted-foreground">
          <span aria-hidden="true">Fewer</span>
          {legendSteps.map((s) => (
            <span key={s} aria-hidden="true" className="grid place-items-center" style={{ width: legendDot, height: legendDot }}>
              <span className="rounded-full bg-(--pc-color)" style={{ width: dotSize(s, legendDot), height: dotSize(s, legendDot), opacity: 0.4 + 0.6 * s }} />
            </span>
          ))}
          <span aria-hidden="true">More</span>
        </div>
      )}

      <div ref={tipRef} aria-hidden="true" className={cn(TIP, active && pos ? "opacity-100" : "opacity-0")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
        {shownTip && (
          <>
            <div className="font-medium">{nameOf(shownTip)}</div>
            <div className="mt-0.5 text-muted-foreground tabular-nums">
              {typeof tipValue === "number" && Number.isFinite(tipValue) ? (
                <>
                  <span className="font-medium text-foreground">{format(tipValue)}</span>
                  {unit ? ` ${unit}` : ""}
                </>
              ) : (
                "No data"
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default PunchCard;

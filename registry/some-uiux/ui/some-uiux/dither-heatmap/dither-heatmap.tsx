"use client";
/**
 * The Heatmap's grid with every cell filled by a Bayer pattern whose density follows its value. Reuses the Heatmap's
 * scale, level, keyboard moves and spoken labels; null is no data (an empty cell), never a zero.
 */

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { describeCell, level, moveCell, scaleOf, summaryText, type HeatCell, type HeatValue } from "@/components/ui/some-uiux/heatmap/heatmap-utils";
import { ACCENT, DITHER_STYLE, lit, prepareCanvas, resolveColors, useBoxSize, useEased, useThemeTick } from "../dither/dither-core";

export type { HeatCell, HeatValue } from "@/components/ui/some-uiux/heatmap/heatmap-utils";

export interface DitherHeatmapProps {
  /** One label per row, top to bottom. */
  rows: string[];
  /** One label per column, left to right. */
  columns: string[];
  /** values[row][column]. null or missing is no data: an empty cell, never a zero. */
  values: HeatValue[][];
  /** The lowest value of the scale. Default 0 (or the lowest value when below 0). */
  min?: number;
  /** The value that gets the full pattern. Default the highest. Pin it to compare grids. */
  max?: number;
  /** Cell height in px. Default 28. */
  cellHeight?: number;
  /** Any CSS colour. Default the accent. */
  color?: string;
  /** Click, Enter or Space on a cell. */
  onCellSelect?: (cell: HeatCell, value: HeatValue) => void;
  /** Show only every nth column label (the full name is still read out). Default 1. */
  columnLabelEvery?: number;
  /** The Less to More legend. Default true. */
  legend?: boolean;
  /** Text of a value for the tooltip, legend and screen readers. Default grouped integers. */
  format?: (n: number) => string;
  /** Names the grid for screen readers and the data table caption. */
  label?: string;
  /** Cell size in CSS px, a whole number of device pixels. Default 4. */
  pitch?: number;
  /** Snap every cell to whole dots, so the gaps are all one dot wide; cells may then differ by one dot. Default false. */
  snap?: boolean;
  className?: string;
}

const GAP = 3;
const defaultFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
/** The legend ramp: a 96 x 12 CSS px canvas drawn from a fixed half-tone bitmap of 3px cells that ends in a short solid block. */
const RAMP_W = 96;
const RAMP_BITS = [
  ".......#...#...#.#...#.#...#####",
  "..#...#.#.#...#.#.#.#####.######",
  ".........#...#.#.#..##.###.#####",
  "#...#...#.#.#.#.###.#####.######",
];

/** Bayer density of a level: a 10% floor so the lowest cell stays apart from no data, rising to a solid fill at the top of the scale. */
const density = (t: number) => Math.min(1, 0.1 + 0.9 * t);

/**
 * Fills the cells of a CSS-px box with one Bayer density. The threshold grid belongs to the canvas, not to each box, so
 * neighbouring cells read as one continuous half-tone; rows count up from the bottom of the canvas.
 */
function fillCells(s: NonNullable<ReturnType<typeof prepareCanvas>>, color: string, box: { x0: number; x1: number; y0: number; y1: number }, d: number) {
  const { ctx, dpr, p } = s;
  const cols = Math.ceil(s.W / p);
  const rowCount = Math.ceil(s.H / p);
  const c0 = Math.round((box.x0 * dpr) / p);
  const c1 = Math.min(cols, Math.round((box.x1 * dpr) / p));
  const r0 = Math.round((box.y0 * dpr) / p);
  const r1 = Math.min(rowCount, Math.round((box.y1 * dpr) / p));
  ctx.fillStyle = color;
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (lit(c, rowCount - 1 - r, d)) ctx.fillRect(c * p, r * p, p, p);
}

export function DitherHeatmap({ rows, columns, values, min, max, cellHeight = 28, color = ACCENT, onCellSelect, columnLabelEvery = 1, legend = true, format = defaultFormat, label = "Heatmap", pitch = 4, snap = false, className }: DitherHeatmapProps) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ramp = useRef<HTMLCanvasElement>(null);
  const { w } = useBoxSize(box);
  const theme = useThemeTick();
  const [tab, setTab] = useState<HeatCell>({ row: 0, col: 0 });
  const [hover, setHover] = useState<HeatCell | null>(null);
  const [focus, setFocus] = useState<HeatCell | null>(null);
  const active = hover ?? focus;

  const scale = useMemo(() => scaleOf(values, min, max), [values, min, max]);
  const summary = useMemo(() => summaryText(rows, columns, values, format), [rows, columns, values, format]);
  const nC = columns.length;
  const labelW = Math.ceil(Math.max(2, ...rows.map((r) => r.length)) * 7.5) + 17;
  const gap = snap ? pitch : GAP;
  const toDots = (px: number) => (snap ? Math.round(px / pitch) * pitch : px);
  // Snapped, the grid ends on a whole dot too.
  const across = snap ? Math.floor((w - labelW + gap) / pitch) * pitch : w - labelW + gap;
  const step = nC ? Math.max(0, across / nC) : 0;
  const cellH = toDots(cellHeight);
  const gridH = rows.length * cellH + Math.max(0, rows.length - 1) * gap;
  const cx = (c: number) => toDots(c * step);
  const cw = (c: number) => Math.max(0, cx(c + 1) - gap - cx(c));
  const cy = (r: number) => r * (cellH + gap);

  // Levels ease, not raw values: a pinned max change eases too. NaN is no data.
  const target = values.flatMap((row) => columns.map((_, c) => {
    const v = row[c];
    return typeof v === "number" && Number.isFinite(v) ? level(v, scale.min, scale.max) : Number.NaN;
  }));
  const eased = useEased(target);

  useLayoutEffect(() => {
    const el = canvas.current;
    const host = box.current;
    if (!el || !host || w <= 0) return;
    const s = prepareCanvas(el, Math.max(1, w - labelW), gridH, pitch);
    if (!s) return;
    const [ink = color] = resolveColors(host, [color]);
    rows.forEach((_, r) =>
      columns.forEach((__, c) => {
        const t = eased[r * nC + c];
        if (t === undefined || Number.isNaN(t)) return;
        fillCells(s, ink, { x0: cx(c), x1: cx(c) + cw(c), y0: cy(r), y1: cy(r) + cellH }, density(t));
      }),
    );
    const rs = ramp.current ? prepareCanvas(ramp.current, RAMP_W, 12, pitch) : null;
    if (rs) {
      rs.ctx.fillStyle = ink;
      RAMP_BITS.forEach((bits, r) => [...bits].forEach((ch, c) => ch === "#" && rs.ctx.fillRect(c * rs.p, r * rs.p, rs.p, rs.p)));
    }
  }, [eased, w, gridH, pitch, theme, color, cellH, snap, nC, labelW, legend]); // eslint-disable-line react-hooks/exhaustive-deps

  const valueAt = (c: HeatCell) => values[c.row]?.[c.col];
  const focusCell = (cell: HeatCell) => {
    setTab(cell);
    box.current?.querySelector<HTMLElement>(`[data-r="${cell.row}"][data-c="${cell.col}"]`)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, cell: HeatCell) => {
    if (e.key === "Enter" || e.key === " ") {
      if (onCellSelect) {
        e.preventDefault();
        onCellSelect(cell, valueAt(cell));
      }
      return;
    }
    const next = moveCell(cell, e.key, rows.length, nC, e.ctrlKey || e.metaKey);
    if (!next) return;
    e.preventDefault();
    focusCell(next);
  };

  const tipText = active ? describeCell(rows[active.row] ?? "", columns[active.col] ?? "", valueAt(active), format) : "";
  const tipLeft = active ? labelW + cx(active.col) + cw(active.col) / 2 : 0;

  return (
    <div className={cn("w-full min-w-0", className)}>
      <style>{DITHER_STYLE}</style>
      <div
        ref={box}
        role="grid"
        aria-label={label}
        aria-describedby={`${uid}-summary`}
        aria-rowcount={rows.length + 1}
        aria-colcount={nC + 1}
        className="relative w-full"
        onPointerLeave={() => setHover(null)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(null);
        }}
      >
        <div className="relative" style={{ height: gridH }}>
          <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute top-0 block" style={{ left: labelW }} />
          {w > 0 &&
            rows.map((r, ri) => (
              <div key={`${r}-${ri}`} role="row" aria-rowindex={ri + 2} className="contents">
                <span
                  role="rowheader"
                  className={cn("absolute left-0 flex items-center justify-end pr-2 text-[11.5px] leading-none text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", active?.row === ri && "text-foreground")}
                  style={{ top: cy(ri), height: cellH, width: labelW }}
                >
                  {r}
                </span>
                {columns.map((c, ci) => {
                  const cell = { row: ri, col: ci };
                  const v = valueAt(cell);
                  const on = active?.row === ri && active.col === ci;
                  return (
                    <div
                      key={`${c}-${ci}`}
                      role="gridcell"
                      tabIndex={tab.row === ri && tab.col === ci ? 0 : -1}
                      aria-label={describeCell(r, c, v, format)}
                      data-r={ri}
                      data-c={ci}
                      data-active={on || undefined}
                      className={cn("absolute rounded-[3px] outline-2 outline-offset-1 outline-solid outline-transparent transition-[outline-color] duration-(--su-dur-fast) ease-(--su-ease-out) focus:outline-transparent data-[active]:outline-foreground", onCellSelect && "cursor-pointer")}
                      style={{ left: labelW + cx(ci), top: cy(ri), width: cw(ci), height: cellH }}
                      onPointerEnter={() => setHover(cell)}
                      onFocus={() => {
                        setTab(cell);
                        setFocus(cell);
                      }}
                      onClick={() => onCellSelect?.(cell, v)}
                      onKeyDown={(e) => onKeyDown(e, cell)}
                    />
                  );
                })}
              </div>
            ))}
          {active && (
            <div
              key={`${active.row}-${active.col}`}
              aria-hidden="true"
              className="su-dither-tip pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-border bg-popover px-2.5 py-1.5 text-[12.5px] text-popover-foreground shadow-md tabular-nums"
              style={{ left: tipLeft, top: cy(active.row) - 6 }}
            >
              {tipText}
            </div>
          )}
        </div>
        <div role="row" aria-rowindex={1} className="relative mt-3 h-[17.25px] text-[11.5px] leading-normal text-muted-foreground">
          {w > 0 &&
            columns.map((c, ci) => (
              <span
                key={`${c}-${ci}`}
                role="columnheader"
                aria-label={c}
                className={cn("absolute top-0 whitespace-nowrap text-center transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", active?.col === ci && "text-foreground")}
                style={{ left: labelW + cx(ci), width: cw(ci) }}
              >
                {ci % Math.max(1, columnLabelEvery) === 0 ? c : null}
              </span>
            ))}
        </div>
      </div>
      <div id={`${uid}-summary`} className="sr-only" aria-live="polite">
        {summary} {tipText}
      </div>
      {legend && (
        <div role="img" aria-label={`Less to more, ${format(scale.min)} to ${format(scale.max)}`} className="mt-3 flex items-center text-[11.5px] leading-normal text-muted-foreground" style={{ paddingLeft: labelW }}>
          <span aria-hidden="true" className="mr-2">Less</span>
          <canvas ref={ramp} aria-hidden="true" className="block h-3" />
          <span aria-hidden="true" className="ml-2">More</span>
        </div>
      )}
    </div>
  );
}

export default DitherHeatmap;

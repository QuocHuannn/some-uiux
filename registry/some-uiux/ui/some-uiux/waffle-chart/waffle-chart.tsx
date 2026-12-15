"use client";
/** @registry name="waffle-chart" type="ui" title="Waffle chart" description="A unit chart where every cell is one share of the whole (ten by ten: one cell per percent). When the data changes, cells lift out of the category that shrank and fly to the one that grew, keeping their order so paths never cross; the legend shares roll to their new values. Shape is a second channel beside colour, arrow keys walk the cells and Page keys jump between categories." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/waffle-chart/waffle-chart.tsx via https://uiarc.dev/r/waffle-chart.json (fetched 2026-12-15).

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { AnimatedNumber } from "../animated-number";
import { SERIES_COLORS } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, useSeen, useWidth } from "../chart/chart-parts";
import { allocate, reassign, type WaffleCell } from "./waffle-utils";

export interface WaffleCategory {
  /** Stable identity. Cells keep following their category when the data changes, so a new dataset flows instead of repainting. */
  key: string;
  /** Name in the legend, the tooltip and the data table. */
  label: string;
  /** Raw amount. Shares come from the total; negatives count as zero. */
  value: number;
  /** Any CSS colour. Defaults to the accent for `accentKey`, --chart-2..5 for the next four, then neutral steps. */
  color?: string;
}

export interface WaffleChartProps {
  /** Categories in fill order. The first fills from the bottom-left corner, column by column. */
  data: WaffleCategory[];
  /** What the whole is, such as "Agent runs by outcome". Names the chart for assistive tech and captions the table. */
  label: string;
  /** Unit after each raw value in the tooltip and table, such as "runs". */
  unit?: string;
  format?: (value: number, category: WaffleCategory) => string;
  /** Grid rows and columns; rows × columns cells make the whole. Default 10 × 10, one cell per percent. */
  rows?: number;
  columns?: number;
  /** The category in the accent. null keeps every category off the accent. Default: the first category. */
  accentKey?: string | null;
  /** Controlled pinned category; the others dim while one is pinned or pointed at. */
  activeKey?: string | null;
  defaultActiveKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** The category list with shares that roll to their new value. Beside the grid from 420px, under it below. Default true. */
  legend?: boolean;
  /** Decimal places of the shares. Default 0. */
  decimals?: number;
  /** Shown when there is no data or the total is zero. */
  empty?: ReactNode;
  className?: string;
}

type Pointer = { key: string; slot: number; keyed: boolean } | null;

const GAP = 3;
/** Neutral steps for categories past the fifth, alternating in lightness. */
const SHADES = [40, 20, 30, 14];
/** A colour-free second channel: categories off the accent cycle through square, round and framed cells. */
const SHAPES = ["square", "round", "framed"] as const;
type Shape = (typeof SHAPES)[number];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
/** A cell's own transitions: travel on the glide spring, colour and shape on the same stagger, dimming quick. */
const CELL_T =
  "[transition:translate_var(--su-dur-glide)_var(--su-ease-glide)_var(--su-d),background-color_360ms_var(--su-ease-out)_var(--su-d),border-radius_360ms_var(--su-ease-out)_var(--su-d),box-shadow_120ms_var(--su-ease-out),opacity_180ms_var(--su-ease-out)] motion-reduce:[transition:none]";

const shapeStyle = (shape: Shape, color: string, cursor: boolean): CSSProperties => {
  const ring = cursor ? `0 0 0 2px ${CHART_SURFACE}, 0 0 0 3.5px color-mix(in oklab, var(--foreground) 60%, transparent)` : "0 0 0 0 transparent, 0 0 0 0 transparent";
  const inner = shape === "framed" ? `inset 0 0 0 2.5px ${color}, inset 0 0 0 3.25px ${CHART_SURFACE}` : "inset 0 0 0 0 transparent, inset 0 0 0 0 transparent";
  return { borderRadius: shape === "round" ? "50%" : "22%", boxShadow: `${inner}, ${ring}` };
};

/** A ten by ten unit chart: every cell is one percent, and cells fly to their new category when the data changes. */
export function WaffleChart({
  data,
  label,
  unit = "",
  format: formatProp,
  rows = 10,
  columns = 10,
  accentKey,
  activeKey,
  defaultActiveKey = null,
  onActiveChange,
  legend = true,
  decimals = 0,
  empty: emptyText = "No data",
  className,
}: WaffleChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure, 0.35);
  const [grid, side] = useWidth<HTMLDivElement>();
  const count = Math.max(1, rows * columns);
  const total = data.reduce((s, d) => s + Math.max(0, d.value), 0);
  const empty = !data.length || total <= 0;
  const accent = accentKey === undefined ? (data[0]?.key ?? null) : accentKey;

  // Cells are persistent; each data change hands them over so they travel instead of repainting.
  const signature = `${count}|${data.map((d) => `${d.key}:${d.value}`).join(",")}`;
  const counts = useMemo(() => allocate(data.map((d) => d.value), count), [signature]); // eslint-disable-line react-hooks/exhaustive-deps
  const keys = data.map((d) => d.key);
  const [layout, setLayout] = useState(() => ({ cells: reassign(Array.from({ length: count }, (_, id) => ({ id, key: null, slot: id })), keys, counts), moved: new Set<number>(), version: 0 }));
  const [seenSig, setSeenSig] = useState(signature);
  if (seenSig !== signature) {
    setSeenSig(signature);
    const base: WaffleCell[] = Array.from({ length: count }, (_, id) => layout.cells[id] ?? { id, key: null, slot: id });
    const next = reassign(base, keys, counts);
    setLayout({ cells: next, moved: new Set(next.filter((c) => base[c.id]!.slot !== c.slot || base[c.id]!.key !== c.key).map((c) => c.id)), version: layout.version + 1 });
  }
  const { cells, moved, version } = layout;

  const [ownActive, setOwnActive] = useState<string | null>(defaultActiveKey);
  const pinned = activeKey !== undefined ? activeKey : ownActive;
  const setPinned = (key: string | null) => {
    if (activeKey === undefined) setOwnActive(key);
    onActiveChange?.(key);
  };
  const [pointer, setPointer] = useState<Pointer>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const focusKey = pointer?.key ?? preview ?? pinned;
  const active = focusKey && data.some((d) => d.key === focusKey) ? focusKey : null;

  // A wide grid (20 × 5) gets more room so its cells stay readable; a square one stays within 300px.
  const wide = columns >= rows * 1.5;
  const boardMax = wide ? Math.min(480, columns * 24) : 300;
  const size = side ? (side - GAP * (columns - 1)) / columns : 0;
  const height = size ? size * rows + GAP * (rows - 1) : 0;
  // Column by column from the bottom-left corner, like a glass filling up.
  const place = (slot: number) => ({ x: Math.floor(slot / rows) * (size + GAP), y: (rows - 1 - (slot % rows)) * (size + GAP) });

  const rankOf = (key: string) => data.filter((d) => d.key !== accent).findIndex((d) => d.key === key);
  const colorOf = (key: string | null) => {
    const item = key === null ? undefined : data.find((d) => d.key === key);
    if (!item) return "transparent";
    if (item.color) return item.color;
    if (item.key === accent) return SERIES_COLORS[0]!;
    const rank = rankOf(item.key);
    return rank < SERIES_COLORS.length - 1 ? SERIES_COLORS[rank + 1]! : `color-mix(in oklab, var(--foreground) ${SHADES[(rank - SERIES_COLORS.length + 1) % SHADES.length]}%, ${CHART_SURFACE})`;
  };
  const shapeOf = (key: string | null): Shape => {
    if (key === null || key === accent) return "square";
    const rank = rankOf(key);
    return rank < 0 ? "square" : SHAPES[rank % SHAPES.length]!;
  };

  // Travel: a cell that changes place or category dips in scale while it flies; the first view grows every cell in a wave.
  const cellEls = useRef(new Map<number, HTMLSpanElement>());
  const intro = useRef<"pending" | "done">("pending");
  const played = useRef(0);
  useLayoutEffect(() => {
    if (!size || empty || prefersReducedMotion()) {
      if (seen) intro.current = "done";
      return;
    }
    if (intro.current === "pending") {
      if (!seen) return;
      intro.current = "done";
      played.current = version;
      for (const c of cells) {
        const el = cellEls.current.get(c.id);
        if (!el || typeof el.animate !== "function" || c.key === null) continue;
        el.animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], { duration: 420, delay: (c.slot / count) * 320, easing: EASE.out, fill: "backwards" });
      }
      return;
    }
    if (played.current === version) return;
    played.current = version;
    for (const c of cells) {
      if (!moved.has(c.id)) continue;
      const el = cellEls.current.get(c.id);
      if (!el || typeof el.animate !== "function") continue;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate([{ scale: 1 }, { scale: 0.62, offset: 0.42 }, { scale: 1 }], { duration: 620, delay: (c.slot / count) * 320, easing: EASE.inOut });
    }
  }, [version, seen, size, empty]); // eslint-disable-line react-hooks/exhaustive-deps

  const slotAt = (clientX: number, clientY: number) => {
    const box = grid.current?.getBoundingClientRect();
    if (!box || !size) return null;
    const col = clamp(Math.floor((clientX - box.left) / (size + GAP)), 0, columns - 1);
    const row = clamp(Math.floor((clientY - box.top) / (size + GAP)), 0, rows - 1);
    return col * rows + (rows - 1 - row);
  };
  const pointAt = (slot: number | null, keyed = false): Pointer => {
    if (slot === null) return null;
    const cell = cells.find((c) => c.slot === slot);
    return cell?.key ? { key: cell.key, slot, keyed } : null;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || e.buttons) setPointer(pointAt(slotAt(e.clientX, e.clientY)));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture?.(e.pointerId);
    setPointer(pointAt(slotAt(e.clientX, e.clientY)));
  };

  // Arrows walk the grid cell by cell; Page keys jump between categories.
  const filled = cells.filter((c) => c.key !== null).length;
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (e.key === "Escape") {
      if (pointer) {
        e.preventDefault();
        setPointer(null);
      }
      return;
    }
    const at = pointer?.slot ?? 0;
    const col = Math.floor(at / rows);
    const row = at % rows;
    const blocks = counts.map((n, i) => ({ start: counts.slice(0, i).reduce((s, v) => s + v, 0), n })).filter((b) => b.n > 0);
    const block = Math.max(0, blocks.findIndex((b) => at >= b.start && at < b.start + b.n));
    const moves: Record<string, () => number> = {
      ArrowUp: () => col * rows + Math.min(rows - 1, row + 1),
      ArrowDown: () => col * rows + Math.max(0, row - 1),
      ArrowRight: () => Math.min(columns - 1, col + 1) * rows + row,
      ArrowLeft: () => Math.max(0, col - 1) * rows + row,
      PageDown: () => blocks[Math.min(blocks.length - 1, block + 1)]!.start,
      PageUp: () => (at > blocks[block]!.start ? blocks[block]!.start : blocks[Math.max(0, block - 1)]!.start),
      Home: () => 0,
      End: () => filled - 1,
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    setPointer(pointAt(clamp(pointer ? move() : 0, 0, Math.max(0, filled - 1)), true));
  };

  const format = (v: number, d: WaffleCategory) => `${formatProp ? formatProp(v, d) : grouped.format(v)}${unit ? ` ${unit}` : ""}`;
  const share = (d: WaffleCategory) => (total > 0 ? (Math.max(0, d.value) / total) * 100 : 0);
  const pct = (n: number) => `${n.toFixed(decimals)}%`;
  const reading = pointer ? (data.find((d) => d.key === pointer.key) ?? null) : null;
  const [tipKey, setTipKey] = useState<string | null>(null);
  if (reading && reading.key !== tipKey) setTipKey(reading.key);
  const tipItem = reading ?? data.find((d) => d.key === tipKey) ?? null;
  const announce = reading ? `${reading.label}, ${pct(share(reading))}, ${format(reading.value, reading)}` : "";
  const summary = empty ? `${label}. No data.` : `${label}. ${data.map((d) => `${d.label} ${pct(share(d))}`).join(", ")}.`;
  const anchor = pointer && size ? { x: place(pointer.slot).x + size / 2, y: place(pointer.slot).y } : null;

  return (
    <figure ref={figure} className={cn("@container relative m-0 min-w-0", className)} aria-label={label}>
      {empty ? (
        <ChartEmpty label={label}>{emptyText}</ChartEmpty>
      ) : (
        <div
          className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] items-center gap-6", legend && "@[420px]:grid-cols-[minmax(0,var(--su-waffle-w))_minmax(0,1fr)]")}
          style={{ ["--su-waffle-w" as string]: `${wide ? boardMax : 232}px` }}
        >
          <div className="relative mx-auto w-full min-w-0" style={{ maxWidth: boardMax }}>
            <div
              ref={grid}
              role="group"
              tabIndex={0}
              aria-roledescription="waffle chart"
              aria-label={`${label}. ${count} cells. Arrow keys move between cells, Page Up and Page Down jump between categories.`}
              className={cn("relative w-full touch-pan-y select-none rounded-[4px] [--su-dim:0.26] dark:[--su-dim:0.42]", focusRing)}
              style={{ height: height || undefined, aspectRatio: height ? undefined : `${columns} / ${rows}` }}
              onPointerMove={onPointerMove}
              onPointerDown={onPointerDown}
              onPointerUp={(e) => e.pointerType !== "mouse" && setPointer(null)}
              onPointerCancel={() => setPointer(null)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setPointer(null)}
              onKeyDown={onKeyDown}
              onBlur={() => setPointer(null)}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) setPointer((p) => p ?? pointAt(0, true));
              }}
            >
              {size > 0 &&
                cells.map((c) => {
                  const { x, y } = place(c.slot);
                  const color = colorOf(c.key);
                  const on = c.key !== null && c.key === active;
                  return (
                    <span
                      key={c.id}
                      ref={(n) => {
                        if (n) cellEls.current.set(c.id, n);
                        else cellEls.current.delete(c.id);
                      }}
                      aria-hidden="true"
                      data-cell={c.key ?? ""}
                      className={cn("absolute left-0 top-0", CELL_T)}
                      style={{
                        width: size,
                        height: size,
                        translate: `${x}px ${y}px`,
                        background: color,
                        // Dimmed cells stay countable: a little stronger in dark, where a low opacity sinks into the card.
                        opacity: c.key === null || !seen ? 0 : active && !on ? "var(--su-dim)" : 1,
                        ...shapeStyle(shapeOf(c.key), color, pointer?.slot === c.slot),
                        ["--su-d" as string]: `${moved.has(c.id) ? Math.round((c.slot / count) * 320) : 0}ms`,
                      }}
                    />
                  );
                })}
            </div>
            <ChartTooltip anchor={anchor} bounds={{ width: side, height }} placement="above" gap={10} instant={pointer?.keyed}>
              <div className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 flex-none" style={{ background: colorOf(tipItem?.key ?? null), ...shapeStyle(shapeOf(tipItem?.key ?? null), colorOf(tipItem?.key ?? null), false), borderRadius: shapeOf(tipItem?.key ?? null) === "round" ? "50%" : 3 }} />
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{tipItem?.label ?? ""}</span>
                <span className="flex-none pl-2 font-medium tabular-nums">{tipItem ? pct(share(tipItem)) : ""}</span>
              </div>
              <div className="mt-0.5 pl-[18px] text-[11.5px] text-muted-foreground tabular-nums">{tipItem ? format(tipItem.value, tipItem) : ""}</div>
            </ChartTooltip>
          </div>
          {legend && (
            <ul className="m-0 grid w-full max-w-[360px] min-w-0 list-none grid-cols-1 gap-0.5 justify-self-center p-0 @[420px]:justify-self-start" aria-label={`${label} categories`} onPointerLeave={() => setPreview(null)}>
              {data.map((d) => {
                const color = colorOf(d.key);
                const shape = shapeOf(d.key);
                return (
                  <li key={d.key} className="min-w-0">
                    <button
                      type="button"
                      aria-pressed={pinned === d.key}
                      onClick={() => setPinned(pinned === d.key ? null : d.key)}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setPreview(d.key)}
                      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPreview(d.key)}
                      onBlur={() => setPreview(null)}
                      className={cn(
                        "grid min-h-9 w-full cursor-pointer grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-xl px-2.5 py-1 text-left text-[13px] transition-[color,background-color,opacity,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.98] motion-reduce:transition-none",
                        active === d.key || pinned === d.key ? "text-foreground" : "text-muted-foreground",
                        active === d.key && "bg-muted",
                        "[@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
                      )}
                    >
                      <span aria-hidden="true" className={cn("size-2.5 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)", active !== null && active !== d.key && "opacity-40 dark:opacity-60")} style={{ background: color, borderRadius: shape === "round" ? "50%" : 3, boxShadow: shape === "framed" ? `inset 0 0 0 2px ${color}, inset 0 0 0 3px ${CHART_SURFACE}` : undefined }} />
                      <span className="min-w-0 truncate">{d.label}</span>
                      <span className={cn("min-w-[3.2em] text-right text-[14px] font-medium tabular-nums transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", active !== null && active !== d.key ? "text-muted-foreground" : "text-foreground")}>
                        <AnimatedNumber value={Number(share(d).toFixed(decimals))} format={pct} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <p className="sr-only">{summary}</p>
      {!empty && (
        <ChartDataTable
          caption={label}
          head={["Category", "Value", "Share", "Cells"]}
          rows={data.map((d, i) => ({ key: d.key, cells: [d.label, format(d.value, d), pct(share(d)), counts[i]] }))}
        />
      )}
    </figure>
  );
}

export default WaffleChart;

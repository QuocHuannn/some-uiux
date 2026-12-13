"use client";
/** @registry name="cohort-retention" type="ui" title="Cohort Retention" description="A cohort triangle as a real table: one row per signup cohort, one column per period since, each cell shaded by the share still active, with percent or count, a size-weighted average row, sticky cohort column, arrow-key cells and a tooltip on hover and focus." */
/* Adapted from tremorlabs/template-overview (MIT, © 2025 Tremor Labs, Inc.) src/app/(dashboard)/retention/page.tsx @ee80d62. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent } from "react";
import { cn, localRect } from "@/lib/some-uiux/utils";
import { moveCell, type HeatCell } from "@/components/ui/some-uiux/heatmap/heatmap-utils";

export interface RetentionCohort {
  /** The cohort's name in the first column: "Nov 3", "Week 44". */
  label: string;
  /** How many joined in this cohort: the 100% every share is measured against. */
  size: number;
  /** How many were still active in each period since joining, from period 0. null or missing: not reached yet. */
  values: (number | null)[];
}

export interface CohortRetentionProps {
  cohorts: RetentionCohort[];
  /** Names the table for assistive tech: "Weekly retention by signup cohort". */
  label: string;
  /** The heading of each period column. Default: "Week 0", "Week 1"... */
  periodLabel?: (period: number) => string;
  /** What a cell shows: the share still active or how many. The other one is in the tooltip. Default "percent". */
  display?: "percent" | "count";
  /** A last row with the average of every period, weighted by cohort size. Default true. */
  average?: boolean;
  /** The people counted: "users", in the size column and the tooltip. Default "users". */
  unit?: string;
  /** A count as text. Default: grouped integers. */
  format?: (n: number) => string;
  /** The 0% to 100% legend under the table. Default true. */
  legend?: boolean;
  /** Called on Enter, Space or a click on a cell with a value. cohort is -1 for the average row. */
  onSelect?: (cohort: number, period: number) => void;
  className?: string;
}

const groupFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
const pctText = (p: number) => `${p >= 99.95 ? 100 : p.toFixed(1)}%`;
/** Seven even shades of the accent mixed into the muted track, from 10% to 94%. */
const MIX = [10, 24, 38, 52, 66, 80, 94];
/** Before the browser has measured the shades (server render), shades from this step on carry the accent's foreground. */
const STRONG = 4;
const shade = (p: number) => Math.min(MIX.length - 1, Math.max(0, Math.floor((p / 100) * MIX.length)));
const fill = (i: number) => `color-mix(in oklab, var(--su-accent, var(--primary)) ${MIX[i]}%, var(--muted))`;

/** The text tone of each shade: the theme's foreground or background, or pure black or white when neither token clears AA. */
type Tone = "fg" | "bg" | "black" | "white";
const TONE_CLASS: Record<Tone, string> = { fg: "text-foreground", bg: "text-background", black: "text-black", white: "text-white" };
/** WCAG AA for normal text, with a hair of margin so rounding never lands a cell just under it. */
const AA = 4.55;

/** WCAG relative luminance of any CSS colour the browser can paint, read back through a 1px canvas (handles oklab, color-mix results, color()). */
function luminance(css: string, ctx: CanvasRenderingContext2D): number {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "#000";
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r ?? 0) + 0.7152 * lin(g ?? 0) + 0.0722 * lin(b ?? 0);
}
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * Resolves every shade and the two text tokens as rendered inside `host` (so an accent set on any ancestor counts), and
 * picks the token with the higher contrast for each shade. When neither token clears AA (a mid-grey shade between a
 * not-quite-black foreground and a white background), it falls back to pure black or white, one of which always does.
 */
function measureTones(host: HTMLElement): Tone[] | null {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.dataset.suProbe = "";
  probe.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  host.appendChild(probe);
  const read = (prop: "color" | "backgroundColor", value: string) => {
    probe.style[prop] = value;
    return getComputedStyle(probe)[prop];
  };
  const fg = luminance(read("color", "var(--foreground)"), ctx);
  const bg = luminance(read("color", "var(--background)"), ctx);
  const tones = MIX.map((_, i) => {
    const l = luminance(read("backgroundColor", fill(i)), ctx);
    const token: Tone = contrast(l, fg) >= contrast(l, bg) ? "fg" : "bg";
    if (contrast(l, token === "fg" ? fg : bg) >= AA) return token;
    return contrast(l, 0) >= contrast(l, 1) ? "black" : "white";
  });
  probe.remove();
  return tones;
}

const TIP =
  "pointer-events-none absolute left-0 top-0 z-30 w-max max-w-64 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

interface Row {
  label: string;
  size: number;
  /** Per period: the count still active and its share in percent, or null when the period is not reached. */
  cells: ({ count: number; pct: number } | null)[];
  average?: boolean;
}

/** A retention table. One tab stop: arrow keys move between cells, Home and End to a row's ends, Ctrl+Home and Ctrl+End to the corners. */
export function CohortRetention({
  cohorts,
  label,
  periodLabel = (p) => `Week ${p}`,
  display = "percent",
  average = true,
  unit = "users",
  format = groupFormat,
  legend = true,
  onSelect,
  className,
}: CohortRetentionProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const corner = useRef<HTMLTableCellElement>(null);
  // The root and the table are replaced when the table goes to or from its empty state: measure again then.
  const hasData = cohorts.some((c) => c.values.length > 0);
  // Where the edge fade begins: the right edge of the cohort column while it is stuck at the left (its width), so cells
  // passing under it never show in the border spacing beside it.
  const [stickyW, setStickyW] = useState(0);
  useLayoutEffect(() => {
    const th = corner.current;
    if (!th) return;
    const read = () => setStickyW(th.offsetWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(th);
    return () => ro.disconnect();
  }, [hasData]);
  const tipRef = useRef<HTMLDivElement>(null);

  // Text tone per shade, measured in the browser; null until then (the server render uses the STRONG rule).
  const [tones, setTones] = useState<Tone[] | null>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = measureTones(el);
        setTones((prev) => (next && prev && next.every((t, i) => t === prev[i]) ? prev : next));
      });
    };
    setTones(measureTones(el));
    // A theme or accent change anywhere outside the table (a class or style on <html> or a wrapper) measures again.
    // Mutations inside the table and on any table's measuring probe are ignored, so tables never set each other off.
    const mo = new MutationObserver((records) => {
      if (records.some((r) => !el.contains(r.target) && !(r.target as HTMLElement).hasAttribute?.("data-su-probe"))) update();
    });
    mo.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["class", "style", "data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      mq.removeEventListener("change", update);
    };
  }, [hasData]);

  const periods = useMemo(() => Math.max(0, ...cohorts.map((c) => c.values.length)), [cohorts]);
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = cohorts.map((c) => ({
      label: c.label,
      size: c.size,
      cells: Array.from({ length: periods }, (_, p) => {
        const v = c.values[p];
        return typeof v === "number" && Number.isFinite(v) && c.size > 0 ? { count: v, pct: (v / c.size) * 100 } : null;
      }),
    }));
    if (average && out.length > 1) {
      const total = cohorts.reduce((s, c) => s + c.size, 0);
      out.push({
        label: "Average",
        size: total,
        average: true,
        cells: Array.from({ length: periods }, (_, p) => {
          let count = 0;
          let base = 0;
          for (const c of cohorts) {
            const v = c.values[p];
            if (typeof v === "number" && Number.isFinite(v)) {
              count += v;
              base += c.size;
            }
          }
          return base > 0 ? { count: Math.round((count / base) * total), pct: (count / base) * 100 } : null;
        }),
      });
    }
    return out;
  }, [cohorts, periods, average]);

  const [tab, setTab] = useState<HeatCell>({ row: 0, col: 0 });
  const [hover, setHover] = useState<HeatCell | null>(null);
  const [focus, setFocus] = useState<HeatCell | null>(null);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const clip = (c: HeatCell | null) => (c && c.row < rows.length && c.col < periods ? c : null);
  const tabAt = { row: Math.min(tab.row, rows.length - 1), col: Math.min(tab.col, periods - 1) };
  const active = hidden ? null : clip(hover ?? focus);
  const [tipCell, setTipCell] = useState<HeatCell | null>(null);
  if (active && (active.row !== tipCell?.row || active.col !== tipCell.col)) setTipCell(active);
  const shownTip = clip(tipCell);

  useLayoutEffect(() => {
    const el = root.current;
    const t = tipRef.current;
    if (!active || !el || !t) return;
    const cell = table.current?.querySelector<HTMLElement>(`[data-r="${active.row}"][data-c="${active.col}"]`);
    if (!cell) return;
    const r = localRect(cell, el);
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    const x = Math.max(0, Math.min(el.clientWidth - w, r.left + r.width / 2 - w / 2));
    // Above the item, or below it when the viewport has no room above.
    const y = el.getBoundingClientRect().top + r.top - h - 4 >= 0 ? r.top - h - 4 : r.bottom + 4;
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, shownTip]);

  // The cell under the pointer may scroll away inside the table: drop the tooltip rather than leave it floating.
  const onScroll = () => setHover(null);

  const focusCell = (cell: HeatCell) => {
    setTab(cell);
    table.current?.querySelector<HTMLElement>(`[data-r="${cell.row}"][data-c="${cell.col}"]`)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTableCellElement>, cell: HeatCell) => {
    if (e.key === "Escape" && active) {
      e.preventDefault();
      setHidden(true);
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      if (onSelect && rows[cell.row]?.cells[cell.col]) {
        e.preventDefault();
        onSelect(rows[cell.row]!.average ? -1 : cell.row, cell.col);
      }
      return;
    }
    const next = moveCell(cell, e.key, rows.length, periods, e.ctrlKey || e.metaKey);
    if (!next) return;
    e.preventDefault();
    setHidden(false);
    focusCell(next);
  };

  if (!rows.length || periods === 0) {
    return (
      <div role="img" aria-label={`${label}: no data`} className={cn("grid min-h-24 place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)}>
        No cohorts yet
      </div>
    );
  }

  const describe = (row: Row, p: number) => {
    const c = row.cells[p];
    const who = row.average ? "Average" : `Cohort ${row.label}`;
    return c ? `${who}, ${periodLabel(p)}: ${pctText(c.pct)}, ${format(c.count)} of ${format(row.size)} ${unit}` : `${who}, ${periodLabel(p)}: not reached yet`;
  };
  const tipRow = shownTip ? rows[shownTip.row] : undefined;
  const tipData = tipRow && shownTip ? tipRow.cells[shownTip.col] : undefined;
  const sticky = "sticky left-0 z-[1] bg-(--cr-bg,var(--card))";
  // The average row sits in the footer under a hairline drawn in the spacing above its cells.
  const rule = "before:pointer-events-none before:absolute before:inset-x-[-3px] before:-top-[3px] before:h-px before:bg-border";
  const renderRow = (row: Row, ri: number) => (
    <tr key={`${row.label}-${ri}`}>
      <th scope="row" className={cn(sticky, "pr-3 text-left align-middle font-normal", row.average && rule)}>
        <span className={cn("block whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", row.average && "font-medium", active?.row === ri ? "text-foreground" : "text-foreground/90")}>{row.label}</span>
        <span className="block text-[12px] text-muted-foreground tabular-nums">{row.average ? `${format(row.size)} total` : format(row.size)}</span>
      </th>
      {row.cells.map((c, p) => {
        const cell = { row: ri, col: p };
        const on = active?.row === ri && active.col === p;
        const s = c ? shade(c.pct) : 0;
        return (
          <td
            key={p}
            tabIndex={tabAt.row === ri && tabAt.col === p ? 0 : -1}
            aria-label={describe(row, p)}
            data-r={ri}
            data-c={p}
            className={cn(
              "h-10 rounded-[6px] px-1.5 text-center align-middle font-medium tabular-nums outline-2 -outline-offset-2 outline-solid outline-transparent transition-[outline-color] duration-(--su-dur-fast) ease-(--su-ease-out) focus:outline-transparent focus-visible:outline-ring",
              on && "outline-foreground/70 focus-visible:outline-foreground/70",
              row.average && ["relative", rule],
              c && onSelect && "cursor-pointer",
              !c ? "text-transparent" : tones ? TONE_CLASS[tones[s] ?? "fg"] : s >= STRONG ? "text-(--su-accent-foreground,var(--primary-foreground))" : "text-foreground",
            )}
            style={c ? { background: fill(s) } : undefined}
            onPointerEnter={() => {
              setHidden(false);
              setHover(cell);
            }}
            onFocus={(e: FocusEvent<HTMLTableCellElement>) => {
              setTab(cell);
              setHidden(false);
              setFocus(e.currentTarget.matches(":focus-visible") ? cell : null);
            }}
            onClick={() => c && onSelect?.(row.average ? -1 : ri, p)}
            onKeyDown={(e) => onKeyDown(e, cell)}
          >
            {c ? (display === "percent" ? pctText(c.pct) : format(c.count)) : ""}
          </td>
        );
      })}
    </tr>
  );

  return (
    <div ref={root} data-slot="cohort-retention" className={cn("relative w-full", className)}>
      {/* The edge fade starts after the sticky cohort column, so the column itself never fades. */}
      <div className="su-scroll su-scroll-fade-x overflow-x-auto pb-3" style={{ "--su-fade-inset-l": `${stickyW}px` } as CSSProperties} onScroll={onScroll}>
        <table
          ref={table}
          role="grid"
          aria-label={label}
          aria-describedby={`${uid}-hint`}
          className="w-full border-separate border-spacing-[3px] text-[12.5px]"
          onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
          onBlur={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            setFocus(null);
            setHover(null);
          }}
        >
          <thead>
            <tr>
              <th ref={corner} scope="col" className={cn(sticky, "min-w-28 pr-3 text-left align-bottom font-medium")}>
                <span className="block text-foreground">Cohort</span>
                <span className="block font-normal text-muted-foreground capitalize">{unit}</span>
              </th>
              {Array.from({ length: periods }, (_, p) => (
                <th key={p} scope="col" className={cn("min-w-[3.75rem] px-1 pb-1 text-center align-bottom font-medium whitespace-nowrap text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", active?.col === p && "text-foreground")}>
                  {periodLabel(p)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{rows.map((row, ri) => (row.average ? null : renderRow(row, ri)))}</tbody>
          {rows[rows.length - 1]?.average && <tfoot>{renderRow(rows[rows.length - 1]!, rows.length - 1)}</tfoot>}
        </table>
      </div>
      <p id={`${uid}-hint`} className="sr-only">
        Each cell is the share of a cohort still active that many periods after joining. Arrow keys move between cells.
      </p>

      {legend && (
        <div role="img" aria-label="Shade from 0% to 100% still active" className="mt-1 flex items-center justify-end gap-1.5 text-[12px] leading-none text-muted-foreground">
          <span aria-hidden="true">0%</span>
          {MIX.map((_, i) => (
            <span key={i} aria-hidden="true" className="size-3 rounded-[3px]" style={{ background: fill(i) }} />
          ))}
          <span aria-hidden="true">100%</span>
        </div>
      )}

      <div ref={tipRef} aria-hidden="true" className={cn(TIP, active && pos ? "opacity-100" : "opacity-0")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
        {tipRow && shownTip && (
          <>
            <div className="font-medium">
              {tipRow.average ? "Average" : `Cohort ${tipRow.label}`}
              <span className="font-normal text-muted-foreground"> · {periodLabel(shownTip.col)}</span>
            </div>
            {tipData ? (
              <div className="mt-1 tabular-nums">
                <div className="font-medium">{pctText(tipData.pct)} active</div>
                <div className="text-muted-foreground">
                  {format(tipData.count)} of {format(tipRow.size)} {unit}
                </div>
              </div>
            ) : (
              <div className="mt-1 text-muted-foreground">Not reached yet</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default CohortRetention;

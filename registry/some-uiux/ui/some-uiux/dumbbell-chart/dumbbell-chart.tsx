"use client";
/** @registry name="dumbbell-chart" type="ui" title="Dumbbell Chart" description="A before and after value per row on a shared axis: a ring for before, a solid dot for after, the bar between them, the signed change beside it, sorting that glides, a tooltip on hover and keyboard focus, and every row read with its values." */
/* Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) kit/charts/dumbbell.tsx @89c1565. */

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent } from "react";
import { cn, focusRing, localRect } from "@/lib/some-uiux/utils";
import { niceTicks } from "@/components/ui/some-uiux/chart/chart-utils";

export interface DumbbellDatum {
  label: string;
  before: number;
  after: number;
  /** Unique key. Default: the label. */
  key?: string;
}

export interface DumbbellChartProps {
  data: DumbbellDatum[];
  /** Names the chart for assistive tech: "p95 latency per endpoint, before and after the release". */
  label: string;
  /** The two ends in the legend, the tooltip and for screen readers. Default "Before" / "After". */
  beforeLabel?: string;
  afterLabel?: string;
  /** A value as text on the axis, in the tooltip and for screen readers. Default: grouped numbers. */
  format?: (n: number) => string;
  /** Which way is good news, for the colour of the change: "down" for latency or cost. "none" keeps it neutral. Default "up". */
  goodWhen?: "up" | "down" | "none";
  /** "change" puts the best change first (by goodWhen); "after" the largest after value. Default "none": the order you pass. */
  sort?: "none" | "after" | "change";
  /** The change column as a percent of before, or as the difference in `format`. Default "percent". */
  change?: "percent" | "absolute";
  /** Start the axis at 0. Default false: the axis fits the values so the changes get the room. */
  zero?: boolean;
  /** Any CSS colour for the after dot and the bar. Default: the first chart colour. */
  color?: string;
  /** The Before / After key over the chart. Default true. */
  legend?: boolean;
  /** Shown when data is empty. Default "No data". */
  empty?: string;
  className?: string;
}

const groupFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n);
const MINUS = "\u2212";
/** The least distance between the before ring (14px) and the after dot (10px) centres: 4px of bar shows between them. */
const MIN_GAP = 16;
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max min-w-40 max-w-64 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** One row per item on a shared axis. One tab stop: Up and Down move between rows, each with its tooltip. */
export function DumbbellChart({
  data,
  label,
  beforeLabel = "Before",
  afterLabel = "After",
  format = groupFormat,
  goodWhen = "up",
  sort = "none",
  change = "percent",
  zero = false,
  color = "var(--chart-1, oklch(0.585 0.2 277))",
  legend = true,
  empty = "No data",
  className,
}: DumbbellChartProps) {
  const root = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [trackW, setTrackW] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [tab, setTab] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const sign = goodWhen === "down" ? -1 : 1;
  const rows = useMemo(() => {
    if (sort === "none") return data;
    return [...data].sort((a, b) => (sort === "after" ? b.after - a.after : sign * (b.after - b.before) - sign * (a.after - a.before)));
  }, [data, sort, sign]);

  const ticks = useMemo(() => {
    if (!data.length) return [0, 1];
    const vals = data.flatMap((d) => [d.before, d.after]);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const count = Math.max(2, Math.min(6, Math.floor((trackW || 320) / 72)));
    return zero ? niceTicks(Math.min(0, lo), hi, count) : niceTicks(lo - (hi - lo) * 0.08, hi + (hi - lo) * 0.08, count);
  }, [data, zero, trackW]);
  const d0 = ticks[0] ?? 0;
  const d1 = ticks[ticks.length - 1] ?? 1;
  const pct = (v: number) => ((v - d0) / (d1 - d0 || 1)) * 100;
  /**
   * The two ends in percent of the track. Ends closer than MIN_GAP px are pushed apart around their midpoint (kept inside
   * the track), so the ring, the dot and a short bar between them stay readable; the exact values are in the tooltip and
   * the row's name. Equal values stay concentric: the dot inside the ring means no change.
   */
  const spread = (a: number, b: number, diff: number): [number, number] => {
    if (trackW <= 0 || diff === 0) return [a, b];
    const gap = ((b - a) / 100) * trackW;
    if (Math.abs(gap) >= MIN_GAP) return [a, b];
    const half = (MIN_GAP / 2 / trackW) * 100;
    const dir = Math.sign(diff);
    const mid = Math.min(100 - half, Math.max(half, (a + b) / 2));
    return [mid - dir * half, mid + dir * half];
  };
  // Every nth tick keeps its label so neighbours never touch (a centred "600 ms" needs about 64 px).
  const labelEvery = trackW > 0 && ticks.length > 1 ? Math.max(1, Math.ceil(64 / (trackW / (ticks.length - 1)))) : 1;

  const changeOf = (d: DumbbellDatum) => {
    const diff = d.after - d.before;
    const good = goodWhen === "none" || diff === 0 ? null : (diff > 0) === (goodWhen === "up");
    const text = change === "percent" && d.before !== 0 ? `${Math.abs(Math.round((diff / Math.abs(d.before)) * 100))}%` : format(Math.abs(diff));
    const signed = diff === 0 ? text : `${diff > 0 ? "+" : MINUS}${text}`;
    const words = diff === 0 ? "No change" : `${diff > 0 ? "Up" : "Down"} ${text}`;
    return { diff, good, signed, words };
  };
  const describe = (d: DumbbellDatum) => `${d.label}. ${beforeLabel}: ${format(d.before)}. ${afterLabel}: ${format(d.after)}. ${changeOf(d).words}.`;

  // The track width sets how many ticks fit.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setTrackW(el.querySelector<HTMLElement>("[data-axis]")?.clientWidth ?? 0);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [data.length]);

  // Rows glide to their new place when the order changes (transform only; instant with reduced motion).
  const tops = useRef(new Map<string, number>());
  const order = rows.map((d) => d.key ?? d.label).join("\u0000");
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.querySelectorAll<HTMLElement>("[data-key]").forEach((li) => {
      const k = li.dataset.key!;
      const was = tops.current.get(k);
      const now = li.offsetTop;
      tops.current.set(k, now);
      if (was === undefined || was === now || still) return;
      li.animate([{ transform: `translateY(${was - now}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" });
    });
  }, [order]);

  const tabAt = Math.min(tab, Math.max(0, rows.length - 1));
  const raw = hover ?? focus;
  const active = !hidden && raw !== null && raw < rows.length ? raw : null;
  const [tipRow, setTipRow] = useState<DumbbellDatum | undefined>(undefined);
  const activeRow = active === null ? undefined : rows[active];
  if (activeRow && activeRow !== tipRow) setTipRow(activeRow);
  const anchor = activeRow ? (pct(activeRow.before) + pct(activeRow.after)) / 2 : null;

  useLayoutEffect(() => {
    const el = root.current;
    const t = tipRef.current;
    if (active === null || anchor === null || !el || !t) return;
    const track = el.querySelector<HTMLElement>(`[data-track="${active}"]`);
    if (!track) return;
    const r = localRect(track, el);
    const mid = r.left + (anchor / 100) * r.width;
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    const x = Math.max(0, Math.min(el.clientWidth - w, mid - w / 2));
    // Above the item, or below it when the viewport has no room above.
    const y = el.getBoundingClientRect().top + r.top - h - 2 >= 0 ? r.top - h - 2 : r.bottom + 2;
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, anchor, tipRow, trackW]);

  const focusRow = (i: number) => {
    setTab(i);
    root.current?.querySelector<HTMLElement>(`[data-row="${i}"]`)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLElement>, i: number) => {
    const last = rows.length - 1;
    if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setHidden(true);
      return;
    }
    const next = e.key === "ArrowDown" ? Math.min(last, i + 1) : e.key === "ArrowUp" ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    setHidden(false);
    focusRow(next);
  };

  if (!data.length) {
    return (
      <div role="img" aria-label={`${label}: no data`} className={cn("grid min-h-24 place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)}>
        {empty}
      </div>
    );
  }

  const grid = "grid grid-cols-[minmax(0,1fr)_4.25rem] @md:grid-cols-[minmax(6rem,11rem)_minmax(0,1fr)_4.75rem]";
  const tipChange = tipRow ? changeOf(tipRow) : null;
  const toneClass = (good: boolean | null) => (good === null ? "text-muted-foreground" : good ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400");

  return (
    <div ref={root} data-slot="dumbbell-chart" className={cn("@container relative w-full text-[13px]", className)} style={{ "--db-color": color } as CSSProperties}>
      {legend && (
        <div aria-hidden="true" className="mb-3 flex items-center justify-end gap-4 text-[12px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-full border-2 border-muted-foreground bg-card" />
            {beforeLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-(--db-color)" />
            {afterLabel}
          </span>
        </div>
      )}

      <ul
        role="list"
        aria-label={`${label}. ${beforeLabel} and ${afterLabel} per row; Up and Down arrows move between rows.`}
        className="flex flex-col"
        onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            setFocus(null);
            setHover(null);
        }}
      >
        {rows.map((d, i) => {
          const k = d.key ?? d.label;
          const [a, b] = spread(pct(d.before), pct(d.after), d.after - d.before);
          const c = changeOf(d);
          const on = active === i;
          return (
            <li key={k} data-key={k}>
              <div
                data-row={i}
                role="group"
                tabIndex={tabAt === i ? 0 : -1}
                aria-label={describe(d)}
                className={cn(grid, "items-center gap-x-3 rounded-md px-2 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", on && "bg-muted/70", focusRing)}
                onPointerEnter={() => {
                  setHidden(false);
                  setHover(i);
                }}
                onFocus={(e: FocusEvent<HTMLDivElement>) => {
                  setTab(i);
                  setHidden(false);
                  setFocus(e.currentTarget.matches(":focus-visible") ? i : null);
                }}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <span className="col-span-2 truncate pt-2 text-foreground @md:col-span-1 @md:pt-0">{d.label}</span>
                <span data-track={i} aria-hidden="true" className="relative h-9">
                  {ticks.map((t) => (
                    <span key={t} className="absolute inset-y-0 w-px bg-border" style={{ left: `${pct(t)}%` }} />
                  ))}
                  <span
                    className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[color-mix(in_oklab,var(--db-color)_38%,transparent)]"
                    style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(b - a)}%` }}
                  />
                  {/* The ring is larger than the dot: with little change the dot sits inside it instead of hiding it. */}
                  <span className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full border-2 border-muted-foreground bg-card" style={{ left: `${a}%` }} />
                  <span
                    className={cn("absolute top-1/2 size-2.5 -translate-1/2 rounded-full bg-(--db-color) transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", on && "scale-125")}
                    style={{ left: `${b}%` }}
                  />
                </span>
                <span aria-hidden="true" className={cn("text-right text-[12.5px] font-medium whitespace-nowrap tabular-nums", toneClass(c.good))}>
                  {c.signed}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <div aria-hidden="true" className={cn(grid, "mt-1 gap-x-3 px-2 text-[11.5px] text-muted-foreground tabular-nums")}>
        <span className="hidden @md:block" />
        <span data-axis className="relative h-4">
          {ticks.map((t, i) =>
            i % labelEvery === 0 ? (
              <span key={t} className={cn("absolute whitespace-nowrap", i === 0 ? "" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${pct(t)}%` }}>
                {format(t)}
              </span>
            ) : null,
          )}
        </span>
        <span />
      </div>

      <div ref={tipRef} aria-hidden="true" className={cn(TIP, active !== null && pos ? "opacity-100" : "opacity-0")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
        {tipRow && tipChange && (
          <>
            <div className="mb-1 truncate font-medium">{tipRow.label}</div>
            <div className="flex items-center gap-2">
              <span className="size-2 flex-none rounded-full border-[1.5px] border-muted-foreground" />
              <span className="text-muted-foreground">{beforeLabel}</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{format(tipRow.before)}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="size-2 flex-none rounded-full bg-(--db-color)" />
              <span className="text-muted-foreground">{afterLabel}</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{format(tipRow.after)}</span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 border-t border-border pt-1.5">
              <span className="text-muted-foreground">Change</span>
              <span className={cn("ml-auto pl-3 font-medium tabular-nums", toneClass(tipChange.good))}>{tipChange.signed}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default DumbbellChart;

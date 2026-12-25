"use client";
/** @registry name="category-bar" type="ui" title="Category Bar" description="One bar split into coloured ranges (score bands, a budget split, storage by type) with cumulative tick labels, a marker for the current value, a legend, and a tooltip for each range and the marker on hover and keyboard focus." */
/* Adapted from tremorlabs/tremor (Apache-2.0, © Tremor Labs) src/components/CategoryBar/CategoryBar.tsx @ca4d588. Modified by some-uiux. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface CategoryBarMarker {
  /** Where the marker sits, on the same scale as the values (0 to their sum). Clamped to the bar. */
  value: number;
  /** Its name in the tooltip and for screen readers: "Your score". Default "Marker". */
  label?: string;
}

export interface CategoryBarProps {
  /** The width of each range, left to right. Ranges of 0 are skipped. */
  values: number[];
  /** Names the bar for assistive tech: "Credit score bands". */
  label: string;
  /** One name per range, for the tooltip, the legend and screen readers. Default "Range 1", "Range 2"... */
  labels?: string[];
  /** One CSS colour per range. Default: the chart palette. */
  colors?: string[];
  marker?: CategoryBarMarker;
  /** The cumulative tick labels over the bar. Default true. */
  ticks?: boolean;
  /** A legend under the bar: a swatch, the name and the width of each range. Default false. */
  legend?: boolean;
  /** A number as text, on the ticks, in the tooltip and the legend. Default: integers, or one decimal. */
  format?: (n: number) => string;
  className?: string;
}

/** The chart palette: green, amber, red, the accent and a neutral, so score bands read good to bad by default. */
export const CATEGORY_BAR_COLORS = [
  "var(--chart-3, oklch(0.66 0.14 160))",
  "var(--chart-4, oklch(0.74 0.15 75))",
  "var(--chart-5, oklch(0.62 0.19 20))",
  "var(--chart-1, oklch(0.585 0.2 277))",
  "var(--chart-2, oklch(0.62 0 0))",
];

const defaultFormat = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
/** The gap a tick label needs from the one before it and from either end, in px. */
const TICK_GAP = 36;
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max max-w-60 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

interface Range {
  i: number;
  name: string;
  color: string;
  value: number;
  start: number;
  end: number;
}

/** A bar split into ranges. One tab stop: Left and Right walk the ranges and the marker, each with its tooltip. */
export function CategoryBar({ values, label, labels, colors = CATEGORY_BAR_COLORS, marker, ticks = true, legend = false, format = defaultFormat, className }: CategoryBarProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const [tipX, setTipX] = useState<number | null>(null);
  const [tipBelow, setTipBelow] = useState(false);

  const total = useMemo(() => values.reduce((s, v) => s + Math.max(0, v), 0), [values]);
  // The bar is only there with values to draw, which can come after mount.
  const drawn = total > 0;
  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawn]);

  const ranges = useMemo(() => {
    const out: Range[] = [];
    let start = 0;
    values.forEach((raw, i) => {
      const value = Math.max(0, raw);
      if (value > 0) out.push({ i, name: labels?.[i] ?? `Range ${i + 1}`, color: colors[i % colors.length] ?? "currentColor", value, start, end: start + value });
      start += value;
    });
    return out;
  }, [values, labels, colors]);

  const markerValue = marker ? Math.min(total, Math.max(0, marker.value)) : null;
  const markerRange = markerValue === null ? undefined : (ranges.find((r) => markerValue < r.end) ?? ranges[ranges.length - 1]);
  const markerName = marker?.label ?? "Marker";
  const pct = (v: number) => (total > 0 ? (v / total) * 100 : 0);

  // The keyboard stops in reading order: each range, with the marker right after the range it sits in.
  const stops = useMemo(() => {
    const out: ({ kind: "range"; range: Range } | { kind: "marker" })[] = [];
    for (const r of ranges) {
      out.push({ kind: "range", range: r });
      if (markerRange && r.i === markerRange.i) out.push({ kind: "marker" });
    }
    return out;
  }, [ranges, markerRange]);
  const markerStop = stops.findIndex((s) => s.kind === "marker");

  const raw = hover ?? focus;
  const active = !hidden && raw !== null && raw < stops.length ? raw : null;
  const stop = active === null ? undefined : stops[active];
  const activeRange = stop?.kind === "range" ? stop.range.i : null;
  const anchor = stop === undefined ? null : stop.kind === "marker" ? pct(markerValue ?? 0) : pct((stop.range.start + stop.range.end) / 2);

  useLayoutEffect(() => {
    const tip = tipRef.current;
    const el = root.current;
    if (anchor === null || !tip || !el) return;
    const w = tip.offsetWidth;
    const x = Math.max(0, Math.min(el.clientWidth - w, (anchor / 100) * width - w / 2));
    const t = track.current;
    const below = t ? t.getBoundingClientRect().top - tip.offsetHeight - 4 < 0 : false;
    setTipX((p) => (p === x ? p : x));
    setTipBelow(below);
  }, [anchor, width, stop]);

  const tickLabels = useMemo(() => {
    if (!ticks || total <= 0 || width <= 0) return [];
    const out: { v: number; x: number }[] = [];
    let last = 0;
    for (const r of ranges.slice(0, -1)) {
      const x = (r.end / total) * width;
      if (x - last >= TICK_GAP && width - x >= TICK_GAP) {
        out.push({ v: r.end, x });
        last = x;
      }
    }
    return out;
  }, [ticks, total, width, ranges]);

  const describe = (s: (typeof stops)[number]) =>
    s.kind === "marker" ? `${markerName}: ${format(markerValue ?? 0)}${markerRange ? `, in ${markerRange.name}` : ""}` : `${s.range.name}: ${format(s.range.start)} to ${format(s.range.end)}, ${Math.round(pct(s.range.value))}% of the bar`;
  const summary = `${label}. ${ranges.map((r) => `${r.name} ${format(r.start)} to ${format(r.end)}`).join("; ")}.${markerValue !== null ? ` ${describe({ kind: "marker" })}.` : ""} Left and Right arrows read each range.`;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = stops.length - 1;
    const cur = focus ?? -1;
    const next = e.key === "ArrowRight" ? Math.min(last, cur + 1) : e.key === "ArrowLeft" ? Math.max(0, cur - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setHidden(true);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    setHidden(false);
    setFocus(next);
  };

  if (!ranges.length) {
    return (
      <div role="img" aria-label={`${label}: no data`} className={cn("grid h-16 place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)}>
        No data
      </div>
    );
  }

  return (
    <div ref={root} data-slot="category-bar" className={cn("relative w-full", className)}>
      {ticks && (
        <div aria-hidden="true" className="relative h-4 text-[12px] leading-4 text-muted-foreground tabular-nums">
          <span className="absolute left-0">{format(0)}</span>
          {tickLabels.map((t) => (
            <span key={t.v} className="absolute -translate-x-1/2" style={{ left: t.x }}>
              {format(t.v)}
            </span>
          ))}
          <span className="absolute right-0">{format(total)}</span>
        </div>
      )}

      <div
        ref={track}
        role="img"
        tabIndex={0}
        aria-label={summary}
        aria-describedby={`${uid}-live`}
        className={cn("relative flex h-6 w-full items-center gap-0.5 rounded-sm", focusRing)}
        onKeyDown={onKeyDown}
        onFocus={(e) => {
          setHidden(false);
          // Keyboard focus shows the first range at once; a click leaves it to the pointer.
          if (e.currentTarget.matches(":focus-visible")) setFocus((f) => f ?? 0);
        }}
        onBlur={() => {
          setFocus(null);
          setHover(null);
        }}
        onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
      >
        {ranges.map((r, k) => (
          <div
            key={r.i}
            className="flex h-full min-w-0 items-center"
            style={{ flex: `${r.value} 1 0%` }}
            onPointerEnter={() => {
              setHidden(false);
              setHover(stops.findIndex((s) => s.kind === "range" && s.range.i === r.i));
            }}
          >
            <span
              className={cn(
                "h-2 w-full transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                k === 0 && "rounded-l-full",
                k === ranges.length - 1 && "rounded-r-full",
                activeRange !== null && activeRange !== r.i && "opacity-35",
              )}
              style={{ background: r.color }}
            />
          </div>
        ))}

        {markerValue !== null && (
          <div
            className="absolute inset-y-0 flex w-6 -translate-x-1/2 items-center justify-center"
            style={{ left: `${pct(markerValue)}%` }}
            onPointerEnter={() => {
              setHidden(false);
              setHover(markerStop);
            }}
          >
            <span
              className={cn("h-4 w-1 rounded-full transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", active === markerStop && "scale-y-125")}
              style={{ background: markerRange?.color ?? "var(--foreground)", boxShadow: "0 0 0 2px var(--cb-bg, var(--card))" }}
            />
          </div>
        )}
      </div>

      {legend && (
        <ul aria-label={`${label}, legend`} className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px]" onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}>
          {ranges.map((r) => (
            <li
              key={r.i}
              className={cn("flex items-center gap-1.5 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", activeRange !== null && activeRange !== r.i && "opacity-55")}
              onPointerEnter={() => {
                setHidden(false);
                setHover(stops.findIndex((s) => s.kind === "range" && s.range.i === r.i));
              }}
            >
              <span aria-hidden="true" className="size-2 flex-none rounded-[3px]" style={{ background: r.color }} />
              <span className="text-foreground">{r.name}</span>
              <span className="text-muted-foreground tabular-nums">{format(r.value)}</span>
            </li>
          ))}
        </ul>
      )}

      <div id={`${uid}-live`} className="sr-only" aria-live="polite">
        {focus !== null && stops[focus] ? describe(stops[focus]) : ""}
      </div>

      <div
        ref={tipRef}
        aria-hidden="true"
        className={cn(TIP, stop && tipX !== null ? "opacity-100" : "opacity-0")}
        style={{ transform: tipBelow ? `translate(${tipX ?? 0}px, calc(${ticks ? "1rem" : "0px"} + 1.5rem + 4px))` : `translate(${tipX ?? 0}px, calc(${ticks ? "1rem" : "0px"} - 100% - 4px))` }}
      >
        {stop?.kind === "range" && (
          <>
            <div className="flex items-center gap-2 font-medium">
              <span className="size-2 flex-none rounded-[3px]" style={{ background: stop.range.color }} />
              {stop.range.name}
            </div>
            <div className="mt-1 flex items-center gap-3 tabular-nums">
              <span>
                {format(stop.range.start)} to {format(stop.range.end)}
              </span>
              <span className="ml-auto text-muted-foreground">{Math.round(pct(stop.range.value))}%</span>
            </div>
          </>
        )}
        {stop?.kind === "marker" && (
          <>
            <div className="font-medium">{markerName}</div>
            <div className="mt-1 flex items-center gap-3 tabular-nums">
              <span>{format(markerValue ?? 0)}</span>
              {markerRange && <span className="ml-auto text-muted-foreground">{markerRange.name}</span>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default CategoryBar;

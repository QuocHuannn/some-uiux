"use client";
/** @registry name="horizon-chart" type="block" title="Horizon Chart" description="Many daily series as thin folded rows: each row cuts its curve into bands of rising strength, with separate hues for above and below its baseline, so many series fit where a couple of line charts would. One crosshair reads all rows on a single day, rows re-sort alphabetically, by biggest swing or by the newest value and glide into place, the band count folds every row together on one spring, and a colour scale explains the bands. One tab stop with arrow keys, a live region and a screen-reader table." */

/*
 * Horizon Chart. Every row builds two area paths (above and below) a single time, in a box n - 1 wide and 1 tall (clamped to the
 * extent), each referenced by four layers per side. Layer k is the same area scaled up by the band count from
 * the row's bottom and moved down k row heights, so it shows exactly the slice between k / bands and (k + 1) / bands
 * of the extent; the row clips the rest. Stacked layers get opacities that add up to a stronger colour per band. The
 * band count is one spring whose value is written to custom properties on the root (scale and four opacities), so
 * every layer in every row folds together on transform and opacity alone and nothing is rebuilt. Sorting glides rows
 * with useFlip. The crosshair is a full-width layer translated by a share of its width; it appears in place and then
 * glides. Reduced motion: fold, reorder and crosshair are instant.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { createSpring, useFlip, type SpringHandle } from "@/lib/some-uiux/motion";
import { SegmentedControl } from "../segmented-control";
import { SERIES_COLORS } from "../chart/chart-utils";
import { ChartDataTable, MORPH_SPRING, PLOT_FOCUS } from "../chart/chart-parts";
import { bandStrengths, defaultExtent, extremes, layerOpacities, sidePath, sortRows, type HorizonBands, type HorizonDay, type HorizonSeries, type HorizonSort } from "./horizon-chart-utils";

export type { HorizonBands, HorizonDay, HorizonSeries, HorizonSort } from "./horizon-chart-utils";

export interface HorizonChartProps {
  /** One row per series, values signed against the row's own baseline. */
  series: HorizonSeries[];
  /** The shared x axis, oldest first, one per value. */
  days: HorizonDay[];
  /** Labels under the plot, each at a day index. */
  ticks?: { index: number; label: string }[];
  title?: ReactNode;
  description?: ReactNode;
  /** What the values are measured against, for the caption and screen readers: "forecast". */
  baselineLabel?: string;
  sort?: HorizonSort;
  defaultSort?: HorizonSort;
  onSortChange?: (sort: HorizonSort) => void;
  bands?: HorizonBands;
  defaultBands?: HorizonBands;
  onBandsChange?: (bands: HorizonBands) => void;
  /** How far from the baseline all bands are full. Default: the biggest distance in the data, up to the next multiple of 12. */
  extent?: number;
  /** Values in rows, the scale and read aloud. Default: signed whole percent with a true minus. */
  formatValue?: (v: number) => string;
  /** The crosshair's day, or null when it clears. */
  onDayChange?: (index: number | null) => void;
  className?: string;
}

const ABOVE = SERIES_COLORS[0]!;
const BELOW = SERIES_COLORS[3]!;
const LAYERS = [0, 1, 2, 3];
const signedPct = (v: number) => {
  const r = Math.round(v);
  return `${r < 0 ? "\u2212" : r > 0 ? "+" : ""}${Math.abs(r)}%`;
};
const SORTS: { value: HorizonSort; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "peak", label: "Swing" },
  { value: "latest", label: "Latest" },
];
const BAND_OPTIONS = [1, 2, 3, 4].map((b) => ({ value: String(b), label: String(b) }));

/** CSS variables for a band count: the scale of every layer and the four layer opacities. */
const foldVars = (bands: number) => {
  const o = layerOpacities(bands);
  return { "--su-hz-b": bands.toFixed(4), "--su-hz-o0": o[0], "--su-hz-o1": o[1], "--su-hz-o2": o[2], "--su-hz-o3": o[3] } as Record<string, string | number | undefined>;
};

/** A horizon chart: many series as folded rows with a synced crosshair, sorting and an animated band count. */
export function HorizonChart({
  series,
  days,
  ticks = [],
  title = "Orders against forecast",
  description,
  baselineLabel = "forecast",
  sort: sortProp,
  defaultSort = "peak",
  onSortChange,
  bands: bandsProp,
  defaultBands = 3,
  onBandsChange,
  extent: extentProp,
  formatValue = signedPct,
  onDayChange,
  className,
}: HorizonChartProps) {
  const uid = useId();
  const [ownSort, setOwnSort] = useState(defaultSort);
  const [ownBands, setOwnBands] = useState<HorizonBands>(defaultBands);
  const sort = sortProp ?? ownSort;
  const bands = bandsProp ?? ownBands;
  const extent = extentProp ?? defaultExtent(series);
  const step = extent / bands;
  const n = days.length;
  const last = n - 1;
  const rows = useMemo(() => sortRows(series, sort), [series, sort]);
  const paths = useMemo(() => new Map(series.map((s) => [s.id, { up: sidePath(s.values, extent, 1), down: sidePath(s.values, extent, -1) }])), [series, extent]);

  // The band count folds on one spring that writes custom properties on the root: no React render per frame.
  const root = useRef<HTMLElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  // The first render's fold, printed into the style; React never rewrites it, so the spring owns the variables after mount.
  const [firstFold] = useState(() => foldVars(bands) as CSSProperties);
  useLayoutEffect(() => {
    const write = (b: number) => {
      const el = root.current;
      if (!el) return;
      for (const [k, v] of Object.entries(foldVars(b))) el.style.setProperty(k, String(v));
    };
    if (!spring.current) {
      spring.current = createSpring(bands, { config: MORPH_SPRING, onUpdate: write });
      write(bands);
    } else spring.current.set(bands);
  }, [bands]);
  useEffect(() => () => spring.current?.stop(), []);

  const rowsEl = useRef<HTMLDivElement>(null);
  useFlip(rowsEl);

  const [index, setIndexState] = useState<number | null>(null);
  const [instant, setInstant] = useState(true);
  const [announce, setAnnounce] = useState("");
  const day = index ?? last;
  const setIndex = (next: number | null, spoken = false) => {
    if (next !== null) next = Math.min(last, Math.max(0, next));
    if (next === index) return;
    setInstant(index === null || next === null);
    setIndexState(next);
    onDayChange?.(next);
    if (spoken && next !== null && series.length) {
      const byValue = [...series].sort((a, b) => (b.values[next!] ?? 0) - (a.values[next!] ?? 0));
      const hi = byValue[0]!;
      const lo = byValue[byValue.length - 1]!;
      setAnnounce(`${days[next]?.long}. Highest ${hi.name}, ${formatValue(hi.values[next] ?? 0)}. Lowest ${lo.name}, ${formatValue(lo.values[next] ?? 0)}.`);
    }
  };
  const plotRef = useRef<HTMLDivElement>(null);
  const fromPointer = (e: PointerEvent) => {
    const r = plotRef.current?.getBoundingClientRect();
    if (!r) return null;
    return Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width))) * last);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!n) return;
    if (e.key === "Escape") {
      if (index !== null) {
        e.preventDefault();
        setIndex(null);
        setAnnounce(`Showing the latest day, ${days[last]?.long}.`);
      }
      return;
    }
    const at = index ?? last;
    const jump = e.shiftKey ? 7 : 1;
    const moves: Record<string, number> = { ArrowLeft: at - jump, ArrowRight: at + jump, Home: 0, End: last };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setIndex(moves[e.key]!, true);
  };

  const pickSort = (v: string) => {
    const s = v as HorizonSort;
    if (sortProp === undefined) setOwnSort(s);
    onSortChange?.(s);
    setAnnounce(`Rows sorted by ${s === "peak" ? "largest swing" : s === "latest" ? "latest value" : "name"}.`);
  };
  const pickBands = (v: string) => {
    const b = Number(v) as HorizonBands;
    if (bandsProp === undefined) setOwnBands(b);
    onBandsChange?.(b);
    setAnnounce(b === 1 ? "One band: plain areas." : `${b} bands of ${formatValue(extent / b).replace(/^\+/, "")} each.`);
  };

  const xPct = (day / Math.max(1, last)) * 100;
  const glide = instant ? "transition-none" : "transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none";
  const empty = series.length === 0 || n < 2;
  const stepText = formatValue(step).replace(/^\+/, "");
  const scaleSteps = Array.from({ length: bands }, (_, k) => k);
  const strengths = bandStrengths(bands);
  const tone = (side: 1 | -1, k: number) => `color-mix(in oklab, ${side > 0 ? ABOVE : BELOW} ${Math.round(strengths[k]! * 100)}%, var(--card))`;

  return (
    <section ref={root} aria-labelledby={`${uid}-title`} className={cn("@container w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)} style={firstFold}>
      <div className="flex flex-col gap-3 px-4 pt-4 @md:px-5 @md:pt-5">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex w-full items-center gap-2 @lg:w-auto">
            <span className="w-11 flex-none text-[12.5px] text-muted-foreground @lg:w-auto">Sort</span>
            <SegmentedControl aria-label="Sort rows" size="sm" value={sort} onValueChange={pickSort} options={SORTS} className="flex-1 @lg:flex-none [&_button]:pointer-coarse:min-h-10" />
          </div>
          <div className="flex w-full items-center gap-2 @lg:w-auto">
            <span className="w-11 flex-none text-[12.5px] text-muted-foreground @lg:w-auto">Bands</span>
            <SegmentedControl aria-label="Bands per row" size="sm" value={String(bands)} onValueChange={pickBands} options={BAND_OPTIONS} className="flex-1 @lg:flex-none [&_button]:min-w-8 [&_button]:pointer-coarse:min-h-10" />
          </div>
        </div>
        {!empty && (
          <div className="grid gap-x-6 gap-y-3 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] @2xl:items-end">
            <div>
              <p className="text-[14px] leading-5 font-medium">{days[day]?.long}</p>
              <p className="text-[12.5px] text-muted-foreground">{index === null ? "Latest day" : "Selected day"}</p>
            </div>
            <div>
              <div role="img" aria-label={`Colour scale: ${bands} ${bands === 1 ? "band" : "bands"} below and above the ${baselineLabel}, ${stepText} each, from ${formatValue(-extent)} to ${formatValue(extent)}.`} className="flex h-2.5 gap-0.5">
                {[...scaleSteps].reverse().map((k) => (
                  <span key={`b${k}`} className="flex-1 rounded-[2px]" style={{ background: tone(-1, k) }} />
                ))}
                <span className="w-px self-stretch bg-foreground/50" />
                {scaleSteps.map((k) => (
                  <span key={`a${k}`} className="flex-1 rounded-[2px]" style={{ background: tone(1, k) }} />
                ))}
              </div>
              <div aria-hidden="true" className="mt-1 flex justify-between text-[11.5px] text-muted-foreground tabular-nums">
                <span>{formatValue(-extent)}</span>
                <span>Below</span>
                <span>0</span>
                <span>Above</span>
                <span>{formatValue(extent)}</span>
              </div>
            </div>
            <p className="text-[12.5px] text-muted-foreground @2xl:col-span-2">
              {bands === 1 ? `Each row is a plain area against the ${baselineLabel}.` : `Each row folds into ${bands} bands of ${stepText}.`} Stronger colour means further from the {baselineLabel}.
            </p>
          </div>
        )}
      </div>

      {empty ? (
        <p className="m-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground @md:m-5">No series to show yet.</p>
      ) : (
        <div
          role="group"
          tabIndex={0}
          aria-roledescription="horizon chart"
          aria-label={`${typeof title === "string" ? title : "Horizon chart"}. Left and right arrows move the crosshair one day, with Shift one week.`}
          onKeyDown={onKeyDown}
          onFocus={(e) => e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && index === null && setIndex(last, true)}
          onBlur={() => setIndex(null)}
          className={cn("relative mt-4 border-t border-border px-4 pt-2 pb-3 @md:px-5", PLOT_FOCUS)}
        >
          <div className="relative grid grid-cols-[5.5rem_minmax(0,1fr)_3rem] gap-x-3 @lg:grid-cols-[7.5rem_minmax(0,1fr)_3.5rem]">
            <div ref={rowsEl} className="col-span-3 grid grid-cols-subgrid">
              {rows.map((s) => {
                const p = paths.get(s.id)!;
                const v = s.values[day] ?? 0;
                return (
                  <div key={s.id} data-su-flip={s.id} className="col-span-3 grid grid-cols-subgrid items-center border-b border-border/70 py-1 last:border-b-0">
                    <span className="truncate text-[12.5px] text-muted-foreground @lg:text-[13px]" aria-hidden="true">
                      {s.name}
                    </span>
                    <span className="relative block h-7 overflow-hidden rounded-[3px] bg-[color-mix(in_oklab,var(--foreground)_4%,transparent)]" aria-hidden="true">
                      <svg width="0" height="0" className="absolute">
                        <defs>
                          <path id={`${uid}-${s.id}-u`} d={p.up} />
                          <path id={`${uid}-${s.id}-d`} d={p.down} />
                        </defs>
                      </svg>
                      {([1, -1] as const).map((side) =>
                        LAYERS.map((k) => (
                          <span
                            key={`${side}${k}`}
                            className="absolute inset-0 origin-bottom"
                            style={{ transform: `translateY(${k * 100}%) scaleY(var(--su-hz-b))`, opacity: `var(--su-hz-o${k})` }}
                          >
                            <svg viewBox={`0 0 ${last} 1`} preserveAspectRatio="none" className="block size-full">
                              <use href={`#${uid}-${s.id}-${side > 0 ? "u" : "d"}`} fill={side > 0 ? ABOVE : BELOW} />
                            </svg>
                          </span>
                        )),
                      )}
                    </span>
                    <span className="text-right text-[12.5px] tabular-nums @lg:text-[13px]" aria-hidden="true">
                      {formatValue(v)}
                    </span>
                  </div>
                );
              })}
            </div>
            {/* The crosshair and the hit area cover the plot column of every row (an absolute grid child fills its column). */}
            <div className="pointer-events-none absolute inset-0 col-start-2" aria-hidden="true">
              <div className={cn("absolute inset-0", glide, index === null && "opacity-0")} style={{ transform: `translateX(${xPct}%)` }}>
                <span className="absolute inset-y-0 left-0 w-px -translate-x-1/2 bg-foreground/70" />
              </div>
            </div>
            <div
              ref={plotRef}
              className="absolute inset-0 col-start-2 touch-pan-y"
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" || e.buttons) setIndex(fromPointer(e));
              }}
              onPointerDown={(e) => {
                if (e.pointerType !== "mouse") setIndex(fromPointer(e));
              }}
              onPointerLeave={(e) => e.pointerType === "mouse" && setIndex(null)}
            />
          </div>
          <div aria-hidden="true" className="grid grid-cols-[5.5rem_minmax(0,1fr)_3rem] gap-x-3 @lg:grid-cols-[7.5rem_minmax(0,1fr)_3.5rem]">
            <div className="relative col-start-2 h-6 border-t border-border">
              {ticks.map((t) => (
                <span key={t.index} className="absolute top-1 border-l border-border pl-1 text-[11.5px] leading-4 text-muted-foreground" style={{ left: `${(t.index / Math.max(1, last)) * 100}%` }}>
                  {t.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      {!empty && (
        <ChartDataTable
          caption={`${typeof title === "string" ? title : "Horizon chart"}, against the ${baselineLabel}`}
          head={["Series", `Latest, ${days[last]?.short}`, "Highest", "Lowest"]}
          rows={rows.map((s) => {
            const x = extremes(s.values);
            return { key: s.id, cells: [s.name, formatValue(s.values[last] ?? 0), `${formatValue(x.hi)} on ${days[x.hiAt]?.short}`, `${formatValue(x.lo)} on ${days[x.loAt]?.short}`] };
          })}
        />
      )}
    </section>
  );
}

export default HorizonChart;

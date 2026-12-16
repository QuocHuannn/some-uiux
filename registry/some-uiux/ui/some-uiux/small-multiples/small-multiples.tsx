"use client";
/** @registry name="small-multiples" type="block" title="Small Multiples" description="A grid of small line charts built to be read together: one crosshair moves through every panel at once, the y scale switches between each panel's own range and one range from zero with every axis and line springing to it, panels re-sort by the newest value, by growth or alphabetically and glide to their cells, the combined total runs as a dashed line behind each panel, and flat trends can be dimmed. One tab stop with arrow keys, a live region and a screen-reader table." */

/*
 * Small Multiples. Each panel is an SVG in a fixed 100 x 100 box stretched to the plot with non-scaling strokes, so a
 * resize never rebuilds geometry. The y domain of every panel (its own range, or zero to the largest value of all) is
 * interpolated on one critically damped spring when the scale switches; lines, areas, gridlines and the tick labels
 * all read the drawn domain, and the outgoing ticks fade while the incoming ones arrive. Sorting reorders the grid and
 * useFlip glides each panel (with its hairlines, which are its own borders) to its new cell. The crosshair is a
 * full-size layer translated by a share of its own width, with a CSS transition that is switched off for the frame it
 * appears, so it shows up in place and then glides; the dot rides a second layer the same way. Reduced motion: the
 * rescale, reorder and crosshair are instant.
 */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useFlip } from "@/lib/some-uiux/motion";
import { SegmentedControl } from "../segmented-control";
import { Switch } from "../switch";
import { SERIES_COLORS, compact } from "../chart/chart-utils";
import { ChartDataTable, PLOT_FOCUS, playSpring } from "../chart/chart-parts";
import { growthOf, ownDomain, sharedDomain, sortSeries, ticksIn, yPct, type Domain, type SmallMultiplesPeriod, type SmallMultiplesScale, type SmallMultiplesSeries, type SmallMultiplesSort } from "./small-multiples-utils";

export type { SmallMultiplesPeriod, SmallMultiplesScale, SmallMultiplesSeries, SmallMultiplesSort } from "./small-multiples-utils";

export interface SmallMultiplesProps {
  /** One panel per series; every series has one value per period. */
  series: SmallMultiplesSeries[];
  periods: SmallMultiplesPeriod[];
  title?: ReactNode;
  description?: ReactNode;
  /** Name of one panel's line in the key: "Product line". */
  seriesLabel?: string;
  sort?: SmallMultiplesSort;
  defaultSort?: SmallMultiplesSort;
  onSortChange?: (sort: SmallMultiplesSort) => void;
  scale?: SmallMultiplesScale;
  defaultScale?: SmallMultiplesScale;
  onScaleChange?: (scale: SmallMultiplesScale) => void;
  dimFlat?: boolean;
  defaultDimFlat?: boolean;
  onDimFlatChange?: (dim: boolean) => void;
  /** Growth under this absolute share is a flat trend. Default 0.05. */
  flatThreshold?: number;
  /** Periods between the latest value and the one growth is measured from. Default 12. */
  growthLag?: number;
  /** Values in panel headings, the readout and read aloud. Default: compact numbers. */
  formatValue?: (v: number) => string;
  /** Tick labels in each panel's gutter. Default: formatValue. */
  formatTick?: (v: number) => string;
  /** The crosshair's period, or null when it clears. */
  onIndexChange?: (index: number | null) => void;
  className?: string;
}

const MINUS = "\u2212";
const INK = SERIES_COLORS[0]!;
const pctText = (g: number) => `${g < 0 ? MINUS : "+"}${Math.abs(g * 100).toFixed(1)}%`;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const SORTS: { value: SmallMultiplesSort; label: string }[] = [
  { value: "latest", label: "Largest" },
  { value: "growth", label: "Change" },
  { value: "name", label: "A\u2013Z" },
];
const SCALES: { value: SmallMultiplesScale; label: string }[] = [
  { value: "independent", label: "Own range" },
  { value: "shared", label: "Shared" },
];

function TrendIcon({ dir }: { dir: "up" | "down" | "flat" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 flex-none">
      <path d={dir === "up" ? "M3 9 9 3M4.5 3H9v4.5" : dir === "down" ? "M3 3l6 6M9 4.5V9H4.5" : "M2.5 6h7"} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A trellis of small line charts with a synced crosshair, a springing y scale, FLIP sorting and dimmed flat trends. */
export function SmallMultiples({
  series,
  periods,
  title = "Revenue by product line",
  description,
  seriesLabel = "Series",
  sort: sortProp,
  defaultSort = "latest",
  onSortChange,
  scale: scaleProp,
  defaultScale = "independent",
  onScaleChange,
  dimFlat: dimProp,
  defaultDimFlat = true,
  onDimFlatChange,
  flatThreshold = 0.05,
  growthLag = 12,
  formatValue = compact,
  formatTick,
  onIndexChange,
  className,
}: SmallMultiplesProps) {
  const uid = useId();
  const [ownSort, setOwnSort] = useState(defaultSort);
  const [ownScale, setOwnScale] = useState(defaultScale);
  const [ownDim, setOwnDim] = useState(defaultDimFlat);
  const sort = sortProp ?? ownSort;
  const scale = scaleProp ?? ownScale;
  const dim = dimProp ?? ownDim;
  const tick = formatTick ?? formatValue;
  const n = periods.length;
  const last = n - 1;

  const ordered = useMemo(() => sortSeries(series, sort, growthLag), [series, sort, growthLag]);
  const totals = useMemo(() => periods.map((_, i) => series.reduce((s, x) => s + (x.values[i] ?? 0), 0)), [series, periods]);
  const ghostDomain = useMemo(() => (totals.length ? ownDomain(totals) : ([0, 1] as Domain)), [totals]);
  const targets = useMemo(() => {
    const shared = sharedDomain(series);
    return new Map(series.map((s) => [s.id, scale === "shared" ? shared : ownDomain(s.values)] as const));
  }, [series, scale]);

  // Domains glide on one spring from what is drawn to the new scale; outgoing ticks fade as the new ones arrive.
  const [morph, setMorph] = useState({ from: targets, to: targets, t: 1 });
  const drawnRef = useRef(targets);
  useEffect(() => {
    const from = new Map(drawnRef.current);
    if (drawnRef.current === targets) return;
    return playSpring((t) => {
      const next = new Map<string, Domain>();
      for (const [id, b] of targets) {
        const a = from.get(id) ?? b;
        next.set(id, [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
      }
      drawnRef.current = t >= 1 ? targets : next;
      setMorph({ from, to: targets, t });
    });
  }, [targets]);
  const domainOf = (id: string): Domain => {
    const b = morph.to.get(id) ?? targets.get(id) ?? [0, 1];
    const a = morph.from.get(id) ?? b;
    return morph.t >= 1 ? b : [lerp(a[0], b[0], morph.t), lerp(a[1], b[1], morph.t)];
  };

  const grid = useRef<HTMLDivElement>(null);
  useFlip(grid);

  // The synced crosshair: null shows the latest values. `instant` skips the glide for the frame it appears.
  const [index, setIndexState] = useState<number | null>(null);
  const [instant, setInstant] = useState(true);
  const [announce, setAnnounce] = useState("");
  // Clamped, so a crosshair left on a later period stays valid when the data gets shorter.
  const shownIndex = Math.min(index ?? last, last);
  const setIndex = (next: number | null, spoken = false) => {
    if (next !== null) next = Math.min(last, Math.max(0, next));
    if (next === index) return;
    setInstant(index === null || next === null);
    setIndexState(next);
    onIndexChange?.(next);
    if (spoken && next !== null) {
      const top = [...series].sort((a, b) => (b.values[next!] ?? 0) - (a.values[next!] ?? 0))[0];
      setAnnounce(`${periods[next]?.long}. Total ${formatValue(totals[next] ?? 0)}.${top ? ` Highest: ${top.name}, ${formatValue(top.values[next] ?? 0)}.` : ""}`);
    }
  };
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * last);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!n) return;
    if (e.key === "Escape") {
      if (index !== null) {
        e.preventDefault();
        setIndex(null);
        setAnnounce(`Showing the latest values, ${periods[last]?.long}.`);
      }
      return;
    }
    const at = shownIndex;
    const moves: Record<string, number> = { ArrowLeft: at - 1, ArrowRight: at + 1, PageUp: at - 12, PageDown: at + 12, Home: 0, End: last };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setIndex(moves[e.key]!, true);
  };

  const pickSort = (v: string) => {
    const s = v as SmallMultiplesSort;
    if (sortProp === undefined) setOwnSort(s);
    onSortChange?.(s);
    setAnnounce(`Sorted by ${s === "latest" ? "latest value" : s}.`);
  };
  const pickScale = (v: string) => {
    const s = v as SmallMultiplesScale;
    if (scaleProp === undefined) setOwnScale(s);
    onScaleChange?.(s);
    setAnnounce(s === "shared" ? "Shared scale from zero: panels compare size." : "Each panel on its own range: panels compare shape.");
  };
  const flipDim = (on: boolean) => {
    if (dimProp === undefined) setOwnDim(on);
    onDimFlatChange?.(on);
    const flat = series.filter((s) => Math.abs(growthOf(s.values, growthLag).growth) < flatThreshold).length;
    setAnnounce(on ? `${flat} flat ${flat === 1 ? "trend" : "trends"} dimmed.` : "Flat trends shown at full strength.");
  };

  const pts = (values: number[], d: Domain) => values.map((v, i) => `${((i / Math.max(1, last)) * 100).toFixed(2)},${yPct(v, d).toFixed(2)}`).join(" ");
  const xPct = (shownIndex / Math.max(1, last)) * 100;
  const glide = instant ? "transition-none" : "transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none";
  const empty = series.length === 0 || n === 0;

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <div className="flex flex-col gap-3 px-4 pt-4 @md:px-5 @md:pt-5">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <SegmentedControl aria-label="Sort panels" size="sm" value={sort} onValueChange={pickSort} options={SORTS} className="w-full @lg:w-auto [&_button]:pointer-coarse:min-h-10" />
          <SegmentedControl aria-label="Y scale" size="sm" value={scale} onValueChange={pickScale} options={SCALES} className="w-full @lg:w-auto [&_button]:pointer-coarse:min-h-10" />
          <Switch checked={dim} onCheckedChange={flipDim} label="Fade steady panels" className="text-[13px]" />
        </div>
        {!empty && (
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 pt-1">
            <p className="flex items-baseline gap-2 text-[14px]">
              <span className="font-medium">{periods[shownIndex]?.long}</span>
              <span className="text-[12.5px] text-muted-foreground">{index === null ? "Most recent" : "Picked"}</span>
              <span className="ml-2 text-[12.5px] text-muted-foreground">Total</span>
              <span className="font-medium tabular-nums">{formatValue(totals[shownIndex] ?? 0)}</span>
            </p>
            <p aria-hidden="true" className="flex items-center gap-3 text-[12px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3.5 rounded-full" style={{ background: INK }} />
                {seriesLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 border-t border-dashed border-muted-foreground" />
                Sum of all, rescaled
              </span>
            </p>
          </div>
        )}
      </div>

      {empty ? (
        <p className="m-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground @md:m-5">No series to compare yet.</p>
      ) : (
        <div
          role="group"
          tabIndex={0}
          aria-roledescription="small multiples"
          aria-label={`${typeof title === "string" ? title : "Small multiples"}. Left and right arrows move the crosshair through ${periods[0]?.long} to ${periods[last]?.long} in every panel.`}
          onKeyDown={onKeyDown}
          onFocus={(e) => e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && index === null && setIndex(last, true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setIndex(null)}
          className={cn("relative mt-4 border-t border-border", PLOT_FOCUS)}
        >
          <div className="overflow-hidden">
            <div ref={grid} className="-mr-px -mb-px grid grid-cols-2 @min-[640px]:grid-cols-4">
              {ordered.map((s) => {
                const d = domainOf(s.id);
                const { growth, from } = growthOf(s.values, growthLag);
                const flat = Math.abs(growth) < flatThreshold;
                const dir = flat ? "flat" : growth > 0 ? "up" : "down";
                const v = s.values[shownIndex] ?? 0;
                // Outgoing ticks stay only while they are still spread apart on the drawn domain (squashed labels would overlap).
                const leaving = morph.t < 1 ? ticksIn(morph.from.get(s.id) ?? d) : [];
                const oldTicks = leaving.every((t, i) => i === 0 || Math.abs(yPct(t, d) - yPct(leaving[i - 1]!, d)) >= 18) ? leaving : [];
                const newTicks = ticksIn(morph.to.get(s.id) ?? d);
                // Incoming labels fade in as they spread apart, so they never overlap while the domain is still squashed.
                const gap = newTicks.reduce((m, t, i) => (i === 0 ? m : Math.min(m, Math.abs(yPct(t, d) - yPct(newTicks[i - 1]!, d)))), 100);
                const arrive = morph.t * Math.min(1, Math.max(0, (gap - 14) / 6));
                return (
                  <div key={s.id} data-su-flip={s.id} className="min-w-0 border-r border-b border-border bg-card">
                    <div className={cn("px-3 pt-3 pb-2.5 transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none @md:px-4", dim && flat && "text-muted-foreground")}>
                      <p aria-hidden="true" className="truncate text-[13px] leading-5 font-medium">
                        {s.name}
                      </p>
                      <p aria-hidden="true" className="text-[17px] leading-6 font-medium tracking-[-0.01em] tabular-nums">
                        {formatValue(v)}
                      </p>
                      <p aria-hidden="true" className="flex min-w-0 items-center gap-1 text-[12px] leading-5 text-muted-foreground">
                        <TrendIcon dir={dir} />
                        <span className="truncate">
                          {flat ? "Steady, " : ""}
                          <span className="tabular-nums">{pctText(growth)}</span>
                          {flat ? "" : ` on ${periods[from]?.short}`}
                        </span>
                      </p>
                      <div className="mt-2 flex h-19 gap-1.5 @min-[420px]:h-23 @min-[880px]:h-26">
                        <div
                          className={cn("relative min-w-0 flex-1 touch-pan-y transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", dim && flat && "opacity-40")}
                          onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && setIndex(fromPointer(e))}
                          onPointerDown={(e) => e.pointerType !== "mouse" && setIndex(fromPointer(e))}
                          onPointerLeave={(e) => e.pointerType === "mouse" && setIndex(null)}
                        >
                          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 block size-full overflow-visible">
                            {newTicks.map((t) => (
                              <line key={t} x1={0} x2={100} y1={yPct(t, d)} y2={yPct(t, d)} stroke="currentColor" strokeOpacity={0.08} vectorEffect="non-scaling-stroke" />
                            ))}
                            <polyline points={pts(totals, ghostDomain)} fill="none" stroke="var(--muted-foreground)" strokeOpacity={0.55} strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                            <polygon points={`0,100 ${pts(s.values, d)} 100,100`} fill={INK} fillOpacity={0.08} />
                            <polyline points={pts(s.values, d)} fill="none" stroke={INK} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                          </svg>
                          <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", glide, index === null && "opacity-0")} style={{ transform: `translateX(${xPct}%)` }}>
                            <span className="absolute inset-y-0 left-0 w-px -translate-x-1/2 bg-foreground/35" />
                          </div>
                          <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", morph.t < 1 ? "transition-none" : glide)} style={{ transform: `translate(${xPct}%, ${yPct(v, d)}%)` }}>
                            <span className="absolute top-0 left-0 size-2 -translate-1/2 rounded-full ring-2 ring-card" style={{ background: INK }} />
                          </div>
                        </div>
                        <div aria-hidden="true" className="relative w-10 flex-none text-[10.5px] text-muted-foreground tabular-nums @min-[420px]:w-11">
                          {[
                            // Outgoing ticks leave in the first half of the morph, and give way at once to an incoming tick they would crowd.
                            ...oldTicks.filter((t) => !newTicks.some((u) => u !== t && Math.abs(yPct(u, d) - yPct(t, d)) < 18)).map((t) => ({ t, o: Math.max(0, 1 - morph.t * 2), k: `o${t}` })),
                            ...newTicks.map((t) => ({ t, o: arrive, k: `n${t}` })),
                          ].map(({ t, o, k }) => {
                            const y = yPct(t, d);
                            return (
                              <span key={k} className="absolute left-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${y}%`, opacity: y < -2 || y > 102 ? 0 : o }}>
                                {tick(t)}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      {!empty && (
        <ChartDataTable
          caption={`${typeof title === "string" ? title : "Small multiples"}, ${periods[shownIndex]?.long}`}
          head={["Series", periods[shownIndex]?.long ?? "Value", "Growth", "Trend"]}
          rows={ordered.map((s) => {
            const { growth, from } = growthOf(s.values, growthLag);
            const flat = Math.abs(growth) < flatThreshold;
            return { key: s.id, cells: [s.name, formatValue(s.values[shownIndex] ?? 0), `${pctText(growth)} since ${periods[from]?.short}`, flat ? "Flat" : growth > 0 ? "Rising" : "Falling"] };
          })}
        />
      )}
    </section>
  );
}

export default SmallMultiples;

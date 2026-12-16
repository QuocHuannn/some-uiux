"use client";
/** @registry name="choropleth-explorer" type="block" title="Choropleth Explorer" description="A map of areas coloured by a figure in clear steps (one hue, or two split at zero), with an area switch, a metric switch whose new fills sweep across the map from west to east, legend steps that light their regions on hover and pin on press, a ranked list kept in sync with the map both ways, and a camera that glides into a region to shade its subregions. Ships United States sample geography with counties for eight states." */

/*
 * Choropleth Explorer. Region paths are drawn once in viewBox units; the camera is one <g> whose transform attribute
 * is written by a critically damped spring (translate and scale interpolate together, so a zoom can reverse
 * mid-flight). Zooming into a region fades in its subregions, which live in a local grid placed by [x, y, unit], and
 * the other regions recede. Bins are recomputed for what is in view: quantile steps rounded to two significant digits,
 * split at zero on a diverging metric. A metric switch sets a delay per region from its horizontal position before the
 * fills change, so the new colours sweep west to east through CSS transitions. The ranked list is one tab stop with
 * roving focus; hovering or focusing a row outlines its region, hovering a region highlights and reveals its row
 * inside the list without scrolling the page. Reduced motion: every fill, zoom, count and reorder is instant.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { createSpring, TickNumber, useFlip, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";
import { Select } from "../select";
import { SERIES_COLORS } from "../chart/chart-utils";
import { ChartTooltip, MORPH_SPRING } from "../chart/chart-parts";
import { binOf, makeBins, rankRows, totalOf, type Bin, type ChoroplethMap, type ChoroplethMetric, type ChoroplethShape } from "./choropleth-explorer-utils";

export type { Bin, ChoroplethGeography, ChoroplethMap, ChoroplethMetric, ChoroplethRegion, ChoroplethShape, ChoroplethValues } from "./choropleth-explorer-utils";
export { makeBins } from "./choropleth-explorer-utils";

export interface ChoroplethExplorerProps {
  /** Areas to switch between (an area switch appears with more than one): geography plus values by region id. */
  maps: ChoroplethMap[];
  map?: string;
  defaultMap?: string;
  onMapChange?: (id: string) => void;
  metrics: ChoroplethMetric[];
  metric?: string;
  defaultMetric?: string;
  onMetricChange?: (id: string) => void;
  /** The region the camera is zoomed into, or null for the whole area. */
  region?: string | null;
  defaultRegion?: string | null;
  onRegionChange?: (id: string | null) => void;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const UP = SERIES_COLORS[0]!;
const DOWN = SERIES_COLORS[3]!;
const NO_DATA = "color-mix(in oklab, var(--muted-foreground) 14%, var(--card))";
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70";
const binFill = (b: Bin | undefined) => (b ? `color-mix(in oklab, ${b.side > 0 ? UP : DOWN} ${Math.round(14 + 80 * b.strength)}%, var(--card))` : NO_DATA);
type Cam = { k: number; x: number; y: number };
const IDENTITY: Cam = { k: 1, x: 0, y: 0 };
const FILL = "[transition:fill_340ms_var(--su-ease-out)_var(--su-chx-d,0ms),opacity_180ms_var(--su-ease-out)] motion-reduce:[transition:none]";

/** A filled-region map with a metric switch, legend steps, a synced ranked list and a camera that zooms into subregions. */
export function ChoroplethExplorer({
  maps,
  map: mapProp,
  defaultMap,
  onMapChange,
  metrics: baseMetrics,
  metric: metricProp,
  defaultMetric,
  onMetricChange,
  region: regionProp,
  defaultRegion = null,
  onRegionChange,
  title = "Revenue by region",
  description,
  className,
}: ChoroplethExplorerProps) {
  const uid = useId();
  const [ownMap, setOwnMap] = useState(defaultMap ?? maps[0]?.id ?? "");
  const map = maps.find((m) => m.id === (mapProp ?? ownMap)) ?? maps[0];
  // An area can bring its own metrics with the same ids, such as a local currency.
  const metrics = map?.metrics ?? baseMetrics;
  const [ownMetric, setOwnMetric] = useState(defaultMetric ?? metrics[0]?.id ?? "");
  const metric = metrics.find((m) => m.id === (metricProp ?? ownMetric)) ?? metrics[0];
  const [ownRegion, setOwnRegion] = useState<string | null>(defaultRegion);
  const wantRegion = regionProp !== undefined ? regionProp : ownRegion;
  const zoomed = map?.regions.find((r) => r.id === wantRegion) ?? null;
  const subs = zoomed?.children?.shapes ?? null;
  const vw = map?.viewBox[0] ?? 1;
  const vh = map?.viewBox[1] ?? 1;
  const noun = zoomed && subs ? (map?.subregionNoun ?? "areas") : (map?.regionNoun ?? "regions");

  const valueOf = (id: string) => (metric ? map?.data[id]?.[metric.id] : undefined) ?? null;
  // What is in view: the subregions of the zoomed region, or every region (also when the zoomed one has no detail).
  const level: ChoroplethShape[] = zoomed && subs ? subs : (map?.regions ?? []);
  const bins = useMemo(() => (metric ? makeBins(level.map((s) => valueOf(s.id) ?? NaN), metric.scale) : []), [level, metric, map]); // eslint-disable-line react-hooks/exhaustive-deps
  const regionBins = useMemo(() => (metric && map ? makeBins(map.regions.map((s) => valueOf(s.id) ?? NaN), metric.scale) : []), [map, metric]); // eslint-disable-line react-hooks/exhaustive-deps
  const ranked = useMemo(() => rankRows(level, (s) => valueOf(s.id)), [level, metric, map]); // eslint-disable-line react-hooks/exhaustive-deps
  const maxAbs = Math.max(1e-9, ...ranked.map((r) => Math.abs(r.value ?? 0)));
  const total = zoomed && !subs ? valueOf(zoomed.id) : totalOf(level.map((s) => valueOf(s.id)), metric?.total);
  const fmt = (v: number | null) => (v === null || !metric ? "No data" : metric.format(v));

  const [announce, setAnnounce] = useState("");
  const [hover, setHover] = useState<string | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [focusIdx, setFocusIdx] = useState(0);
  const [keyFocus, setKeyFocus] = useState<string | null>(null);
  const [previewBin, setPreviewBin] = useState<number | null>(null);
  const [pinnedBin, setPinnedBin] = useState<number | null>(null);
  const [pinnedSub, setPinnedSub] = useState<string | null>(null);
  const litBin = previewBin ?? pinnedBin;

  // Camera: one transform attribute written by a spring from the drawn camera to the target.
  const svg = useRef<SVGSVGElement>(null);
  const cam = useRef<SVGGElement>(null);
  const paths = useRef(new Map<string, SVGPathElement>());
  const drawnCam = useRef<Cam>(IDENTITY);
  const spring = useRef<SpringHandle | null>(null);
  const writeCam = (c: Cam) => {
    drawnCam.current = c;
    cam.current?.setAttribute("transform", `translate(${c.x.toFixed(2)} ${c.y.toFixed(2)}) scale(${c.k.toFixed(4)})`);
  };
  const camFor = (id: string | null): Cam => {
    const el = id ? paths.current.get(id) : null;
    if (!el) return IDENTITY;
    const b = el.getBBox();
    const k = Math.min(10, (vw * 0.84) / Math.max(1, b.width), (vh * 0.84) / Math.max(1, b.height));
    return { k, x: vw / 2 - k * (b.x + b.width / 2), y: vh / 2 - k * (b.y + b.height / 2) };
  };
  // The list: one tab stop, roving focus; a hovered region's row scrolls into view inside the list only.
  const list = useRef<HTMLUListElement>(null);
  useFlip(list);
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const revealRow = (id: string) => {
    const box = list.current;
    const row = rows.current.get(id)?.parentElement;
    if (!box || !row) return;
    const top = row.offsetTop;
    if (top < box.scrollTop) box.scrollTo({ top });
    else if (top + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTo({ top: top + row.offsetHeight - box.clientHeight });
  };

  const zoomKey = `${map?.id}:${zoomed?.id ?? ""}`;
  const lastMap = useRef(map?.id);
  // Where focus goes once a zoom the reader started has rendered: the back button after zooming in (the row or path
  // that was used is gone), the region's own row after zooming out. Zooms driven from outside never move focus.
  const backBtn = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<{ to: "back" } | { to: "row"; id: string } | null>(null);
  useLayoutEffect(() => {
    // A new view starts its list at the top.
    list.current?.scrollTo({ top: 0 });
    const f = focusAfter.current;
    focusAfter.current = null;
    if (f?.to === "back") backBtn.current?.focus({ preventScroll: true });
    else if (f?.to === "row") {
      const row = rows.current.get(f.id);
      row?.focus({ preventScroll: true });
      if (row) revealRow(f.id);
    }
    const target = camFor(zoomed?.id ?? null);
    // A new area starts unzoomed in place; within one area the camera glides.
    if (lastMap.current !== map?.id || !spring.current) {
      lastMap.current = map?.id;
      spring.current?.stop();
      writeCam(target);
      return;
    }
    const from = { ...drawnCam.current };
    spring.current.stop();
    spring.current = createSpring(0, {
      config: MORPH_SPRING,
      onUpdate: (t) => writeCam({ k: from.k + (target.k - from.k) * t, x: from.x + (target.x - from.x) * t, y: from.y + (target.y - from.y) * t }),
    });
    spring.current.set(1);
  }, [zoomKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!spring.current) spring.current = createSpring(0, { config: MORPH_SPRING });
    return () => spring.current?.stop();
  }, []);

  const setRegion = (id: string | null) => {
    if (regionProp === undefined) setOwnRegion(id);
    onRegionChange?.(id);
    setPinnedBin(null);
    setPinnedSub(null);
    setHover(null);
    setTip(null);
    setKeyFocus(null);
    if (!map) return;
    // Zooming out returns to the region that was open: its row takes the roving tab stop and focus.
    const back = id === null ? zoomed?.id : undefined;
    const backIdx = back && metric ? rankRows(map.regions, (s) => map.data[s.id]?.[metric.id]).findIndex((r) => r.row.id === back) : -1;
    setFocusIdx(Math.max(0, backIdx));
    focusAfter.current = id !== null ? { to: "back" } : back ? { to: "row", id: back } : null;
    if (id === null) {
      setAnnounce(`All ${map.regions.length} ${map.regionNoun}.`);
      return;
    }
    const r = map.regions.find((x) => x.id === id);
    if (!r) return;
    const kids = r.children?.shapes;
    if (!kids?.length) {
      setAnnounce(`${r.name}, ${fmt(valueOf(r.id))}. No ${map.subregionNoun ?? "finer detail"} to show for ${r.name}.`);
      return;
    }
    const top = rankRows(kids, (s) => valueOf(s.id))[0];
    setAnnounce(`${r.name}: ${kids.length} ${map.subregionNoun ?? "areas"}.${top?.value !== null && top ? ` Highest ${top.row.name}, ${fmt(top.value)}.` : ""}`);
  };

  // A metric switch sweeps the new fills west to east: each path gets a delay from its horizontal position.
  const sweepReset = useRef(0);
  useEffect(() => () => window.clearTimeout(sweepReset.current), []);
  const sweep = () => {
    const els = [...(svg.current?.querySelectorAll<SVGPathElement>("path[data-id]") ?? [])];
    const boxes = els.map((el) => {
      const b = el.getBBox();
      return b.x + b.width / 2;
    });
    const lo = Math.min(...boxes);
    const span = Math.max(1, Math.max(...boxes) - lo);
    els.forEach((el, i) => el.style.setProperty("--su-chx-d", `${Math.round(((boxes[i]! - lo) / span) * 420)}ms`));
    window.clearTimeout(sweepReset.current);
    sweepReset.current = window.setTimeout(() => els.forEach((el) => el.style.setProperty("--su-chx-d", "0ms")), 900);
  };
  const pickMetric = (id: string) => {
    sweep();
    if (metricProp === undefined) setOwnMetric(id);
    onMetricChange?.(id);
    setPinnedBin(null);
    const m = metrics.find((x) => x.id === id);
    if (!m || !map) return;
    const top = rankRows(level, (s) => map.data[s.id]?.[m.id])[0];
    setAnnounce(`${m.label}.${top && top.value !== null ? ` Highest: ${top.row.name}, ${m.format(top.value)}.` : ""}`);
  };
  const pickMap = (id: string) => {
    if (mapProp === undefined) setOwnMap(id);
    onMapChange?.(id);
    if (regionProp === undefined) setOwnRegion(null);
    if (zoomed) onRegionChange?.(null);
    setPinnedBin(null);
    setPinnedSub(null);
    setFocusIdx(0);
    const m = maps.find((x) => x.id === id);
    if (m) setAnnounce(`${m.name}, ${m.regions.length} ${m.regionNoun}.`);
  };

  const choose = (id: string) => {
    if (!map) return;
    if (zoomed && subs) {
      if (map.regions.some((r) => r.id === id)) return setRegion(id);
      const next = pinnedSub === id ? null : id;
      setPinnedSub(next);
      const s = subs.find((x) => x.id === id);
      if (s) setAnnounce(next ? `Pinned ${s.name}, ${fmt(valueOf(s.id))}.` : `${s.name} released.`);
      return;
    }
    setRegion(id === zoomed?.id ? null : id);
  };

  // Map pointer: one delegated handler. Hover (fine pointers) shows the tooltip; a tap or click zooms or pins.
  const idAt = (e: { target: EventTarget }) => (e.target as Element).closest?.("path[data-id]")?.getAttribute("data-id") ?? null;
  const onMapMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const id = idAt(e);
    const r = e.currentTarget.getBoundingClientRect();
    setHover(id);
    setTip(id ? { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height } : null);
    if (id) revealRow(id);
  };
  const onMapClick = (e: MouseEvent<HTMLDivElement>) => {
    const id = idAt(e);
    if (id) choose(id);
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const n = ranked.length;
    const moves: Record<string, number> = { ArrowDown: focusIdx + 1, ArrowUp: focusIdx - 1, Home: 0, End: n - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    const i = Math.min(n - 1, Math.max(0, moves[e.key]!));
    setFocusIdx(i);
    const id = ranked[i]?.row.id;
    if (id) rows.current.get(id)?.focus();
  };
  const onRootKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape") return;
    if (pinnedBin !== null) {
      setPinnedBin(null);
      setAnnounce("Legend step released.");
    } else if (pinnedSub) setPinnedSub(null);
    else if (zoomed) setRegion(null);
    else return;
    e.preventDefault();
  };

  const outlineId = keyFocus ?? hover ?? pinnedSub;
  const outlineShape = outlineId ? (subs?.find((s) => s.id === outlineId) ?? map?.regions.find((r) => r.id === outlineId)) : null;
  const outlineIsSub = Boolean(outlineId && subs?.some((s) => s.id === outlineId));
  const origin = zoomed?.children?.origin;
  const tipShape = hover ? (subs?.find((s) => s.id === hover) ?? map?.regions.find((r) => r.id === hover)) : null;
  const tipRank = hover ? ranked.find((r) => r.row.id === hover) : undefined;
  const [heldTip, setHeldTip] = useState<ChoroplethShape | null>(null);
  if (tipShape && tipShape !== heldTip) setHeldTip(tipShape);
  const shownTip = tipShape ?? heldTip;
  const dimmed = (id: string, binList: Bin[]) => litBin !== null && binOf(binList, valueOf(id)) !== litBin;
  const empty = !map || !metric || map.regions.length === 0;
  const noData = level.filter((s) => valueOf(s.id) === null).length;

  return (
    <section aria-labelledby={`${uid}-title`} onKeyDown={onRootKey} className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <div className="flex flex-col gap-3 px-4 pt-4 @md:px-5 @md:pt-5 @3xl:flex-row @3xl:items-start @3xl:justify-between">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {maps.length > 1 && <Select aria-label="Area" size="sm" value={map?.id} onChange={(e) => pickMap(e.target.value)} options={maps.map((m) => ({ value: m.id, label: m.name }))} className="w-full @md:w-auto" />}
          {metrics.length > 1 && <SegmentedControl aria-label="Metric" size="sm" value={metric?.id} onValueChange={pickMetric} options={metrics.map((m) => ({ value: m.id, label: m.label }))} className="w-full @md:w-auto [&_button]:pointer-coarse:min-h-10" />}
        </div>
      </div>

      {empty ? (
        <p className="m-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground @md:m-5">No regions to map yet.</p>
      ) : (
        <div className="grid @min-[820px]:grid-cols-[minmax(0,1fr)_17.5rem]">
          <div className="min-w-0 px-4 pt-3 pb-4 @md:px-5">
            <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1">
              {zoomed && (
                <Button ref={backBtn} variant="secondary" size="sm" onClick={() => setRegion(null)} icon={<BackGlyph />} className="pointer-coarse:min-h-11">
                  All {map.regionNoun}
                </Button>
              )}
              <p className="min-w-0 text-[13px] text-muted-foreground">
                <span className="text-foreground">{zoomed ? zoomed.name : map.name}</span> · {metric.headline}{" "}
                <span className="text-[15px] font-medium text-foreground tabular-nums">{total === null ? "No data" : <TickNumber key={`${map.id}:${metric.id}`} value={total} format={metric.format} />}</span>
              </p>
            </div>

            <div
              className="relative mt-2 w-full select-none"
              style={{ aspectRatio: `${vw} / ${vh}`, maxHeight: "34rem" }}
              onPointerMove={onMapMove}
              onPointerLeave={() => {
                setHover(null);
                setTip(null);
              }}
              onClick={onMapClick}
            >
              <svg ref={svg} key={map.id} viewBox={`0 0 ${vw} ${vh}`} role="img" aria-label={`${map.name}, ${zoomed ? `${zoomed.name}, ` : ""}shaded by ${metric.label.toLowerCase()}. The list beside the map has every value.`} className="block size-full animate-[su-choropleth-in_var(--su-dur)_var(--su-ease-out)] motion-reduce:animate-none">
                <g ref={cam}>
                  {map.regions.map((r) => {
                    const focus = zoomed?.id === r.id;
                    const receded = zoomed !== null && !focus;
                    const b = binOf(regionBins, valueOf(r.id));
                    return (
                      <path
                        key={r.id}
                        ref={(el) => {
                          if (el) paths.current.set(r.id, el);
                          else paths.current.delete(r.id);
                        }}
                        data-id={r.id}
                        d={r.d}
                        fill={focus && subs ? "var(--card)" : binFill(regionBins[b])}
                        stroke="var(--card)"
                        strokeWidth={0.8}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                        className={cn("cursor-pointer", FILL)}
                        opacity={receded ? 0.28 : !zoomed && dimmed(r.id, regionBins) ? 0.22 : 1}
                      />
                    );
                  })}
                  {zoomed && subs && origin && (
                    <g key={zoomed.id} transform={`translate(${origin[0]} ${origin[1]}) scale(${origin[2]})`} className="animate-[su-choropleth-in_var(--su-dur-glide)_var(--su-ease-out)_120ms_backwards] motion-reduce:animate-none">
                      {subs.map((s) => (
                        <path key={s.id} data-id={s.id} d={s.d} fill={binFill(bins[binOf(bins, valueOf(s.id))])} stroke="var(--card)" strokeWidth={0.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" className={cn("cursor-pointer", FILL)} opacity={dimmed(s.id, bins) ? 0.22 : 1} />
                      ))}
                    </g>
                  )}
                  {outlineShape && (
                    <g transform={outlineIsSub && origin ? `translate(${origin[0]} ${origin[1]}) scale(${origin[2]})` : undefined} pointerEvents="none">
                      <path d={outlineShape.d} fill="none" stroke="var(--foreground)" strokeWidth={1.75} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                    </g>
                  )}
                </g>
              </svg>
              <ChartTooltip anchor={tip} bounds={{ width: tip?.w ?? 0, height: tip?.h ?? 0 }} placement="above">
                <div className="font-medium">{shownTip?.name ?? ""}</div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">{metric.label}</span>
                  <span className="font-medium">{shownTip ? fmt(valueOf(shownTip.id)) : ""}</span>
                </div>
                {tipRank?.rank && (
                  <div className="text-[11.5px] text-muted-foreground">
                    Rank {tipRank.rank} of {ranked.filter((r) => r.rank !== null).length}
                  </div>
                )}
              </ChartTooltip>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <div role="group" aria-label={`Legend: ${metric.label} steps`} className="flex flex-wrap items-center gap-1">
                {bins.map((b, i) => {
                  const count = level.filter((s) => binOf(bins, valueOf(s.id)) === i).length;
                  const on = pinnedBin === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={on}
                      aria-label={`${count} ${noun}, ${metric.format(b.lo)} to ${metric.format(b.hi)}`}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setPreviewBin(i)}
                      onPointerLeave={() => setPreviewBin(null)}
                      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPreviewBin(i)}
                      onBlur={() => setPreviewBin(null)}
                      onClick={() => {
                        setPinnedBin(on ? null : i);
                        setAnnounce(on ? "Legend step released." : `${count} ${noun} from ${metric.format(b.lo)} to ${metric.format(b.hi)} lit.`);
                      }}
                      className={cn("group flex min-h-7 cursor-pointer flex-col items-start gap-0.5 rounded-md px-1 py-0.5 text-[10.5px] text-muted-foreground tabular-nums pointer-coarse:min-h-11", on && "bg-muted text-foreground", FOCUS)}
                    >
                      <span className="block h-2.5 w-9 rounded-[2px] ring-1 ring-transparent transition-[box-shadow] group-hover:ring-foreground/40" style={{ background: binFill(b) }} />
                      <span aria-hidden="true">{metric.format(b.lo)}</span>
                    </button>
                  );
                })}
              </div>
              {noData > 0 && (
                <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                  <span className="h-2.5 w-4 rounded-[2px]" style={{ background: NO_DATA }} />
                  No data ({noData})
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-border @min-[820px]:border-t-0 @min-[820px]:border-l">
            <h4 className="px-4 pt-3 pb-2 text-[12px] font-medium text-muted-foreground @md:px-5 @min-[820px]:px-4">
              {zoomed && !subs ? `No ${map.subregionNoun ?? "finer detail"} for ${zoomed.name}` : `${ranked.length} ${noun} by ${metric.label.toLowerCase()}`}
            </h4>
            {zoomed && !subs ? (
              <p className="px-4 pb-4 text-[13px] text-muted-foreground @md:px-5 @min-[820px]:px-4">
                {zoomed.name}: {fmt(valueOf(zoomed.id))}. Choose another {map.regionNoun.replace(/s$/, "")} on the map, or go back to all {map.regionNoun}.
              </p>
            ) : (
              <ul ref={list} aria-label={`${noun} ranked by ${metric.label.toLowerCase()}`} onKeyDown={onListKey} className="relative max-h-80 overflow-y-auto overscroll-contain px-2 pb-2 @min-[820px]:max-h-[30rem]">
                {ranked.map((r, i) => {
                  const opens = !zoomed && Boolean(map.regions.find((x) => x.id === r.row.id)?.children?.shapes.length);
                  const on = hover === r.row.id || pinnedSub === r.row.id;
                  const v = r.value;
                  return (
                    <li key={r.row.id} data-su-flip={r.row.id}>
                      <button
                        ref={(el) => {
                          if (el) rows.current.set(r.row.id, el);
                          else rows.current.delete(r.row.id);
                        }}
                        type="button"
                        tabIndex={i === Math.min(focusIdx, ranked.length - 1) ? 0 : -1}
                        aria-label={`${r.rank ? `${r.rank}. ` : ""}${r.row.name}, ${fmt(v)}.${opens ? ` Opens ${map.subregionNoun ?? "detail"}.` : zoomed ? (pinnedSub === r.row.id ? " Pinned." : "") : ""}`}
                        aria-pressed={zoomed ? pinnedSub === r.row.id : undefined}
                        onFocus={(e) => {
                          setFocusIdx(i);
                          if (e.currentTarget.matches(":focus-visible")) setKeyFocus(r.row.id);
                        }}
                        onBlur={() => setKeyFocus(null)}
                        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(r.row.id)}
                        onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
                        onClick={() => choose(r.row.id)}
                        className={cn("grid min-h-11 w-full cursor-pointer grid-cols-[1.75rem_minmax(0,1fr)_auto_0.875rem] items-center gap-x-2 rounded-lg px-2 text-left text-[13px] transition-colors duration-(--su-dur-fast)", on || keyFocus === r.row.id ? "bg-muted" : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-[color-mix(in_oklab,var(--muted)_60%,transparent)]", FOCUS)}
                      >
                        <span aria-hidden="true" className="text-[11.5px] text-muted-foreground tabular-nums">
                          {r.rank ?? "\u2013"}
                        </span>
                        <span aria-hidden="true" className="min-w-0">
                          <span className="block truncate leading-5">{r.row.name}</span>
                          <span className="mt-0.5 block h-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)]">
                            <span className="block h-full origin-left rounded-full transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ background: binFill(bins[binOf(bins, v)]), transform: `scaleX(${v === null ? 0 : Math.abs(v) / maxAbs})` }} />
                          </span>
                        </span>
                        <span aria-hidden="true" className="min-w-14 text-right font-medium tabular-nums">
                          {fmt(v)}
                        </span>
                        <span aria-hidden="true" className="text-muted-foreground">
                          {opens && (
                            <svg viewBox="0 0 16 16" className="size-3.5">
                              <path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
    </section>
  );
}

function BackGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 4 6 8l4 4" />
    </svg>
  );
}

export default ChoroplethExplorer;

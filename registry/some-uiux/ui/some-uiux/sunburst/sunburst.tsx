"use client";
/** @registry name="sunburst" type="ui" title="Sunburst" description="A hierarchy drawn as rings around a centre: selecting a segment makes it the middle of the chart while every arc rotates and stretches to its new place on one spring, ring widths adapt to how many levels remain below, the breadcrumb follows and the middle total rolls digit by digit. A legend lists what the middle is made of with values and percentages, labels follow the ring where they fit, and arrow keys walk siblings, children and parents with a live region and a screen-reader table." */

/*
 * Sunburst. The tree is partitioned once into angles of the whole turn. A focus maps every arc into place: its span
 * stretches to the full turn, arcs outside it collapse onto an edge, ancestors fold into the hole and levels past the
 * ring depth sit on the rim, so every zoom and every data change is the same interpolation from what is on screen to
 * the new boxes, run on one spring that writes path attributes directly (React does not render per frame). The first
 * view sweeps the arcs out clockwise from 12 o'clock. Labels are placed after the spring lands, along the ring when they
 * fit and across it otherwise, and rise in from a soft blur. Reduced motion: arcs land at once and text swaps.
 */

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AnimatedNumber } from "../animated-number";
import { SERIES_COLORS } from "../chart/chart-utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, MORPH_SPRING, PLOT_FOCUS, REVEAL_SPRING, playSpring, useSeen, useWidth } from "../chart/chart-parts";
import { arcsFor, isUnder, mixBox, partition, sectorPath, type ArcBox, type FlatArc, type SunburstNode } from "./sunburst-utils";

export type { SunburstNode } from "./sunburst-utils";

export interface SunburstProps {
  /** The root: { id, label, value?, children? }. Its label names the whole in the breadcrumb and the centre. */
  data: SunburstNode;
  /** Names the chart for assistive tech and captions the table: "Support tickets by area, November". */
  label: string;
  /** The centre total, legend, tooltip and table. Default: grouped numbers. */
  formatValue?: (value: number) => string;
  /** How many levels are drawn outside the middle. A branch with fewer levels below it spreads them over the full width. Default 3. */
  depth?: number;
  /** Largest diameter in px; the chart shrinks to fit its container. Default 340. */
  size?: number;
  /** Id of the node in the middle (controlled). */
  focus?: string;
  defaultFocus?: string;
  onFocusChange?: (id: string) => void;
  /** A list of what the middle node is made of, with value and percentage, lighting up together with the arcs. Default true. */
  legend?: boolean;
  /** Word after the number of children in the centre: "groups", "services". Default "parts". */
  partsLabel?: string;
  /** Shown when the total is zero. */
  empty?: ReactNode;
  className?: string;
}

/** A zoom: a little slower than a data morph. Progress is clamped at 1, so arcs never swing past their place. */
const ZOOM = { stiffness: 170, damping: 22, rest: 0.001 };
const HUES = [0, 2, 3, 1].map((i) => SERIES_COLORS[i]!);
const SHADE = [74, 74, 54, 40, 30];
const FONT = 11;
const LEGEND_ROWS = 8;
const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
/** Below the first ring, siblings step lighter or deeper around their level's shade, so parts of one branch stay apart. */
const STEP = [0, -18, 14, -28, 8];
const fillOf = (n: FlatArc) => {
  const base = SHADE[Math.min(n.depth, SHADE.length - 1)]!;
  const pct = n.depth >= 2 ? Math.min(86, Math.max(20, base + STEP[n.index % STEP.length]!)) : base;
  return `color-mix(in oklab, ${n.branch >= 0 && n.branch < HUES.length ? HUES[n.branch] : "var(--muted-foreground)"} ${pct}%, ${CHART_SURFACE})`;
};

/** Text width in px for a CSS font, on one shared canvas made on first use; null before there is a document. */
let measureCanvas: CanvasRenderingContext2D | null = null;
function textWidth(text: string, cssFont: string): number | null {
  if (typeof document === "undefined") return null;
  measureCanvas ??= document.createElement("canvas").getContext("2d");
  if (!measureCanvas) return null;
  measureCanvas.font = cssFont;
  return measureCanvas.measureText(text).width;
}

interface Placed {
  id: string;
  text: string;
  x: number;
  y: number;
  rotate: number;
}

/** A zoomable sunburst with a breadcrumb, a rolling centre total and a synced legend. */
export function Sunburst({ data, label, formatValue = (v) => grouped.format(v), depth = 3, size = 340, focus, defaultFocus, onFocusChange, legend = true, partsLabel = "parts", empty = "No data yet", className }: SunburstProps) {
  const uid = useId();
  const figure = useRef<HTMLElement>(null);
  const groupEl = useRef<HTMLDivElement>(null);
  const [bodyRef, width] = useWidth<HTMLDivElement>();
  const seen = useSeen(figure);
  const paths = useRef(new Map<string, SVGPathElement>());
  const [font, setFont] = useState("");

  const signature = JSON.stringify(data);
  const flat = useMemo(() => partition(data), [signature]); // eslint-disable-line react-hooks/exhaustive-deps
  const root = flat.get(data.id)!;
  const nodes = useMemo(() => [...flat.values()].filter((n) => n.depth > 0), [flat]);
  const [ownFocus, setOwnFocus] = useState(defaultFocus ?? data.id);
  const wanted = flat.get(focus ?? ownFocus);
  const center = wanted && wanted.children.length && wanted.value > 0 ? wanted : root;
  const zoomTo = (id: string) => {
    if (focus === undefined) setOwnFocus(id);
    onFocusChange?.(id);
  };

  // Beside the legend when there is room for both, else the ring takes the width and the legend goes under it.
  const side = legend && width >= size + 260;
  const D = Math.max(0, Math.min(size, width));
  const R = D / 2 - 2;
  const r0 = Math.max(36, R * 0.32);
  const target = useMemo(() => (D > 0 ? arcsFor(flat, center.id, depth, r0, R) : null), [flat, center.id, depth, r0, R, D]);

  const [hot, setHot] = useState<string | null>(null);
  const [keyed, setKeyed] = useState(false);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [settled, setSettled] = useState<Map<string, ArcBox> | null>(null);
  const [announce, setAnnounce] = useState("");

  const drawn = useRef(new Map<string, ArcBox>());
  const lastCenter = useRef(center.id);
  const paint = () => {
    const c = D / 2;
    for (const n of nodes) {
      const el = paths.current.get(n.id);
      if (!el) continue;
      const b = drawn.current.get(n.id);
      if (!b || b.o < 0.01 || b.x1 - b.x0 < 1e-4 || b.y1 - b.y0 < 0.5) {
        el.setAttribute("d", "");
        el.style.pointerEvents = "none";
        continue;
      }
      el.setAttribute("d", sectorPath(c, c, b));
      el.style.opacity = Math.min(1, b.o).toFixed(3);
      el.style.pointerEvents = b.o > 0.6 ? "auto" : "none";
    }
  };
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
  });

  // Every arc springs from where it is drawn to its box around the centre. The first view sweeps out from 12 o'clock;
  // a resize lands at once.
  const lastD = useRef(0);
  useLayoutEffect(() => {
    if (!target || !seen) return;
    const first = drawn.current.size === 0;
    const resized = lastD.current !== 0 && lastD.current !== D;
    lastD.current = D;
    const from = new Map<string, ArcBox>();
    for (const n of nodes) {
      const to = target.boxes.get(n.id)!;
      from.set(n.id, drawn.current.get(n.id) ?? (first ? { ...to, x0: 0, x1: 0 } : { ...to, x1: to.x0 }));
    }
    if (resized) {
      for (const n of nodes) drawn.current.set(n.id, target.boxes.get(n.id)!);
      paintRef.current();
      setSettled(target.boxes);
      return;
    }
    return playSpring(
      (t) => {
        for (const n of nodes) drawn.current.set(n.id, mixBox(from.get(n.id)!, target.boxes.get(n.id)!, Math.min(1, t)));
        paintRef.current();
        if (t >= 1) setSettled(target.boxes);
      },
      first ? REVEAL_SPRING : center.id === lastCenter.current ? MORPH_SPRING : ZOOM,
    );
  }, [target, seen]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    paintRef.current();
  });
  useLayoutEffect(() => {
    lastCenter.current = center.id;
  });
  useLayoutEffect(() => {
    if (figure.current) setFont(getComputedStyle(figure.current).fontFamily);
  }, []);

  /** Labels for the landed layout: along the ring when the arc is long enough, across it when the ring is thick enough. */
  const labels = useMemo<Placed[]>(() => {
    if (!settled || settled !== target?.boxes || !font) return [];
    const css = `500 ${FONT}px ${font}`;
    const out: Placed[] = [];
    const mid = D / 2;
    for (const n of nodes) {
      const b = settled.get(n.id);
      if (!b || b.o < 0.5) continue;
      const thick = b.y1 - b.y0;
      const rm = (b.y0 + b.y1) / 2;
      const m = (b.x0 + b.x1) / 2;
      const along = (b.x1 - b.x0) * rm;
      const w = textWidth(n.label, css) ?? n.label.length * FONT * 0.6;
      const deg = (m * 180) / Math.PI;
      const x = mid + rm * Math.sin(m);
      const y = mid - rm * Math.cos(m);
      if (thick >= FONT + 6 && w <= along - 12) out.push({ id: n.id, text: n.label, x, y, rotate: deg > 90 && deg < 270 ? deg + 180 : deg });
      else if (along >= FONT + 5 && w <= thick - 10) out.push({ id: n.id, text: n.label, x, y, rotate: deg < 180 ? deg - 90 : deg + 90 });
    }
    return out;
  }, [settled, target, font, nodes, D]);

  const parentOf = (n: FlatArc) => (n.parent ? flat.get(n.parent)! : n);
  const share = (n: FlatArc, of: FlatArc) => (of.value ? n.value / of.value : 0);
  const describe = (n: FlatArc) => `${n.path.join(", ")}: ${formatValue(n.value)}, ${percent.format(share(n, parentOf(n)))} of ${parentOf(n).label}${n.children.length ? ". Enter zooms in" : ""}.`;
  const hotNode = hot ? flat.get(hot) : undefined;
  const lit = (n: FlatArc) => !hotNode || isUnder(flat, n.id, hotNode.id) || isUnder(flat, hotNode.id, n.id);
  const kids = (n: FlatArc) => n.children.map((id) => flat.get(id)!).filter((k) => k.value > 0);

  const heat = (id: string | null, fromKeys: boolean) => {
    setHot(id);
    setKeyed(fromKeys);
    if (fromKeys && id) setAnnounce(describe(flat.get(id)!));
  };
  const zoomInto = (n: FlatArc, fromKeys: boolean) => {
    if (!n.children.length || n.id === center.id) return;
    zoomTo(n.id);
    setPointer(null);
    const first = kids(n)[0];
    heat(fromKeys && first ? first.id : null, false);
    setAnnounce(`${n.path.join(", ")}, ${formatValue(n.value)}, ${kids(n).length} ${partsLabel}.`);
  };
  const zoomOut = (fromKeys: boolean) => {
    if (!center.parent) return false;
    const up = flat.get(center.parent)!;
    zoomTo(up.id);
    // From the keyboard the segment just left stays highlighted; a tap or click on the centre leaves nothing behind.
    heat(fromKeys ? center.id : null, fromKeys);
    setAnnounce(`${up.path.join(", ")}, ${formatValue(up.value)}, ${kids(up).length} ${partsLabel}.`);
    return true;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const levels = target?.levels ?? 1;
    const cur = hotNode && isUnder(flat, hotNode.id, center.id) && hotNode.id !== center.id ? hotNode : undefined;
    const start = kids(center)[0];
    let next: FlatArc | undefined;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      setPointer(null);
      if (!cur) next = start;
      else {
        const sibs = kids(parentOf(cur));
        const i = sibs.findIndex((s) => s.id === cur.id);
        if (e.key === "ArrowRight") next = sibs[(i + 1) % sibs.length];
        else if (e.key === "ArrowLeft") next = sibs[(i - 1 + sibs.length) % sibs.length];
        else if (e.key === "Home") next = sibs[0];
        else if (e.key === "End") next = sibs[sibs.length - 1];
        else if (e.key === "ArrowDown") next = cur.depth - center.depth < levels ? (kids(cur)[0] ?? cur) : cur;
        else next = cur.parent && cur.parent !== center.id ? parentOf(cur) : cur;
      }
      if (next) heat(next.id, true);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (cur) zoomInto(cur, true);
    } else if (e.key === "Escape" || e.key === "Backspace") {
      if (zoomOut(true)) e.preventDefault();
      else if (hot) {
        e.preventDefault();
        heat(null, false);
      }
    }
  };

  const onArcMove = (e: PointerEvent<SVGPathElement>, id: string) => {
    if (e.pointerType !== "mouse") return;
    const r = groupEl.current?.getBoundingClientRect();
    if (r) setPointer({ x: e.clientX - r.left, y: e.clientY - r.top });
    if (hot !== id || keyed) heat(id, false);
  };
  const onArcClick = (n: FlatArc) => {
    if (n.children.length) zoomInto(n, false);
    else if (n.parent && n.parent !== center.id) zoomInto(parentOf(n), false);
    else heat(n.id, false);
  };

  const trail: FlatArc[] = [];
  for (let at: FlatArc | undefined = center; at; at = at.parent ? flat.get(at.parent) : undefined) trail.unshift(at);
  const isEmpty = !root.value;
  // Same order as the ring, clockwise from the top.
  const legendRows = kids(center);
  // Tooltip anchor: the pointer, or the middle of the arc read by keyboard.
  const box = hotNode && target ? target.boxes.get(hotNode.id) : undefined;
  const anchor = hotNode && hotNode.id !== center.id ? (pointer ?? (box && box.o > 0.5 ? { x: D / 2 + ((box.y0 + box.y1) / 2) * Math.sin((box.x0 + box.x1) / 2), y: D / 2 - ((box.y0 + box.y1) / 2) * Math.cos((box.x0 + box.x1) / 2) } : null)) : null;

  return (
    <figure
      ref={figure}
      data-slot="sunburst"
      className={cn("relative m-0 grid min-w-0 gap-3", className)}
      aria-label={label}
      onKeyDown={(e) => {
        // Escape anywhere in the figure (a breadcrumb, a legend row) zooms out; the ring handles its own keys first.
        if (e.key !== "Escape" || e.defaultPrevented || !zoomOut(false)) return;
        e.preventDefault();
        groupEl.current?.focus({ preventScroll: true });
      }}
    >
      <nav className="-ml-1 min-w-0" aria-label={`${label} path`}>
        <ol className="m-0 flex min-h-8 min-w-0 list-none flex-wrap items-center p-0">
          {trail.map((n, i) => (
            <li key={n.id} className="inline-flex min-w-0 animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)] items-center motion-reduce:animate-none">
              {i > 0 && (
                <span aria-hidden="true" className="px-1 text-[13px] text-muted-foreground/60">
                  /
                </span>
              )}
              {i < trail.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    zoomTo(n.id);
                    heat(null, false);
                    // This crumb becomes the current one (not a button): keep focus on the chart.
                    groupEl.current?.focus({ preventScroll: true });
                  }}
                  className="min-h-8 cursor-pointer truncate rounded-[10px] px-1.5 text-[13px] text-muted-foreground transition-[color,background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                >
                  {n.label}
                </button>
              ) : (
                <span aria-current="location" className="truncate px-1 text-[13px] font-medium">
                  {n.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      {isEmpty ? (
        <ChartEmpty label={label} height={Math.min(size, 200)}>
          {empty}
        </ChartEmpty>
      ) : (
        <div ref={bodyRef} className={cn("relative flex min-w-0", side ? "flex-row items-center gap-6" : "flex-col items-center gap-4")}>
          <div
            ref={groupEl}
            role="group"
            tabIndex={0}
            aria-roledescription="sunburst"
            aria-label={`${label}, ${center.label}, ${formatValue(center.value)}. Arrow keys move between segments, Enter zooms in, Escape zooms out.`}
            className={cn("relative flex-none touch-manipulation rounded-full select-none", PLOT_FOCUS)}
            style={{ width: D || size, height: D || size }}
            onKeyDown={onKeyDown}
            onFocus={(e) => e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && !hot && kids(center)[0] && heat(kids(center)[0]!.id, true)}
            onBlur={() => heat(null, false)}
            onPointerLeave={(e) => {
              if (e.pointerType !== "mouse") return;
              setPointer(null);
              if (!keyed) setHot(null);
            }}
          >
            {D > 0 && (
              <svg aria-hidden="true" width={D} height={D} viewBox={`0 0 ${D} ${D}`} className="block overflow-visible">
                <circle
                  cx={D / 2}
                  cy={D / 2}
                  r={r0 - 3}
                  className={cn("fill-transparent transition-[fill] duration-(--su-dur-fast) ease-(--su-ease-out)", center.parent && "cursor-zoom-out [@media(hover:hover)_and_(pointer:fine)]:hover:fill-muted")}
                  onClick={() => zoomOut(false)}
                />
                {nodes.map((n) => (
                  <path
                    key={n.id}
                    ref={(el) => {
                      if (el) paths.current.set(n.id, el);
                      else paths.current.delete(n.id);
                    }}
                    fill={fillOf(n)}
                    stroke={CHART_SURFACE}
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    className={cn("transition-[fill-opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", n.children.length ? "cursor-zoom-in" : "cursor-pointer")}
                    style={{ fillOpacity: lit(n) ? 1 : 0.3 }}
                    onPointerMove={(e) => onArcMove(e, n.id)}
                    onClick={() => onArcClick(n)}
                  />
                ))}
                {hotNode && keyed && box && box.o > 0.5 && settled === target?.boxes && <path d={sectorPath(D / 2, D / 2, box)} fill="none" stroke="var(--foreground)" strokeWidth={2} pointerEvents="none" />}
                <g pointerEvents="none">
                  {labels.map((l) => (
                    <text
                      key={l.id}
                      x={l.x}
                      y={l.y}
                      dy="0.35em"
                      textAnchor="middle"
                      fontSize={FONT}
                      fontWeight={500}
                      fill="var(--foreground)"
                      transform={`rotate(${l.rotate.toFixed(1)} ${l.x.toFixed(1)} ${l.y.toFixed(1)})`}
                      className={cn("animate-[su-sunburst-label-in_var(--su-dur-slow)_var(--su-ease-out)] motion-reduce:animate-none transition-opacity duration-(--su-dur-fast)", hotNode && !lit(flat.get(l.id)!) && "opacity-30")}
                    >
                      {l.text}
                    </text>
                  ))}
                </g>
              </svg>
            )}
            <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 grid -translate-1/2 justify-items-center gap-0.5 text-center" style={{ width: r0 * 1.6 }}>
              <span key={`l-${center.id}`} className="max-w-full truncate text-[12px] text-muted-foreground animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)] motion-reduce:animate-none">
                {center.label}
              </span>
              <span className={cn("max-w-full font-semibold tracking-[-0.02em] tabular-nums", r0 >= 48 ? "text-[22px] leading-7" : "text-[17px] leading-6")}>
                <AnimatedNumber value={center.value} format={formatValue} />
              </span>
              <span className="text-[12px] text-muted-foreground tabular-nums">
                {kids(center).length} {partsLabel}
              </span>
            </div>
            <ChartTooltip anchor={anchor} bounds={{ width: D, height: D }} instant={pointer === null} className="min-w-40">
              {hotNode && (
                <>
                  <div className="truncate text-[11.5px] text-muted-foreground">{hotNode.path.slice(0, -1).join(" / ") || root.label}</div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">{hotNode.label}</span>
                    <span className="flex-none font-medium tabular-nums">{formatValue(hotNode.value)}</span>
                  </div>
                  <div className="text-[11.5px] text-muted-foreground tabular-nums">
                    {percent.format(share(hotNode, parentOf(hotNode)))} of {parentOf(hotNode).label}
                    {parentOf(hotNode).id !== root.id ? `, ${percent.format(share(hotNode, root))} of ${root.label}` : ""}
                  </div>
                </>
              )}
            </ChartTooltip>
          </div>

          {legend && (
            <ul aria-label={`Parts of ${center.label}`} className={cn("m-0 grid w-full min-w-0 list-none gap-0.5 p-0", side && "flex-1")} onPointerLeave={() => !keyed && setHot(null)}>
              {legendRows.slice(0, LEGEND_ROWS).map((n) => {
                const body = (
                  <>
                    <span aria-hidden="true" className="size-2.5 flex-none rounded-full" style={{ background: fillOf(n) }} />
                    <span className="min-w-0 flex-1 truncate text-left">{n.label}</span>
                    <span className="flex-none font-medium tabular-nums">{formatValue(n.value)}</span>
                    <span className="w-12 flex-none text-right text-muted-foreground tabular-nums">{percent.format(share(n, center))}</span>
                  </>
                );
                const row = cn("flex min-h-9 w-full min-w-0 items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] transition-[background-color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out)", hot === n.id && "bg-muted", hotNode && !lit(n) && "opacity-55");
                return (
                  <li key={n.id} className="min-w-0 animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)] motion-reduce:animate-none">
                    {n.children.length ? (
                      <button
                        type="button"
                        aria-label={`${n.label}, ${formatValue(n.value)}, ${percent.format(share(n, center))} of ${center.label}. Zoom in`}
                        className={cn(row, "cursor-pointer active:scale-[.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted")}
                        onPointerEnter={(e) => e.pointerType === "mouse" && heat(n.id, false)}
                        onFocus={() => setHot(n.id)}
                        onBlur={() => setHot(null)}
                        onClick={() => {
                          zoomInto(n, false);
                          // The legend is replaced by the new centre's children: keep focus on the chart.
                          groupEl.current?.focus({ preventScroll: true });
                        }}
                      >
                        {body}
                      </button>
                    ) : (
                      <div className={row} onPointerEnter={(e) => e.pointerType === "mouse" && heat(n.id, false)}>
                        {body}
                      </div>
                    )}
                  </li>
                );
              })}
              {legendRows.length > LEGEND_ROWS && (
                <li className="px-2.5 pt-1 text-[12px] text-muted-foreground">
                  and {legendRows.length - LEGEND_ROWS} more, {formatValue(legendRows.slice(LEGEND_ROWS).reduce((a, n) => a + n.value, 0))}
                </li>
              )}
            </ul>
          )}

        </div>
      )}

      <p id={`${uid}-live`} className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      {!isEmpty && <ChartDataTable caption={label} head={["Path", "Value", "Share of parent"]} rows={nodes.map((n) => ({ key: n.id, cells: [n.path.join(" / "), formatValue(n.value), percent.format(share(n, parentOf(n)))] }))} />}
    </figure>
  );
}

export default Sunburst;

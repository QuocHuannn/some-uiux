"use client";
/** @registry name="dotted-map" type="ui" title="Dotted Map" description="A flat dotted world map with live markers, flowing arcs between points, tooltips and keyboard focus. One SVG path for the land, canvas above 6,000 dots." */

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { cn, onPaper } from "@/lib/some-uiux/utils";
import { DEFAULT_CROP, landDots, mapGeometry, type MapCrop, type MapProjection } from "@/lib/some-uiux/world-land";

export interface DottedMapMarker {
  id: string;
  lat: number;
  lng: number;
  /** Gives a tooltip and makes the marker a focusable button. */
  label?: string;
  /** Second tooltip line, read with the label. */
  description?: string;
  /** Adds a pulse. */
  live?: boolean;
  /** Scales the dot (by area, 8 to 16 px at the design width). */
  value?: number;
  /** A theme token (`primary`, `muted-foreground`...) or any CSS colour. */
  color?: string;
}

export type LatLng = [lat: number, lng: number];

export interface DottedMapArc {
  /** A marker id or a [lat, lng] pair. */
  from: string | LatLng;
  to: string | LatLng;
  color?: string;
  /** How far the curve bows north, as a share of the chord. Default 0.22. */
  bend?: number;
}

export interface DottedMapProps {
  markers?: DottedMapMarker[];
  arcs?: DottedMapArc[];
  /** A dash flows along each arc. Off with reduced motion. Default true. */
  flow?: boolean;
  /** Seconds for a dash to cross a typical arc; longer arcs take longer. Default 2.6. */
  flowDuration?: number;
  selected?: string | null;
  onSelect?: (marker: DottedMapMarker) => void;
  /** Write each marker's label beside it (from the sm breakpoint up), or only the selected marker's. Default false. */
  showLabels?: boolean | "selected";
  projection?: MapProjection;
  /** [west, south, east, north]; west above east crosses the antimeridian. Default [-180, -58, 180, 84]. */
  crop?: MapCrop;
  /** Dots across the map. Default 128. */
  columns?: number;
  /** Dot size as a share of the grid pitch, 0.2 to 1. Default 0.5. */
  dotSize?: number;
  shape?: "circle" | "square";
  /** Dot colour: a theme token or a CSS colour. Default "foreground". */
  color?: string;
  dotOpacity?: number;
  /** Default colour for markers and arcs. Default "primary". */
  markerColor?: string;
  /** Lines every 30 degrees. */
  graticule?: boolean;
  /** SVG draws every dot as one path; canvas takes over above 6,000 dots. Default "auto". */
  renderer?: "auto" | "svg" | "canvas";
  /** Hold the motion. */
  paused?: boolean;
  /** The accessible name. Default "World map". */
  label?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

const TOKENS = new Set(["foreground", "background", "primary", "primary-foreground", "secondary", "muted", "muted-foreground", "accent", "border", "ring", "destructive", "card"]);
/** A theme token becomes its CSS variable; anything else is used as written. */
export const cssColor = (c: string) => (TOKENS.has(c) ? `var(--${c})` : c);

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;
/** A percentage rounded to 4 decimals: Node and the browser can differ in the last float digits, which breaks hydration. */
const pct = (part: number, whole: number) => `${Math.round((part / whole) * 1e6) / 1e4}%`;
const AUTO_CANVAS_DOTS = 6000;
/** The design width the label and dot sizes are tuned at, in px. */
const DESIGN = 760;

const CSS = `
@layer base { :where([data-su-map]) { position: relative; width: 100%; } }
[data-su-map] { container-type: inline-size; }
[data-su-map] .su-dm-flow { animation: su-dm-flow var(--su-dm-dur, 2.6s) linear infinite; }
@keyframes su-dm-flow { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
[data-su-map] .su-dm-at { position: absolute; translate: -50% -50%; display: flex; }
[data-su-map] .su-dm-pin { display: grid; place-items: center; border-radius: 9999px; outline: none; }
[data-su-map] .su-dm-dot { position: relative; width: clamp(calc(var(--su-dm-d) * 0.42px), calc(var(--su-dm-d) * 70cqw / ${DESIGN}), calc(var(--su-dm-d) * 0.7px)); aspect-ratio: 1; border-radius: 9999px; background: var(--su-dm-c); box-shadow: 0 0 0 2px var(--background), 0 0 0 4.5px color-mix(in srgb, var(--su-dm-c) 24%, transparent); transition: transform var(--su-dur-fast, 120ms) var(--su-ease-out, cubic-bezier(.22,1,.36,1)); }
[data-su-map] .su-dm-pin[data-live="true"] .su-dm-dot::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: var(--su-dm-c); opacity: .45; animation: su-dm-pulse 2.4s var(--su-ease-out,cubic-bezier(.22,1,.36,1)) infinite; }
@keyframes su-dm-pulse { from { transform: scale(1); opacity: .45; } to { transform: scale(2.6); opacity: 0; } }
[data-su-map] button.su-dm-pin { cursor: pointer; }
[data-su-map] button.su-dm-pin:hover .su-dm-dot, [data-su-map] button.su-dm-pin:focus-visible .su-dm-dot { transform: scale(1.35); }
[data-su-map] button.su-dm-pin:focus-visible { box-shadow: 0 0 0 2px var(--background), 0 0 0 4px var(--ring); }
[data-su-map] .su-dm-pin[aria-pressed="true"] .su-dm-dot { box-shadow: 0 0 0 2px var(--background), 0 0 0 4.5px var(--su-dm-c); }
[data-su-map][data-live="false"] *, [data-su-map][data-live="false"] *::before, [data-su-map][data-live="false"] *::after, [data-su-map][data-paused="true"] *, [data-su-map][data-paused="true"] *::before, [data-su-map][data-paused="true"] *::after { animation-play-state: paused !important; }
@media (prefers-reduced-motion: reduce) { [data-su-map] .su-dm-flow { display: none; } [data-su-map] *, [data-su-map] *::before, [data-su-map] *::after { animation: none !important; } }
`;

interface Placed {
  m: DottedMapMarker;
  x: number;
  y: number;
  d: number;
  color: string;
  side: "left" | "right";
}

/** Which side of its pin each label goes: right unless that runs into another pin or label, or off the right edge. */
function placeLabels(items: { m: DottedMapMarker; x: number; y: number }[], width: number): Map<string, "left" | "right"> {
  const k = DESIGN / width;
  const pins = items.map((i) => ({ x: i.x * k, y: i.y * k }));
  const rects: { l: number; r: number; t: number; b: number }[] = [];
  const out = new Map<string, "left" | "right">();
  const hit = (a: { l: number; r: number; t: number; b: number }, self: number) =>
    rects.some((b) => a.l < b.r + 2 && a.r > b.l - 2 && a.t < b.b && a.b > b.t) ||
    pins.some((p, i) => i !== self && p.x + 17 > a.l && p.x - 17 < a.r && p.y + 14 > a.t && p.y - 14 < a.b);
  items.forEach((it, i) => {
    if (!it.m.label) return;
    const w = it.m.label.length * 6.5 + 8;
    const p = pins[i];
    const right = { l: p.x + 10, r: p.x + 10 + w, t: p.y - 8, b: p.y + 8 };
    const left = { l: p.x - 10 - w, r: p.x - 10, t: p.y - 8, b: p.y + 8 };
    const rightOk = right.r <= DESIGN * 0.9 && !hit(right, i);
    const side = rightOk ? "right" : !hit(left, i) && left.l >= 0 ? "left" : "right";
    rects.push(side === "right" ? right : left);
    out.set(it.m.id, side);
  });
  return out;
}

/** The curve between two points in map units, bowing north: [d, chord length]. */
function arcPath(a: [number, number], b: [number, number], bend: number): [string, number] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  if (ny > 0 || (ny === 0 && nx > 0)) {
    nx = -nx;
    ny = -ny;
  }
  const cx = (a[0] + b[0]) / 2 + nx * bend * len;
  const cy = (a[1] + b[1]) / 2 + ny * bend * len;
  return [`M${r2(a[0])} ${r2(a[1])}Q${r2(cx)} ${r2(cy)} ${r2(b[0])} ${r2(b[1])}`, len];
}

export function DottedMap({
  markers = [],
  arcs = [],
  flow = true,
  flowDuration = 2.6,
  selected,
  onSelect,
  showLabels = false,
  projection = "equal-earth",
  crop = DEFAULT_CROP,
  columns = 128,
  dotSize = 0.5,
  shape = "circle",
  color = "foreground",
  dotOpacity = 0.28,
  markerColor = "primary",
  graticule = false,
  renderer = "auto",
  paused = false,
  label = "World map",
  className,
  style,
  children,
}: DottedMapProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const uid = useId();
  const [west, south, east, north] = crop;
  const geo = useMemo(() => mapGeometry(projection, [west, south, east, north]), [projection, west, south, east, north]);
  const dots = useMemo(() => landDots(geo, columns), [geo, columns]);
  const pitch = geo.width / columns;
  const size = Math.min(1, Math.max(0.2, dotSize)) * pitch;
  const useCanvas = renderer === "canvas" || (renderer === "auto" && dots.length > AUTO_CANVAS_DOTS);
  const dotColor = cssColor(color);

  // Motion only runs while the map is on screen and the tab is visible.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let visible = false;
    const sync = () => setLive(visible && !document.hidden);
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
    if (io) io.observe(el);
    else visible = true;
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // Canvas: draw the dots at the device resolution (capped at 2) when the size, data or theme changes.
  useEffect(() => {
    const cv = canvasRef.current;
    const root = rootRef.current;
    if (!useCanvas || !cv || !root) return;
    const draw = () => {
      const w = root.clientWidth;
      const h = root.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const probe = document.createElement("span");
      probe.style.color = dotColor;
      root.appendChild(probe);
      ctx.fillStyle = getComputedStyle(probe).color;
      probe.remove();
      ctx.globalAlpha = dotOpacity;
      const s = (w / geo.width) * dpr;
      const px = size * s;
      ctx.beginPath();
      for (const [x, y] of dots) {
        if (shape === "square") ctx.rect(x * s - px / 2, y * s - px / 2, px, px);
        else {
          ctx.moveTo(x * s + px / 2, y * s);
          ctx.arc(x * s, y * s, px / 2, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(root);
    const offPaper = onPaper(draw, () => cv);
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => {
      ro.disconnect();
      offPaper();
      mo.disconnect();
    };
  }, [useCanvas, dots, size, shape, dotColor, dotOpacity, geo.width]);

  const landPath = useMemo(() => (useCanvas ? "" : dots.map(([x, y]) => `M${r1(x)} ${r1(y)}h0`).join("")), [dots, useCanvas]);

  const gridPath = useMemo(() => {
    if (!graticule) return "";
    const [w, s, e, n] = crop;
    const span = geo.span;
    const parts: string[] = [];
    const steps = 24;
    const lat0 = Math.ceil(s / 30) * 30;
    for (let lat = lat0; lat <= n; lat += 30) {
      const pts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const p = geo.project(lat, w + (span * i) / steps);
        pts.push(`${i ? "L" : "M"}${r1(p[0])} ${r1(p[1])}`);
      }
      parts.push(pts.join(""));
    }
    const lng0 = Math.ceil(w / 30) * 30;
    for (let lng = lng0; lng <= w + span + 1e-6; lng += 30) {
      const pts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const p = geo.project(s + ((n - s) * i) / steps, lng);
        pts.push(`${i ? "L" : "M"}${r1(p[0])} ${r1(p[1])}`);
      }
      parts.push(pts.join(""));
    }
    void e;
    return parts.join("");
  }, [graticule, geo, crop]);

  const maxValue = Math.max(0, ...markers.map((m) => m.value ?? 0));
  const items = markers.map((m) => {
    const [x, y] = geo.project(m.lat, m.lng);
    return { m, x, y };
  });
  const sides = useMemo(
    () => placeLabels(items, geo.width),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [markers, geo],
  );
  const placed: Placed[] = items.map(({ m, x, y }) => ({
    m,
    x,
    y,
    d: m.value != null && maxValue > 0 ? 6 + 10 * Math.sqrt(m.value / maxValue) : 8,
    color: cssColor(m.color ?? markerColor),
    side: sides.get(m.id) ?? "right",
  }));
  const byId = new Map(items.map((i) => [i.m.id, i]));
  const at = (p: string | LatLng): [number, number] | null => (typeof p === "string" ? (byId.get(p) ? [byId.get(p)!.x, byId.get(p)!.y] : null) : geo.project(p[0], p[1]));

  const interactive = markers.some((m) => m.label);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const pins = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button.su-dm-pin"));
    const i = pins.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0 || !pins.length) return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? pins.length - 1 : (i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + pins.length) % pins.length;
    pins[next].focus();
  };

  return (
    <div
      ref={rootRef}
      data-su-ill=""
      data-su-map=""
      data-live={live ? "true" : "false"}
      data-paused={paused ? "true" : undefined}
      role={interactive ? "group" : "img"}
      aria-label={label}
      onKeyDown={interactive ? onKey : undefined}
      className={cn("select-none", className)}
      style={{ aspectRatio: `${geo.width} / ${geo.height}`, ...style }}
    >
      <style>{CSS}</style>
      {useCanvas && <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />}
      <svg viewBox={`0 0 ${geo.width} ${geo.height}`} className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        {gridPath && <path d={gridPath} fill="none" stroke="var(--foreground)" strokeOpacity={0.1} strokeWidth={1} vectorEffect="non-scaling-stroke" />}
        {!useCanvas && <path d={landPath} fill="none" stroke={dotColor} strokeOpacity={dotOpacity} strokeWidth={size} strokeLinecap={shape === "square" ? "square" : "round"} />}
        {arcs.map((a, i) => {
          const p = at(a.from);
          const q = at(a.to);
          if (!p || !q) return null;
          const [d, len] = arcPath(p, q, a.bend ?? 0.22);
          const stroke = cssColor(a.color ?? markerColor);
          const dur = flowDuration * Math.min(1.8, Math.max(0.6, len / 290));
          return (
            <g key={`${uid}-${i}`}>
              <path d={d} fill="none" stroke={stroke} strokeOpacity={0.35} strokeWidth={1.25} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
              {flow && (
                <path
                  className="su-dm-flow"
                  d={d}
                  pathLength={100}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                  strokeDasharray="10 90"
                  style={{ "--su-dm-dur": `${r2(dur)}s`, animationDelay: `${r2(-i * 0.37 * dur)}s` } as CSSProperties}
                />
              )}
            </g>
          );
        })}
      </svg>
      {placed.map(({ m, x, y, d, color: c, side }) => {
        const isSel = selected === m.id;
        const labelShown = !!m.label && (isSel || showLabels === true);
        const dot = <span className="su-dm-dot" style={{ "--su-dm-d": d } as CSSProperties} />;
        const aria = m.label ? (m.description ? `${m.label}, ${m.description}` : m.label) : undefined;
        return (
          <span key={m.id} className="su-dm-at" aria-hidden={m.label ? undefined : true} style={{ left: pct(x, geo.width), top: pct(y, geo.height), "--su-dm-c": c } as CSSProperties}>
            {labelShown && (
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-[4px] bg-background/75 px-1 text-[11px] leading-4 font-medium backdrop-blur-[2px]",
                  side === "left" ? "right-1/2 mr-2.5" : "left-1/2 ml-2.5",
                  isSel ? "text-foreground" : "text-foreground/75 max-sm:hidden",
                )}
              >
                {m.label}
              </span>
            )}
            {m.label ? (
              <Tooltip content={m.label} description={m.description}>
                <button
                  type="button"
                  className="su-dm-pin min-h-6 min-w-6 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
                  data-live={m.live ? "true" : "false"}
                  aria-label={aria}
                  aria-pressed={onSelect || selected !== undefined ? isSel : undefined}
                  onClick={() => onSelect?.(m)}
                >
                  {dot}
                </button>
              </Tooltip>
            ) : (
              <span className="su-dm-pin" data-live={m.live ? "true" : "false"}>
                {dot}
              </span>
            )}
          </span>
        );
      })}
      {children}
    </div>
  );
}

export default DottedMap;

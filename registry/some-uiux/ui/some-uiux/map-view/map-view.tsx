"use client";
/** @registry name="map-view" type="block" title="Map View" description="Live maps on MapLibre: status markers and pills, routes with a travelled share, a synced side panel, themed controls and a popup that follow the page theme. Bring your own tile style." */

import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { FilterSpecification, GeoJSONSource, LngLatBoundsLike, Map as MlMap, Marker, Popup, StyleSpecification } from "maplibre-gl";
import type * as MapLibreNs from "maplibre-gl";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";

type MapLibre = typeof MapLibreNs;

export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  label?: string;
  /** Secondary text; also read out after the label by screen readers. */
  description?: string;
  /** A key of statusColors: sets the colour. "online" and "alert" pulse. */
  status?: string;
  /** A label shown instead of the dot: a price, an ETA, a latency. */
  pill?: ReactNode;
  /** A glyph inside the dot (or before the pill text). */
  icon?: ReactNode;
}

export interface MapRoute {
  id: string;
  coords: [number, number][];
  /** Share travelled, 0 to 1: drawn solid, the rest dashed. */
  progress?: number;
  color?: string;
}

export type MapStyleSource = string | StyleSpecification;
export type MapStyleInput = MapStyleSource | { light: MapStyleSource; dark: MapStyleSource };

export interface MapPadding {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface MapControls {
  zoom?: boolean;
  compass?: boolean;
  locate?: boolean;
}

export interface MapViewProps {
  points?: MapPoint[];
  routes?: MapRoute[];
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  /** Card above the selected point. */
  popup?: (point: MapPoint) => ReactNode;
  mapStyle?: MapStyleInput;
  padding?: MapPadding;
  /** Start view; default fits the points. */
  center?: [number, number];
  zoom?: number;
  /**
   * Ids of points to frame together, such as the results of a search. The camera moves when the list, or a place in it,
   * changes, no closer than `selectZoom`. Picking a point afterwards still flies there.
   */
  fit?: readonly string[];
  /** Zoom used on select; it never zooms out. */
  selectZoom?: number;
  controls?: boolean | MapControls;
  /** Bottom-left, e.g. <MapLegend />. Hidden on small screens. */
  legend?: ReactNode;
  statusColors?: Record<string, string>;
  cooperativeGestures?: boolean;
  /** MapLibre's worker script; default unpkg, same version. */
  workerUrl?: string;
  /** Overlays on the map, e.g. a <MapPanel>. */
  children?: ReactNode;
  "aria-label"?: string;
  className?: string;
}

export const DEFAULT_STATUS_COLORS: Record<string, string> = {
  online: "oklch(0.72 0.17 152)",
  busy: "oklch(0.78 0.16 75)",
  idle: "oklch(0.7 0.02 260)",
  offline: "oklch(0.6 0.01 260)",
  alert: "oklch(0.64 0.21 25)",
};

export const DEFAULT_MAP_STYLE = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

const PULSING: Record<string, true> = { online: true, alert: true };
const PAD = 24;
const DEFAULT_ROUTE_COLOR = "oklch(0.62 0.18 255)";

const CSS = `
@layer base { :where([data-su-mapview]) { position: relative; overflow: hidden; } }
[data-su-mapview] .maplibregl-map { font: inherit; }
[data-su-mapview] .maplibregl-popup-content { background: var(--popover); color: var(--popover-foreground); border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; box-shadow: 0 12px 32px -12px rgb(0 0 0 / .35); }
[data-su-mapview] .maplibregl-popup-tip { display: none; }
[data-su-mapview] .maplibregl-ctrl-attrib { background: color-mix(in oklch, var(--background) 82%, transparent); color: var(--muted-foreground); font-size: 10.5px; backdrop-filter: blur(4px); }
[data-su-mapview] .maplibregl-ctrl-attrib a { color: inherit; }
[data-su-mapview] .maplibregl-ctrl-attrib-button { filter: var(--su-mv-invert, none); }
.dark [data-su-mapview] { --su-mv-invert: invert(1); }
.dark [data-su-mapview] canvas.maplibregl-canvas { filter: brightness(1.35) contrast(1.08); }
[data-su-mapview] .maplibregl-cooperative-gesture-screen { font: inherit; font-size: 14px; }
[data-su-mapview] .su-mv-pin { transition: transform var(--su-dur, 160ms) var(--su-ease-out, ease-out); }
[data-su-mapview] .su-mv-pin[aria-pressed="true"] { transform: scale(1.18); }
[data-su-mapview] .su-mv-pulse { animation: su-mv-pulse calc(var(--su-dur-slow, 320ms) * 3) var(--su-ease-out, ease-out) 1 both; }
@keyframes su-mv-pulse { from { transform: scale(1); opacity: .5; } to { transform: scale(2.6); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { [data-su-mapview] .su-mv-pulse { animation: none; opacity: 0; } [data-su-mapview] .su-mv-pin { transition: none; } }
`;

const glyph = { viewBox: "0 0 16 16", className: "size-4", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.classList.contains("dark"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Any CSS colour (oklch, var(--x)) to rgba() for MapLibre, resolved against `host`. */
function toRgba(color: string, host: HTMLElement): string {
  const probe = document.createElement("span");
  probe.style.color = color;
  probe.style.display = "none";
  host.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return computed;
  ctx.canvas.width = ctx.canvas.height = 1;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = computed;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
}

/** Splits a line at `progress` of its length (lengths in a local equirectangular frame). */
export function splitRoute(coords: [number, number][], progress: number): { done: [number, number][]; rest: [number, number][] } {
  if (coords.length < 2) return { done: [], rest: coords };
  const k = Math.cos((coords[0][1] * Math.PI) / 180);
  const seg = coords.slice(1).map((c, i) => Math.hypot((c[0] - coords[i][0]) * k, c[1] - coords[i][1]));
  const total = seg.reduce((s, d) => s + d, 0);
  let left = Math.min(1, Math.max(0, progress)) * total;
  const done: [number, number][] = [coords[0]];
  for (let i = 0; i < seg.length; i++) {
    if (left >= seg[i]) {
      left -= seg[i];
      done.push(coords[i + 1]);
      continue;
    }
    const t = seg[i] ? left / seg[i] : 0;
    const a = coords[i];
    const b = coords[i + 1];
    const cut: [number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    done.push(cut);
    return { done, rest: [cut, ...coords.slice(i + 1)] };
  }
  return { done, rest: [] };
}

const lineData = (coords: [number, number][]) => ({ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: coords } });

const COMPARE: Record<string, true> = { "<": true, "<=": true, ">": true, ">=": true };
/** `[">=", ["get", k], n]` warns on every feature that lacks `k` and then counts as false (OpenFreeMap's highway shields do this);
 * checking `has` first gives the same result without the warning. */
function guardFilter(e: unknown): unknown {
  if (!Array.isArray(e)) return e;
  if (e.length === 3 && COMPARE[e[0]]) {
    const get = [e[1], e[2]].find((x) => Array.isArray(x) && x.length === 2 && x[0] === "get" && typeof x[1] === "string") as [string, string] | undefined;
    if (get) return ["all", ["has", get[1]], e];
  }
  return e.map(guardFilter);
}
const guardStyle = (_prev: StyleSpecification | undefined, next: StyleSpecification): StyleSpecification => ({
  ...next,
  layers: next.layers.map((l) => ("filter" in l && l.filter ? { ...l, filter: guardFilter(l.filter) as FilterSpecification } : l)),
});

/** The padding, unless it leaves the map less than half its size: a side panel's inset falls back to the default on a phone, where the panel is a bottom sheet. */
function roomyPad(pad: Required<MapPadding>, width: number, height: number): Required<MapPadding> {
  const out = { ...pad };
  if (pad.left + pad.right > width / 2) out.left = out.right = PAD;
  if (pad.top + pad.bottom > height / 2) out.top = out.bottom = PAD;
  return out;
}

/** The start view of points and routes: all of them, or closer in on a single place. Null with none. */
function startView(points: MapPoint[], routes: MapRoute[]): { bounds: LngLatBoundsLike; maxZoom: number } | null {
  const all = [...points.map((p) => [p.lng, p.lat] as [number, number]), ...routes.flatMap((r) => r.coords)];
  if (!all.length) return null;
  const lngs = all.map((c) => c[0]);
  const lats = all.map((c) => c[1]);
  return {
    bounds: [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ],
    maxZoom: all.length > 1 ? 15 : 12,
  };
}

/** Screen offsets that push overlapping markers apart (a few px at low zoom), so every pin keeps its own hit area. Boxes: [x, y, w, h] centred. */
function spreadBoxes(boxes: [number, number, number, number][]): [number, number][] {
  const off = boxes.map((): [number, number] => [0, 0]);
  const order = boxes.map((_, i) => i);
  const reach = Math.max(0, ...boxes.map((b) => b[2]));
  for (let pass = 0; pass < 16; pass++) {
    let moved = false;
    order.sort((a, b) => boxes[a][0] + off[a][0] - (boxes[b][0] + off[b][0]));
    for (let s = 0; s < order.length; s++) {
      const i = order[s];
      for (let t = s + 1; t < order.length; t++) {
        const j = order[t];
        const dx = boxes[j][0] + off[j][0] - (boxes[i][0] + off[i][0]);
        if (dx >= reach) break;
        const ox = (boxes[i][2] + boxes[j][2]) / 2 - Math.abs(dx);
        if (ox <= 0) continue;
        const dy = boxes[j][1] + off[j][1] - (boxes[i][1] + off[i][1]);
        const oy = (boxes[i][3] + boxes[j][3]) / 2 - Math.abs(dy);
        if (oy <= 0) continue;
        moved = true;
        // Push along the axis that needs the smaller move.
        const axis = ox < oy ? 0 : 1;
        const dir = (axis ? dy : dx) < 0 ? -1 : 1;
        const half = (axis ? oy : ox) / 2;
        off[i][axis] -= dir * half;
        off[j][axis] += dir * half;
      }
    }
    if (!moved) break;
  }
  return off;
}

/** A legend of colours, e.g. for the statuses. */
export function MapLegend({ items, className }: { items: { color: string; label: ReactNode }[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] border border-border bg-background/90 px-3 py-2 text-xs text-muted-foreground shadow-sm backdrop-blur-sm", className)}>
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" aria-hidden style={{ background: it.color }} />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

function Pin({ point, color, selected, onPress }: { point: MapPoint; color: string; selected: boolean; onPress: () => void }) {
  const label = [point.label ?? point.id, point.description].filter(Boolean).join(", ");
  const pulse = point.status && PULSING[point.status];
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={(e) => {
        e.stopPropagation();
        onPress();
      }}
      style={{ ["--su-mv-c" as string]: color }}
      className={cn("su-mv-pin relative grid place-items-center rounded-full", focusRing, point.pill == null ? "size-6 pointer-coarse:size-11" : "min-h-6 pointer-coarse:min-h-11")}
    >
      {point.pill != null ? (
        <span className="flex items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-[12px] font-semibold text-foreground tabular-nums shadow-[0_4px_12px_-4px_rgb(0_0_0/0.3)] [&_svg]:size-3.5">
          {point.icon ?? <span className="size-1.5 rounded-full bg-(--su-mv-c)" />}
          {point.pill}
        </span>
      ) : (
        <span className="relative grid size-4 place-items-center">
          {pulse && <span aria-hidden className="su-mv-pulse absolute inset-0 rounded-full bg-(--su-mv-c)" />}
          <span className={cn("relative grid place-items-center rounded-full bg-(--su-mv-c) text-white shadow-[0_0_0_2px_var(--background),0_2px_6px_rgb(0_0_0/0.3)] [&_svg]:size-3", point.icon ? "size-5" : "size-3")}>{point.icon}</span>
        </span>
      )}
    </button>
  );
}

function CtrlButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn("grid size-8 place-items-center text-foreground/80 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground pointer-coarse:size-11", focusRing)}
    >
      {children}
    </button>
  );
}

/** A MapLibre map with status markers, routes, a popup and themed controls. MapLibre loads when the map nears the viewport. */
export function MapView({
  points = [],
  routes = [],
  selected = null,
  onSelect,
  popup,
  mapStyle = DEFAULT_MAP_STYLE,
  padding,
  center,
  zoom = 2,
  fit,
  selectZoom = 11,
  controls = true,
  legend,
  statusColors,
  cooperativeGestures = true,
  workerUrl,
  children,
  "aria-label": ariaLabel = "Map",
  className,
}: MapViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const libRef = useRef<MapLibre | null>(null);
  const markersRef = useRef(new Map<string, Marker>());
  const popupRef = useRef<Popup | null>(null);
  /** The map started on the whole world, for want of a point, and nobody moved it yet. */
  const unframed = useRef(false);
  const [near, setNear] = useState(false);
  const [state, setState] = useState<"idle" | "ready" | "nowebgl">("idle");
  const [els, setEls] = useState<Record<string, HTMLElement>>({});
  const [popupEl, setPopupEl] = useState<HTMLElement | null>(null);
  const [bearing, setBearing] = useState(0);
  const [styleTick, setStyleTick] = useState(0);
  const dark = useDark();

  const colors = useMemo(() => ({ ...DEFAULT_STATUS_COLORS, ...statusColors }), [statusColors]);
  const pad = useMemo(() => ({ top: PAD, right: PAD, bottom: PAD, left: PAD, ...padding }), [padding]);
  const styleFor = useCallback(
    (isDark: boolean): MapStyleSource => (typeof mapStyle === "object" && "light" in mapStyle && "dark" in mapStyle ? (isDark ? mapStyle.dark : mapStyle.light) : (mapStyle as MapStyleSource)),
    [mapStyle],
  );
  const show: MapControls = controls === false ? {} : { zoom: true, compass: true, locate: true, ...(controls === true ? {} : controls) };

  // Latest values for the one-time init.
  const init = useRef({ points, routes, center, zoom, pad, style: styleFor(dark), cooperativeGestures, workerUrl });
  const selectRef = useRef(onSelect);
  useEffect(() => {
    init.current = { points, routes, center, zoom, pad, style: styleFor(dark), cooperativeGestures, workerUrl };
    selectRef.current = onSelect;
  });

  // Load only when near the viewport.
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        if (hasWebGL()) setNear(true);
        else setState("nowebgl");
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    const markers = markersRef.current;
    let cancelled = false;
    let map: MlMap | null = null;
    import("maplibre-gl").then((lib) => {
      if (cancelled || !boxRef.current) return;
      const ml: MapLibre = lib;
      libRef.current = ml;
      const o = init.current;
      ml.setWorkerUrl(o.workerUrl ?? `https://unpkg.com/maplibre-gl@${ml.getVersion()}/dist/maplibre-gl-worker.mjs`);
      const box = boxRef.current;
      const opts: ConstructorParameters<MapLibre["Map"]>[0] = { container: box, cooperativeGestures: o.cooperativeGestures, attributionControl: { compact: false } };
      if (o.center) Object.assign(opts, { center: o.center, zoom: o.zoom });
      else {
        const view = startView(o.points, o.routes);
        unframed.current = !view;
        if (view) Object.assign(opts, { bounds: view.bounds, fitBoundsOptions: { padding: roomyPad(o.pad, box.clientWidth, box.clientHeight), maxZoom: view.maxZoom } });
        else Object.assign(opts, { center: [0, 20], zoom: o.zoom });
      }
      map = new ml.Map(opts);
      mapRef.current = map;
      // An image the style names but its sprite lacks (OpenFreeMap dark's wood-pattern) draws nothing, as MapLibre would, without a warning.
      // Where MapLibre has no resolver API, the event listener supplies the image instead.
      const blank = (id: string) => {
        if (map && !map.hasImage(id)) map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) });
      };
      if (typeof map.setMissingStyleImageResolver === "function") map.setMissingStyleImageResolver(blank);
      else map.on("styleimagemissing", (e: { id: string }) => blank(e.id));
      map.setStyle(o.style, { transformStyle: guardStyle });
      map.on("rotate", () => setBearing(map!.getBearing()));
      map.on("style.load", () => setStyleTick((t) => t + 1));
      map.on("click", () => selectRef.current?.(null));
      map.on("movestart", (e) => {
        if (e.originalEvent) unframed.current = false;
      });
      // One popup for the map's life; React renders the picked point into its element.
      const el = document.createElement("div");
      popupRef.current = new ml.Popup({ closeButton: false, closeOnClick: false, offset: 18, maxWidth: "280px", className: "su-mv-popup", focusAfterOpen: false }).setDOMContent(el);
      setPopupEl(el);
      setState("ready");
    });
    return () => {
      cancelled = true;
      markers.forEach((m) => m.remove());
      markers.clear();
      popupRef.current?.remove();
      popupRef.current = null;
      map?.remove();
      mapRef.current = null;
    };
  }, [near]);

  // On paper the map has another size, and is not drawn by itself before the page is printed.
  useEffect(() => {
    const map = mapRef.current;
    if (state !== "ready" || !map) return;
    return onPaper(
      () => {
        map.resize();
        map.redraw();
      },
      () => map.getCanvas(),
    );
  }, [state]);

  // Theme or style change.
  const currentStyle = styleFor(dark);
  const appliedStyle = useRef<MapStyleSource | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (state !== "ready" || !map) return;
    if (appliedStyle.current === null) {
      appliedStyle.current = currentStyle;
      return;
    }
    if (appliedStyle.current === currentStyle) return;
    appliedStyle.current = currentStyle;
    map.setStyle(currentStyle, { transformStyle: guardStyle });
  }, [state, currentStyle]);

  // Markers: one element per point, React renders into it.
  useEffect(() => {
    const map = mapRef.current;
    const ml = libRef.current;
    if (state !== "ready" || !map || !ml) return;
    const live = markersRef.current;
    const next: Record<string, HTMLElement> = {};
    for (const p of points) {
      let m = live.get(p.id);
      if (!m) {
        const el = document.createElement("div");
        m = new ml.Marker({ element: el, anchor: "center" }).setLngLat([p.lng, p.lat]).addTo(map);
        live.set(p.id, m);
      } else m.setLngLat([p.lng, p.lat]);
      next[p.id] = m.getElement();
    }
    for (const [id, m] of live) {
      if (!next[id]) {
        m.remove();
        live.delete(id);
      }
    }
    setEls(next);
  }, [state, points]);

  // Pins closer than their size at this zoom nudge apart on screen, so none hides another's hit area.
  useEffect(() => {
    const map = mapRef.current;
    if (state !== "ready" || !map) return;
    let frame = 0;
    const spread = () => {
      frame = 0;
      const placed = points.flatMap((p) => {
        const m = markersRef.current.get(p.id);
        const pin = m?.getElement().firstElementChild as HTMLElement | null | undefined;
        if (!m || !pin) return [];
        const at = map.project([p.lng, p.lat]);
        return [{ m, box: [at.x, at.y, pin.offsetWidth + 2, pin.offsetHeight + 2] as [number, number, number, number] }];
      });
      const off = spreadBoxes(placed.map((x) => x.box));
      placed.forEach((x, i) => x.m.setOffset(off[i]));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(spread);
    };
    schedule();
    map.on("move", schedule);
    map.on("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      map.off("move", schedule);
      map.off("resize", schedule);
    };
  }, [state, points, els]);

  // Routes: a solid travelled line and a dashed rest, re-added after each style load.
  useEffect(() => {
    const map = mapRef.current;
    const host = hostRef.current;
    if (state !== "ready" || !map || !host) return;
    const add = () => {
      const ids: string[] = [];
      for (const r of routes) {
        const color = toRgba(r.color ?? DEFAULT_ROUTE_COLOR, host);
        const { done, rest } = splitRoute(r.coords, r.progress ?? 0);
        for (const [part, coords] of [
          ["rest", rest],
          ["done", done],
        ] as const) {
          const id = `su-mv-${r.id}-${part}`;
          ids.push(id);
          const data = lineData(coords.length > 1 ? coords : []);
          const src = map.getSource(id) as GeoJSONSource | undefined;
          if (src) src.setData(data);
          else map.addSource(id, { type: "geojson", data });
          if (!map.getLayer(id))
            map.addLayer({
              id,
              type: "line",
              source: id,
              layout: { "line-cap": "round", "line-join": "round" },
              paint: part === "done" ? { "line-color": color, "line-width": 4 } : { "line-color": color, "line-width": 3, "line-opacity": 0.75, "line-dasharray": [1, 2] },
            });
          else map.setPaintProperty(id, "line-color", color);
        }
      }
      return ids;
    };
    let ids: string[] = [];
    const run = () => {
      ids = add();
    };
    if (map.isStyleLoaded()) run();
    else map.once("idle", run);
    return () => {
      map.off("idle", run);
      if (!mapRef.current || !map.getStyle()) return;
      for (const id of ids) {
        if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(id)) map.removeSource(id);
      }
    };
  }, [state, routes, styleTick, dark]);

  const zoomBy = (d: 1 | -1) => {
    unframed.current = false;
    if (d > 0) mapRef.current?.zoomIn();
    else mapRef.current?.zoomOut();
  };

  // Selection: camera and popup.
  const point = points.find((p) => p.id === selected) ?? null;
  const framed = fit && points.filter((p) => fit.includes(p.id));
  // Order does not matter, so a list that is only sorted another way leaves the camera alone.
  const frame = framed && framed.map((p) => `${p.id} ${p.lat} ${p.lng}`).sort().join("\n");
  // A map that started with nothing to show frames the points and routes that come later as it would have at the start.
  const placed = points.length + routes.length > 0;
  useEffect(() => {
    const map = mapRef.current;
    if (state !== "ready" || !map || !placed || !unframed.current) return;
    unframed.current = false;
    const view = startView(points, routes);
    if (!view || fit || point) return;
    const host = map.getContainer();
    map.fitBounds(view.bounds, { padding: roomyPad(pad, host.clientWidth, host.clientHeight), maxZoom: view.maxZoom, duration: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the first ones come
  }, [state, placed]);
  const lastFrame = useRef<string | undefined>(undefined);
  useEffect(() => {
    const map = mapRef.current;
    const ml = libRef.current;
    if (state !== "ready" || !map || !ml) return;
    const host = map.getContainer();
    const first = lastFrame.current === undefined;
    const fresh = !!frame && frame !== lastFrame.current;
    lastFrame.current = frame ?? "";
    // The start view belongs to the picked point, or to `center`; after that a new list goes first.
    const fitting = fresh && !(first && (point || center));
    let late: (() => void) | undefined;
    if (fitting && framed) {
      const lngs = framed.map((p) => p.lng);
      const lats = framed.map((p) => p.lat);
      const run = () => {
        const want = roomyPad(pad, host.clientWidth, host.clientHeight);
        // Flying to a point leaves its padding on the map, and fitBounds adds to that.
        const has = map.getPadding();
        const padding = { top: Math.max(0, want.top - (has.top ?? 0)), right: Math.max(0, want.right - (has.right ?? 0)), bottom: Math.max(0, want.bottom - (has.bottom ?? 0)), left: Math.max(0, want.left - (has.left ?? 0)) };
        map.fitBounds(
          [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
          ],
          { padding, maxZoom: selectZoom, duration: first || reducedMotion() ? 0 : 900 },
        );
      };
      if (host.clientWidth && host.clientHeight) run();
      else {
        // Behind a tab: there is nothing to fit into until the map is shown.
        late = run;
        map.once("resize", run);
      }
    }
    const drop = late ? () => void map.off("resize", late) : undefined;
    if (!point) {
      popupRef.current?.remove();
      return drop;
    }
    const target = { center: [point.lng, point.lat] as [number, number], zoom: Math.max(map.getZoom(), selectZoom), padding: roomyPad(pad, host.clientWidth, host.clientHeight) };
    if (!fitting) {
      if (reducedMotion()) map.jumpTo(target);
      else map.flyTo({ ...target, duration: 900, essential: false });
    }
    if (popup) popupRef.current?.setLngLat([point.lng, point.lat]).addTo(map);
    return drop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, point?.id, point?.lat, point?.lng, frame, selectZoom, pad, !!popup]);

  const locate = () => {
    const map = mapRef.current;
    const ml = libRef.current;
    if (!map || !ml || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const c: [number, number] = [pos.coords.longitude, pos.coords.latitude];
      const el = document.createElement("span");
      el.className = "block size-3.5 rounded-full border-2 border-white bg-[oklch(0.62_0.18_255)] shadow-[0_0_0_4px_color-mix(in_oklch,oklch(0.62_0.18_255)_25%,transparent)]";
      new ml.Marker({ element: el }).setLngLat(c).addTo(map);
      const t = { center: c, zoom: Math.max(map.getZoom(), 12) };
      if (reducedMotion()) map.jumpTo(t);
      else map.flyTo(t);
    });
  };

  return (
    <div ref={hostRef} data-su-mapview="" role="region" aria-label={ariaLabel} className={cn("isolate h-[520px] rounded-xl border border-border sm:h-[560px]", className)}>
      <style>{CSS}</style>
      <div ref={boxRef} className={cn("absolute inset-0", state !== "ready" && "bg-muted/50")} />
      {state === "nowebgl" && (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">This map needs WebGL, which is turned off in this browser.</p>
      )}
      {points.map((p) => {
        const el = els[p.id];
        if (!el) return null;
        return createPortal(<Pin point={p} color={(p.status && colors[p.status]) || colors.idle} selected={p.id === selected} onPress={() => onSelect?.(p.id)} />, el, p.id);
      })}
      {popupEl && point && popup && createPortal(popup(point), popupEl)}
      {children}
      {legend && <div className="pointer-events-auto absolute bottom-3 left-3 z-[2] max-sm:hidden">{legend}</div>}
      {controls !== false && (show.zoom || show.compass || show.locate) && (
        <div className="absolute top-3 right-3 z-[2] flex flex-col overflow-hidden rounded-[10px] border bg-background/90 shadow-sm backdrop-blur-sm [&>*+*]:border-t">
          {show.zoom && (
            <>
              <CtrlButton label="Zoom in" onClick={() => zoomBy(1)}>
                <svg {...glyph}>
                  <path d="M8 3.5v9M3.5 8h9" />
                </svg>
              </CtrlButton>
              <CtrlButton label="Zoom out" onClick={() => zoomBy(-1)}>
                <svg {...glyph}>
                  <path d="M3.5 8h9" />
                </svg>
              </CtrlButton>
            </>
          )}
          {show.compass && (
            <CtrlButton label={Math.abs(bearing) < 0.5 ? "North is up" : "Reset north"} onClick={() => mapRef.current?.resetNorthPitch({ duration: reducedMotion() ? 0 : 300 })}>
              <span className="grid size-4 place-items-center" style={{ transform: `rotate(${-bearing}deg)` }}>
                <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
                  <path d="M8 1.5 10.5 8h-5z" fill="oklch(0.64 0.21 25)" />
                  <path d="M8 14.5 5.5 8h5z" fill="currentColor" opacity=".45" />
                </svg>
              </span>
            </CtrlButton>
          )}
          {show.locate && (
            <CtrlButton label="Show my location" onClick={locate}>
              <svg {...glyph}>
                <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
              </svg>
            </CtrlButton>
          )}
        </div>
      )}
    </div>
  );
}

export default MapView;

"use client";
/**
 * Semantic Zoom: a floor plan you fly into. At the top you see zones and how full they are; closer in, the aisles and
 * their bins appear as coloured cells; closer still, every bin shows its code and stock, and at the end the bin's
 * own card. Click to go one level deeper, Escape to come back out; a breadcrumb, a panel of totals and children, and
 * a short guided tour keep your place.
 *
 * The camera is one CSS transform on the plan, eased in log scale for zoom so a deep jump does not race; the level of
 * detail switches on how big a bin is on screen, so text only appears once it is readable.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SAMPLE_SITE, type ZoomBin, type ZoomSite } from "./semantic-zoom-data";

export type { ZoomAisle, ZoomBin, ZoomSite, ZoomZone } from "./semantic-zoom-data";
export { SAMPLE_SITE, buildSite } from "./semantic-zoom-data";

export interface SemanticZoomProps {
  site?: ZoomSite;
  title?: string;
  description?: string;
  /** Called with the id of the place the camera settles on (the site is "site"). */
  onLocationChange?: (id: string) => void;
  className?: string;
}

type Kind = "site" | "zone" | "aisle" | "bin";
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface ZNode {
  id: string;
  kind: Kind;
  name: string;
  note?: string;
  parent: string | null;
  children: string[];
  rect: Rect;
  depth: number;
  qty: number;
  capacity: number;
  /** Bins under their reorder point, empty ones included. */
  low: number;
  empty: number;
  picks: number;
  bins: number;
  bin?: ZoomBin;
}

const W = 1200;
const H = 760;
const KIND_LABEL: Record<Kind, string> = { site: "Site", zone: "Zone", aisle: "Aisle", bin: "Bin" };
const CHILD_LABEL: Record<Kind, string> = { site: "Zones", zone: "Aisles", aisle: "Bins", bin: "" };
const FLIGHT_MS = 720;

/** Lays the site out on a W × H plan and rolls the stock up the tree. */
function buildNodes(site: ZoomSite): Map<string, ZNode> {
  const nodes = new Map<string, ZNode>();
  const pad = 36;
  const gap = 30;
  const rows = site.zones.length <= 3 ? [site.zones.length] : [Math.ceil(site.zones.length / 2), Math.floor(site.zones.length / 2)];
  const rowH = (H - pad * 2 - gap * (rows.length - 1)) / rows.length;
  const root: ZNode = { id: "site", kind: "site", name: site.name, parent: null, children: [], rect: { x: 0, y: 0, w: W, h: H }, depth: 0, qty: 0, capacity: 0, low: 0, empty: 0, picks: 0, bins: 0 };
  nodes.set("site", root);
  let zi = 0;
  rows.forEach((count, ri) => {
    const zw = (W - pad * 2 - gap * (count - 1)) / count;
    for (let c = 0; c < count; c++, zi++) {
      const z = site.zones[zi];
      const zr = { x: pad + c * (zw + gap), y: pad + ri * (rowH + gap), w: zw, h: rowH };
      const zone: ZNode = { id: z.id, kind: "zone", name: z.name, note: z.note, parent: "site", children: [], rect: zr, depth: 1, qty: 0, capacity: 0, low: 0, empty: 0, picks: 0, bins: 0 };
      nodes.set(z.id, zone);
      root.children.push(z.id);
      const top = zr.y + 62;
      const areaH = zr.h - 62 - 16;
      const ah = (areaH - 10 * (z.aisles.length - 1)) / z.aisles.length;
      z.aisles.forEach((a, ai) => {
        const ar = { x: zr.x + 16, y: top + ai * (ah + 10), w: zr.w - 32, h: ah };
        const aisle: ZNode = { id: a.id, kind: "aisle", name: a.name, parent: z.id, children: [], rect: ar, depth: 2, qty: 0, capacity: 0, low: 0, empty: 0, picks: 0, bins: 0 };
        nodes.set(a.id, aisle);
        zone.children.push(a.id);
        const bw = (ar.w - 8 - 3 * (a.bins.length - 1)) / a.bins.length;
        a.bins.forEach((b, bi) => {
          const br = { x: ar.x + 4 + bi * (bw + 3), y: ar.y + 14, w: bw, h: ar.h - 18 };
          const low = b.qty < b.reorder ? 1 : 0;
          const empty = b.qty <= 0 ? 1 : 0;
          nodes.set(b.id, { id: b.id, kind: "bin", name: b.code, parent: a.id, children: [], rect: br, depth: 3, qty: b.qty, capacity: b.capacity, low, empty, picks: b.picks, bins: 1, bin: b });
          aisle.children.push(b.id);
          for (const n of [aisle, zone, root]) {
            n.qty += b.qty;
            n.capacity += b.capacity;
            n.low += low;
            n.empty += empty;
            n.picks += b.picks;
            n.bins += 1;
          }
        });
      });
    }
  });
  return nodes;
}

const pct = (n: ZNode) => Math.round((n.qty / (n.capacity || 1)) * 100);
/** What a move to `n` announces. */
const say = (n: ZNode) =>
  n.kind === "bin" && n.bin
    ? `${n.name}: ${n.bin.item}, ${n.bin.qty} of ${n.bin.capacity}${n.low ? ", low" : ""}.`
    : `${n.name}: ${n.children.length} ${CHILD_LABEL[n.kind].toLowerCase()}, ${pct(n)}% full, ${n.low} low bin${n.low === 1 ? "" : "s"}.`;
const int = new Intl.NumberFormat("en-US");
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function SemanticZoom(props: SemanticZoomProps) {
  // Data that comes after the sample starts afresh.
  return <SemanticZoomView key={props.site ? "data" : "sample"} {...props} />;
}

function SemanticZoomView({ site = SAMPLE_SITE, title = "Inside the warehouse", description, onLocationChange, className }: SemanticZoomProps) {
  const uid = useId();
  const reduced = useReducedMotion();
  const nodes = useMemo(() => buildNodes(site), [site]);
  const root = nodes.get("site")!;
  const [at, setAt] = useState("site");
  const [pointed, setCursor] = useState<string | null>();
  // Nothing pointed at yet, or a place that is gone, means the first one here: the site can come after mount.
  const cursor = pointed === null || (pointed && nodes.has(pointed)) ? pointed : ((nodes.get(at) ?? root).children[0] ?? null);
  const [lod, setLod] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [touring, setTouring] = useState(false);
  const [used, setUsed] = useState(false);
  const [announce, setAnnounce] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const planRef = useRef<HTMLDivElement>(null);
  const upRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const cam = useRef({ x: W / 2, y: H / 2, k: 1, fit: 1, anim: 0 });
  const onLoc = useRef(onLocationChange);
  useEffect(() => {
    onLoc.current = onLocationChange;
  });
  const node = (id: string) => nodes.get(id) ?? root;
  const here = node(at);
  const binW = useMemo(() => {
    for (const n of nodes.values()) if (n.kind === "bin") return n.rect.w;
    return 40;
  }, [nodes]);

  /** Writes the camera to the plan and updates the detail level. */
  const apply = useCallback(() => {
    const st = stageRef.current;
    const plan = planRef.current;
    if (!st || !plan) return;
    const c = cam.current;
    const vw = st.clientWidth;
    const vh = st.clientHeight;
    plan.style.transform = `translate(${(vw / 2 - c.x * c.k).toFixed(2)}px, ${(vh / 2 - c.y * c.k).toFixed(2)}px) scale(${c.k.toFixed(5)})`;
    // Rings are drawn in screen pixels: their width in plan units is 1 / zoom.
    plan.style.setProperty("--su-ik", (1 / c.k).toFixed(5));
    const screenBin = binW * c.k;
    setLod(screenBin < 13 ? 0 : screenBin < 46 ? 1 : screenBin < 130 ? 2 : 3);
    setZoomed(c.k > c.fit * 1.05);
  }, [binW]);

  const targetFor = useCallback(
    (r: Rect) => {
      const st = stageRef.current;
      const vw = st?.clientWidth ?? W;
      const vh = st?.clientHeight ?? H;
      const m = 1.12;
      return { x: r.x + r.w / 2, y: r.y + r.h / 2, k: Math.min(vw / (r.w * m), vh / (r.h * m)) };
    },
    [],
  );

  /** Eases the camera to a target: zoom in log scale, centre weighted by 1 / zoom so the target grows where it is. */
  const flyTo = useCallback(
    (to: { x: number; y: number; k: number }) => {
      const c = cam.current;
      cancelAnimationFrame(c.anim);
      if (reduced) {
        Object.assign(c, to);
        apply();
        return;
      }
      const from = { x: c.x, y: c.y, k: c.k };
      const t0 = performance.now();
      const frame = (now: number) => {
        const t = Math.min(1, (now - t0) / FLIGHT_MS);
        const e = ease(t);
        const k = from.k * Math.pow(to.k / from.k, e);
        const w = Math.abs(1 / to.k - 1 / from.k) < 1e-9 ? e : (1 / k - 1 / from.k) / (1 / to.k - 1 / from.k);
        c.k = k;
        c.x = from.x + (to.x - from.x) * w;
        c.y = from.y + (to.y - from.y) * w;
        apply();
        if (t < 1) c.anim = requestAnimationFrame(frame);
      };
      c.anim = requestAnimationFrame(frame);
    },
    [apply, reduced],
  );

  // Fit on mount and on resize; keep the current place framed.
  const atRef = useRef(at);
  useEffect(() => {
    atRef.current = at;
  });
  useLayoutEffect(() => {
    const st = stageRef.current;
    if (!st) return;
    const fitNow = () => {
      const c = cam.current;
      const f = targetFor(root.rect);
      c.fit = f.k;
      cancelAnimationFrame(c.anim);
      Object.assign(c, targetFor(node(atRef.current).rect));
      apply();
    };
    fitNow();
    const ro = new ResizeObserver(fitNow);
    ro.observe(st);
    const c = cam.current;
    return () => {
      ro.disconnect();
      cancelAnimationFrame(c.anim);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- node() reads the memoised map
  }, [nodes, apply, targetFor]);

  /** Moves the location (and the camera) to a node. `user` announces it. */
  const go = useCallback(
    (id: string, user: boolean, nextCursor?: string | null) => {
      const n = nodes.get(id);
      if (!n) return;
      setAt(id);
      setCursor(nextCursor !== undefined ? nextCursor : (n.children[0] ?? null));
      flyTo(targetFor(n.rect));
      if (user) setAnnounce(say(n));
      onLoc.current?.(id);
    },
    [nodes, flyTo, targetFor, setCursor],
  );

  const stopTour = () => setTouring(false);
  const goIn = (id: string) => {
    stopTour();
    go(id, true);
  };
  const goUp = () => {
    stopTour();
    if (here.parent) go(here.parent, true, here.id);
  };

  // Clicking: one level deeper inside the current place, or sideways to the same level outside it.
  const resolveClick = (id: string) => {
    const path: string[] = [];
    for (let n: ZNode | undefined = nodes.get(id); n; n = n.parent ? nodes.get(n.parent) : undefined) path.unshift(n.id);
    const d = here.depth;
    const inside = path[d] === here.id;
    const target = inside ? path[Math.min(path.length - 1, d + 1)] : path[Math.min(path.length - 1, d)];
    if (target && target !== at) goIn(target);
  };

  // Drag to pan, click to fly, Ctrl + wheel or pinch to zoom.
  const drag = useRef<{ x: number; y: number; moved: number; id: number } | null>(null);
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    stopTour();
    drag.current = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy);
    if (d.moved <= 4) return;
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    const c = cam.current;
    cancelAnimationFrame(c.anim);
    c.x -= dx / c.k;
    c.y -= dy / c.k;
    d.x = e.clientX;
    d.y = e.clientY;
    apply();
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || d.moved > 4) return;
    const hit = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>("[data-su-node]");
    if (hit?.dataset.suNode) resolveClick(hit.dataset.suNode);
  };
  const zoomBy = useCallback(
    (f: number, about?: { x: number; y: number }) => {
      const c = cam.current;
      const st = stageRef.current;
      cancelAnimationFrame(c.anim);
      const k = Math.min(c.fit * 40, Math.max(c.fit * 0.6, c.k * f));
      if (about && st) {
        const b = st.getBoundingClientRect();
        const wx = (about.x - b.left - st.clientWidth / 2) / c.k + c.x;
        const wy = (about.y - b.top - st.clientHeight / 2) / c.k + c.y;
        c.x = wx - (wx - c.x) * (c.k / k);
        c.y = wy - (wy - c.y) * (c.k / k);
        c.k = k;
        apply();
      } else flyTo({ x: c.x, y: c.y, k });
    },
    [apply, flyTo],
  );
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setTouring(false);
      zoomBy(Math.exp(-e.deltaY * 0.01), { x: e.clientX, y: e.clientY });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  const onStageKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const kids = here.children;
    const ci = cursor ? kids.indexOf(cursor) : -1;
    const point = (id: string) => {
      setCursor(id);
      setAnnounce(say(node(id)));
    };
    if ((e.key === "ArrowRight" || e.key === "ArrowDown") && kids.length) point(kids[(ci + 1) % kids.length]);
    else if ((e.key === "ArrowLeft" || e.key === "ArrowUp") && kids.length) point(kids[(ci - 1 + kids.length) % kids.length]);
    else if ((e.key === "Enter" || e.key === " ") && cursor) goIn(cursor);
    else if (e.key === "Escape" || e.key === "Backspace") {
      if (!here.parent) return;
      goUp();
    } else if (e.key === "+" || e.key === "=") zoomBy(1.6);
    else if (e.key === "-" || e.key === "_") zoomBy(1 / 1.6);
    else if (e.key === "0" || e.key === "Home") {
      stopTour();
      go("site", true, at === "site" ? cursor : (pathOf(at)[1] ?? null));
    } else return;
    stopTour();
    e.preventDefault();
  };
  const pathOf = (id: string) => {
    const path: string[] = [];
    for (let n: ZNode | undefined = nodes.get(id); n; n = n.parent ? nodes.get(n.parent) : undefined) path.unshift(n.id);
    return path;
  };

  // The tour: a scripted walk down and back up, one step every 2.6s. Any pointer, key or focus inside stops it.
  const tourSteps = useMemo(() => {
    const top = nodes.get("site")?.children ?? [];
    const z0 = top[1] ?? top[0];
    const a0 = nodes.get(z0)?.children[1] ?? nodes.get(z0)?.children[0];
    const b0 = a0 ? nodes.get(a0)?.children[2] : undefined;
    const z1 = top[0];
    return [z0, a0, b0, a0, "site", z1, "site"].filter((x): x is string => !!x);
  }, [nodes]);
  const startTour = () => {
    setTouring(true);
    go(tourSteps[0], false);
  };
  useEffect(() => {
    if (!touring) return;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      if (i >= tourSteps.length) {
        setTouring(false);
        return;
      }
      go(tourSteps[i], false);
    }, 2600);
    return () => window.clearInterval(id);
  }, [touring, tourSteps, go]);

  // After a panel button flies in, its list is replaced: focus the new first child, or Up a level.
  const pendingFocus = useRef(false);
  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const first = listRef.current?.querySelector<HTMLButtonElement>("button");
    (first ?? upRef.current)?.focus();
  }, [at]);

  const path = pathOf(at);
  const lodClass = (min: number) => (lod >= min ? "opacity-100" : "opacity-0");
  const fillTone = (n: ZNode) => (n.low && n.kind === "bin" ? (n.qty === 0 ? "var(--chart-5)" : "var(--chart-4)") : `color-mix(in srgb, var(--foreground) ${12 + Math.round((n.qty / (n.capacity || 1)) * 38)}%, var(--card))`);

  return (
    <section
      aria-labelledby={`${uid}-title`}
      onFocusCapture={(e) => {
        if (touring && !(e.target as HTMLElement).closest("[data-su-tour]")) stopTour();
      }}
      onKeyDownCapture={(e) => {
        if (touring && !(e.target as HTMLElement).closest("[data-su-tour]")) stopTour();
      }}
      className={cn("@container w-full", className)}
    >
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="border-b px-4 py-4 sm:px-5">
          <h3 id={`${uid}-title`} className="text-[15px] font-semibold tracking-tight">
            {title}
          </h3>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            {description ?? `${site.name}: ${root.children.length} zones, ${int.format(root.bins)} bins. Click to go a level deeper, Escape to come back out.`}
          </p>
        </div>
        <div className="grid grid-cols-1 @[900px]:grid-cols-[minmax(0,1fr)_272px]">
          <div className="relative min-w-0 border-b @[900px]:border-r @[900px]:border-b-0">
            <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
              <nav aria-label="Location" className="min-w-0">
                <ol className="flex min-w-0 items-center gap-0.5 text-[12.5px]">
                  {path.map((id, i) => {
                    const n = node(id);
                    const last = i === path.length - 1;
                    return (
                      <li key={id} className={cn("flex min-w-0 items-center gap-0.5", !last && i < path.length - 2 && "@max-[560px]:hidden")}>
                        {i > 0 && (
                          <svg aria-hidden="true" viewBox="0 0 16 16" className={cn("size-3.5 flex-none text-muted-foreground", i === path.length - 2 && path.length > 2 && "@max-[560px]:hidden")} fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                        <button
                          type="button"
                          aria-current={last ? "location" : undefined}
                          onClick={() => {
                            stopTour();
                            go(id, true, path[i + 1] ?? node(id).children[0] ?? null);
                          }}
                          className={cn("truncate rounded-md px-1.5 py-1", last ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}
                        >
                          {n.name}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </nav>
              <button
                type="button"
                data-su-tour=""
                aria-pressed={touring}
                onClick={() => (touring ? stopTour() : startTour())}
                className={cn("inline-flex h-8 flex-none items-center gap-1.5 rounded-lg border px-2.5 text-[12.5px] font-medium hover:bg-muted", touring && "bg-muted", focusRing)}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
                  {touring ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.4-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z" />}
                </svg>
                Guided tour
              </button>
            </div>
            <div
              ref={stageRef}
              role="application"
              tabIndex={0}
              aria-roledescription="zoomable floor plan"
              aria-label={`${title}. Now at ${here.name}${cursor ? `, pointing at ${node(cursor).name}` : ""}.`}
              aria-describedby={`${uid}-keys`}
              onKeyDown={(e) => {
                setUsed(true);
                onStageKey(e);
              }}
              onPointerDown={(e) => {
                setUsed(true);
                onPointerDown(e);
              }}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (drag.current = null)}
              className={cn("relative h-[480px] cursor-grab overflow-hidden bg-[color-mix(in_srgb,var(--foreground)_2.5%,var(--card))] outline-none select-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset @max-[600px]:h-[420px]", zoomed ? "touch-none" : "touch-pan-y")}
            >
              <div ref={planRef} aria-hidden="true" className="absolute top-0 left-0 origin-top-left" style={{ width: W, height: H }}>
                {[...nodes.values()].map((n) => {
                  if (n.kind === "site") return null;
                  const { x, y, w, h } = n.rect;
                  const isCursor = cursor === n.id;
                  const isHere = at === n.id;
                  if (n.kind === "zone")
                    return (
                      <div key={n.id} data-su-node={n.id} className={cn("absolute rounded-[14px] border bg-card transition-[border-color,box-shadow] duration-(--su-dur)", isCursor && "border-foreground shadow-[0_0_0_calc(1.5px*var(--su-ik))_var(--foreground)]", isHere && "border-foreground/40")} style={{ left: x, top: y, width: w, height: h }}>
                        <div className="absolute top-3.5 right-4 left-4 flex items-baseline justify-between gap-2">
                          <span className="truncate text-[19px] font-semibold tracking-tight">{n.name}</span>
                          <span className="text-[15px] text-muted-foreground tabular-nums">{pct(n)}%</span>
                        </div>
                        <div className="absolute top-[38px] right-4 left-4 flex items-center justify-between text-[12px] text-muted-foreground">
                          <span className="truncate">{n.note}</span>
                          {n.low > 0 && <span className="flex-none">{n.low} low</span>}
                        </div>
                      </div>
                    );
                  if (n.kind === "aisle")
                    return (
                      <div key={n.id} data-su-node={n.id} className={cn("absolute rounded-[5px] bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] transition-shadow duration-(--su-dur)", isCursor && "shadow-[0_0_0_calc(1.5px*var(--su-ik))_var(--foreground)]")} style={{ left: x, top: y, width: w, height: h }}>
                        <span className={cn("absolute top-[2.5px] left-[5px] text-[7.5px] leading-[9px] font-medium text-muted-foreground transition-opacity duration-(--su-dur)", lodClass(1))}>
                          {n.name} · {pct(n)}%
                        </span>
                      </div>
                    );
                  const b = n.bin!;
                  return (
                    <div key={n.id} data-su-node={n.id} className={cn("absolute overflow-hidden rounded-[2px] transition-shadow duration-(--su-dur)", (isCursor || isHere) && "shadow-[0_0_0_calc(1.5px*var(--su-ik))_var(--foreground)]")} style={{ left: x, top: y, width: w, height: h, background: lod >= 3 && isHere ? "var(--card)" : fillTone(n) }}>
                      {lod === 2 && (
                        <span className="absolute top-[1.2px] left-[1.2px] block max-w-[calc(100%-2.4px)] truncate rounded-[1px] bg-card px-[0.8px] text-[2.6px] leading-[3.2px] font-medium text-foreground tabular-nums">
                          {b.code}
                          <span className="block">
                            {b.qty}/{b.capacity}
                          </span>
                        </span>
                      )}
                      {lod >= 3 && isHere && (
                        <span className="absolute inset-[1.2px] flex flex-col gap-[0.5px] rounded-[1.5px] bg-card p-[1.2px] text-[1.15px] leading-[1.5px] text-foreground">
                          <span className="font-semibold tabular-nums">{b.code}</span>
                          <span className="truncate">{b.item}</span>
                          <span className="text-muted-foreground tabular-nums">
                            {b.qty} of {b.capacity}
                          </span>
                          <span className="block h-[0.8px] overflow-hidden rounded-full bg-muted">
                            <span className="block h-full rounded-full" style={{ width: `${Math.round((b.qty / b.capacity) * 100)}%`, background: n.low ? "var(--chart-5)" : "var(--foreground)" }} />
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            Reorder at {b.reorder} · {b.picks} picks
                          </span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
              <p id={`${uid}-keys`} className={cn("max-w-[38ch] rounded-md bg-card/85 px-1.5 py-0.5 text-[11.5px] text-muted-foreground transition-opacity duration-(--su-dur-slow) @max-[600px]:sr-only", used && "opacity-0")}>
                Arrow keys pick, Enter goes in, Escape comes out, + and − zoom, 0 fits. Drag to move, Ctrl + scroll to zoom.
              </p>
              <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border bg-background/90 p-0.5 shadow-xs">
                <button type="button" aria-label="Zoom out" onClick={() => (stopTour(), zoomBy(1 / 1.6))} className={cn("grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                    <path d="M3.5 8h9" />
                  </svg>
                </button>
                <button type="button" aria-label="Zoom in" onClick={() => (stopTour(), zoomBy(1.6))} className={cn("grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                    <path d="M3.5 8h9M8 3.5v9" />
                  </svg>
                </button>
                <button type="button" aria-label="Fit the whole site" onClick={() => (stopTour(), go("site", true, path[1] ?? root.children[0] ?? null))} className={cn("grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
          <aside aria-label={`${KIND_LABEL[here.kind]} details`} className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[12px] text-muted-foreground">{KIND_LABEL[here.kind]}</p>
                <p className="truncate text-[17px] font-semibold tracking-tight">{here.kind === "bin" ? `${here.name}, ${here.bin?.item}` : here.name}</p>
              </div>
              <button
                ref={upRef}
                type="button"
                aria-disabled={!here.parent}
                onClick={() => here.parent && goUp()}
                className={cn("inline-flex h-8 flex-none items-center gap-1 rounded-lg border px-2 text-[12.5px] font-medium", here.parent ? "hover:bg-muted" : "cursor-default text-muted-foreground opacity-60", focusRing)}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 12.5v-9M4 7l4-4 4 4" />
                </svg>
                Up a level
              </button>
            </div>
            <div>
              <p className="flex flex-wrap items-baseline gap-x-1.5 text-[12.5px] text-muted-foreground">
                <span className="text-[22px] leading-7 font-semibold tracking-tight text-foreground tabular-nums">{int.format(here.qty)}</span>
                {here.kind === "bin" ? `of ${int.format(here.capacity)} units` : `units on hand, ${pct(here)}% of the space`}
              </p>
              {here.kind === "bin" ? (
                <p className="mt-2 text-[12.5px] text-muted-foreground">
                  {here.low ? <span className={cn("font-medium", STATE_TEXT.blocked)}>Below its reorder point of {here.bin?.reorder}.</span> : `Reorders below ${here.bin?.reorder}.`} {int.format(here.picks)} picks today.
                </p>
              ) : (
                <>
                  <div aria-hidden="true" className="mt-3 flex h-2 gap-[2px] overflow-hidden rounded-full">
                    {[
                      { n: here.bins - here.low, bg: "color-mix(in srgb, var(--foreground) 32%, transparent)" },
                      { n: here.low - here.empty, bg: "var(--chart-4)" },
                      { n: here.empty, bg: "var(--chart-5)" },
                    ].map((s, i) => (s.n > 0 ? <span key={i} className="h-full" style={{ flexGrow: s.n, background: s.bg }} /> : null))}
                  </div>
                  <dl className="mt-2.5 grid gap-1 text-[12.5px]">
                    {[
                      { label: "Stocked bins", n: here.bins - here.low, bg: "color-mix(in srgb, var(--foreground) 32%, transparent)" },
                      { label: "Below reorder point", n: here.low - here.empty, bg: "var(--chart-4)" },
                      { label: "Empty", n: here.empty, bg: "var(--chart-5)" },
                    ].map((s) => (
                      <div key={s.label} className="flex items-center justify-between gap-2">
                        <dt className="inline-flex items-center gap-2 text-muted-foreground">
                          <span aria-hidden="true" className="size-2 rounded-[2px]" style={{ background: s.bg }} />
                          {s.label}
                        </dt>
                        <dd className="font-medium tabular-nums">{int.format(s.n)}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-2 text-[12px] text-muted-foreground">{int.format(here.picks)} picks today</p>
                </>
              )}
            </div>
            {here.children.length > 0 && (
              <div className="border-t pt-3">
                <h4 className="mb-1 text-[12px] font-medium text-muted-foreground">{CHILD_LABEL[here.kind]}</h4>
                <ul ref={listRef} className="-mx-1.5 grid max-h-[300px] gap-0.5 overflow-y-auto">
                  {here.children.map((id) => {
                    const c = node(id);
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          aria-label={`${c.kind === "bin" ? `${c.name}, ${c.bin?.item}` : c.name}: ${pct(c)}% full${c.low ? `, ${c.kind === "bin" ? "low" : `${c.low} low`}` : ""}`}
                          onClick={() => {
                            pendingFocus.current = true;
                            goIn(id);
                          }}
                          onFocus={() => setCursor(id)}
                          className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] hover:bg-muted", cursor === id && "bg-muted/70", focusRing)}
                        >
                          <span className="truncate">{c.kind === "bin" ? `${c.name} · ${c.bin?.item}` : c.name}</span>
                          <span className={cn("text-[12px] tabular-nums", c.low && c.kind === "bin" ? STATE_TEXT.failed : "text-muted-foreground")}>{c.kind === "bin" ? `${c.qty}/${c.capacity}` : `${pct(c)}%${c.low ? ` · ${c.low} low` : ""}`}</span>
                          <span aria-hidden="true" className="col-span-2 mt-1 block h-[3px] overflow-hidden rounded-full bg-muted">
                            <span className="block h-full rounded-full" style={{ width: `${pct(c)}%`, background: c.low && c.kind === "bin" ? "var(--chart-5)" : "color-mix(in srgb, var(--foreground) 55%, transparent)" }} />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

export default SemanticZoom;

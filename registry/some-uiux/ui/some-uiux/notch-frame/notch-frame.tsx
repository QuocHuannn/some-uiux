"use client";
/** @registry name="notch-frame" type="ui" title="Notch Frame" description="A card whose outline flows around the things that sit on its edge." */

/**
 * NotchFrame draws its surface as one SVG path: the box minus a notch for every NotchItem. Fill, border, shadow and an
 * optional backdrop all follow that path. Each notch is three springs (centre, width, depth), so it opens, closes and
 * slides, and the outline is worked out again on every frame of that; two notches that come close merge, one near a
 * corner takes the corner. Everything is measured by ResizeObserver, never while a spring runs.
 */
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
/* Adapted from Passopla/notches-ui (MIT, Copyright (c) 2026 Amanzi Connexions (Pty) Ltd) registry/notch/ui/notch-frame.tsx and registry/notch/lib/notch-tracker.ts at 523f4de. */

import { isSettled, prefersReducedMotion, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import { notchPath, type Notch, type NotchEdge } from "./notch-path";

/** An edge of the frame. `start` and `end` follow the reading direction. */
export type NotchSide = "top" | "bottom" | "start" | "end";
export interface NotchSpot {
  side: NotchSide;
  /** 0 is the start (or the top) of the edge, 1 its end. */
  position: number;
}

export interface NotchFrameProps extends HTMLAttributes<HTMLDivElement> {
  /** Radius of the frame's own corners, in px. Default 24. */
  radius?: number;
  /** Space between an item and the edge that runs around it, in px. Default 8. */
  gap?: number;
  /** Radius of the curves that lead into a notch, in px. Default 14. */
  fillet?: number;
  /** A hairline along the outline. Default true. */
  border?: boolean;
  /** Depth under the frame. Default "sm". */
  shadow?: "none" | "sm" | "lg";
  /** A picture, a gradient or a video under the content, cut to the outline. */
  backdrop?: ReactNode;
}

const FOLLOW: SpringConfig = { stiffness: 340, damping: 27, rest: 0.05 };
/** While a hand moves the item. */
const HELD: SpringConfig = { stiffness: 1500, damping: 75, rest: 0.05 };

const SHADOW = {
  none: "",
  sm: "[filter:drop-shadow(0_1px_1.5px_rgb(0_0_0/0.07))]",
  lg: "[filter:drop-shadow(0_1px_2px_rgb(0_0_0/0.08))_drop-shadow(0_14px_22px_rgb(0_0_0/0.12))] dark:[filter:drop-shadow(0_14px_22px_rgb(0_0_0/0.45))]",
} as const;

interface Spec {
  side: NotchSide;
  open: boolean;
  radius?: number;
}

/** One notch. An item that is gone leaves its notch behind until it has closed. */
interface Entry {
  el: HTMLElement | null;
  inner: HTMLElement | null;
  spec: Spec;
  edge: NotchEdge;
  /** Measured: centre and length along the edge, depth into the frame, corner radius. */
  to: { c: number; w: number; v: number };
  r: number | undefined;
  c: SpringState;
  w: SpringState;
  v: SpringState;
  placed: boolean;
  held: boolean;
}

interface Engine {
  add(el: HTMLElement, inner: HTMLElement): () => void;
  /** What the item asks for. Called right after `add` and on every change. */
  sync(el: HTMLElement, spec: Spec): void;
  hold(el: HTMLElement, on: boolean): void;
  root(): HTMLElement | null;
  rtl(): boolean;
}

const FrameContext = createContext<Engine | null>(null);
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const still = (x: number): SpringState => ({ x, v: 0 });
const flat = (edge: NotchEdge) => edge === "top" || edge === "bottom";

/** The corner radius of what is drawn in the item, so the notch can run parallel to it. */
function radiusOf(inner: HTMLElement): number | undefined {
  const child = inner.firstElementChild;
  if (!child) return undefined;
  const s = getComputedStyle(child);
  const raw = s.borderTopLeftRadius.split(" ")[0];
  const n = parseFloat(raw) || 0;
  if (!n) return undefined;
  const half = Math.min(inner.offsetWidth, inner.offsetHeight) / 2;
  return Math.min(half, raw.endsWith("%") ? (n / 100) * inner.offsetWidth : n);
}

interface Drawing {
  radius: number;
  gap: number;
  fillet: number;
}

function createEngine() {
  let paint: (d: string) => void = () => {};
  let root: HTMLElement | null = null;
  let options: Drawing = { radius: 24, gap: 8, fillet: 14 };
  let size = { w: 0, h: 0 };
  let entries: Entry[] = [];
  let raf = 0;
  let last = 0;
  let ro: ResizeObserver | null = null;

  const rtl = () => !!root && getComputedStyle(root).direction === "rtl";
  const edgeOf = (side: NotchSide): NotchEdge => (side === "start" ? (rtl() ? "right" : "left") : side === "end" ? (rtl() ? "left" : "right") : side);

  /** Where the item's own element is drawn on the way: the notch leads, the item goes with it. */
  const pose = (e: Entry) => {
    const inner = e.inner;
    if (!inner) return;
    const goal = e.spec.open ? e.to.v : 0;
    const k = e.to.v > 0 ? Math.min(1, Math.max(0, e.v.x / e.to.v)) : 1;
    const slide = e.c.x - e.to.c;
    const rest = Math.abs(slide) < 0.05 && Math.abs(e.v.x - goal) < 0.05 && Math.abs(e.w.x - e.to.w) < 0.05;
    inner.style.visibility = rest && !e.spec.open ? "hidden" : "";
    if (rest && e.spec.open) {
      inner.style.transform = inner.style.opacity = inner.style.clipPath = inner.style.willChange = "";
      return;
    }
    const away = (1 - k) * (e.edge === "top" || e.edge === "left" ? -10 : 10);
    const [x, y] = flat(e.edge) ? [slide, away] : [away, slide];
    inner.style.willChange = "transform, opacity";
    inner.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(0.9 + 0.1 * k).toFixed(4)})`;
    inner.style.opacity = String(Math.min(1, Math.max(0, k * 1.8 - 0.6)));
    // An item that just grew shows only as much of itself as its notch already has room for.
    const side = Math.max(0, (e.to.w - e.w.x) / 2);
    const deep = e.spec.open && k > 0.5 ? Math.max(0, e.to.v - e.v.x) : 0;
    const cut = e.edge === "top" ? [0, side, deep, side] : e.edge === "bottom" ? [deep, side, 0, side] : e.edge === "left" ? [side, deep, side, 0] : [side, 0, side, deep];
    inner.style.clipPath = e.spec.open && (side > 0.5 || deep > 0.5) ? `inset(${cut.map((n) => `${n.toFixed(1)}px`).join(" ")} round ${e.r ?? 0}px)` : "";
  };

  const draw = () => {
    const { gap } = options;
    const list: Notch[] = [];
    for (const e of entries) {
      pose(e);
      if (!e.placed || e.v.x < 0.2) continue;
      list.push({ edge: e.edge, start: e.c.x - e.w.x / 2 - gap, end: e.c.x + e.w.x / 2 + gap, depth: e.v.x + gap * Math.min(1, e.v.x / 12), radius: e.r === undefined ? undefined : e.r + gap });
    }
    paint(notchPath(size.w, size.h, list, { radius: options.radius, fillet: options.fillet, inset: 0.5 }));
  };

  const goals = (e: Entry) => [
    [e.c, e.to.c],
    [e.w, e.to.w],
    [e.v, e.el && e.spec.open ? e.to.v : 0],
  ] as const;

  const land = () => {
    for (const e of entries) {
      e.c = still(e.to.c);
      e.w = still(e.to.w);
      e.v = still(e.el && e.spec.open ? e.to.v : 0);
    }
    entries = entries.filter((e) => e.el);
    draw();
  };

  const tick = (now: number) => {
    const dt = Math.min(64, now - last);
    last = now;
    let moving = false;
    for (const e of entries) {
      const cfg = e.held ? HELD : FOLLOW;
      const [c, w, v] = goals(e).map(([s, to]) => {
        const next = stepSpring(s, to, dt, cfg);
        if (isSettled(next, to, cfg)) return still(to);
        moving = true;
        return next;
      });
      Object.assign(e, { c, w, v });
    }
    if (!moving) entries = entries.filter((e) => e.el);
    draw();
    raf = moving ? requestAnimationFrame(tick) : 0;
  };

  const run = () => {
    if (!root) return;
    if (prefersReducedMotion()) {
      cancelAnimationFrame(raf);
      raf = 0;
      return land();
    }
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  /** Reads every box once. A frame that changed size takes its notches along at once; anything else springs. */
  const measure = () => {
    if (!root) return;
    const box = root.getBoundingClientRect();
    const w = root.offsetWidth;
    const h = root.offsetHeight;
    if (!w || !h) {
      // Folded away or not displayed: nothing to draw, and nothing to spring from when it is back.
      size = { w: 0, h: 0 };
      return paint("");
    }
    // Client rects are in screen pixels: undo a zoomed or scaled ancestor.
    const k = box.width / w || 1;
    const resized = w !== size.w || h !== size.h;
    size = { w, h };
    let changed = false;
    for (const e of entries) {
      if (!e.el || !e.inner) continue;
      e.edge = edgeOf(e.spec.side);
      const b = e.el.getBoundingClientRect();
      const x = (b.left - box.left) / k;
      const y = (b.top - box.top) / k;
      const bw = b.width / k;
      const bh = b.height / k;
      const to = flat(e.edge) ? { c: x + bw / 2, w: bw, v: e.edge === "top" ? y + bh : h - y } : { c: y + bh / 2, w: bh, v: e.edge === "left" ? x + bw : w - x };
      if (bw < 1 || bh < 1) to.v = 0;
      e.r = e.spec.radius ?? radiusOf(e.inner);
      const same = Math.abs(to.c - e.to.c) + Math.abs(to.w - e.to.w) + Math.abs(to.v - e.to.v) < 0.05;
      if (!e.placed) {
        // The frame's first notches are simply there; one that joins later opens from the edge.
        e.placed = true;
        e.c = still(to.c);
        e.w = still(to.w * (first ? 1 : 0.7));
        e.v = still(first && e.spec.open ? to.v : 0);
        changed = true;
      } else if (resized && !same) {
        e.c = { x: e.c.x + to.c - e.to.c, v: e.c.v };
        e.w = still(to.w);
        if (e.spec.open && Math.abs(e.v.x - e.to.v) < 0.5) e.v = still(to.v);
        changed = true;
      } else if (!same) changed = true;
      e.to = to;
    }
    first = false;
    if (resized || changed) draw();
    if (entries.some((e) => goals(e).some(([s, to]) => Math.abs(s.x - to) > 0.05))) run();
  };
  let first = true;

  const find = (el: HTMLElement) => entries.find((e) => e.el === el);

  const engine: Engine = {
    add(el, inner) {
      const zero = { c: 0, w: 0, v: 0 };
      entries.push({ el, inner, spec: { side: "top", open: true }, edge: "top", to: zero, r: undefined, c: still(0), w: still(0), v: still(0), placed: false, held: false });
      ro?.observe(el);
      return () => {
        const e = find(el);
        ro?.unobserve(el);
        if (!e) return;
        e.el = e.inner = null;
        run();
      };
    },
    sync(el, spec) {
      const e = find(el);
      if (!e) return;
      const edge = edgeOf(spec.side);
      const moved = e.placed && edge !== e.edge;
      if (moved) {
        // Another edge: the old notch closes where it was, a new one opens.
        entries.push({ ...e, el: null, inner: null });
        e.placed = false;
      }
      const toggled = spec.open !== e.spec.open;
      e.edge = edge;
      e.spec = spec;
      measure();
      if (moved || toggled) run();
    },
    hold(el, on) {
      const e = find(el);
      if (e) e.held = on;
    },
    root: () => root,
    rtl,
  };

  return {
    engine,
    set(next: Drawing) {
      options = next;
      if (root) draw();
    },
    mount(el: HTMLElement, onPath: (d: string) => void) {
      root = el;
      paint = onPath;
      entries = entries.filter((e) => e.el);
      ro = new ResizeObserver(measure);
      ro.observe(el);
      for (const e of entries) if (e.el) ro.observe(e.el);
      measure();
      const calm = matchMedia("(prefers-reduced-motion: reduce)");
      const settle = () => calm.matches && run();
      calm.addEventListener("change", settle);
      return () => {
        cancelAnimationFrame(raf);
        raf = 0;
        ro?.disconnect();
        ro = null;
        root = null;
        first = true;
        size = { w: 0, h: 0 };
        for (const e of entries) e.placed = false;
        calm.removeEventListener("change", settle);
      };
    },
  };
}

/** The frame. Put NotchItems anywhere inside it; everything else is ordinary content. */
export function NotchFrame({ radius = 24, gap = 8, fillet = 14, border = true, shadow = "sm", backdrop, className, style, children, ...rest }: NotchFrameProps) {
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const shape = useRef("");
  const [core] = useState(createEngine);
  const cutsBackdrop = backdrop != null;

  useIsoLayoutEffect(() => core.set({ radius, gap, fillet }), [core, radius, gap, fillet]);
  // A backdrop or a border that comes later takes the outline there already is.
  useIsoLayoutEffect(() => {
    if (!shape.current) return;
    line.current?.setAttribute("d", shape.current);
    if (back.current) back.current.style.clipPath = `path("${shape.current}")`;
  }, [border, cutsBackdrop]);
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    return core.mount(el, (d) => {
      if (d === shape.current) return;
      shape.current = d;
      fill.current?.setAttribute("d", d);
      line.current?.setAttribute("d", d);
      // No outline: the notches have taken the whole frame.
      if (back.current) back.current.style.clipPath = d ? `path("${d}")` : "inset(50%)";
      el.setAttribute("data-su-notch-ready", "");
    });
  }, [core]);

  return (
    <FrameContext.Provider value={core.engine}>
      <div
        ref={root}
        tabIndex={-1}
        data-su-notch-frame=""
        className={cn("group/notch relative isolate text-card-foreground outline-none", className)}
        style={{ "--su-notch-gap": `${gap}px`, "--su-notch-radius": `${radius}px`, ...style } as CSSProperties}
        {...rest}
      >
        {/* Until the outline is drawn (server HTML, first paint), and on paper, where the width is another one, a plain rounded card stands in. */}
        <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 -z-10 rounded-(--su-notch-radius) bg-(--su-notch-fill,var(--card)) group-data-su-notch-ready/notch:hidden print:block!", border && "border border-(--su-notch-line,var(--border))")} />
        <svg aria-hidden="true" focusable="false" className={cn("pointer-events-none absolute inset-0 -z-10 size-full overflow-visible print:hidden", SHADOW[shadow])}>
          <path ref={fill} className="fill-(--su-notch-fill,var(--card)) forced-colors:fill-[Canvas]" />
        </svg>
        {cutsBackdrop && (
          <div ref={back} data-su-notch-backdrop="" className="absolute inset-0 -z-10 overflow-hidden rounded-(--su-notch-radius) group-data-su-notch-ready/notch:rounded-none print:rounded-(--su-notch-radius)! print:[clip-path:none]!">
            {backdrop}
          </div>
        )}
        {border && (
          <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible print:hidden">
            <path ref={line} fill="none" strokeWidth={1} className="stroke-(--su-notch-line,var(--border)) forced-colors:stroke-[CanvasText]" />
          </svg>
        )}
        {children}
      </div>
    </FrameContext.Provider>
  );
}

interface Grip {
  onPointerDown(e: PointerEvent<HTMLElement>): void;
  onPointerMove(e: PointerEvent<HTMLElement>): void;
  onPointerUp(e: PointerEvent<HTMLElement>): void;
  onPointerCancel(e: PointerEvent<HTMLElement>): void;
  onLostPointerCapture(e: PointerEvent<HTMLElement>): void;
  onBlur(): void;
  onKeyDown(e: KeyboardEvent<HTMLElement>): void;
  spot: NotchSpot;
}
const GripContext = createContext<Grip | null>(null);

const SPOT = { start: 0, center: 0.5, end: 1 } as const;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export interface NotchItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "onMove"> {
  /** The edge it sits on. `start` and `end` follow the reading direction. Default "top". */
  side?: NotchSide;
  /** Where along that edge. Default "center". */
  align?: "start" | "center" | "end";
  /** Where along the edge as a number, 0 to 1. Wins over `align`. */
  position?: number;
  /** Space kept from the frame's corners, in px. 0 puts an item at `start` or `end` right in the corner. Default 0. */
  inset?: number;
  /** false closes the notch and hides the item; it stays mounted. Default true. */
  open?: boolean;
  /** Corner radius of the item, in px. Default: read from the first element inside. */
  radius?: number;
  /** Lets a NotchHandle inside the item move it. Called with each new spot; keep it in state and pass it back as `side` and `position`. */
  onMove?: (spot: NotchSpot) => void;
  /** The edges it may be moved to. Default all four. */
  sides?: readonly NotchSide[];
}

const ALL_SIDES: readonly NotchSide[] = ["top", "end", "bottom", "start"];

/** Something that sits on the frame's edge: a logo, a menu, a button, a status. The outline goes around it. */
export function NotchItem({ side = "top", align = "center", position, inset = 0, open = true, radius, onMove, sides = ALL_SIDES, className, style, children, ...rest }: NotchItemProps) {
  const frame = useContext(FrameContext);
  if (!frame) throw new Error("NotchItem must be inside a NotchFrame");
  const el = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const at = clamp01(position ?? SPOT[align]);
  const spec = useMemo<Spec>(() => ({ side, open, radius }), [side, open, radius]);

  useIsoLayoutEffect(() => (el.current && inner.current ? frame.add(el.current, inner.current) : undefined), [frame]);
  useIsoLayoutEffect(() => {
    if (el.current) frame.sync(el.current, spec);
  }, [frame, spec, at, inset]);

  // Focus never goes down with an item that closes.
  useIsoLayoutEffect(() => {
    if (!open && el.current?.contains(document.activeElement)) frame.root()?.focus({ preventScroll: true });
  }, [open, frame]);

  const spot = useMemo<NotchSpot>(() => ({ side, position: at }), [side, at]);
  const drag = useRef<{ id: number; from: NotchSpot; now: NotchSpot; dx: number; dy: number } | null>(null);

  const finish = useCallback(
    (keep: boolean) => {
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      if (el.current) frame.hold(el.current, false);
      if (!keep && (d.now.side !== d.from.side || d.now.position !== d.from.position)) onMove?.(d.from);
    },
    [frame, onMove],
  );
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && drag.current) {
        e.preventDefault();
        e.stopPropagation();
        finish(false);
      }
    };
    const onBlur = () => finish(false);
    // First in line: a dialog around the frame stays open.
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("blur", onBlur);
    };
  }, [finish]);

  const grip: Grip = {
    spot,
    onPointerDown(e) {
      const item = el.current;
      if (!onMove || !item || drag.current || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const b = item.getBoundingClientRect();
      drag.current = { id: e.pointerId, from: spot, now: spot, dx: e.clientX - (b.left + b.width / 2), dy: e.clientY - (b.top + b.height / 2) };
      frame.hold(item, true);
    },
    onPointerMove(e) {
      const d = drag.current;
      const item = el.current;
      const root = frame.root();
      if (!d || d.id !== e.pointerId || !item || !root) return;
      const f = root.getBoundingClientRect();
      const b = item.getBoundingClientRect();
      const k = f.width / root.offsetWidth || 1;
      const rtl = frame.rtl();
      const px = e.clientX - f.left;
      const py = e.clientY - f.top;
      const far: Record<NotchSide, number> = { top: py, bottom: f.height - py, start: rtl ? f.width - px : px, end: rtl ? px : f.width - px };
      // The nearest edge, with a little pull towards the one it is on so a corner does not flicker.
      const next = sides.reduce((a, s) => (far[s] - (s === d.now.side ? 24 : 0) < far[a] - (a === d.now.side ? 24 : 0) ? s : a), sides.includes(d.now.side) ? d.now.side : sides[0]);
      const across = next === "top" || next === "bottom";
      const turned = across !== (d.now.side === "top" || d.now.side === "bottom");
      // Its length on the new edge is not known before it is there; the next move has it.
      const length = (across ? b.width : b.height) / k;
      const room = (across ? f.width : f.height) / k - inset * 2 - length;
      const centre = (across ? px - (turned ? 0 : d.dx) : py - (turned ? 0 : d.dy)) / k;
      if (turned) d.dx = d.dy = 0;
      const raw = room > 0 ? clamp01((centre - inset - length / 2) / room) : 0.5;
      const spotNow = { side: next, position: Math.round((across && rtl ? 1 - raw : raw) * 1000) / 1000 };
      if (spotNow.side === d.now.side && spotNow.position === d.now.position) return;
      d.now = spotNow;
      onMove?.(spotNow);
    },
    onPointerUp(e) {
      if (drag.current?.id === e.pointerId) finish(true);
    },
    onPointerCancel: (e) => void (drag.current?.id === e.pointerId && finish(false)),
    onLostPointerCapture: (e) => void (drag.current?.id === e.pointerId && finish(false)),
    onBlur: () => finish(false),
    onKeyDown(e) {
      if (!onMove || drag.current) return;
      const across = side === "top" || side === "bottom";
      const forward = frame.rtl() ? "ArrowLeft" : "ArrowRight";
      const back = frame.rtl() ? "ArrowRight" : "ArrowLeft";
      let to: NotchSpot | null = null;
      if (e.key === "Home") to = { side, position: 0 };
      else if (e.key === "End") to = { side, position: 1 };
      else if (e.key === forward || e.key === back || e.key === "ArrowUp" || e.key === "ArrowDown") {
        const lane = e.key === "ArrowUp" || e.key === "ArrowDown" ? "tall" : "flat";
        const dir = e.key === forward || e.key === "ArrowDown" ? 1 : -1;
        const toward: NotchSide = lane === "flat" ? (dir === 1 ? "end" : "start") : dir === 1 ? "bottom" : "top";
        const along = (lane === "flat") === across;
        // Along the edge in tenths, round the corner at its end; towards another edge, over to that one.
        if (along && (dir === 1 ? at < 0.999 : at > 0.001)) to = { side, position: Math.round(clamp01(at + dir * 0.1) * 100) / 100 };
        else if (along && sides.includes(toward)) to = { side: toward, position: side === "top" || side === "start" ? 0 : 1 };
        else if (!along && toward !== side && sides.includes(toward)) to = { side: toward, position: at };
        else e.preventDefault();
      }
      if (!to) return;
      e.preventDefault();
      onMove(to);
    },
  };

  const across = side === "top" || side === "bottom";
  return (
    <div
      ref={el}
      data-su-notch-item=""
      data-side={side}
      className={cn(
        "group/notch-item absolute z-10 w-max max-w-full",
        side === "top" && "top-0",
        side === "bottom" && "bottom-0",
        side === "start" && "start-0",
        side === "end" && "end-0",
        across ? "start-[calc(var(--su-notch-inset)+var(--su-notch-at)*(100%-2*var(--su-notch-inset)))] [translate:calc(var(--su-notch-at)*-100%)_0] rtl:[translate:calc(var(--su-notch-at)*100%)_0]" : "top-[calc(var(--su-notch-inset)+var(--su-notch-at)*(100%-2*var(--su-notch-inset)))] [translate:0_calc(var(--su-notch-at)*-100%)]",
        className,
      )}
      style={{ "--su-notch-at": at, "--su-notch-inset": `${inset}px`, ...style } as CSSProperties}
      {...rest}
    >
      <div
        ref={inner}
        inert={!open}
        className="not-group-data-su-notch-ready/notch:bg-(--su-notch-page,var(--background)) not-group-data-su-notch-ready/notch:shadow-[0_0_0_var(--su-notch-gap)_var(--su-notch-page,var(--background))] print:bg-(--su-notch-page,var(--background)) print:shadow-[0_0_0_var(--su-notch-gap)_var(--su-notch-page,var(--background))]"
        style={{ borderRadius: radius ?? 16 }}
      >
        <GripContext.Provider value={onMove ? grip : null}>{children}</GripContext.Provider>
      </div>
    </div>
  );
}

export interface NotchHandleProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** The accessible name. Default "Move". */
  label?: string;
  /** What a screen reader hears after a move by keyboard. Default: the edge and how far along it, in English. */
  describe?: (spot: NotchSpot) => string;
}

const say = (s: NotchSpot) => `${{ top: "Top", bottom: "Bottom", start: "Start", end: "End" }[s.side]} edge, ${Math.round(s.position * 100)}%`;

/** The grip that moves a NotchItem with `onMove`: drag it, or focus it and use the arrow keys, Home and End. */
export function NotchHandle({ label = "Move", describe = say, className, children, ...rest }: NotchHandleProps) {
  const grip = useContext(GripContext);
  const id = useId();
  const [said, setSaid] = useState(false);
  if (!grip) return null;
  const { spot, onKeyDown, ...pointer } = grip;
  return (
    <button
      type="button"
      aria-label={label}
      aria-describedby={id}
      className={cn("grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-full text-muted-foreground outline-none select-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing", className)}
      {...rest}
      {...pointer}
      onKeyDown={(e) => {
        rest.onKeyDown?.(e);
        if (e.defaultPrevented) return;
        onKeyDown(e);
        if (e.defaultPrevented) setSaid(true);
      }}
    >
      {children ?? (
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current group-data-[side=end]/notch-item:rotate-90 group-data-[side=start]/notch-item:rotate-90">
          {[4, 8, 12].flatMap((y) => [6, 10].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.1} />))}
        </svg>
      )}
      <span id={id} className="sr-only" aria-live={said ? "polite" : undefined}>
        {describe(spot)}
      </span>
    </button>
  );
}

export default NotchFrame;

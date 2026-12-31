"use client";
/** @registry name="scoop-card" type="ui" title="Scoop Card" description="A card with a round object resting in a scoop of its edge. Lift the object and the edge springs closed." */

/**
 * ScoopCard draws its surface as one SVG path with a scoop in one edge, and seats a round object in it. Two springs run
 * the show: one carries the object, a looser one moves the edge after it, so the edge clings, closes, swells a little
 * and settles. Fill, border and shadow are the same path, so they follow the edge in every browser.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type HTMLAttributes, type PointerEvent, type ReactNode } from "react";
import { isSettled, prefersReducedMotion, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import { scoopPath, scoopReach, type ScoopEdge } from "./scoop-path";

export type ScoopSide = "top" | "bottom" | "start" | "end";

export interface ScoopCardProps extends HTMLAttributes<HTMLDivElement> {
  /** The round thing in the scoop: a photo, a coin, an avatar, a button. null and it leaves, and the edge closes. */
  object?: ReactNode;
  /** Diameter of the object, in px. Default 88. */
  size?: number;
  /** The edge it rests in. `start` and `end` follow the reading direction. Default "top". */
  side?: ScoopSide;
  /** Where along the edge, 0 to 1. It stops short of the corners by itself. Default 0.5. */
  position?: number;
  /** How much of the object is inside the card, 0 to 1. Default 0.5. */
  sink?: number;
  /** Space between the object and the edge around it, in px. Default 8. */
  gap?: number;
  /** Radius of the curves that lead into the scoop, in px. Default 14. */
  fillet?: number;
  /** Radius of the card's corners, in px. Default 20. */
  radius?: number;
  /** What lifts the object: pointing at (or focusing) the object, or anywhere on the card, or nothing. Default "object". */
  liftOn?: "object" | "card" | "none";
  /** Lifted or not, when you hold the state. Wins over `liftOn`. */
  lifted?: boolean;
  /** Called when pointing or focus would lift the object or put it back. */
  onLiftedChange?: (lifted: boolean) => void;
  /** How far it lifts, in px. Default: just clear of the edge. */
  liftBy?: number;
  /** A hairline along the outline. Default true. */
  border?: boolean;
  /** Depth under the card. Default "sm". */
  shadow?: "none" | "sm" | "lg";
}

const OBJECT: SpringConfig = { stiffness: 260, damping: 22, rest: 0.002 };
const EDGE: SpringConfig = { stiffness: 300, damping: 15, rest: 0.03 };

const SHADOW = {
  none: "",
  sm: "[filter:drop-shadow(0_1px_1.5px_rgb(0_0_0/0.07))]",
  lg: "[filter:drop-shadow(0_1px_2px_rgb(0_0_0/0.08))_drop-shadow(0_14px_22px_rgb(0_0_0/0.12))] dark:[filter:drop-shadow(0_14px_22px_rgb(0_0_0/0.45))]",
} as const;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Everything the frame loop reads. Written on render, never state. */
interface Plan {
  side: ScoopSide;
  size: number;
  inside: number;
  depth: number;
  cut: number;
  fillet: number;
  radius: number;
  gap: number;
  liftBy: number;
  /** 0 seated, 1 lifted, 1.6 gone. */
  goal: number;
}

export function ScoopCard({ object, size = 88, side = "top", position = 0.5, sink = 0.5, gap = 8, fillet = 14, radius = 20, liftOn = "object", lifted, onLiftedChange, liftBy, border = true, shadow = "sm", className, style, children, onPointerEnter, onPointerLeave, onPointerDown, onPointerUp, onPointerCancel, onFocus, onBlur, ...rest }: ScoopCardProps) {
  const root = useRef<HTMLDivElement>(null);
  const seat = useRef<HTMLDivElement>(null);
  const thing = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLSpanElement>(null);
  const fill = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);

  // Pointed at (or held by a finger), and focused by keyboard: either keeps it up.
  const [over, setOver] = useState({ hand: false, focus: false });
  const has = object !== undefined && object !== null && object !== false;
  // An object that leaves is still drawn while it goes.
  const [last, setLast] = useState<ReactNode>(object);
  if (has && last !== object) setLast(object);
  const [gone, setGone] = useState(!has);
  if (has && gone) setGone(false);

  const up = lifted ?? (liftOn !== "none" && (over.hand || over.focus));
  const inside = size * clamp01(sink);
  const depth = inside + gap;
  const cut = size / 2 + gap;
  const plan: Plan = { side, size, inside, depth, cut, fillet, radius, gap, liftBy: liftBy ?? depth + 6, goal: !has ? 1.6 : up ? 1 : 0 };
  const live = useRef(plan);
  const engine = useRef<{ run(): void; measure(): void } | null>(null);

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    let raf = 0;
    let then = 0;
    let w = 0;
    let h = 0;
    let at = 0;
    let edge: ScoopEdge = "top";
    let o = { x: live.current.goal, v: 0 };
    // The edge as a share of the full scoop: 1 open, 0 closed.
    let e = { x: live.current.goal > 0 ? 0 : 1, v: 0 };

    const draw = () => {
      const p = live.current;
      const travel = p.liftBy * o.x;
      // The edge never overtakes the object that is on its way out.
      const floor = o.x < 1 ? p.inside - travel + p.gap * 0.5 : -Infinity;
      const deep = Math.max(e.x * p.depth, Math.min(p.depth, floor));
      const d = scoopPath(w, h, { edge, at, depth: deep, cut: p.cut, fillet: p.fillet, radius: p.radius, inset: 0.5 });
      fill.current?.setAttribute("d", d);
      line.current?.setAttribute("d", d);
      if (d) el.setAttribute("data-su-scoop-ready", "");
      const t = thing.current;
      if (!t) return;
      const out = edge === "top" || edge === "left" ? -travel : travel;
      const flat = edge === "top" || edge === "bottom";
      t.style.transform = Math.abs(o.x) < 0.0005 ? "" : flat ? `translateY(${out.toFixed(2)}px)` : `translateX(${out.toFixed(2)}px)`;
      t.style.opacity = o.x > 1.1 ? String(clamp01((1.6 - o.x) / 0.45)) : "";
      if (shade.current) shade.current.style.opacity = clamp01(o.x).toFixed(3);
    };

    const goals = () => {
      const { goal } = live.current;
      return [goal, goal > 0 ? 0 : 1] as const;
    };
    const land = () => {
      const [a, b] = goals();
      o = { x: a, v: 0 };
      e = { x: b, v: 0 };
      draw();
      if (a > 1) setGone(true);
    };
    const tick = (now: number) => {
      const dt = Math.min(64, now - then);
      then = now;
      const [a, b] = goals();
      o = stepSpring(o, a, dt, OBJECT);
      e = stepSpring(e, b, dt, EDGE);
      if (isSettled(o, a, OBJECT) && isSettled(e, b, EDGE)) {
        raf = 0;
        return land();
      }
      draw();
      raf = requestAnimationFrame(tick);
    };
    const run = () => {
      const [a, b] = goals();
      if (prefersReducedMotion()) {
        cancelAnimationFrame(raf);
        raf = 0;
        return land();
      }
      if (raf) return;
      if (o.x === a && e.x === b) return draw();
      then = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const measure = () => {
      w = el.offsetWidth;
      h = el.offsetHeight;
      const rtl = getComputedStyle(el).direction === "rtl";
      const s = live.current.side;
      edge = s === "start" ? (rtl ? "right" : "left") : s === "end" ? (rtl ? "left" : "right") : s;
      const box = seat.current;
      if (box) {
        // The seat's own place in the card, from boxes on screen: it holds half pixels, which offsetLeft rounds away.
        const a = el.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        const k = a.width / w || 1;
        at = edge === "top" || edge === "bottom" ? (b.left + b.width / 2 - a.left) / k : (b.top + b.height / 2 - a.top) / k;
      }
      if (!raf) draw();
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const settle = () => calm.matches && run();
    calm.addEventListener("change", settle);
    engine.current = { run, measure };
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      calm.removeEventListener("change", settle);
      engine.current = null;
    };
  }, []);

  useIsoLayoutEffect(() => {
    live.current = plan;
    engine.current?.measure();
    engine.current?.run();
  }, [plan.goal, side, position, size, sink, gap, fillet, radius, plan.liftBy, border, gone]);

  // An object that leaves does not take the focus with it.
  useIsoLayoutEffect(() => {
    if (!has && seat.current?.contains(document.activeElement)) root.current?.focus({ preventScroll: true });
  }, [has]);

  const set = (by: "hand" | "focus", on: boolean) => {
    if (over[by] === on) return;
    const next = { ...over, [by]: on };
    setOver(next);
    if ((next.hand || next.focus) !== (over.hand || over.focus)) onLiftedChange?.(on);
  };
  // Touch has no hover: the object is up while the finger is down.
  const hold = {
    onPointerEnter: (ev: PointerEvent) => ev.pointerType === "mouse" && set("hand", true),
    onPointerLeave: (ev: PointerEvent) => ev.pointerType === "mouse" && set("hand", false),
    onPointerDown: (ev: PointerEvent) => ev.pointerType !== "mouse" && set("hand", true),
    onPointerUp: (ev: PointerEvent) => ev.pointerType !== "mouse" && set("hand", false),
    onPointerCancel: () => set("hand", false),
    // Not the card itself: it only takes the focus an object leaves behind.
    onFocus: (ev: FocusEvent) => ev.target !== root.current && (ev.target as HTMLElement).matches(":focus-visible") && set("focus", true),
    onBlur: () => set("focus", false),
  };
  const none = {} as Partial<typeof hold>;
  const onCard = liftOn === "card" ? hold : none;
  const onObject = liftOn === "object" ? hold : none;

  const across = side === "top" || side === "bottom";
  const keep = radius + scoopReach(depth, cut, fillet) + 1;
  const vars = {
    "--su-scoop-radius": `${radius}px`,
    "--su-scoop-gap": `${gap}px`,
    "--su-scoop-depth": `${depth}px`,
    "--su-scoop-out": `${size - inside}px`,
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={root}
      tabIndex={-1}
      data-su-scoop-card=""
      data-side={side}
      className={cn("group/scoop relative isolate text-card-foreground outline-none", side === "top" && "mt-(--su-scoop-out)", side === "bottom" && "mb-(--su-scoop-out)", side === "start" && "ms-(--su-scoop-out)", side === "end" && "me-(--su-scoop-out)", className)}
      style={vars}
      {...rest}
      onPointerEnter={(ev) => (onPointerEnter?.(ev), onCard.onPointerEnter?.(ev))}
      onPointerLeave={(ev) => (onPointerLeave?.(ev), onCard.onPointerLeave?.(ev))}
      onPointerDown={(ev) => (onPointerDown?.(ev), onCard.onPointerDown?.(ev))}
      onPointerUp={(ev) => (onPointerUp?.(ev), onCard.onPointerUp?.(ev))}
      onPointerCancel={(ev) => (onPointerCancel?.(ev), onCard.onPointerCancel?.())}
      onFocus={(ev) => (onFocus?.(ev), onCard.onFocus?.(ev))}
      onBlur={(ev) => (onBlur?.(ev), onCard.onBlur?.())}
    >
      {/* Until the outline is drawn (server HTML, first paint), and on paper, where the width is another one, a plain rounded card stands in. */}
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 -z-10 rounded-(--su-scoop-radius) bg-(--su-scoop-fill,var(--card)) group-data-su-scoop-ready/scoop:hidden print:block!", border && "border border-(--su-scoop-line,var(--border))")} />
      <svg aria-hidden="true" focusable="false" className={cn("pointer-events-none absolute inset-0 -z-10 size-full overflow-visible print:hidden", SHADOW[shadow])}>
        <path ref={fill} className="fill-(--su-scoop-fill,var(--card)) forced-colors:fill-[Canvas]" />
      </svg>
      {border && (
        <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible print:hidden">
          <path ref={line} fill="none" strokeWidth={1} className="stroke-(--su-scoop-line,var(--border)) forced-colors:stroke-[CanvasText]" />
        </svg>
      )}
      <div
        ref={seat}
        inert={!has}
        className={cn("absolute", gone && "invisible")}
        style={{
          width: size,
          height: size,
          [across ? "insetInlineStart" : "top"]: `calc(clamp(min(${keep}px, 50%), ${clamp01(position) * 100}%, max(100% - ${keep}px, 50%)) - ${size / 2}px)`,
          [{ top: "top", bottom: "bottom", start: "insetInlineStart", end: "insetInlineEnd" }[side]]: inside - size,
        }}
        {...onObject}
      >
        <div ref={thing} className="relative size-full rounded-full not-group-data-su-scoop-ready/scoop:shadow-[0_0_0_var(--su-scoop-gap)_var(--su-scoop-page,var(--background))] print:shadow-[0_0_0_var(--su-scoop-gap)_var(--su-scoop-page,var(--background))]">
          <span ref={shade} aria-hidden="true" className="absolute inset-0 rounded-full opacity-0 shadow-[0_10px_18px_-6px_rgb(0_0_0/0.35)]" />
          <div className="relative grid size-full place-items-center overflow-hidden rounded-full *:size-full">{gone ? null : has ? object : last}</div>
        </div>
      </div>
      {children}
    </div>
  );
}

export default ScoopCard;

"use client";
/** @registry name="field-trace" type="ui" title="Field Trace" description="Shows where a blocked form needs work: thin lines draw from the submit button around the form's edge to each field that is still wrong, ending in a small dot beside it. A line retracts the moment its field is fixed and follows the field when the layout moves. Decoration only: the fields keep their own error text." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/field-trace/index.tsx @dae24ee. */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { cn, localRect } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion, stagger, useMotionList } from "@/lib/some-uiux/motion";

export type FieldTraceSide = "alternate" | "start" | "end";

export interface FieldTraceProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The form. Mark the submit control with `data-trace-origin` and each field with `data-trace-target="<id>"`. */
  children: ReactNode;
  /** Ids of the fields that need attention, in the order lines should draw. An empty list draws nothing. */
  targets: readonly string[];
  /** Which edge each line runs along: alternating by field order, or all on the start or end edge. Follows the writing direction. */
  side?: FieldTraceSide;
  /** Room left beside the form for the lines, in px. The lines stay inside it. */
  gutter?: number;
}

interface Route {
  id: string;
  d: string;
  x: number;
  y: number;
  order: number;
}

const same = (a: Route[], b: Route[]) => a.length === b.length && a.every((r, i) => r.id === b[i]!.id && r.d === b[i]!.d);

/** Route geometry from the submit control's edge to a field's edge, bowing out into the gutter. */
function measure(host: HTMLElement, targets: readonly string[], side: FieldTraceSide, gutter: number): Route[] {
  const origin = host.querySelector("[data-trace-origin]");
  if (!origin) return [];
  const rtl = getComputedStyle(host).direction === "rtl";
  const a = localRect(origin, host);
  const fields = [...host.querySelectorAll<HTMLElement>("[data-trace-target]")].filter((el) => el.getClientRects().length > 0);
  const routes: Route[] = [];
  fields.forEach((field, index) => {
    const id = field.dataset.traceTarget;
    const order = id ? targets.indexOf(id) : -1;
    if (!id || order < 0 || routes.some((r) => r.id === id)) return;
    const start = side === "start" || (side === "alternate" && index % 2 === 0);
    // Physical direction of the bow: -1 is left, 1 is right.
    const dir = start !== rtl ? -1 : 1;
    const b = localRect(field, host);
    const sx = dir < 0 ? a.left : a.right;
    const ex = dir < 0 ? b.left : b.right;
    const sy = a.top + a.height / 2;
    const ey = b.top + b.height / 2;
    // A cubic with both handles at the same offset peaks at 3/4 of it, so 1.25 × gutter keeps the bow inside the gutter.
    const bend = Math.min(gutter * 1.25, 12 + Math.abs(ey - sy) * 0.2) * dir;
    const edge = dir < 0 ? Math.min(sx, ex) : Math.max(sx, ex);
    const r = (n: number) => Math.round(n * 10) / 10;
    routes.push({ id, order, x: r(ex), y: r(ey), d: `M${r(sx)},${r(sy)} C${r(edge + bend)},${r(sy)} ${r(edge + bend)},${r(ey)} ${r(ex)},${r(ey)}` });
  });
  return routes.sort((p, q) => p.order - q.order);
}

/**
 * Draws a line from the submit control to each field in `targets`. Lines draw in one after another, retract when a
 * field leaves the list, and re-route when anything inside resizes. The SVG is hidden from assistive technology:
 * each field must still say what is wrong (aria-invalid plus its own message).
 */
export function FieldTrace({ children, targets, side = "alternate", gutter = 24, className, style, ...rest }: FieldTraceProps) {
  const host = useRef<HTMLDivElement>(null);
  const [routes, setRoutes] = useState<Route[]>([]);
  const key = targets.join("\u0000");

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const list = key ? key.split("\u0000") : [];
    const run = () => {
      const next = measure(el, list, side, gutter);
      setRoutes((cur) => (same(cur, next) ? cur : next));
    };
    run();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(run);
    ro.observe(el);
    for (const node of el.querySelectorAll("[data-trace-origin], [data-trace-target]")) ro.observe(node);
    // Fields that mount later (a step that reveals more inputs) join the observer.
    const mo = new MutationObserver(() => {
      for (const node of el.querySelectorAll("[data-trace-origin], [data-trace-target]")) ro.observe(node);
      run();
    });
    mo.observe(el, { childList: true, subtree: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [key, side, gutter]);

  const rows = useMotionList(routes, (r) => r.id, MOTION.slow);
  // Lines that draw together go in field order, 40ms apart.
  const delays = stagger(routes.length);

  return (
    <div ref={host} {...rest} className={cn("relative isolate", className)} style={{ paddingInline: gutter, ...style }}>
      {children}
      <svg aria-hidden="true" data-su-trace="" className="pointer-events-none absolute inset-0 size-full overflow-visible text-destructive">
        {rows.map((row) => (
          <TraceLine key={row.key} route={row.item} draw={row.entering} exiting={row.exiting} delay={delays[row.item.order] ?? 0} />
        ))}
      </svg>
    </div>
  );
}

function TraceLine({ route, draw, exiting, delay }: { route: Route; draw: boolean; exiting: boolean; delay: number }) {
  const path = useRef<SVGPathElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const left = useRef(false);
  // Read once, when the line mounts: later changes in the list must not replay its entrance.
  const [enter] = useState(() => ({ draw, delay }));

  // Mount: draw in, unless the line was there on first render. Then retract when it leaves, redraw if it comes back mid-exit.
  useEffect(() => {
    const p = path.current;
    const c = dot.current;
    if (!p || !c || typeof p.animate !== "function") return;
    const reduced = prefersReducedMotion();
    const runs: Animation[] = [];
    const play = (el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
      const a = el.animate(frames, { fill: "both", ...opts });
      a.finished?.catch(() => {});
      runs.push(a);
    };
    const stop = () => runs.forEach((a) => a.cancel());
    if (exiting) {
      left.current = true;
      // Reduced motion: gone at once.
      const k = reduced ? 0 : 1;
      play(p, reduced ? [{ opacity: 0 }, { opacity: 0 }] : [{ strokeDashoffset: 0, opacity: 1 }, { strokeDashoffset: 1, opacity: 0.4 }], { duration: MOTION.slow * k, easing: EASE.out });
      play(c, [{ opacity: k }, { opacity: 0 }], { duration: MOTION.fast * k, easing: EASE.out });
      return stop;
    }
    const revived = left.current;
    left.current = false;
    if (reduced || (!revived && !enter.draw)) return;
    const wait = revived ? 0 : enter.delay;
    play(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: MOTION.travel, easing: EASE.out, delay: wait });
    play(c, [{ opacity: 0, transform: "scale(0.2)" }, { opacity: 1, transform: "scale(1)" }], { duration: MOTION.base, easing: EASE.out, delay: wait + MOTION.travel - 120 });
    return stop;
  }, [exiting, enter]);

  const dotStyle: CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };
  return (
    <g>
      <path ref={path} d={route.d} pathLength={1} fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeDasharray="1 1" />
      <circle ref={dot} cx={route.x} cy={route.y} r={2.5} fill="currentColor" style={dotStyle} />
    </g>
  );
}

export default FieldTrace;

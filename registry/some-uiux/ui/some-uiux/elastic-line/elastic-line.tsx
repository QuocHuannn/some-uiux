"use client";
/** @registry name="elastic-line" type="ui" title="Elastic Line" description="A divider drawn like a taut string: bring the pointer to it and it bends to follow, pull too far and it snaps free and twangs back to straight. A quick swipe across it plucks it, so does a tap on a touch screen. It draws itself in when it first scrolls into view." */
/* Adapted from danielpetho/fancy (MIT, © 2024 Daniel Petho) src/fancy/components/physics/elastic-line.tsx and src/hooks/use-elastic-line-events.ts @adde0de. */

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion-utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface ElasticLineHandle {
  /** Plucks the line: `at` is where along it, 0 to 1 (default the middle), `strength` the pull in px (default 24). */
  pluck: (at?: number, strength?: number) => void;
}

export interface ElasticLineProps {
  /** Default "horizontal". A vertical line needs a height on the root. */
  orientation?: "horizontal" | "vertical";
  /** How close in px the pointer must come before the line catches it. Default 8. */
  grab?: number;
  /** How far in px the line can be pulled before it lets go. Default 56, never more than 80% of half the box. */
  release?: number;
  /** Stroke width in px. Default 1. */
  thickness?: number;
  /** The spring it snaps back on. Default a loose one that wobbles a few times. */
  spring?: SpringConfig;
  /** Draw the line in from its start the first time it is mostly in view. Default true. */
  draw?: boolean;
  /** Stops reacting and holds the line straight. Offscreen and hidden tabs do the same; under reduced motion only `pluck()` moves it, as one calm bow. */
  paused?: boolean;
  ref?: Ref<ElasticLineHandle>;
  /** On the root. The root's height (horizontal) or width (vertical) is the room the line can bend in; the colour is the text colour. */
  className?: string;
  style?: CSSProperties;
}

/** Loose enough to wobble a few times, damping ratio about 0.2. */
const TWANG: SpringConfig = { stiffness: 320, damping: 7, rest: 0.05 };
/** Reduced motion: critically damped, so a pluck is one soft bow and back with no wobble (peaks after about 125ms). */
const CALM: SpringConfig = { stiffness: 64, damping: 16, rest: 0.05 };
/** A quadratic curve passes through the midpoint of its control offset, so a pull of d needs a control point about 2d away. */
const BEND = 2.2;

/**
 * The line is one quadratic curve from end to end inside an SVG the size of the root. While the pointer holds it, the
 * control point follows the pointer so the curve passes under it; once released it rides a damped spring back to the
 * middle (closed form, the same at any frame rate). A pointer that crosses the line faster than it can catch hands it a
 * pluck instead, sized by its speed. The frame loop runs only while the line is held or still moving. The line is
 * decoration, so it is aria-hidden inside a separator; reduced motion, `paused`, offscreen and hidden tabs keep it
 * straight and still. Under reduced motion a pluck() someone asks for (a button) still answers, as one calm bow.
 */
export function ElasticLine({ orientation = "horizontal", grab = 8, release = 56, thickness = 1, spring = TWANG, draw = true, paused, ref, className, style }: ElasticLineProps) {
  const root = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const { live, reduced } = useLive(root, paused);
  // Reduced motion ignores the pointer, but a pluck from a button still answers (calmly), so that button is never dead.
  const act = live || (reduced && !paused);
  const [seen, setSeen] = useState(false);
  const drawn = !draw || reduced || seen;
  const [size, setSize] = useState({ w: 0, h: 0 });
  const vertical = orientation === "vertical";
  // The control point, as an offset across the line (px) and a position along it (px).
  const sim = useRef({ across: { x: 0, v: 0 } as SpringState, along: 0, held: false, raf: 0, last: 0, side: 0, prev: null as { a: number; c: number; t: number } | null });
  const cfg = useRef({ grab, release, spring, act, reduced, vertical, size });
  useLayoutEffect(() => {
    cfg.current = { grab, release, spring: reduced ? CALM : spring, act, reduced, vertical, size };
  });

  const shape = () => {
    const { w, h } = cfg.current.size;
    const s = sim.current;
    const v = cfg.current.vertical;
    const len = v ? h : w;
    const mid = (v ? w : h) / 2;
    const along = s.held || Math.abs(s.across.x) > 0.01 ? s.along : len / 2;
    const c = mid + s.across.x;
    path.current?.setAttribute("d", v ? `M${mid} 0Q${c.toFixed(2)} ${along.toFixed(2)} ${mid} ${len}` : `M0 ${mid}Q${along.toFixed(2)} ${c.toFixed(2)} ${len} ${mid}`);
  };

  const loop = useRef<FrameRequestCallback>(() => {});
  useEffect(() => {
    loop.current = (now: number) => {
      const s = sim.current;
      const dt = Math.min(64, now - (s.last || now)) || 16;
      s.last = now;
      if (!s.held) s.across = stepSpring(s.across, 0, dt, cfg.current.spring);
      const still = !s.held && Math.abs(s.across.x) < (cfg.current.spring.rest ?? 0.05) && Math.abs(s.across.v) < 1;
      if (still) s.across = { x: 0, v: 0 };
      shape();
      s.raf = still || !cfg.current.act ? 0 : requestAnimationFrame(loop.current);
      if (!s.raf) s.last = 0;
    };
  });
  const wake = () => {
    const s = sim.current;
    if (!s.raf && cfg.current.act) s.raf = requestAnimationFrame(loop.current);
  };

  // Track the box; the SVG is drawn in its px so the stroke never stretches.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => shape(), [size, vertical]);

  // Not live: straight, still, nothing held.
  useEffect(() => {
    if (act) return;
    const s = sim.current;
    cancelAnimationFrame(s.raf);
    Object.assign(s, { raf: 0, last: 0, held: false, prev: null, across: { x: 0, v: 0 } });
    shape();
  }, [act]);
  useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);

  // Draw in once, the first time the line is mostly in view; reduced motion shows it at once.
  useEffect(() => {
    const el = root.current;
    if (drawn || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setSeen(true), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [drawn]);

  const pluck = (at = 0.5, strength = 24) => {
    const c = cfg.current;
    if (!c.act) return;
    const s = sim.current;
    const len = c.vertical ? c.size.h : c.size.w;
    s.held = false;
    s.along = Math.max(0, Math.min(1, at)) * len;
    if (c.reduced) {
      // A critically damped spring kicked with speed v peaks at v / (w e): this bows half the strength and comes back.
      const w = Math.sqrt(c.spring.stiffness / (c.spring.mass ?? 1));
      s.across = { x: 0, v: strength * 0.5 * w * Math.E };
      wake();
      return;
    }
    // A kick in velocity rather than a jump in position, so the curve leaves straight and swings. A spring of angular
    // frequency w kicked with speed v swings about v / w, so v = strength * w swings about `strength` px.
    s.across = { x: s.across.x, v: s.across.v + strength * Math.sqrt(c.spring.stiffness / (c.spring.mass ?? 1)) };
    wake();
  };
  useImperativeHandle(ref, () => ({ pluck }));

  useEffect(() => {
    const el = root.current;
    if (!el || !live) return;
    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const v = cfg.current.vertical;
      // a: along the line, c: across it, measured from the resting line.
      return { a: v ? y : x, c: (v ? x - r.width / 2 : y - r.height / 2), t: e.timeStamp };
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const c = cfg.current;
      const s = sim.current;
      const p = local(e);
      const room = (c.vertical ? c.size.w : c.size.h) / 2;
      const limit = Math.max(4, Math.min(c.release, room * 0.8));
      const prev = s.prev;
      s.prev = p;
      if (s.held) {
        if (Math.abs(p.c) > limit) {
          // Let go: the spring takes it from where it is, at rest, so repeated grabs never pump it up.
          s.held = false;
          s.across = { x: s.across.x, v: 0 };
        } else {
          s.along = p.a;
          s.across = { x: Math.max(-room * 2, Math.min(room * 2, p.c * BEND)), v: 0 };
        }
        wake();
        return;
      }
      if (Math.abs(p.c) < c.grab) {
        s.held = true;
        s.along = p.a;
        s.across = { x: p.c * BEND, v: 0 };
        wake();
        return;
      }
      // Crossed between two events without coming close enough to catch: a pluck in the direction of travel.
      if (prev && Math.sign(prev.c) !== Math.sign(p.c) && Math.abs(prev.c) < limit * 2) {
        const speed = (p.c - prev.c) / Math.max(1, p.t - prev.t);
        const len = c.vertical ? c.size.h : c.size.w;
        pluck(len ? (prev.a + p.a) / 2 / len : 0.5, Math.max(-1, Math.min(1, speed / 2)) * room * 1.6);
      }
    };
    const leave = () => {
      const s = sim.current;
      s.prev = null;
      if (!s.held) return;
      s.held = false;
      s.across = { x: s.across.x, v: 0 };
      wake();
    };
    // A tap on a touch screen plucks the line where it lands, pulled toward the tap.
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      const c = cfg.current;
      const p = local(e);
      const len = c.vertical ? c.size.h : c.size.w;
      const room = (c.vertical ? c.size.w : c.size.h) / 2;
      pluck(len ? p.a / len : 0.5, Math.sign(p.c || 1) * Math.min(28, Math.max(10, room * 0.6)));
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave, { passive: true });
    el.addEventListener("pointerdown", down, { passive: true });
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerdown", down);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  const { w, h } = size;
  return (
    <div
      ref={root}
      role="separator"
      aria-orientation={orientation}
      data-su-elastic-line=""
      data-live={live}
      className={cn("relative text-border", vertical ? "h-full w-12" : "h-12 w-full", className)}
      style={style}
    >
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${Math.max(1, w)} ${Math.max(1, h)}`} preserveAspectRatio="none">
        <path
          ref={path}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={1}
          strokeDashoffset={drawn ? 0 : 1}
          style={{ transition: drawn && !reduced ? "stroke-dashoffset 700ms var(--su-ease-out, cubic-bezier(.22,1,.36,1)) 120ms" : undefined }}
        />
      </svg>
    </div>
  );
}

export default ElasticLine;

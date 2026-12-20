"use client";
/* Adapted from starc007/ui-components (MIT, © 2026 Saurabh Chauhan) components/motion/cylinder-carousel.tsx @3dab42e. */

/**
 * CylinderCarousel: items stand in a loop on the wall of a cylinder seen in perspective. Concave (default) puts you
 * inside it: the item in front is the far wall, smallest and lifted, and the walls grow toward you at the edges before
 * they slide out of view. Convex puts you outside: the front item is the largest and the rest shrink away round the
 * curve. Size, height and spacing all come from one projection, so the row reads as one curved surface.
 *
 * Drag or flick it (the roll keeps the hand's speed and glides on), swipe sideways on a trackpad, click an item to
 * bring it to the front, or use the arrow keys, Home and End, or the Previous and Next buttons. It loops with no end.
 * An optional slow auto-roll stops for good once someone takes control, pauses under the pointer, while focus is
 * inside, offscreen and in a hidden tab, and has its own pause button.
 *
 * Only the front item is reachable by Tab and by screen readers (the others are inert); keyboard and button moves are
 * announced politely once the roll settles (`announce={false}` turns that off). Positions are written straight to the
 * items' transforms from one spring; React renders only when the front item changes. Reduced motion: no glide and no
 * auto-roll, moves land at once.
 *
 * Changes from the source: no motion library (the kit spring), a labelled carousel with slide semantics, inert
 * off-front items, Home/End, Previous/Next and pause controls, click to front, vertical scrolling and vertical wheel
 * left to the page, pointer-capture loss and cancel handled, auto-roll that pauses offscreen, on focus and in hidden
 * tabs and stops on user input, a polite announcement, capped frame steps.
 */

import { Children, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringConfig, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "../button";

export interface CylinderCarouselProps {
  children: ReactNode;
  /** Names the carousel, e.g. "Playlists". */
  label: string;
  /** Names one item for screen readers. Default "3 of 8". */
  itemLabel?: (index: number, count: number) => string;
  /** Largest item side in px (at the edges for concave, in front for convex). Items shrink to fit narrow containers. Default 200. */
  itemSize?: number;
  /** Items fully in view; one more is half visible on each side. Default 5. */
  visibleItems?: number;
  /** Inside the cylinder (front smallest) or outside it (front largest). Default "concave". */
  variant?: "concave" | "convex";
  /** Scale of the smallest item. Default 0.55. */
  minScale?: number;
  /** Items rolled per item width dragged; above 1 the wall outruns the hand. Default 1.5. */
  dragSpeed?: number;
  /** Curve depth in px between the front and the edge items; 0 is a flat row. Default 35% of the item size. */
  arc?: number;
  /** Come to rest with an item exactly in front. Default true. */
  snap?: boolean;
  /** Roll slowly on its own until someone takes control. Default false. */
  autoRotate?: boolean;
  /** Auto-roll speed in items per second. Default 0.4. */
  autoRotateSpeed?: number;
  /** Item in front at first. Default 0. */
  defaultIndex?: number;
  /** Called when another item reaches the front (during a roll too). */
  onIndexChange?: (index: number) => void;
  /** Stage height in px. Default: the item size plus the arc, so lifted items are not cut. */
  height?: number;
  /** Previous / Next (and Pause with autoRotate) buttons under the stage. Default true. */
  controls?: boolean;
  /** Announce the front item after keyboard and button moves. Default true; turn off when many sit on one page. */
  announce?: boolean;
  className?: string;
}

/** A soft spring that takes the release speed, so a flick rolls on past the snap point and eases back. */
const GLIDE = { stiffness: 40, damping: 20, mass: 3, rest: 0.002 };
/** A quicker spring for steps: keys, buttons, clicks, snapping after a wheel, a pause or a cancelled drag. */
const STEP = { stiffness: 170, damping: 26, rest: 0.002 };
/** Items a flick keeps rolling per item/s of release speed, and the most it may add (never more than a quarter of the loop). */
const FLICK = 0.45;
const MAX_FLICK = 6;
/** The hand travels at least this many px per item, so a narrow stage does not spin under a small swipe. */
const MIN_UNIT = 72;
/** Wall angle at the stage edge, and the angle past which an item is parked off stage. */
const EDGE = (72 * Math.PI) / 180;
const PARK = (95 * Math.PI) / 180;
const mod = (n: number, m: number) => ((n % m) + m) % m;

interface Geometry {
  half: number;
  size: number;
  gap: number;
  edgeOffset: number;
  alpha: number;
  k: number;
  projection: number;
  arc: number;
  convex: boolean;
  minScale: number;
}

function geometry(width: number, itemSize: number, visible: number, variant: "concave" | "convex", minScale: number, arcProp?: number): Geometry {
  const convex = variant === "convex";
  const edgeOffset = (visible + 1) / 2;
  // The resting row may take about 65% of the stage; the rest is air and the half items at the edges.
  let sum = 0;
  for (let i = 0; i < visible; i++) {
    const t = Math.abs(i - (visible - 1) / 2) / edgeOffset;
    sum += convex ? 1 - (1 - minScale) * t : minScale + (1 - minScale) * t;
  }
  const size = Math.max(24, Math.min(itemSize, (width * 0.65) / sum));
  const half = width / 2;
  // One perspective term for x, size and height: the item one slot past the edge sits at EDGE, centred on the edge.
  const k = Math.max(0.2, (minScale - Math.cos(EDGE)) / (1 - minScale));
  return { half, size, gap: width / (visible + 1), edgeOffset, alpha: EDGE / edgeOffset, k, projection: (half * (Math.cos(EDGE) + k)) / Math.sin(EDGE), arc: arcProp ?? size * 0.35, convex, minScale };
}

export function CylinderCarousel({
  children,
  label,
  itemLabel = (i, n) => `${i + 1} of ${n}`,
  itemSize = 200,
  visibleItems = 5,
  variant = "concave",
  minScale = 0.55,
  dragSpeed = 1.5,
  arc,
  snap = true,
  autoRotate = false,
  autoRotateSpeed = 0.4,
  defaultIndex = 0,
  onIndexChange,
  height,
  controls = true,
  announce = true,
  className,
}: CylinderCarouselProps) {
  const items = Children.toArray(children);
  const count = items.length;
  const stage = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLDivElement | null)[]>([]);
  const [width, setWidth] = useState(0);
  const [front, setFront] = useState(() => mod(defaultIndex, Math.max(1, count)));
  const [playing, setPlaying] = useState(autoRotate);
  const [autoProp, setAutoProp] = useState(autoRotate);
  if (autoProp !== autoRotate) {
    // Turning autoRotate on or off from outside starts or stops the roll.
    setAutoProp(autoRotate);
    setPlaying(autoRotate);
  }
  const [message, setMessage] = useState("");
  const scroll = useRef(defaultIndex);
  const shown = useRef(-1);
  const spring = useRef<SpringHandle | null>(null);
  const drag = useRef<{ id: number; x0: number; s0: number; samples: { x: number; t: number }[]; moved: boolean } | null>(null);
  const pending = useRef(false);
  const live = useRef({ visible: true, hover: false, focus: false });
  const loop = useRef(0);
  const kickRef = useRef(() => {});
  const g0 = useMemo(
    () => (width ? geometry(width, itemSize, Math.max(1, Math.round(visibleItems)), variant, Math.min(0.95, Math.max(0.2, minScale)), arc) : null),
    [width, itemSize, visibleItems, variant, minScale, arc],
  );
  const geo = useRef<Geometry | null>(g0);
  const latest = useRef({ count, onIndexChange, snap, dragSpeed, autoRotateSpeed, playing, itemLabel, announce });
  useLayoutEffect(() => {
    latest.current = { count, onIndexChange, snap, dragSpeed, autoRotateSpeed, playing, itemLabel, announce };
  });

  /** Writes every item's pose for scroll position `s`, and marks the front item when it changes. */
  const apply = useCallback((s: number) => {
    const g = geo.current;
    const n = latest.current.count;
    if (!g || !n) return;
    for (let i = 0; i < n; i++) {
      const el = cells.current[i];
      if (!el) continue;
      let o = i - s;
      o -= Math.round(o / n) * n;
      const th = Math.max(-PARK, Math.min(PARK, o * g.alpha));
      const x = g.convex ? o * g.gap : (g.projection * Math.sin(th)) / (Math.cos(th) + g.k);
      const t = Math.min(Math.abs(o) / g.edgeOffset, PARK / EDGE);
      const scale = g.convex ? 1 - (1 - g.minScale) * t : g.minScale + (1 - g.minScale) * t;
      const u = x / g.half;
      const valley = g.arc * (0.5 - u * u);
      el.style.transform = `translate3d(${x}px,${g.convex ? -valley : valley}px,0) translate(-50%,-50%) scale(${scale})`;
      el.style.visibility = Math.abs(x) > g.half + g.size ? "hidden" : "visible";
    }
    const idx = mod(Math.round(s), n);
    if (idx !== shown.current) {
      shown.current = idx;
      setFront(idx);
      latest.current.onIndexChange?.(idx);
    }
  }, []);

  const springs = useRef<Record<"soft" | "firm", SpringHandle> | null>(null);
  const springOf = useCallback(
    (kind: "soft" | "firm") => {
      const make = (config: SpringConfig) =>
        createSpring(scroll.current, {
          config,
          onUpdate: (v) => {
            scroll.current = v;
            apply(v);
          },
          onRest: () => {
            if (pending.current && latest.current.announce) {
              const i = mod(Math.round(scroll.current), latest.current.count);
              setMessage(latest.current.itemLabel(i, latest.current.count));
            }
            pending.current = false;
            kickRef.current();
          },
        });
      springs.current ??= { soft: make(GLIDE), firm: make(STEP) };
      const next = springs.current[kind];
      const prev = spring.current;
      // Hand over from the other spring mid-flight, keeping its speed.
      if (prev && prev !== next && prev.running) {
        prev.stop();
        next.jump(scroll.current);
        next.set(prev.target, { velocity: prev.velocity });
      }
      spring.current = next;
      return next;
    },
    [apply],
  );

  /** Glides to scroll position `to`, keeping `velocity` (items/s) so the motion never steps. Flicks glide soft. */
  const glide = useCallback(
    (to: number, velocity?: number, kind: "soft" | "firm" = "firm") => {
      const sp = springOf(kind);
      if (!sp.running) sp.jump(scroll.current);
      sp.set(to, velocity === undefined ? undefined : { velocity });
    },
    [springOf],
  );

  /** The auto-roll: runs only while every condition allows it, and stops scheduling frames otherwise. */
  const kick = useCallback(() => {
    const l = live.current;
    const ok = () => latest.current.playing && !prefersReducedMotion() && l.visible && !l.hover && !l.focus && !document.hidden && !drag.current && !spring.current?.running;
    if (loop.current || !ok()) return;
    let last = performance.now();
    const tick = (now: number) => {
      if (!ok()) {
        loop.current = 0;
        // Settle on an item when someone stops it (hover, focus, Pause); offscreen or hidden it just waits in place.
        if (latest.current.snap && l.visible && !document.hidden && !drag.current && !spring.current?.running) glide(Math.round(scroll.current));
        return;
      }
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      scroll.current += latest.current.autoRotateSpeed * dt;
      apply(scroll.current);
      loop.current = requestAnimationFrame(tick);
    };
    loop.current = requestAnimationFrame(tick);
  }, [apply, glide]);
  useLayoutEffect(() => {
    kickRef.current = kick;
  }, [kick]);

  // Size: the stage's width drives the whole projection.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Focus inside a slide that just left the front (it turns inert) moves to the stage instead of the page.
  useLayoutEffect(() => {
    const active = document.activeElement;
    if (active && cells.current.some((el, i) => i !== front && el?.contains(active))) stage.current?.focus({ preventScroll: true });
  }, [front]);

  useLayoutEffect(() => {
    geo.current = g0;
    shown.current = -1;
    apply(scroll.current);
  }, [g0, count, apply]);

  // Pause the auto-roll offscreen and in hidden tabs; stop everything on unmount.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = typeof IntersectionObserver === "function" ? new IntersectionObserver(([e]) => ((live.current.visible = e.isIntersecting), kick())) : null;
    io?.observe(el);
    const vis = () => kick();
    document.addEventListener("visibilitychange", vis);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", vis);
      cancelAnimationFrame(loop.current);
      loop.current = 0;
      spring.current?.stop();
    };
  }, [kick]);

  useEffect(() => {
    if (playing) kick();
  }, [playing, kick]);

  /** Someone took control: the auto-roll stops for good (the Play button can restart it). */
  const takeOver = () => {
    if (latest.current.playing) setPlaying(false);
    latest.current.playing = false;
  };

  /** Rolls to item `i` the short way round. */
  const goTo = (i: number, announceIt: boolean) => {
    takeOver();
    const sp = spring.current;
    const base = sp?.running ? sp.target : Math.round(scroll.current);
    let d = mod(i - mod(base, count), count);
    if (d > count / 2) d -= count;
    pending.current = announceIt;
    glide(base + d);
  };
  const step = (dir: 1 | -1) => {
    takeOver();
    const sp = spring.current;
    const base = sp?.running ? sp.target : Math.round(scroll.current);
    pending.current = true;
    glide(Math.round(base) + dir);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || !count) return;
    const map: Record<string, () => void> = { ArrowRight: () => step(1), ArrowLeft: () => step(-1), Home: () => goTo(0, true), End: () => goTo(count - 1, true) };
    const run = map[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  const end = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (stage.current?.hasPointerCapture(e.pointerId)) stage.current.releasePointerCapture(e.pointerId);
    const g = geo.current;
    if (!d.moved) {
      // The press stopped any roll in flight: a tap or a cancelled touch (the page took a vertical scroll) settles it.
      const rest = () => (latest.current.snap && !latest.current.playing && Math.abs(scroll.current - Math.round(scroll.current)) > 1e-3 ? glide(Math.round(scroll.current)) : kick());
      if (cancelled || !g) return rest();
      // A click: bring the item under the pointer to the front.
      const hit = cells.current.findIndex((el) => {
        if (!el || el.style.visibility === "hidden") return false;
        const r = el.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      });
      if (hit >= 0 && hit !== mod(Math.round(scroll.current), count)) goTo(hit, false);
      else rest();
      return;
    }
    // Release speed in items per second, from the last moments of the drag (none after a cancel or a pause).
    const now = performance.now();
    const recent = d.samples.filter((p) => now - p.t < 100);
    const first = recent[0];
    const last = recent[recent.length - 1];
    const px = !cancelled && first && last && last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
    const v = g ? (-px * latest.current.dragSpeed * 1000) / Math.max(g.gap, MIN_UNIT) : 0;
    const cap = Math.max(1, Math.min(MAX_FLICK, Math.floor(latest.current.count / 4)));
    const projected = scroll.current + Math.max(-cap, Math.min(cap, v * FLICK));
    glide(latest.current.snap ? Math.round(projected) : projected, v, cancelled ? "firm" : "soft");
  };

  // Sideways wheel and trackpad swipes roll it; vertical wheel stays with the page.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let settle = 0;
    const onWheel = (e: WheelEvent) => {
      const g = geo.current;
      if (!g || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey) return;
      e.preventDefault();
      if (latest.current.playing) setPlaying(false);
      latest.current.playing = false;
      spring.current?.stop();
      scroll.current += (e.deltaX * (e.deltaMode === 1 ? 16 : 1)) / Math.max(g.gap, MIN_UNIT);
      apply(scroll.current);
      window.clearTimeout(settle);
      settle = window.setTimeout(() => latest.current.snap && glide(Math.round(scroll.current)), 140);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(settle);
    };
  }, [apply, glide]);

  const stageHeight = height ?? (g0 ? Math.ceil(g0.size + g0.arc) : Math.min(itemSize, 160));
  const name = count ? itemLabel(front, count) : "";

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} data-su-cylinder="" className={cn("grid gap-3", className)}>
      <div
        ref={stage}
        tabIndex={0}
        role="group"
        aria-label={count ? `${name} in front. Arrow keys roll the carousel.` : label}
        onKeyDown={onKeyDown}
        onFocusCapture={() => {
          live.current.focus = true;
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            live.current.focus = false;
            kick();
          }
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") live.current.hover = true;
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          live.current.hover = false;
          kick();
        }}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary || !geo.current) return;
          spring.current?.stop();
          drag.current = { id: e.pointerId, x0: e.clientX, s0: scroll.current, samples: [{ x: e.clientX, t: performance.now() }], moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          const g = geo.current;
          if (!d || d.id !== e.pointerId || !g) return;
          // A mouse that comes back with no button held (released outside the window) ends the drag.
          if (e.pointerType === "mouse" && e.buttons === 0) return end(e, true);
          const dx = e.clientX - d.x0;
          if (!d.moved) {
            if (Math.abs(dx) < 6) return;
            d.moved = true;
            takeOver();
            stage.current?.setPointerCapture(e.pointerId);
          }
          d.samples.push({ x: e.clientX, t: performance.now() });
          if (d.samples.length > 8) d.samples.shift();
          scroll.current = d.s0 - (dx * latest.current.dragSpeed) / Math.max(g.gap, MIN_UNIT);
          apply(scroll.current);
        }}
        onPointerUp={(e) => end(e, false)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget) end(e, true);
        }}
        className={cn("relative w-full cursor-grab touch-pan-y overflow-hidden rounded-xl select-none active:cursor-grabbing", focusRing)}
        style={{ height: stageHeight }}
      >
        {items.map((item, i) => (
          <div
            key={i}
            ref={(el) => {
              cells.current[i] = el;
            }}
            role="group"
            aria-roledescription="slide"
            aria-label={itemLabel(i, count)}
            inert={i !== front}
            className="absolute top-1/2 left-1/2 will-change-transform"
            style={{ width: g0?.size ?? itemSize, height: g0?.size ?? itemSize, visibility: g0 ? undefined : "hidden" }}
          >
            {item}
          </div>
        ))}
      </div>
      {controls && count > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          <Button variant="secondary" size="sm" aria-label="Previous" icon={<ChevronLeft />} onClick={() => step(-1)} />
          {autoRotate && (
            <Button
              variant="secondary"
              size="sm"
              aria-label={playing ? "Pause the roll" : "Play the roll"}
              aria-pressed={!playing}
              icon={playing ? <Pause /> : <Play />}
              onClick={() => {
                const next = !playing;
                latest.current.playing = next;
                setPlaying(next);
                if (!next && snap) glide(Math.round(scroll.current));
              }}
            />
          )}
          <Button variant="secondary" size="sm" aria-label="Next" icon={<ChevronRight />} onClick={() => step(1)} />
        </div>
      )}
      {announce && (
        <p aria-live="polite" className="sr-only">
          {message}
        </p>
      )}
    </div>
  );
}

export default CylinderCarousel;

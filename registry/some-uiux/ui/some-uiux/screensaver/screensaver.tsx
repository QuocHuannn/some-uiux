"use client";
/** @registry name="screensaver" type="ui" title="Screensaver" description="An element that drifts across a box and bounces off its walls, now and then landing square in a corner, like an old idle screen. It reports each bounce, so the content can change colour or count corners. A visible Pause button, pause on hover and focus, offscreen and in hidden tabs; reduced motion sets it still in the middle." */
/* Adapted from danielpetho/fancy (MIT, © 2024 Daniel Petho) src/fancy/components/blocks/screensaver.tsx @adde0de. */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { MarqueeToggle } from "@/components/ui/some-uiux/marquee/marquee";

export interface ScreensaverBounce {
  /** Both walls in the same moment: a corner. */
  corner: boolean;
  /** How many bounces so far, this one included. */
  count: number;
}

export interface ScreensaverProps {
  /** The element that moves. */
  children: ReactNode;
  /** Px per second. Default 80. */
  speed?: number;
  /** Starting heading in degrees: 0 is right, 90 is down. Default 38. */
  angle?: number;
  /** Starting place in % of the free room, { x, y } from 0 to 100. Default { x: 0, y: 0 }, the top-left corner. */
  start?: { x: number; y: number };
  /** Called on every bounce, after the heading flips. */
  onBounce?: (bounce: ScreensaverBounce) => void;
  /** Pause while a mouse or pen is over the box. Default true. Focus inside always pauses. */
  pauseOnHover?: boolean;
  /** Hold it where it is (a controlled pause). The Pause button keeps its own state when this is not set. */
  paused?: boolean;
  /** The Pause button: "end" (above, right, default), "start" (above, left) or false for none. */
  controls?: "start" | "end" | false;
  /** Completes the Pause button's screen-reader name: "Pause away screen". Default "screensaver". */
  controlsLabel?: string;
  /** Names the box for screen readers. */
  label?: string;
  /** On the box the element moves in: give it a height. Default h-64. */
  className?: string;
}

/** Two walls within this many px of each other count as one corner hit. */
const CORNER_SLACK = 3;

/**
 * An element drifting in straight lines across a box and bouncing off its walls. Position lives in a ref and is
 * written as a transform each frame, so the content re-renders only when you change it (onBounce can). The step is
 * time-based and capped, so speed is the same at any frame rate and a tab that comes back does not jump; a step that
 * crosses a wall is reflected, so the element always touches the wall it bounced off. Resizing keeps it inside.
 * Reduced motion sets it still in the middle of the box and drops the Pause button.
 */
export function Screensaver({ children, speed = 80, angle = 38, start = { x: 0, y: 0 }, onBounce, pauseOnHover = true, paused, controls = "end", controlsLabel = "screensaver", label, className }: ScreensaverProps) {
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const item = useRef<HTMLDivElement>(null);
  const [userPaused, setUserPaused] = useState(false);
  const { live, reduced } = useLive(root, paused || userPaused);
  const pos = useRef<{ x: number; y: number; vx: number; vy: number; count: number } | null>(null);
  const hold = useRef({ hover: false, focus: false });
  const cfg = useRef({ speed, onBounce });
  // Restarts the frame loop after it stopped itself (held, or speed 0); a no-op while it runs or is off.
  const wake = useRef(() => {});
  useLayoutEffect(() => {
    cfg.current = { speed, onBounce };
    wake.current();
  });

  const room = () => {
    const b = box.current;
    const it = item.current;
    return { w: Math.max(0, (b?.clientWidth ?? 0) - (it?.offsetWidth ?? 0)), h: Math.max(0, (b?.clientHeight ?? 0) - (it?.offsetHeight ?? 0)) };
  };
  const write = () => {
    const it = item.current;
    const p = pos.current;
    if (!it || !p) return;
    it.style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)`;
    it.style.visibility = "";
  };

  // Place it: the start point (or the middle under reduced motion), and keep it inside whenever the box or the element resizes.
  useLayoutEffect(() => {
    const place = () => {
      const r = room();
      let p = pos.current;
      if (!p || reduced) {
        const rad = (angle * Math.PI) / 180;
        const sx = reduced ? 50 : start.x;
        const sy = reduced ? 50 : start.y;
        p = pos.current = { x: (r.w * Math.min(100, Math.max(0, sx))) / 100, y: (r.h * Math.min(100, Math.max(0, sy))) / 100, vx: Math.cos(rad), vy: Math.sin(rad), count: p?.count ?? 0 };
      }
      p.x = Math.min(r.w, Math.max(0, p.x));
      p.y = Math.min(r.h, Math.max(0, p.y));
      write();
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(place);
    if (box.current) ro.observe(box.current);
    if (item.current) ro.observe(item.current);
    return () => ro.disconnect();
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!live) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(64, now - (last || now)) / 1000;
      last = now;
      const p = pos.current;
      // Held by hover or focus, or at speed 0: the loop stops itself until leaving, blur or a new speed wakes it.
      if (!p || hold.current.hover || hold.current.focus || !(cfg.current.speed > 0)) {
        last = 0;
        return;
      }
      const r = room();
      const step = cfg.current.speed * dt;
      let hitX = false;
      let hitY = false;
      p.x += p.vx * step;
      p.y += p.vy * step;
      // Reflect a step that went past a wall, so the element touches the wall and carries on with what was left over.
      if (p.x < 0 || p.x > r.w) {
        p.x = p.x < 0 ? -p.x : 2 * r.w - p.x;
        p.x = Math.min(r.w, Math.max(0, p.x));
        p.vx = -p.vx;
        hitX = true;
      }
      if (p.y < 0 || p.y > r.h) {
        p.y = p.y < 0 ? -p.y : 2 * r.h - p.y;
        p.y = Math.min(r.h, Math.max(0, p.y));
        p.vy = -p.vy;
        hitY = true;
      }
      if (hitX || hitY) {
        const nearX = p.x <= CORNER_SLACK || p.x >= r.w - CORNER_SLACK;
        const nearY = p.y <= CORNER_SLACK || p.y >= r.h - CORNER_SLACK;
        p.count += 1;
        cfg.current.onBounce?.({ corner: nearX && nearY, count: p.count });
      }
      write();
      raf = requestAnimationFrame(tick);
    };
    wake.current = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    wake.current();
    return () => {
      cancelAnimationFrame(raf);
      wake.current = () => {};
    };
  }, [live]);

  const button = !reduced && controls && (
    <div className={cn("mb-2 flex flex-none", controls === "start" ? "justify-start" : "justify-end")}>
      <MarqueeToggle playing={!userPaused && !paused} onToggle={() => setUserPaused((v) => !v)} label={controlsLabel} />
    </div>
  );

  return (
    <div ref={root} data-slot="screensaver" data-live={live} className="relative min-w-0">
      {button}
      <div
        ref={box}
        role={label ? "group" : undefined}
        aria-label={label}
        className={cn("relative h-64 overflow-hidden", className)}
        onPointerEnter={(e) => {
          if (pauseOnHover && e.pointerType !== "touch") hold.current.hover = true;
        }}
        onPointerLeave={() => {
          hold.current.hover = false;
          wake.current();
        }}
        onFocus={() => {
          hold.current.focus = true;
        }}
        onBlur={(e) => {
          if (box.current?.contains(e.relatedTarget as Node | null)) return;
          hold.current.focus = false;
          wake.current();
        }}
      >
        {/* Hidden until placed, so the server render never shows it in the wrong spot. */}
        <div ref={item} className="absolute left-0 top-0 w-max will-change-transform" style={{ visibility: "hidden" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default Screensaver;

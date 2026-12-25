"use client";
/** @registry name="image-trail" type="ui" title="Image Trail" description="An area that scatters photos in the pointer's wake. Each photo pops in where the pointer is, leans with the direction it was moving, drifts on a little with that momentum, then shrinks and fades. Photos come in the order you give, from a small pool of reused nodes, so a long sweep never grows the page." */

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { springEasing } from "@/lib/some-uiux/motion-utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface TrailImage {
  src: string;
  /** Kept for your own records; trail photos are decorative and never read out. */
  alt?: string;
}

export interface ImageTrailProps {
  /** Photos, shown in this order. Send compact files; none is ever drawn wider than `size`. */
  images: TrailImage[];
  /** Your headline, copy and buttons, drawn above the photos; they keep their order and stay clickable. */
  children?: ReactNode;
  /** Pointer travel between two photos, in px. Default 80. */
  spacing?: number;
  /** Milliseconds each photo lingers before its exit starts. Default 900. */
  lifetime?: number;
  /** Photo width in px. Default 150. */
  size?: number;
  /** Width divided by height. Default 3 / 4. */
  aspectRatio?: number;
  /** Largest lean in degrees, reached at a fast sideways sweep. Default 12. */
  maxTilt?: number;
  /** Most photos on screen at once. Default 12. */
  poolSize?: number;
  /** Sweep a short wave of photos across the area the first time it scrolls into view. Never plays with reduced motion, nor after the pointer has already arrived. Default false. */
  intro?: boolean;
  /** No new photos; the ones on screen finish fading. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** The pop: a spring with a small overshoot, printed as a CSS easing. */
const POP = springEasing({ stiffness: 420, damping: 22 });
/** At most one new photo per this many ms, however fast the pointer goes. */
const MIN_GAP = 50;
/** The drift and fade at the end of a photo's life. */
const FADE_MS = 520;

/**
 * Photos live in a fixed pool of absolutely placed nodes in an aria-hidden, pointer-transparent layer under the
 * children. Spawning picks the next node round-robin, raises it to the top and runs two WAAPI animations on transform and
 * opacity: the pop at the pointer, then a drift along the pointer's last velocity while it shrinks and fades. Nothing
 * renders in React while the pointer moves. Under reduced motion each photo just fades up and down where it lands, without growing, tilting or
 * drifting, and twice as far apart. The area keeps vertical page scrolling on touch (touch-action: pan-y), so a sideways
 * finger drag draws the trail and an up or down swipe scrolls the page.
 */
export function ImageTrail({ images, children, spacing = 80, lifetime = 900, size = 150, aspectRatio = 3 / 4, maxTilt = 12, poolSize = 12, intro = false, disabled = false, className, style }: ImageTrailProps) {
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const pool = Math.max(1, Math.min(32, Math.round(poolSize)));
  const width = Math.max(24, size);
  const height = width / Math.max(0.2, aspectRatio);
  const cfg = useRef({ images, spacing, lifetime, maxTilt, disabled, reduced, width, height });
  useLayoutEffect(() => {
    cfg.current = { images, spacing, lifetime, maxTilt, disabled, reduced, width, height };
  });

  // Warm the cache so the first pass shows every photo at once.
  useEffect(() => {
    for (const img of images) {
      const pre = new Image();
      pre.decoding = "async";
      pre.src = img.src;
    }
  }, [images]);

  // The wave waits for photos, which can come after mount.
  const filled = images.length > 0;
  useEffect(() => {
    const el = root.current;
    const box = layer.current;
    if (!el || !box) return;
    const nodes = Array.from(box.children) as HTMLElement[];
    const anims = new Map<HTMLElement, Animation[]>();
    let slot = 0;
    let next = 0;
    let z = 1;
    let lastAt = -Infinity;
    let travelled = 0;
    let prev: { x: number; y: number; t: number } | null = null;
    let vel = { x: 0, y: 0 };
    let moved = false;
    let introRaf = 0;
    let introTimer = 0;

    const local = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      const s = el.offsetWidth ? r.width / el.offsetWidth : 1;
      return { x: (x - r.left) / s, y: (y - r.top) / s };
    };

    const spawn = (x: number, y: number, vx: number, vy: number, now: number) => {
      const c = cfg.current;
      if (!c.images.length || c.disabled) return;
      const node = nodes[slot % nodes.length];
      slot++;
      if (!node) return;
      const img = node.firstElementChild as HTMLImageElement | null;
      const pick = c.images[next % c.images.length]!;
      next++;
      if (img && img.getAttribute("src") !== pick.src) img.src = pick.src;
      for (const a of anims.get(node) ?? []) a.cancel();
      node.style.zIndex = String(++z);
      node.style.left = `${x - c.width / 2}px`;
      node.style.top = `${y - c.height / 2}px`;
      lastAt = now;
      if (typeof node.animate !== "function") return;
      if (c.reduced) {
        const fade = node.animate(
          [
            { opacity: 0, offset: 0 },
            { opacity: 1, offset: 0.2 },
            { opacity: 1, offset: 0.7 },
            { opacity: 0, offset: 1 },
          ],
          { duration: c.lifetime + 500, easing: "linear", fill: "both" },
        );
        anims.set(node, [fade]);
        return;
      }
      // Lean with the sideways speed (px per ms), plus a small alternating offset so a straight sweep is not a fence.
      const sway = slot % 2 ? 2.5 : -2;
      const lean = Math.max(-c.maxTilt, Math.min(c.maxTilt, vx * c.maxTilt * 0.9)) + sway;
      const speed = Math.hypot(vx, vy);
      const k = speed > 0 ? Math.min(1, speed / 2.2) : 0;
      const dx = (vx / (speed || 1)) * k * 70;
      const dy = (vy / (speed || 1)) * k * 70;
      // One timeline per photo: the pop on the spring curve, a hold until `lifetime`, then the drift and fade.
      const pop = Math.min(POP.ms, c.lifetime);
      const hold = Math.max(pop, c.lifetime);
      const total = hold + FADE_MS;
      const life = node.animate(
        [
          { offset: 0, transform: `translate(0px, 0px) scale(0.55) rotate(${(lean * 0.4).toFixed(2)}deg)`, opacity: 0, easing: POP.css },
          { offset: pop / total, transform: `translate(0px, 0px) scale(1) rotate(${lean.toFixed(2)}deg)`, opacity: 1, easing: "linear" },
          { offset: hold / total, transform: `translate(0px, 0px) scale(1) rotate(${lean.toFixed(2)}deg)`, opacity: 1, easing: "cubic-bezier(0.32, 0, 0.67, 0)" },
          { offset: 1, transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.78) rotate(${(lean * 1.4).toFixed(2)}deg)`, opacity: 0 },
        ],
        { duration: total, fill: "forwards" },
      );
      life.finished.catch(() => {});
      anims.set(node, [life]);
    };

    const track = (x: number, y: number, now: number) => {
      const c = cfg.current;
      if (prev) {
        const dt = Math.max(1, now - prev.t);
        // A short low-pass on velocity so one jittery event does not flip the lean.
        vel = { x: vel.x * 0.5 + ((x - prev.x) / dt) * 0.5, y: vel.y * 0.5 + ((y - prev.y) / dt) * 0.5 };
        travelled += Math.hypot(x - prev.x, y - prev.y);
      }
      prev = { x, y, t: now };
      const gap = c.reduced ? c.spacing * 2 : c.spacing;
      if (travelled >= gap && now - lastAt >= MIN_GAP) {
        travelled = 0;
        spawn(x, y, vel.x, vel.y, now);
      }
    };

    const stopIntro = () => {
      cancelAnimationFrame(introRaf);
      window.clearTimeout(introTimer);
      introRaf = 0;
    };
    const move = (e: PointerEvent) => {
      if (!moved) {
        moved = true;
        stopIntro();
      }
      if (cfg.current.disabled) return;
      const p = local(e.clientX, e.clientY);
      track(p.x, p.y, e.timeStamp);
    };
    const leave = () => {
      prev = null;
      travelled = 0;
      vel = { x: 0, y: 0 };
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave, { passive: true });
    el.addEventListener("pointercancel", leave, { passive: true });

    // Intro: one wave from left to right through the middle, the first time the area is mostly in view.
    let io: IntersectionObserver | null = null;
    if (intro && filled && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting) || moved) return;
          io?.disconnect();
          io = null;
          if (cfg.current.reduced || cfg.current.disabled) return;
          introTimer = window.setTimeout(() => {
            const w = el.offsetWidth;
            const h = el.offsetHeight;
            const total = 1100;
            let t0 = 0;
            const run = (now: number) => {
              if (!t0) t0 = now;
              const u = Math.min(1, (now - t0) / total);
              const x = w * (0.12 + 0.76 * u);
              const y = h * (0.5 + 0.22 * Math.sin(u * Math.PI * 2));
              track(x, y, now);
              introRaf = u < 1 && !moved ? requestAnimationFrame(run) : 0;
              if (!introRaf) prev = null;
            };
            introRaf = requestAnimationFrame(run);
          }, 350);
        },
        { threshold: 0.6 },
      );
      io.observe(el);
    }

    return () => {
      stopIntro();
      io?.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
      for (const list of anims.values()) for (const a of list) a.cancel();
    };
  }, [intro, pool, filled]);

  return (
    <div ref={root} data-su-image-trail="" className={cn("relative isolate overflow-hidden", !disabled && "touch-pan-y", className)} style={style}>
      <div ref={layer} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 select-none">
        {Array.from({ length: pool }, (_, i) => (
          <div
            key={i}
            className="absolute overflow-hidden rounded-xl bg-muted opacity-0 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.45)] ring-1 ring-foreground/10"
            style={{ width, height, willChange: "transform, opacity" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- pooled decorative nodes; src is swapped imperatively */}
            <img alt="" draggable={false} decoding="async" className="size-full object-cover" />
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}

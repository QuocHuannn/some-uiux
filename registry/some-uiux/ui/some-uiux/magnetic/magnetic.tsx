"use client";
/** @registry name="magnetic" type="ui" title="Magnetic" description="Wraps a button, icon or link so it leans toward a nearby pointer and springs back when the pointer moves away. Strength and reach are props. Transform only on an inner layer, so the hit area and layout stay put; one rAF while it moves; off on touch, with reduced motion and while offscreen." */

// Adapted from ibelick/motion-primitives (MIT, © 2024 ibelick) components/core/magnetic.tsx @120f64f.

/**
 * Magnetic: the wrapped element leans toward the pointer when it comes within `range` px of its edge, more the
 * closer it gets, and springs back when the pointer leaves that zone.
 *
 * The outer box never moves: it is what gets measured, so the pull cannot feed back on itself, and the layout
 * and the place you aim at stay where they are. Only the inner layer moves, by transform, from one rAF loop that
 * runs while the spring is moving. It listens for the pointer only while on screen, ignores touch, and stays
 * still with reduced motion. Keyboard focus is unaffected: focus rings draw on the element as usual.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, useReducedMotion } from "../illustrations/use-in-view";

/* ── Pure helpers (exported for tests) ── */

/**
 * The pull toward a pointer at (dx, dy) from the centre of a w × h box: zero beyond `range` px from the box's
 * edge, growing smoothly to `strength` × the offset as the pointer reaches the edge and inside.
 */
export function magneticPull(dx: number, dy: number, w: number, h: number, strength: number, range: number) {
  const ex = Math.max(0, Math.abs(dx) - w / 2);
  const ey = Math.max(0, Math.abs(dy) - h / 2);
  const d = Math.hypot(ex, ey);
  if (range <= 0 ? d > 0 : d >= range) return { x: 0, y: 0 };
  const t = range <= 0 ? 1 : 1 - d / range;
  const f = t * t * (3 - 2 * t);
  return { x: dx * strength * f, y: dy * strength * f };
}

/* ── Component ── */

export interface MagneticProps {
  children: ReactNode;
  /** Share of the pointer's offset from the centre the element follows, 0..1. Default 0.3. */
  strength?: number;
  /** How far past the element's edge the pull reaches, in px. Default 48. */
  range?: number;
  /** Turn the pull off; the element springs back. */
  disabled?: boolean;
  /** Classes for the outer, unmoving box. Default "inline-flex". */
  className?: string;
  /** Classes for the inner layer that moves. */
  innerClassName?: string;
  style?: CSSProperties;
}

export function Magnetic({ children, strength = 0.3, range = 48, disabled, className, innerClassName, style }: MagneticProps) {
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const inView = useInView(outer, "0px");
  const reduced = useReducedMotion();
  const on = !disabled && !reduced && inView;

  // The spring lives as long as the component, so turning the pull off (disabled, offscreen) springs the element
  // back instead of snapping it. Reduced motion snaps: the still state comes at once.
  const spring = useRef<{ aim: (x: number, y: number) => void; snap: () => void } | null>(null);
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    // A spring per axis (stiffness and damping per second), so it settles the same at 60 and 120 Hz.
    const K = 220;
    const C = 20;
    const cur = { x: 0, y: 0, vx: 0, vy: 0 };
    const tgt = { x: 0, y: 0 };
    let raf = 0;
    let last = 0;

    const write = () => {
      el.style.transform = cur.x || cur.y ? `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0)` : "";
    };
    const tick = (t: number) => {
      const dt = last ? Math.min(0.032, (t - last) / 1000) : 1 / 60;
      last = t;
      cur.vx += ((tgt.x - cur.x) * K - cur.vx * C) * dt;
      cur.vy += ((tgt.y - cur.y) * K - cur.vy * C) * dt;
      cur.x += cur.vx * dt;
      cur.y += cur.vy * dt;
      const settled = Math.abs(tgt.x - cur.x) < 0.05 && Math.abs(tgt.y - cur.y) < 0.05 && Math.abs(cur.vx) < 0.5 && Math.abs(cur.vy) < 0.5;
      if (settled) {
        cur.x = tgt.x;
        cur.y = tgt.y;
        cur.vx = cur.vy = 0;
      }
      write();
      if (settled) {
        raf = 0;
        last = 0;
      } else raf = requestAnimationFrame(tick);
    };
    spring.current = {
      aim(x, y) {
        if (x === tgt.x && y === tgt.y) return;
        tgt.x = x;
        tgt.y = y;
        if (!raf) raf = requestAnimationFrame(tick);
      },
      snap() {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
        cur.x = cur.y = cur.vx = cur.vy = tgt.x = tgt.y = 0;
        write();
      },
    };
    return () => {
      cancelAnimationFrame(raf);
      spring.current = null;
      el.style.transform = "";
    };
  }, []);

  // Pointer listeners only while the pull is on.
  useEffect(() => {
    const box = outer.current;
    const s = spring.current;
    if (!box || !s) return;
    if (reduced) return s.snap();
    if (!on) return s.aim(0, 0);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      // The outer box does not move, so this is the element's resting place.
      const r = box.getBoundingClientRect();
      const p = magneticPull(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2), r.width, r.height, Math.min(1, Math.max(0, strength)), Math.max(0, range));
      s.aim(p.x, p.y);
    };
    const release = () => s.aim(0, 0);
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) release();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onOut);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onOut);
      window.removeEventListener("blur", release);
    };
  }, [on, reduced, strength, range]);

  return (
    <span ref={outer} data-slot="magnetic" className={cn("inline-flex", className)} style={style}>
      <span ref={inner} className={cn("inline-flex", on && "will-change-transform", innerClassName)}>
        {children}
      </span>
    </span>
  );
}

export default Magnetic;

"use client";
/** @registry name="spotlight" type="ui" title="Spotlight" description="A soft light under the pointer inside any element: it fades in on hover, follows with a light ease and fades out on leave. Keyboard focus inside the host lights the focused control. Sits behind the content, transform and opacity only, one rAF while it moves; touch leaves it off, reduced motion holds it still where it appeared. Exports usePointerLight for custom lights." */

// Adapted from ibelick/motion-primitives (MIT, © 2024 ibelick) components/core/spotlight.tsx @120f64f.

/**
 * Spotlight: drop it inside any element (a card, a hero, a panel) and a soft light follows the pointer over that
 * element. It sits behind the host's content and above its background, clipped to the host's radius.
 *
 * The host needs a stacking context and a position: Spotlight sets `position: relative` and `isolation: isolate`
 * on it when they are missing, and puts them back on unmount.
 *
 * Motion: one rAF loop runs only while the light moves or fades, and writes a transform (the light) and an opacity
 * (its layer) straight to the DOM, so nothing re-renders. Touch pointers leave it off. Keyboard focus inside the
 * host (focus-visible only) lights the focused control, so the effect is not mouse-only. With reduced motion the
 * light appears without a fade where the pointer entered (or on the focused control) and does not follow.
 */
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useReducedMotion } from "../illustrations/use-in-view";

/* ── Pure helpers (exported for tests) ── */

/** Where the light is: x and y in the host's own px, o its opacity 0..1. */
export interface LightFrame {
  x: number;
  y: number;
  o: number;
}

/** The share of the remaining distance to cover in `dt` seconds, for a per-frame `rate` at 60fps. 1 = jump. */
export function easeStep(rate: number, dt: number): number {
  if (rate >= 1) return 1;
  return 1 - Math.pow(1 - Math.max(0, rate), dt * 60);
}

/** A point in client px as the host's own px (right under CSS zoom and scale transforms). */
export function toLocal(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }, layout: { width: number; height: number }) {
  const sx = layout.width ? rect.width / layout.width : 1;
  const sy = layout.height ? rect.height / layout.height : 1;
  return { x: (clientX - rect.left) / (sx || 1), y: (clientY - rect.top) / (sy || 1) };
}

/**
 * A soft round light: the colour at the centre, easing out to transparent at the edge, so there is no ring at
 * the rim. `color` is any CSS colour; its own alpha sets the strength.
 */
export function lightGradient(color: string) {
  const mix = (p: number) => `color-mix(in oklab, ${color} ${p}%, transparent)`;
  return `radial-gradient(circle closest-side, ${color} 0%, ${mix(72)} 28%, ${mix(36)} 56%, ${mix(12)} 80%, transparent 100%)`;
}

/** The default light: our accent, a little stronger on dark themes. Override with --su-spotlight. */
export const SPOTLIGHT_COLOR = "var(--su-spotlight, var(--su-spot-default))";

/* ── Hook ── */

export interface PointerLightOptions {
  /** Share of the way to the pointer covered per frame at 60fps, 0..1. 1 follows exactly. Default 0.2. */
  follow?: number;
  /** Turn the light off (it fades out). */
  disabled?: boolean;
}

/**
 * Tracks the pointer (and focus-visible) over `host` and calls `write` once per frame with the light's position
 * in the host's px and its opacity, only while something changes. Use it to drive your own light layers.
 */
export function usePointerLight(host: RefObject<HTMLElement | null>, write: (frame: LightFrame) => void, { follow = 0.2, disabled = false }: PointerLightOptions = {}) {
  const reduced = useReducedMotion();
  const writeRef = useRef(write);
  // Read live by the running loop, so changing them never restarts it (a restart would snap the light off).
  const opts = useRef({ follow, disabled });
  const sync = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    writeRef.current = write;
    opts.current = { follow, disabled };
  });
  // Turning `disabled` on fades the light out; turning it off shows it again if the pointer or focus is still there.
  useEffect(() => {
    sync.current?.();
  }, [disabled]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const cur: LightFrame = { x: 0, y: 0, o: 0 };
    const tgt: LightFrame = { x: 0, y: 0, o: 0 };
    let client: { x: number; y: number } | null = null;
    let hovered = false;
    let focused: HTMLElement | null = null;
    let raf = 0;
    let last = 0;

    const local = (cx: number, cy: number) => toLocal(cx, cy, el.getBoundingClientRect(), { width: el.offsetWidth, height: el.offsetHeight });
    const centre = (t: HTMLElement) => {
      const r = t.getBoundingClientRect();
      return local(r.left + r.width / 2, r.top + r.height / 2);
    };
    // Re-measured every frame, so the light stays under the pointer when the page scrolls.
    const aim = () => {
      const p = client ? local(client.x, client.y) : focused ? centre(focused) : null;
      if (!p) return;
      tgt.x = p.x;
      tgt.y = p.y;
      // A light that is out appears where it is needed instead of travelling from where it left.
      if (cur.o < 0.01) {
        cur.x = p.x;
        cur.y = p.y;
      }
    };
    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      if (!reduced) aim();
      const k = reduced ? 1 : easeStep(opts.current.follow, dt);
      const ko = reduced ? 1 : easeStep(0.16, dt);
      cur.x += (tgt.x - cur.x) * k;
      cur.y += (tgt.y - cur.y) * k;
      cur.o += (tgt.o - cur.o) * ko;
      const settled = Math.abs(tgt.x - cur.x) < 0.1 && Math.abs(tgt.y - cur.y) < 0.1 && Math.abs(tgt.o - cur.o) < 0.004;
      if (settled) {
        cur.x = tgt.x;
        cur.y = tgt.y;
        cur.o = tgt.o;
      }
      writeRef.current({ ...cur });
      if (settled) {
        raf = 0;
        last = 0;
      } else raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const show = () => {
      tgt.o = opts.current.disabled ? 0 : 1;
      // Reduced motion: placed once, where the pointer entered or on the focused control; it does not follow.
      if (reduced) aim();
      kick();
    };
    const hide = () => {
      tgt.o = 0;
      kick();
    };
    sync.current = () => {
      if (hovered || focused) show();
      else hide();
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hovered = true;
      client = { x: e.clientX, y: e.clientY };
      show();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (!hovered) return onEnter(e);
      if (reduced) return;
      client = { x: e.clientX, y: e.clientY };
      kick();
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hovered = false;
      client = null;
      if (focused) show();
      else hide();
    };
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      let visible = false;
      try {
        visible = t.matches(":focus-visible");
      } catch {
        visible = false;
      }
      if (!visible) return;
      focused = t;
      if (!hovered) show();
    };
    const onFocusOut = (e: FocusEvent) => {
      if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return;
      focused = null;
      if (!hovered) hide();
    };
    const onScroll = () => {
      if (hovered || focused) kick();
    };
    const onBlur = () => {
      hovered = false;
      client = null;
      if (!focused) hide();
    };

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("focusout", onFocusOut);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      sync.current = null;
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("focusout", onFocusOut);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("blur", onBlur);
      writeRef.current({ ...cur, o: 0 });
    };
  }, [host, reduced]);
}

/* ── Component ── */

export interface SpotlightProps {
  /** Diameter of the light in px. Default 280. */
  size?: number;
  /** The light's colour; its alpha sets the strength. Default our accent (override with --su-spotlight). */
  color?: string;
  /** Share of the way to the pointer covered per frame, 0..1. 1 follows exactly. Default 0.2. */
  follow?: number;
  /** Turn the light off. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Spotlight({ size = 280, color = SPOTLIGHT_COLOR, follow = 0.2, disabled, className, style }: SpotlightProps) {
  const layer = useRef<HTMLSpanElement>(null);
  const blob = useRef<HTMLSpanElement>(null);
  const host = useRef<HTMLElement | null>(null);
  const sizeRef = useRef(size);
  useLayoutEffect(() => {
    sizeRef.current = size;
  });

  // The host is the parent element. Give it a position and a stacking context if it has none, so the light
  // can sit behind its content (z-index -1) without dropping behind its background.
  useLayoutEffect(() => {
    const parent = layer.current?.parentElement;
    host.current = parent ?? null;
    if (!parent) return;
    const cs = getComputedStyle(parent);
    const setPos = cs.position === "static";
    const setIso = cs.isolation !== "isolate";
    if (setPos) parent.style.position = "relative";
    if (setIso) parent.style.isolation = "isolate";
    return () => {
      if (setPos) parent.style.position = "";
      if (setIso) parent.style.isolation = "";
    };
  }, []);

  usePointerLight(
    host,
    ({ x, y, o }) => {
      if (layer.current) layer.current.style.opacity = o.toFixed(3);
      const s = sizeRef.current;
      if (blob.current) blob.current.style.transform = `translate3d(${(x - s / 2).toFixed(1)}px, ${(y - s / 2).toFixed(1)}px, 0)`;
    },
    { follow, disabled },
  );

  return (
    <span
      ref={layer}
      aria-hidden="true"
      data-slot="spotlight"
      data-su-spotlight=""
      className={cn("pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]", className)}
      style={{ opacity: 0, zIndex: -1, ...style }}
    >
      <span ref={blob} className="absolute top-0 left-0 rounded-full will-change-transform" style={{ width: size, height: size, background: lightGradient(color) }} />
    </span>
  );
}

export default Spotlight;

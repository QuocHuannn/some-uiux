"use client";
/** @registry name="canvas-kit" type="ui" title="Canvas kit" description="Pan and zoom for editable canvases: view maths, wheel, drag and pinch handling, a dotted grid, zoom controls and wire paths." */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { clampK, roundK, zoomAt, type View } from "./viewport";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The size of an element, kept up to date. */
export function useElementSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

export interface PanZoomOptions {
  view: View;
  setView: (update: (v: View) => View) => void;
  /** Pan and zoom do nothing while false. */
  enabled?: boolean;
  minK?: number;
  maxK?: number;
  /** An element inside the surface that should not start a pan (a node, a control). Default: [data-canvas-node], [data-canvas-ui]. */
  ignore?: string;
}

/**
 * Pan and zoom for a canvas surface: drag the background to pan; Ctrl + wheel (and a trackpad pinch) zooms at the
 * cursor; a plain wheel pans only while the surface has focus, so the page still scrolls past it; two fingers pinch.
 */
export function usePanZoom(ref: RefObject<HTMLElement | null>, { view, setView, enabled = true, minK, maxK, ignore = "[data-canvas-node],[data-canvas-ui]" }: PanZoomOptions) {
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const last = useRef<{ dist: number; cx: number; cy: number } | null>(null);
  const [panning, setPanning] = useState(false);
  const optsRef = useRef({ enabled, minK, maxK });
  useEffect(() => {
    optsRef.current = { enabled, minK, maxK };
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const o = optsRef.current;
      if (!o.enabled) return;
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.01));
        setView((v) => zoomAt(v, v.k * f, e.clientX - r.left, e.clientY - r.top, o.minK, o.maxK));
      } else if (document.activeElement === el) {
        e.preventDefault();
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [ref, setView]);

  const centre = () => {
    const pts = [...pointers.current.values()];
    const [a, b] = pts;
    if (!a || !b) return null;
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!enabled || e.button > 0 || (e.target as Element).closest(ignore)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = pointers.current.size === 2 ? centre() : null;
    setPanning(true);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const p = pointers.current.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size >= 2) {
      const now = centre();
      const prev = last.current;
      last.current = now;
      if (!now || !prev) return;
      const r = e.currentTarget.getBoundingClientRect();
      setView((v) => {
        const z = zoomAt(v, v.k * (now.dist / Math.max(1, prev.dist)), now.cx - r.left, now.cy - r.top, minK, maxK);
        return { ...z, x: z.x + (now.cx - prev.cx), y: z.y + (now.cy - prev.cy) };
      });
    } else setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };
  const onPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    pointers.current.delete(e.pointerId);
    last.current = pointers.current.size === 2 ? centre() : null;
    if (pointers.current.size === 0) setPanning(false);
  };

  return { panning, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }, scale: view.k };
}

/** Follow a pointer from a pointerdown until it ends, in client coordinates. */
export function trackPointer(e: { pointerId: number; clientX: number; clientY: number }, move: (x: number, y: number, ev: PointerEvent) => void, end: (x: number, y: number, ev: PointerEvent, cancelled: boolean) => void) {
  const id = e.pointerId;
  const onMove = (ev: PointerEvent) => ev.pointerId === id && move(ev.clientX, ev.clientY, ev);
  const finish = (cancelled: boolean) => (ev: PointerEvent) => {
    if (ev.pointerId !== id) return;
    cleanup();
    end(ev.clientX, ev.clientY, ev, cancelled);
  };
  const up = finish(false);
  const cancel = finish(true);
  const cleanup = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  return cleanup;
}

/** The dotted background, moving with the view. */
export function CanvasGrid({ view, className, gap = 20 }: { view: View; className?: string; gap?: number }) {
  const s = gap * view.k;
  const style: CSSProperties = { backgroundImage: "radial-gradient(circle, color-mix(in srgb, var(--foreground) 22%, transparent) 1px, transparent 1.3px)", backgroundSize: `${s}px ${s}px`, backgroundPosition: `${view.x}px ${view.y}px` };
  return <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)} style={style} />;
}

const Minus = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M3.5 8h9" />
  </svg>
);
const PlusI = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);

/** − 85% + Fit, as a floating panel. Position it with className. */
export function ZoomControls({ view, onZoom, onFit, className, minK, maxK }: { view: View; onZoom: (k: number) => void; onFit: () => void; className?: string; minK?: number; maxK?: number }) {
  return (
    <div data-canvas-ui role="group" aria-label="Zoom" className={cn("flex flex-none items-center gap-0.5 rounded-[10px] border border-border bg-card/95 p-0.5 shadow-sm backdrop-blur", className)}>
      <Button variant="ghost" size="sm" aria-label="Zoom out" icon={<Minus />} onClick={() => onZoom(clampK(view.k / 1.2, minK, maxK))} />
      <span aria-live="polite" className="min-w-10 text-center text-[12px] tabular-nums text-muted-foreground">
        {roundK(view.k)}
      </span>
      <Button variant="ghost" size="sm" aria-label="Zoom in" icon={<PlusI />} onClick={() => onZoom(clampK(view.k * 1.2, minK, maxK))} />
      <Button variant="ghost" size="sm" className="px-2" onClick={onFit}>
        Fit
      </Button>
    </div>
  );
}

/** Persist a number under a storage key (the divider between canvas and inspector). Read after mount, so the server render matches. */
export function useStoredNumber(key: string | undefined, initial: number): [number, (n: number) => void] {
  const [n, setN] = useState(initial);
  useEffect(() => {
    if (!key) return;
    try {
      const v = Number(window.localStorage.getItem(key));
      if (Number.isFinite(v) && v > 0) queueMicrotask(() => setN(v));
    } catch {
      /* storage unavailable */
    }
  }, [key]);
  const set = useCallback(
    (v: number) => {
      setN(v);
      if (!key) return;
      try {
        window.localStorage.setItem(key, String(v));
      } catch {
        /* storage unavailable */
      }
    },
    [key],
  );
  return [n, set];
}

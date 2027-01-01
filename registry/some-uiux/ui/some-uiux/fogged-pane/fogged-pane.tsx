"use client";
/** @registry name="fogged-pane" type="ui" title="Fogged Pane" description="A cold window over a picture or a card. Move over it to wipe it with a fingertip; drops gather under the stroke and run down, and it slowly mists over again. It can come with something drawn in the mist, and a plain button wipes the whole pane. Decoration only: what is under it is never hidden from assistive tech." */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Fog, type FogDoodle } from "./fog";

export type { FogDoodle } from "./fog";

const pixels = () => Math.min(window.devicePixelRatio || 1, 2);

export interface FoggedPaneProps {
  /** What is behind the glass. It gives the pane its size; its pictures show through the mist blurred. */
  children: ReactNode;
  /** What it is, for the group and the button's description: "The harbour at seven". */
  label: string;
  /** The whole pane is wiped clear: controlled. */
  cleared?: boolean;
  defaultCleared?: boolean;
  onClearedChange?: (cleared: boolean) => void;
  /** The button under the pane. Default "Wipe it clear" and "Let it mist over". */
  clearLabel?: string;
  fogLabel?: string;
  /** Beside the button. */
  footer?: ReactNode;
  /** Something drawn in the mist with a fingertip. It comes back each time the pane mists over. */
  doodle?: FogDoodle | null;
  /** Any CSS colour. Default a grey of the theme. */
  color?: string;
  /** How much of a picture the mist takes away, 0 to 1. Default 0.55. */
  density?: number;
  /** Radius of the fingertip, px. Default 20. */
  brush?: number;
  /** Seconds until a wipe has misted over. 0 keeps it. Default 8. */
  refog?: number;
  /** Drops that gather and run down. Default true. */
  drops?: boolean;
  /** A mouse wipes by moving over it ("hover") or only with the button down ("press"). Touch always wipes sideways. Default "hover". */
  wipe?: "hover" | "press";
  /** Classes for the glass: its size and corners. */
  panelClassName?: string;
  className?: string;
}

export function FoggedPane({ children, label, cleared: clearedProp, defaultCleared = false, onClearedChange, clearLabel = "Wipe it clear", fogLabel = "Let it mist over", footer, doodle, color, density = 0.55, brush = 20, refog = 8, drops = true, wipe = "hover", panelClassName, className }: FoggedPaneProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultCleared);
  const cleared = clearedProp ?? own;
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fog = useRef<Fog>(null);
  const loop = useRef({ raf: 0, last: 0, seen: false });

  const wake = useCallback(() => {
    const l = loop.current;
    if (l.raf || !l.seen) return;
    l.last = performance.now();
    const frame = (now: number) => {
      l.raf = 0;
      const busy = fog.current?.step(Math.min(0.05, (now - l.last) / 1000));
      l.last = now;
      if (busy && l.seen) l.raf = requestAnimationFrame(frame);
    };
    l.raf = requestAnimationFrame(frame);
  }, []);

  // Laid out again for a new size, theme, look or picture. Wipes survive all but a new size.
  const path = doodle?.path;
  const [dw, dh] = [doodle?.width ?? 0, doodle?.height ?? 0];
  const fit = useCallback(() => {
    const root = panel.current;
    const el = canvas.current;
    if (!root || !el || !el.getContext("2d")) return;
    const look = { color: getComputedStyle(el).color, density: Math.min(1, Math.max(0, density)), brush, refog, drops, doodle: path ? { path, width: dw, height: dh } : null };
    const f = (fog.current ??= new Fog(el, look));
    f.look = look;
    f.still = prefersReducedMotion();
    f.fit(root, el.offsetWidth, el.offsetHeight, pixels());
    // A pane out of view has its picture ready too.
    f.draw();
    wake();
  }, [density, brush, refog, drops, path, dw, dh, color, wake]); // eslint-disable-line react-hooks/exhaustive-deps -- `color` is read from the element

  useLayoutEffect(() => {
    fit();
  }, [fit]);

  useEffect(() => {
    const root = panel.current;
    if (!root) return;
    const l = loop.current;
    const refit = () => {
      const [el, f] = [canvas.current, fog.current];
      if (el && !(f?.fits(el.offsetWidth, el.offsetHeight, pixels()) && f.look.color === getComputedStyle(el).color)) fit();
    };
    const ro = new ResizeObserver(refit);
    ro.observe(root);
    // Page zoom changes the pixels, not the size.
    window.addEventListener("resize", refit);
    // So does a window moved to another screen, and without a resize. The query names one density, so it is made anew each time.
    let screen: MediaQueryList | null = null;
    const onScreen = () => {
      screen?.removeEventListener("change", onScreen);
      screen = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      screen.addEventListener("change", onScreen);
      refit();
    };
    onScreen();
    const io = new IntersectionObserver(([e]) => {
      l.seen = !!e?.isIntersecting;
      if (l.seen) wake();
      else {
        cancelAnimationFrame(l.raf);
        l.raf = 0;
      }
    });
    io.observe(root);
    const mo = new MutationObserver(refit);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const queries = ["(prefers-color-scheme: dark)", "(prefers-reduced-motion: reduce)"].map((q) => window.matchMedia(q));
    queries.forEach((q) => q.addEventListener("change", fit));
    // `load` and `error` do not bubble, but they can be caught on the way down.
    root.addEventListener("load", fit, true);
    root.addEventListener("error", fit, true);
    return () => {
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      queries.forEach((q) => q.removeEventListener("change", fit));
      screen?.removeEventListener("change", onScreen);
      window.removeEventListener("resize", refit);
      root.removeEventListener("load", fit, true);
      root.removeEventListener("error", fit, true);
      cancelAnimationFrame(l.raf);
      l.raf = 0;
    };
  }, [fit, wake]);

  const mounted = useRef(false);
  useEffect(() => {
    fog.current?.setCleared(cleared, !mounted.current || prefersReducedMotion());
    mounted.current = true;
    fog.current?.draw();
    wake();
  }, [cleared, wake]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const f = fog.current;
    const root = panel.current;
    // One finger wipes; a second one would tear the stroke across to it.
    if (!f || !root || cleared || !e.isPrimary) return;
    if (e.buttons === 0 && (e.pointerType !== "mouse" || wipe === "press")) return;
    const box = root.getBoundingClientRect();
    if (f.wipe(((e.clientX - box.left) / (box.width || 1)) * root.offsetWidth, ((e.clientY - box.top) / (box.height || 1)) * root.offsetHeight)) wake();
  };
  const lift = (e: PointerEvent) => {
    if (e.isPrimary) fog.current?.lift();
  };

  return (
    <div role="group" aria-label={label} data-slot="fogged-pane" data-state={cleared ? "clear" : "fogged"} className={cn("w-full min-w-0", className)}>
      <div
        ref={panel}
        id={`${id}-pane`}
        onPointerDown={(e) => {
          lift(e);
          onMove(e);
        }}
        onPointerMove={onMove}
        onPointerLeave={lift}
        onPointerCancel={lift}
        onPointerUp={(e) => {
          if (e.pointerType !== "mouse" || wipe === "press") lift(e);
        }}
        onDragStart={(e) => e.preventDefault()}
        className={cn("relative isolate overflow-hidden rounded-2xl bg-card text-card-foreground", !cleared && "touch-pan-y select-none", panelClassName)}
      >
        {children}
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 size-full rounded-[inherit] text-[color-mix(in_oklab,var(--foreground)_9%,var(--background))] dark:text-[color-mix(in_oklab,var(--foreground)_52%,var(--background))]"
          style={{ color } as CSSProperties}
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(0_0_0/.08),inset_0_1px_0_rgb(255_255_255/.35)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/.1)]" />
      </div>
      <div className={cn("mt-2 flex min-h-8 items-center gap-3 text-[12.5px] text-muted-foreground pointer-coarse:min-h-10", footer ? "justify-between" : "justify-center")}>
        {footer && <div className="min-w-0">{footer}</div>}
        <Button
          variant="ghost"
          aria-controls={`${id}-pane`}
          onClick={() => {
            if (clearedProp === undefined) setOwn(!cleared);
            onClearedChange?.(!cleared);
          }}
        >
          {cleared ? fogLabel : clearLabel}
        </Button>
      </div>
    </div>
  );
}

export default FoggedPane;

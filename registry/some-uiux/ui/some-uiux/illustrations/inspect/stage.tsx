"use client";
/** Shared studio stage of Inspect and Showcase Stage (a pale studio in light, a dark one in dark): backdrop, 3D plane, geometry helpers and the glide clock. */

import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";

/* ── Types ── */

/** A part to point at: a selector inside the component, a ref, `(root) => Element`, or the name of an element marked data-inspect="Name". */
export type StageTarget = string | RefObject<Element | null> | ((root: HTMLElement) => Element | null | undefined);

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/* ── CSS (registered properties so the glide can animate them, plus the small keyframes) ── */

export const STAGE_CSS = `
@property --suin-fx { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --suin-fy { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --suin-x { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --suin-y { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --suin-w { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --suin-h { syntax: "<length>"; inherits: true; initial-value: 0px; }
[data-su-stage-plane] { transition: --suin-fx var(--suin-glide, 0ms) cubic-bezier(.65,0,.35,1), --suin-fy var(--suin-glide, 0ms) cubic-bezier(.65,0,.35,1); }
[data-su-stage-measure] { transition: --suin-x var(--suin-glide, 0ms) cubic-bezier(.65,0,.35,1), --suin-y var(--suin-glide, 0ms) cubic-bezier(.65,0,.35,1), --suin-w var(--suin-glide, 0ms) cubic-bezier(.65,0,.35,1), --suin-h var(--suin-glide, 0ms) cubic-bezier(.65,0,.35,1); }
@keyframes su-suin-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes su-suin-out { from { opacity: 1 } to { opacity: 0 } }
@keyframes su-suin-draw { from { stroke-dashoffset: var(--len, 400) } to { stroke-dashoffset: 0 } }
@media (prefers-reduced-motion: reduce) { [data-su-stage-plane], [data-su-stage-measure] { transition: none !important; } [data-su-stage-fade] { animation: none !important; } }
`;

/* ── Geometry ── */

/** Position and size of `el` inside `plane` in layout pixels, so 3D transforms on the plane do not distort it. */
export function layoutRect(el: HTMLElement, plane: HTMLElement): Rect {
  let x = 0;
  let y = 0;
  let cur: HTMLElement | null = el;
  while (cur && cur !== plane) {
    x += cur.offsetLeft;
    y += cur.offsetTop;
    cur = cur.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

export function overlaps(a: Rect, b: Rect, tolerance = 0) {
  return a.x < b.x + b.w - tolerance && a.x + a.w > b.x + tolerance && a.y < b.y + b.h - tolerance && a.y + a.h > b.y + tolerance;
}

/** Resolves a target to an element of `root`. */
export function resolveTarget(root: HTMLElement, target: StageTarget): HTMLElement | null {
  let el: Element | null | undefined = null;
  if (typeof target === "string") {
    el = root.querySelector(`[data-inspect="${CSS.escape(target)}"]`);
    if (!el) {
      try {
        el = root.querySelector(target);
      } catch {
        el = null;
      }
    }
  } else if (typeof target === "function") {
    el = target(root);
  } else {
    el = target.current;
  }
  return el instanceof HTMLElement && root.contains(el) ? el : null;
}

/** Camera glide for a move of `distance` px: 240 to 600ms. */
export function glideMs(distance: number) {
  return Math.round(Math.min(600, 240 + distance * 1.1));
}

/* ── Hooks ── */

/** Width of the figure, null until measured. */
export function useStageWidth(ref: RefObject<HTMLElement | null>): number | null {
  const [w, setW] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/** The scale that fits the plane in the figure: at most 1.32, never past the figure. */
export function useFitScale(figureRef: RefObject<HTMLElement | null>, planeRef: RefObject<HTMLElement | null>, active: boolean, watch: unknown, slack = -12): number {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fig = figureRef.current;
    const plane = planeRef.current;
    if (!fig || !plane || !active) {
      setScale(1);
      return;
    }
    const fit = () => {
      const avail = fig.clientWidth - 32;
      const s = Math.max(0.5, Math.min(1.32, avail / Math.max(1, plane.offsetWidth + slack)));
      setScale((prev) => (Math.abs(prev - s) < 0.004 ? prev : s));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(fig);
    ro.observe(plane);
    return () => ro.disconnect();
  }, [figureRef, planeRef, active, watch, slack]);
  return scale;
}

const never = () => () => {};

/** True once the figure has been on screen: tours start from first view, not from mount. At once without IntersectionObserver. */
export function useFirstView(ref: RefObject<Element | null>): boolean {
  const [seen, setSeen] = useState(false);
  const blind = useSyncExternalStore(
    never,
    () => typeof IntersectionObserver === "undefined",
    () => false,
  );
  useEffect(() => {
    const el = ref.current;
    if (!el || seen || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setSeen(true);
        io.disconnect();
      }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen || blind;
}

/** True the first time `ready` flips true, so the very first placement does not glide in from the corner. */
export function useAfterFirst(ready: boolean): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const id = requestAnimationFrame(() => setDone(true));
    return () => cancelAnimationFrame(id);
  }, [ready]);
  return done;
}

export function tiltTransform(mirror: boolean, scale: number) {
  return `rotateX(20deg) rotateY(${mirror ? 8 : -8}deg) rotateZ(${mirror ? 3.5 : -3.5}deg) scale(${scale.toFixed(3)})`;
}

/* ── Pieces ── */

/** The studio backdrop: a faint spotlight, a dot grid and, in dark, an accent glow. */
export function StageBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-[radial-gradient(55%_60%_at_50%_50%,rgb(255_255_255/0.75),transparent_75%)] dark:bg-[radial-gradient(55%_60%_at_50%_50%,rgb(255_255_255/0.06),transparent_75%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(rgb(0_0_0/0.11)_1px,transparent_1.4px)] bg-[size:18px_18px] [mask-image:radial-gradient(80%_80%_at_50%_50%,black,transparent)] dark:bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1.4px)]" />
      <div className="absolute inset-0 hidden bg-[radial-gradient(38%_45%_at_50%_50%,color-mix(in_srgb,var(--suin-m)_18%,transparent),transparent_75%)] dark:block" />
    </div>
  );
}

export const FIGURE_CLASS =
  "@container relative isolate m-0 flex w-full items-center justify-center overflow-hidden rounded-3xl bg-[#f4f4f5] px-4 py-10 shadow-[0_0_0_1px_rgb(0_0_0/0.06)] dark:bg-[#0a0a0c] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const FIGURE_STYLE = { ["--suin-m" as string]: "var(--su-accent, #a78bfa)" } as CSSProperties;

export const BODY_CLASS =
  "relative [filter:drop-shadow(0_0_1px_rgb(0_0_0/0.14))_drop-shadow(0_16px_32px_rgb(0_0_0/0.1))] dark:[filter:drop-shadow(0_0_1px_rgb(255_255_255/0.3))_drop-shadow(0_18px_40px_color-mix(in_srgb,var(--suin-m)_20%,transparent))]";

/** A faded neighbour of the focused item, inert and hidden from screen readers. Only the part nearest the card shows. */
export function Neighbour({ edge, children }: { edge: "before" | "after"; children: ReactNode }) {
  return (
    <div aria-hidden="true" inert className={cn("pointer-events-none flex max-h-[88px] select-none overflow-hidden opacity-55", edge === "before" ? "items-end" : "items-start")}>
      <div className="w-full shrink-0">{children}</div>
    </div>
  );
}

/** The row under the stage: controls on the left, the link on the right. */
export function StageFooter({ controls, link }: { controls?: ReactNode; link?: { href: string; label: string } }) {
  if (!controls && !link) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">{controls}</div>
      {link && (
        <a
          href={link.href}
          className={cn(
            "inline-flex items-center rounded-[5px] text-[13px] font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground",
            "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        >
          {link.label}
          <span aria-hidden="true"> ↗</span>
        </a>
      )}
    </div>
  );
}

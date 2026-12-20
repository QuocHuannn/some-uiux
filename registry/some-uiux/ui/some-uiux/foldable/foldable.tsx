"use client";
/* Adapted from ncdai/chanhdai.com (MIT, © 2026 Chánh Đại) src/registry/components/foldable/foldable.tsx @a9d52ba. */

/**
 * Foldable: a folded card that opens like a book. The cover turns on its spine in 3D, softening out of focus as it
 * stands up and sharpening again as it lies flat on the left, while the page underneath lights up from the cover's
 * shadow. Drag the card sideways and the cover follows the hand, a flick or a release past halfway carries it the rest
 * of the way on a spring, and a tap turns it to the other side. The open spread stays centred where the closed card was.
 *
 * Keyboard and screen readers use the controls under the card: a slider for how far the cover is open (arrows, Page
 * keys, Home and End) and a button that opens or closes it in one go; both follow the hand and the spring as they move.
 * Content on a face that is turned away or covered is inert, so Tab only reaches what you can see; if a focused link
 * on an inside page is folded away, focus moves to the slider.
 *
 * Every frame writes only transforms and opacity: the out-of-focus look is a second, blurred copy of the face that
 * fades in (the copy is hidden from assistive technology and inert), and the shading is an overlay's opacity. The
 * spring stops once it settles. Reduced motion: a tap or the button jumps straight to the other side, and the cover
 * does not blur.
 *
 * Changes from the source: no motion library (kit spring, pointer events), one blurred copy instead of four blur
 * levels and masks, a toggle button beside the slider, focus kept when a face folds away, inert faces, taps on links
 * inside the open card do not fold it, the drag leaves vertical page scrolls alone, and a lost pointer settles the
 * cover instead of leaving it mid-turn.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { createSpring, releaseVelocity, type SpringHandle } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "../illustrations/use-in-view";
import { Slider } from "../slider";
import { Button } from "../button";

export interface FoldableProps {
  /** The outside of the card, shown while it is closed. */
  cover: ReactNode;
  /** The inside of the cover: the left page of the open spread. */
  insideLeft: ReactNode;
  /** The page under the cover: the right page of the open spread. */
  insideRight: ReactNode;
  /** Open (true) or closed, controlled. Reported once the cover comes to rest. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Accessible name of the card, e.g. "Invitation to the spring supper". */
  label: string;
  /** Width of one page. Default: up to 15rem, and never wider than half the container. Height is 7/5 of it. */
  pageWidth?: string;
  /** Show the slider and the open button under the card. Default true; without them, give keyboard users another way. */
  controls?: boolean;
  /** Labels of the toggle button. */
  openLabel?: string;
  closeLabel?: string;
  className?: string;
  style?: CSSProperties;
}

const DRAG_TRAVEL = 1.5;
const SLOP = 6;
const PERSPECTIVE = 4.5;
const BLUR_FROM = 0.3;
const FOLD_SPRING = { stiffness: 170, damping: 26, rest: 0.0008 };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** The cover's progress (0 closed, 1 open) outside React state, so only the controls re-render as it moves. */
interface ProgressStore {
  get: () => number;
  set: (value: number) => void;
  subscribe: (cb: () => void) => () => void;
}

function createProgressStore(initial: number): ProgressStore {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next) {
      value = next;
      for (const l of listeners) l();
    },
    subscribe(cb) {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
  };
}

export function Foldable({ cover, insideLeft, insideRight, open, defaultOpen = false, onOpenChange, label, pageWidth, controls = true, openLabel = "Open", closeLabel = "Close", className, style }: FoldableProps) {
  const initial = (open ?? defaultOpen) ? 1 : 0;
  const reduced = useReducedMotion();
  const [progress] = useState(() => createProgressStore(initial));
  const [rest, setRest] = useState<0 | 1 | null>(initial as 0 | 1);
  const sliderId = useId();

  const shift = useRef<HTMLDivElement>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const frontBlur = useRef<HTMLDivElement>(null);
  const backBlur = useRef<HTMLDivElement>(null);
  const frontShade = useRef<HTMLDivElement>(null);
  const backShade = useRef<HTMLDivElement>(null);
  const pageShade = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  const drag = useRef<{ id: number; x: number; p: number; width: number; moved: boolean; samples: { x: number; t: number }[] } | null>(null);
  const reported = useRef(initial);
  // 1 left to right, -1 right to left: the cover turns the other way, so the spread shifts the other way.
  const dir = useRef(1);
  const report = useRef(onOpenChange);
  useEffect(() => {
    report.current = onOpenChange;
  });

  const paint = useCallback(
    (raw: number) => {
      const p = clamp01(raw);
      const lift = Math.sin(Math.PI * p);
      if (shift.current) shift.current.style.transform = `translateX(${(p * 50 * dir.current).toFixed(3)}%)`;
      if (leaf.current) leaf.current.style.transform = `rotateY(${(-180 * p).toFixed(3)}deg)`;
      // Out of focus only once the cover has risen a good way: sharp near either end, softest standing up.
      const t = clamp01((lift - BLUR_FROM) / (1 - BLUR_FROM));
      const blur = reduced ? 0 : t * t * (3 - 2 * t);
      if (frontBlur.current) frontBlur.current.style.opacity = blur.toFixed(3);
      if (backBlur.current) backBlur.current.style.opacity = blur.toFixed(3);
      if (frontShade.current) frontShade.current.style.opacity = (0.32 * lift).toFixed(3);
      if (backShade.current) backShade.current.style.opacity = (0.55 * (1 - p)).toFixed(3);
      if (pageShade.current) pageShade.current.style.opacity = (0.6 * Math.pow(1 - p, 1.4)).toFixed(3);
      progress.set(p);
      const r = p <= 0.0005 ? 0 : p >= 0.9995 ? 1 : null;
      setRest((prev) => (prev === r ? prev : r));
    },
    [progress, reduced],
  );

  const getSpring = () => {
    spring.current ??= createSpring(initial, {
      config: FOLD_SPRING,
      onUpdate: paint,
      onRest: (v) => {
        paint(v);
        const o = v >= 0.5 ? 1 : 0;
        if (o !== reported.current) {
          reported.current = o;
          report.current?.(o === 1);
        }
      },
    });
    return spring.current;
  };

  const settle = (target: 0 | 1, velocity?: number) => getSpring().set(target, velocity === undefined ? undefined : { velocity });
  const setNow = (p: number) => {
    const s = getSpring();
    s.jump(p);
  };

  useEffect(() => () => spring.current?.stop(), []);

  useLayoutEffect(() => {
    if (!root.current || getComputedStyle(root.current).direction !== "rtl") return;
    dir.current = -1;
    paint(progress.get());
  }, [paint, progress]);

  // A controlled `open` that changes from outside turns the cover.
  useEffect(() => {
    if (open === undefined) return;
    const target = open ? 1 : 0;
    reported.current = target;
    if (Math.abs(progress.get() - target) > 0.0005 && getSpring().target !== target) settle(target as 0 | 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Focus inside a face that folds away (a touch drag or a controlled change does not move focus) would be lost; it
  // moves to the slider, or to the root when there are no controls.
  useLayoutEffect(() => {
    const el = root.current;
    const active = document.activeElement as HTMLElement | null;
    if (!el || !active || !el.contains(active)) return;
    if (active.closest("[inert]")) (el.querySelector<HTMLElement>('[role="slider"]') ?? el).focus({ preventScroll: true });
  }, [rest]);

  const toggle = () => settle(progress.get() >= 0.5 ? 0 : 1);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || drag.current) return;
    // Links and buttons inside the open card keep their own clicks.
    if ((e.target as HTMLElement).closest("a,button,input,select,textarea,label,[role=button]")) return;
    getSpring().stop();
    drag.current = { id: e.pointerId, x: e.clientX, p: progress.get(), width: e.currentTarget.offsetWidth, moved: false, samples: [{ x: progress.get(), t: e.timeStamp }] };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    // A mouse that moves with no button held is hover, not a drag (it was let go outside the window).
    if (e.pointerType === "mouse" && (e.buttons & 1) === 0) return end(e, true);
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < SLOP) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const p = clamp01(d.p - (rtl * dx) / (d.width * DRAG_TRAVEL));
    d.samples.push({ x: p, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    setNow(p);
  };
  const end = (e: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const p = progress.get();
    if (!d.moved) {
      if (!cancelled) toggle();
      return;
    }
    // Progress per ms from the last moments of the drag, projected a little ahead to pick the side.
    const v = releaseVelocity(d.samples, e.timeStamp);
    const target = p + v * 150 > 0.5 ? 1 : 0;
    settle(target, v * 1000);
  };

  const pageW = pageWidth ?? "min(15rem, calc((100cqw - 1rem) / 2))";
  // The fold edge stays almost square, the free edges take the card's radius; the back face is mirrored by its turn,
  // so its own start edge ends up on the outside of the spread.
  const faceBase = "absolute inset-0 overflow-hidden bg-card text-card-foreground";
  const outerEnd = "rounded-e-(--su-fold-r) rounded-s-[3px]";
  const outerStart = "rounded-s-(--su-fold-r) rounded-e-[3px]";
  const closed = rest === 0;
  const opened = rest === 1;

  return (
    <div ref={root} tabIndex={controls ? undefined : -1} className={cn("flex w-full flex-col items-center gap-5 outline-none @container/fold", className)} style={style}>
      <div
        role="group"
        aria-label={label}
        className="relative my-3 touch-pan-y select-none [--su-fold-r:0.875rem]"
        style={{ width: pageW, height: `calc(${pageW} * 1.4)`, perspective: `calc(${pageW} * ${PERSPECTIVE})` } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        // Only our own capture counts: a touch's implicit capture on the face under the finger is released (and its
        // lostpointercapture bubbles up here) the moment the card takes the capture.
        onLostPointerCapture={(e) => e.target === e.currentTarget && end(e, true)}
      >
        <div ref={shift} className="absolute inset-0 transform-3d" style={{ transform: `translateX(${initial * 50}%)` }}>
          {/* The right page, under the cover. */}
          <div className={cn(faceBase, outerEnd, "shadow-sm ring-1 ring-foreground/10")} inert={!opened}>
            {insideRight}
            <div ref={pageShade} aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: initial ? 0 : 0.6 }} />
          </div>
          {/* The cover leaf: the cover on its front, the left page on its back. */}
          <div ref={leaf} className="absolute inset-0 origin-left transform-3d rtl:origin-right" style={{ transform: `rotateY(${-180 * initial}deg)` }}>
            <div className={cn(faceBase, outerEnd, "shadow-md ring-1 ring-foreground/10 backface-hidden")}>
              <div inert={!closed} className="absolute inset-0">
                {cover}
              </div>
              <div ref={frontBlur} aria-hidden inert className="pointer-events-none absolute inset-0 bg-card blur-[6px]" style={{ opacity: 0 }}>
                {cover}
              </div>
              <div ref={frontShade} aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 0 }} />
            </div>
            <div className={cn(faceBase, outerStart, "ring-1 ring-foreground/10 backface-hidden")} style={{ transform: "rotateY(180deg)" }}>
              <div inert={!opened} className="absolute inset-0">
                {insideLeft}
              </div>
              <div ref={backBlur} aria-hidden inert className="pointer-events-none absolute inset-0 bg-card blur-[6px]" style={{ opacity: 0 }}>
                {insideLeft}
              </div>
              <div ref={backShade} aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: initial ? 0 : 0.55 }} />
            </div>
          </div>
        </div>
      </div>
      {controls && <FoldControls progress={progress} sliderId={sliderId} label={label} openLabel={openLabel} closeLabel={closeLabel} onSlide={(p) => { getSpring().stop(); setNow(p); }} onCommit={() => settleOnEdge()} onToggle={toggle} />}
    </div>
  );

  // After a slider gesture the cover stays where it was put, unless it sits within a hair of an end.
  function settleOnEdge() {
    const p = progress.get();
    if (p > 0 && p < 0.02) settle(0);
    else if (p < 1 && p > 0.98) settle(1);
    else if (p === 0 || p === 1) {
      const o = p as 0 | 1;
      if (o !== reported.current) {
        reported.current = o;
        report.current?.(o === 1);
      }
    }
  }
}

function FoldControls({
  progress,
  sliderId,
  label,
  openLabel,
  closeLabel,
  onSlide,
  onCommit,
  onToggle,
}: {
  progress: ProgressStore;
  sliderId: string;
  label: string;
  openLabel: string;
  closeLabel: string;
  onSlide: (p: number) => void;
  onCommit: () => void;
  onToggle: () => void;
}) {
  const p = useSyncExternalStore(progress.subscribe, progress.get, progress.get);
  const pct = Math.round(p * 100);
  const isOpen = p >= 0.5;
  return (
    <div className="flex w-full max-w-[18rem] items-center gap-3">
      <div className="min-w-0 flex-1">
        <Slider
          id={sliderId}
          aria-label={`How far ${label} is open`}
          min={0}
          max={100}
          step={1}
          largeStep={25}
          size="sm"
          value={pct}
          onValueChange={(v) => onSlide(v / 100)}
          onValueCommit={onCommit}
          formatValue={(v) => (v <= 0 ? "Closed" : v >= 100 ? "Open" : `${v}% open`)}
        />
      </div>
      <Button variant="secondary" size="sm" className="w-[4.75rem] shrink-0" onClick={onToggle}>
        {isOpen ? closeLabel : openLabel}
      </Button>
    </div>
  );
}

"use client";
/** @registry name="ticket-tear" type="ui" title="Ticket Tear" description="A portrait ticket with a perforated stub along its foot. Drag the stub sideways along the dotted line and it rips hole by hole while the loose end sags; finish the tear or throw it and the stub drops away. Enter or Space tears it for you, Arrow Right tears one hole, and Put it back restores a fresh stub." */

/*
 * Ticket Tear. The ticket is two masked pieces: the body, whose foot carries half holes, and the stub, whose head
 * carries the other halves, so the seam reads as one perforated line. The stub is drawn twice: the attached copy is
 * clipped to the right of the tear front and is the control, the flap copy (aria-hidden, inert) is clipped to the left
 * of it and hangs from the front, so the torn end sags while the rest stays put. The front only moves forward and only
 * in whole holes. Freed, the flap pops up a hair and falls away on one WAAPI animation.
 */

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion, releaseVelocity } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";

export interface TicketTearProps {
  /** The ticket body above the perforation. */
  children: ReactNode;
  /** The stub below the perforation. */
  stub: ReactNode;
  /** Controlled state. true rips the rest of the stub off; false puts a fresh stub on. */
  torn?: boolean;
  /** Initial state when uncontrolled. */
  defaultTorn?: boolean;
  /** Called with true once the stub has dropped away, and with false when Put it back restores it. */
  onTornChange?: (torn: boolean) => void;
  /** Stub height in px. Default 88. */
  stubHeight?: number;
  /** Accessible name of the stub. Default "Tear off the stub". */
  label?: string;
  /** Text where the stub was. Default "Stub torn off". */
  tornLabel?: string;
  /** The restore button. Default "Put it back"; null hides it. */
  undoLabel?: string | null;
  /** Announced when a fresh stub goes on. Default "Fresh stub on". */
  restoredLabel?: string;
  /** Screen-reader description of the stub: how to tear it without a pointer. */
  instructions?: string;
  /** Classes for the stub paper (colour, padding). Default primary paper. */
  stubClassName?: string;
  className?: string;
  style?: CSSProperties;
}

type Phase = "intact" | "dropping" | "torn";

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeReduced(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const HOLE_PITCH = 16;
const HOLE_R = 3;

/** Half holes on one edge, every 1/n of the width, plus round notches at both ends of the seam. */
function seamMask(edge: "top" | "bottom", n: number): CSSProperties {
  const y = edge === "top" ? "0" : "100%";
  const holes = `radial-gradient(circle at 50% ${y}, transparent ${HOLE_R}px, black ${HOLE_R + 0.5}px)`;
  const left = `radial-gradient(circle at 0 ${y}, transparent 7px, black 7.5px)`;
  const right = `radial-gradient(circle at 100% ${y}, transparent 7px, black 7.5px)`;
  const image = `${holes}, ${left}, ${right}`;
  const size = `${100 / n}% 100%, 100% 100%, 100% 100%`;
  return { maskImage: image, WebkitMaskImage: image, maskSize: size, WebkitMaskSize: size, maskRepeat: "repeat-x, no-repeat, no-repeat", WebkitMaskRepeat: "repeat-x, no-repeat, no-repeat", maskComposite: "intersect", WebkitMaskComposite: "source-in" };
}

export function TicketTear({ children, stub, torn: tornProp, defaultTorn = false, onTornChange, stubHeight = 88, label = "Tear off the stub", tornLabel = "Stub torn off", undoLabel = "Put it back", restoredLabel = "Fresh stub on", instructions = "Drag along the perforation, press Enter to tear it all, or Arrow Right to tear one hole.", stubClassName, className, style }: TicketTearProps) {
  const controlled = tornProp !== undefined;
  const [phase, setPhase] = useState<Phase>(() => ((controlled ? tornProp : defaultTorn) ? "torn" : "intact"));
  const [holes, setHoles] = useState(16);
  // Holes torn so far; holes + 1 means the last strip past the final hole went too.
  const [front, setFront] = useState(0);
  const [pull, setPull] = useState(0); // px pulled down while dragging
  const [dragging, setDragging] = useState(false);
  const [announce, setAnnounce] = useState("");
  const hintId = useId();

  const rootRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const stubRef = useRef<HTMLDivElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x0: number; y0: number; f0: number; touch: boolean; samples: { x: number; t: number }[] } | null>(null);
  const ripTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dropAnim = useRef<Animation>(null);
  const refocus = useRef(false);
  const frontRef = useRef(0);
  const cb = useRef(onTornChange);
  useEffect(() => {
    cb.current = onTornChange;
  });

  const steps = holes + 1;
  const reduced = useSyncExternalStore(subscribeReduced, prefersReducedMotion, () => false);
  useLayoutEffect(() => {
    frontRef.current = front;
  }, [front]);

  // Hole count follows the width (one every ~16px). Measured before paint so the seam is right on the first frame.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setHoles(Math.max(8, Math.min(40, Math.round(el.offsetWidth / HOLE_PITCH))));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(
    () => () => {
      clearTimeout(ripTimer.current);
      dropAnim.current?.cancel();
    },
    [],
  );

  const setFrontTo = (next: number, touch = false) => {
    const f = Math.max(frontRef.current, Math.min(steps, next));
    if (f === frontRef.current) return f;
    if (touch && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(4);
    frontRef.current = f;
    setFront(f);
    return f;
  };

  const drop = () => {
    clearTimeout(ripTimer.current);
    frontRef.current = steps;
    setFront(steps);
    setPhase("dropping");
    refocus.current = typeof document !== "undefined" && document.activeElement === stubRef.current;
    const done = () => {
      // The finished animation is cancelled in the layout effect below, once the torn row has replaced the flap.
      setPhase("torn");
      setAnnounce(tornLabel);
      cb.current?.(true);
    };
    const el = flapRef.current;
    if (!el || typeof el.animate !== "function") return done();
    const from = getComputedStyle(el).transform;
    const base = from && from !== "none" ? from : "";
    const frames: Keyframe[] = prefersReducedMotion()
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { transform: `${base} translateY(0) rotate(0deg)`, opacity: 1 },
          { transform: `${base} translateY(-5px) rotate(-2deg)`, opacity: 1, offset: 0.14, easing: "cubic-bezier(.4,0,1,1)" },
          { transform: `${base} translateY(150px) rotate(-26deg)`, opacity: 0 },
        ];
    const anim = el.animate(frames, { duration: prefersReducedMotion() ? 160 : 600, easing: "cubic-bezier(.45,0,.9,.55)", fill: "forwards" });
    dropAnim.current = anim;
    anim.onfinish = done;
  };

  /** Rips the remaining holes on its own, faster with every hole, then drops the stub. */
  const rip = (start: number) => {
    clearTimeout(ripTimer.current);
    if (prefersReducedMotion()) return drop();
    let f = start;
    let wait = 70;
    const next = () => {
      f += 1;
      if (f >= steps) return drop();
      setFrontTo(f);
      wait = Math.max(14, wait * 0.78);
      ripTimer.current = setTimeout(next, wait);
    };
    next();
  };

  const reset = () => {
    clearTimeout(ripTimer.current);
    dropAnim.current?.cancel();
    dropAnim.current = null;
    frontRef.current = 0;
    setFront(0);
    setPull(0);
    setPhase("intact");
    setAnnounce(restoredLabel);
  };

  // Controlled changes from the host: true rips what is left, false puts a fresh stub on.
  const [seenProp, setSeenProp] = useState(tornProp);
  if (controlled && tornProp !== seenProp) {
    setSeenProp(tornProp);
    if (!tornProp && phase !== "intact") {
      setFront(0);
      setPull(0);
      setPhase("intact");
      setAnnounce(restoredLabel);
    }
  }
  useEffect(() => {
    if (controlled && tornProp && phase === "intact") rip(frontRef.current);
    // rip is recreated every render; this reacts to the prop and phase only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlled, tornProp, phase]);
  useEffect(() => {
    if (controlled && !tornProp) {
      clearTimeout(ripTimer.current);
      dropAnim.current?.cancel();
    }
  }, [controlled, tornProp]);

  useLayoutEffect(() => {
    if (phase !== "torn") return;
    dropAnim.current?.cancel();
    dropAnim.current = null;
  }, [phase]);

  useEffect(() => {
    if (phase === "torn" && refocus.current) {
      refocus.current = false;
      (undoRef.current ?? rootRef.current)?.focus();
    }
  }, [phase]);

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== "intact" || (e.pointerType === "mouse" && e.button !== 0)) return;
    clearTimeout(ripTimer.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, f0: frontRef.current, touch: e.pointerType === "touch", samples: [{ x: e.clientX, t: e.timeStamp }] };
    setDragging(true);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const w = rootRef.current?.offsetWidth || 1;
    const dx = e.clientX - d.x0;
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 20) d.samples.shift();
    // Sliding the full width tears every hole; the front never goes back.
    const f = setFrontTo(d.f0 + Math.floor((Math.max(0, dx) / (w * 0.9)) * steps), d.touch);
    setPull(Math.max(0, Math.min(90, e.clientY - d.y0)));
    if (f >= steps) {
      drag.current = null;
      setDragging(false);
      drop();
    }
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    setPull(0);
    const v = releaseVelocity(d.samples, e.timeStamp);
    const f = frontRef.current;
    // Most of the way, or thrown along the seam: the perforation gives and the rest rips on its own.
    if (e.type === "pointerup" && f > 0 && (f >= steps * 0.6 || v > 0.6)) rip(f);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (phase !== "intact") return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) rip(frontRef.current);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const f = setFrontTo(frontRef.current + 1);
      if (f >= steps) drop();
    }
  };

  const undo = () => {
    if (controlled) cb.current?.(false);
    else {
      reset();
      cb.current?.(false);
    }
    // The stub is the next focus target once it is back.
    requestAnimationFrame(() => stubRef.current?.focus());
  };

  const pct = front === 0 ? 0 : front >= steps ? 100 : ((front - 0.5) / holes) * 100;
  // The loose end sags from the front: more with every hole and with a downward pull, springs most of the way back.
  const sag = front === 0 ? 0 : Math.min(32, (dragging ? 5 : 2) + (front / steps) * (dragging ? 12 : 5) + pull * 0.18);
  const flapStyle: CSSProperties = {
    clipPath: `inset(0 ${100 - pct}% 0 0)`,
    transformOrigin: `${pct}% 0`,
    transform: reduced ? (front ? "translateY(4px)" : undefined) : `rotate(${-sag}deg)`,
    transition: reduced || phase !== "intact" ? undefined : dragging ? "transform 80ms linear" : "transform 420ms cubic-bezier(.34,1.56,.64,1)",
  };
  const stubMask = seamMask("top", holes);
  const paper = cn("absolute inset-0 overflow-hidden rounded-b-xl bg-primary text-primary-foreground", stubClassName);

  return (
    <div
      ref={rootRef}
      data-slot="ticket-tear"
      data-su-ticket-state={phase}
      tabIndex={-1}
      className={cn(
        // The outline and the shadow are drop-shadows, so they follow the holes and notches. Dark mode keeps only the edge.
        "relative w-full min-w-0 outline-none [--su-ticket-shadow:color-mix(in_oklab,var(--color-foreground)_9%,transparent)] dark:[--su-ticket-shadow:transparent]",
        "[filter:drop-shadow(0_0_0.75px_var(--color-border))_drop-shadow(0_6px_12px_var(--su-ticket-shadow))]",
        className,
      )}
      style={style}
    >
      <div className="relative rounded-t-xl bg-card text-card-foreground" style={seamMask("bottom", holes)}>
        {children}
      </div>
      <div className="relative" style={{ height: stubHeight }}>
        {/* Keyed branches: without them React would reuse the fallen flap's div (and its finished animation) for the torn row. */}
        {phase !== "torn" ? (
          <Fragment key="stub">
            <div ref={flapRef} aria-hidden inert className={paper} style={{ ...stubMask, ...flapStyle }}>
              {stub}
            </div>
            <div
              ref={stubRef}
              role="button"
              tabIndex={phase === "intact" ? 0 : -1}
              aria-label={label}
              aria-describedby={hintId}
              aria-disabled={phase !== "intact" || undefined}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onKeyDown={onKeyDown}
              className={cn(paper, "cursor-grab touch-none select-none active:cursor-grabbing", focusRing, "focus-visible:outline-offset-0")}
              style={{ ...stubMask, clipPath: `inset(0 0 0 ${pct}%)` }}
            >
              {stub}
            </div>
            <span id={hintId} className="sr-only">
              {instructions}
            </span>
          </Fragment>
        ) : (
          <div key="torn" className="flex h-full items-center justify-center gap-3 px-3 [animation:su-ticket-tear-rest_240ms_ease-out_both] motion-reduce:animate-none">
            <span className="text-sm text-muted-foreground">{tornLabel}</span>
            {undoLabel !== null ? (
              <Button ref={undoRef} variant="secondary" size="sm" onClick={undo}>
                {undoLabel}
              </Button>
            ) : null}
          </div>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}

export default TicketTear;

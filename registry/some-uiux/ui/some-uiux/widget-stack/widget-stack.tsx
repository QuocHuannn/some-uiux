"use client";
/* Adapted from kyh/uicapsule (MIT, © 2023 Kaiyu Hsu) content/widget-stack/widget-stack.tsx @bbef4bc. */

/**
 * WidgetStack: several small cards in the space of one. They roll through a vertical page flip: the leaving card tips
 * back and rises away while the next one swings up from below on a light spring. Swipe up or down (the card follows the
 * finger and tilts), use the dots beside it, the arrow keys on the focused stack, or let it advance on its own until
 * you touch it.
 *
 * Changes from the source: any cards (not four fixed demos), controlled or not, keyboard paging, carousel semantics
 * (slide names, a live region that is quiet while rotating, a pause button), auto-advance that pauses on hover, off
 * screen and in a hidden tab and stops for good on any interaction, dots with 24px targets, focus kept when a card
 * leaves, and reduced motion (a short fade, rotation off until Play is pressed).
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, decideRelease, prefersReducedMotion, releaseVelocity, rubberBand, springEasing } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface WidgetStackItem {
  id: string;
  /** Short name: the dot's label ("Show Tide") and the slide's name ("2 of 4, Tide"). */
  label: string;
  content: ReactNode;
}

export interface WidgetStackProps {
  items: WidgetStackItem[];
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Roll to the next card on a timer. Stops for good once someone swipes, presses a key or moves focus in. */
  autoAdvance?: boolean;
  /** Milliseconds each card stays while advancing. */
  interval?: number;
  /** Degrees a card tips as it rolls in or out. */
  angle?: number;
  /** Show the column of dots (and the pause button) beside the stack. */
  dots?: boolean;
  /** Accessible name of the stack. */
  label?: string;
  /** On the outer element. */
  className?: string;
  /** On the card frame: size and corner radius live here (default 300 × 168, 24px corners). */
  frameClassName?: string;
  style?: CSSProperties;
}

const ROLL = springEasing({ stiffness: 300, damping: 24 });
const TRAVEL = 0.38;

const wrap = (i: number, n: number) => ((i % n) + n) % n;

export function WidgetStack({ items, index, defaultIndex = 0, onIndexChange, autoAdvance = true, interval = 5000, angle = 70, dots = true, label = "Widgets", className, frameClassName, style }: WidgetStackProps) {
  const n = items.length;
  const [own, setOwn] = useState(defaultIndex);
  const current = n ? wrap(index ?? own, n) : 0;
  const [leaving, setLeaving] = useState<{ index: number; dir: 1 | -1; key: number } | null>(null);
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState<boolean | null>(null);
  const rotating = (playing ?? (autoAdvance && !reduced)) && n > 1;
  const [hover, setHover] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const currentRef = useRef<HTMLDivElement>(null);
  const leavingRef = useRef<HTMLDivElement>(null);
  const inView = useInView(frameRef);
  const visible = usePageVisible();
  const turn = useRef(0);
  const pendingRef = useRef<{ dir: 1 | -1; from: string | null } | null>(null);
  const drag = useRef<{ id: number; y0: number; dy: number; samples: { x: number; t: number }[]; live: boolean } | null>(null);
  const ids = useId();

  const go = useCallback(
    (next: number, dir: 1 | -1, from: string | null = null) => {
      if (n < 2) return;
      const target = wrap(next, n);
      if (target === current) return;
      // A card leaving with focus inside hands it to the stack itself.
      const frame = frameRef.current;
      if (frame && frame.contains(document.activeElement) && document.activeElement !== frame) frame.focus();
      pendingRef.current = { dir, from };
      setLeaving({ index: current, dir, key: ++turn.current });
      if (index === undefined) setOwn(target);
      onIndexChange?.(target);
    },
    [n, current, index, onIndexChange],
  );

  // Plays the roll once both cards are in the DOM.
  useLayoutEffect(() => {
    const pending = pendingRef.current;
    if (!pending || !leaving) return;
    pendingRef.current = null;
    const inEl = currentRef.current;
    const outEl = leavingRef.current;
    const d = pending.dir;
    const anims: Animation[] = [];
    const done = () => setLeaving((l) => (l && l.key === leaving.key ? null : l));
    if (prefersReducedMotion() || !inEl || typeof inEl.animate !== "function") {
      if (inEl && typeof inEl.animate === "function") anims.push(inEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.fast, easing: EASE.out }));
      done();
      return () => anims.forEach((a) => a.cancel());
    }
    const tip = (dir: number) => `translateY(${dir * TRAVEL * 100}%) rotateX(${-dir * angle}deg) scale(0.92)`;
    // Opacity reaches full in the first third while the transform rides the whole spring.
    anims.push(inEl.animate([{ transform: tip(d), opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "none", opacity: 1 }], { duration: ROLL.ms, easing: ROLL.css }));
    if (outEl) {
      const a = outEl.animate([{ transform: pending.from ?? "none", opacity: 1 }, { transform: tip(-d), opacity: 0 }], { duration: Math.round(ROLL.ms * 0.55), easing: EASE.out, fill: "forwards" });
      anims.push(a);
      a.onfinish = done;
    } else done();
    return () => anims.forEach((a) => a.cancel());
  }, [leaving, angle]);

  // Auto-advance: one timer per card, held while hovered, off screen or in a hidden tab.
  useEffect(() => {
    if (!rotating || hover || !inView || !visible) return;
    const t = setTimeout(() => go(current + 1, 1), interval);
    return () => clearTimeout(t);
  }, [rotating, hover, inView, visible, interval, current, go]);

  const stop = () => {
    if (rotating) setPlaying(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const step = e.key === "ArrowDown" || e.key === "PageDown" ? 1 : e.key === "ArrowUp" || e.key === "PageUp" ? -1 : 0;
    if (step) {
      e.preventDefault();
      stop();
      go(current + step, step as 1 | -1);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      stop();
      const to = e.key === "Home" ? 0 : n - 1;
      go(to, to > current ? 1 : -1);
    }
  };

  const transformFor = (dy: number) => {
    const h = frameRef.current?.offsetHeight || 168;
    const y = rubberBand(dy, h * 0.45);
    return `translateY(${y}px) rotateX(${(-y / h) * angle * 0.5}deg)`;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (n < 2 || e.button > 0) return;
    stop();
    drag.current = { id: e.pointerId, y0: e.clientY, dy: 0, samples: [{ x: e.clientY, t: e.timeStamp }], live: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.dy = e.clientY - d.y0;
    d.samples.push({ x: e.clientY, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    if (!d.live && Math.abs(d.dy) > 6) {
      d.live = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      // A card still rolling in jumps to rest so the hand picks it up where it is.
      currentRef.current?.getAnimations().forEach((a) => a.finish());
    }
    if (d.live && currentRef.current) currentRef.current.style.transform = transformFor(reduced ? 0 : d.dy);
  };
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const el = currentRef.current;
    if (!d.live || !el) return;
    const h = frameRef.current?.offsetHeight || 168;
    const v = releaseVelocity(d.samples, e.timeStamp);
    const decision = cancelled ? 0 : decideRelease({ offset: -d.dy, velocity: -v, size: h, threshold: 0.22 });
    const from = el.style.transform || "none";
    el.style.transform = "";
    if (decision !== 0) {
      go(current + decision, decision, from);
      return;
    }
    if (!reduced && typeof el.animate === "function") el.animate([{ transform: from }, { transform: "none" }], { duration: ROLL.ms, easing: ROLL.css });
  };

  if (n === 0) return null;
  const item = items[current]!;
  const gone = leaving && leaving.index < n ? items[leaving.index] : undefined;
  const showDots = dots && n > 1;

  return (
    <section
      data-slot="widget-stack"
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("flex items-center gap-2", className)}
      style={style}
      // Focus on the pause button is not a takeover: it is how rotation is started again.
      onFocusCapture={(e) => e.target !== playRef.current && stop()}
    >
      <div
        ref={frameRef}
        id={`${ids}-frame`}
        tabIndex={0}
        aria-live={rotating ? "off" : "polite"}
        onKeyDown={onKeyDown}
        // Only a pointer resting on the cards holds the timer, so Play works with the pointer still on its button.
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={() => setHover(false)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endDrag(e)}
        onPointerCancel={(e) => endDrag(e, true)}
        className={cn("relative h-[168px] w-[300px] max-w-full shrink touch-pan-x rounded-[24px] select-none [perspective:900px]", n > 1 && "cursor-grab active:cursor-grabbing", focusRing, frameClassName)}
      >
        {gone ? (
          <div ref={leavingRef} key={`out-${leaving!.key}`} aria-hidden="true" inert className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] shadow-lg ring-1 ring-foreground/10 [backface-visibility:hidden]">
            {gone.content}
          </div>
        ) : null}
        <div ref={currentRef} key={item.id} role="group" aria-roledescription="slide" aria-label={`${current + 1} of ${n}, ${item.label}`} className="absolute inset-0 overflow-hidden rounded-[inherit] shadow-lg ring-1 ring-foreground/10 [backface-visibility:hidden]">
          {item.content}
        </div>
      </div>
      {showDots ? (
        <div className="flex shrink-0 flex-col items-center">
          <div role="group" aria-label="Choose a widget" className="flex flex-col">
            {items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                aria-label={`Show ${it.label}`}
                aria-current={i === current ? "true" : undefined}
                onClick={() => {
                  stop();
                  go(i, i > current ? 1 : -1);
                }}
                className={cn("grid size-6 place-items-center rounded-full", focusRing)}
              >
                <span className={cn("size-1.5 rounded-full transition-colors duration-200", i === current ? "bg-foreground" : "bg-foreground/25")} />
              </button>
            ))}
          </div>
          {autoAdvance ? (
            <button
              ref={playRef}
              type="button"
              aria-label={rotating ? "Pause rotation" : "Start rotation"}
              aria-controls={`${ids}-frame`}
              onClick={() => setPlaying(!rotating)}
              className={cn("mt-1 grid size-6 place-items-center rounded-full text-muted-foreground hover:text-foreground", focusRing)}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3" fill="currentColor">
                {rotating ? (
                  <>
                    <rect x="2.5" y="2" width="2.4" height="8" rx="0.8" />
                    <rect x="7.1" y="2" width="2.4" height="8" rx="0.8" />
                  </>
                ) : (
                  <path d="M3.5 2.2v7.6a.6.6 0 0 0 .9.5l6-3.8a.6.6 0 0 0 0-1L4.4 1.7a.6.6 0 0 0-.9.5Z" />
                )}
              </svg>
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

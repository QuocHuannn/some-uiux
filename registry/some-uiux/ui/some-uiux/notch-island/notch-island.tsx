"use client";
/** @registry name="notch-island" type="ui" title="Notch island" description="A black shape glued to the top of a screen, as a notch with curved shoulders or a floating island pill, that morphs between compact ears, a peek for an event and an expanded panel. Width moves first, then height, as one continuous change." */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { formatClock, spokenClock, useElapsed } from "@/components/ui/some-uiux/live-activity/live-activity";

export type NotchShape = "notch" | "island";
export type NotchState = "compact" | "peek" | "expanded";

export interface NotchIslandProps {
  /** A notch is glued to the top edge with concave shoulders. An island floats 8px below it as a pill. */
  shape?: NotchShape;
  /** Controlled state. */
  state?: NotchState;
  defaultState?: NotchState;
  /** Called when the ears are pressed (open or close) and on Escape (compact). */
  onStateChange?: (state: NotchState) => void;
  /** The left ear: an icon first, then a short title. A compact island keeps only the icon. Pass a fragment. */
  left?: ReactNode;
  /** The right ear: one value, such as the elapsed time. */
  right?: ReactNode;
  /** The line under the ears in the peek state. */
  peek?: ReactNode;
  /** The panel in the expanded state. */
  children?: ReactNode;
  /** Names the region and the ears button. */
  label: string;
  /** Announced politely when it changes. */
  message?: string;
  /** The camera's width between the ears. Default 120 (notch) or 40 (island). */
  cutout?: number;
  /** The panel's width, clamped to the screen less 24px. Default 380. */
  expandedWidth?: number;
  /** Placement. Default: across the top of the nearest positioned parent. */
  className?: string;
}

const EAR = { notch: 32, island: 36 } as const;
const SHOULDER = 8;
const ISLAND_COMPACT = 124;
const ISLAND_TOP = 8;
const MS = MOTION.slow;
const EASE = "cubic-bezier(.65,0,.35,1)";

/** The time since `startedAt`, for the right ear. */
export function NotchElapsed({ startedAt, running = true, endedAt, now }: { startedAt: Date; running?: boolean; endedAt?: Date; now?: Date }) {
  const ms = useElapsed(startedAt, running, endedAt, now);
  return <time aria-label={spokenClock(ms)}>{formatClock(ms)}</time>;
}

/** A check that draws once when `done` turns true. */
export function NotchCheck({ done, className }: { done: boolean; className?: string }) {
  const [was, setWas] = useState(done);
  const [play, setPlay] = useState(false);
  if (done !== was) {
    setWas(done);
    setPlay(done);
  }
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4", className)}>
      <path d="m3.5 8.5 3 3 6-7" pathLength={1} strokeDasharray="1" strokeDashoffset={done ? 0 : 1} style={{ transition: play || !done ? `stroke-dashoffset ${MOTION.base}ms cubic-bezier(.22,1,.36,1)` : undefined }} />
    </svg>
  );
}

interface Box {
  w: number;
  h: number;
}

const sameBox = (a: Box, b: Box) => Object.is(a.w, b.w) && Object.is(a.h, b.h);

/** The first of the two moves to `to`: growing takes the width first, closing the height. One move when only one side changes. */
function firstMove(from: Box, to: Box, reduced: boolean): Box {
  if (reduced || (from.w === 0 && from.h === 0) || from.w === to.w || from.h === to.h) return to;
  return to.h > from.h ? { w: to.w, h: from.h } : { w: from.w, h: to.h };
}

/** Natural size of a node, kept current. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((s) => (s.w === el.offsetWidth && s.h === el.offsetHeight ? s : { w: el.offsetWidth, h: el.offsetHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function NotchIsland({ shape = "notch", state: stateProp, defaultState = "compact", onStateChange, left, right, peek, children, label, message, cutout, expandedWidth = 380, className }: NotchIslandProps) {
  const [kept, setKept] = useState<NotchState>(defaultState);
  const state = stateProp ?? kept;
  const change = (s: NotchState) => {
    if (stateProp === undefined) setKept(s);
    onStateChange?.(s);
  };
  const island = shape === "island";
  const ear = EAR[shape];
  const gap = cutout ?? (island ? 40 : 120);
  const inset = island ? 0 : SHOULDER;
  const top = island ? ISLAND_TOP : 0;

  const section = useRef<HTMLElement>(null);
  const [screen, setScreen] = useState(1024);
  useLayoutEffect(() => {
    const el = section.current;
    if (!el) return;
    const read = () => setScreen(el.clientWidth || 1024);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [leftRef, L] = useSize<HTMLSpanElement>();
  const [rightRef, R] = useSize<HTMLSpanElement>();
  const [peekRef, P] = useSize<HTMLDivElement>();
  const [panelRef, B] = useSize<HTMLDivElement>();

  const maxW = Math.max(120, screen - 24);
  const eff = Math.max(40, Math.min(gap, maxW - 2 * Math.max(L.w, R.w) - 2 * inset));
  const compactW = island ? ISLAND_COMPACT : Math.min(maxW, eff + 2 * Math.min(Math.max(L.w, R.w), 94));
  // An island that has room for its title widens past the 124px pill when it is open.
  const wide = Math.min(maxW, Math.max(compactW, island ? Math.max(L.w + R.w + eff + 40, 256) : 0));
  const expW = Math.min(maxW, expandedWidth + 2 * inset);
  // A notch peeks at the panel's width, so opening it from a peek only grows down: one surface, no sideways step.
  const peekW = Math.min(maxW, Math.max(island ? wide : Math.max(compactW, expW), P.w + 2 * inset));
  const target = state === "expanded" ? { w: expW, h: top + ear + B.h } : state === "peek" ? { w: peekW, h: top + ear + P.h } : { w: compactW, h: top + ear };

  // A hook, not a media query read during render: the server cannot know it, so the first render must match the server's.
  const reduced = useReducedMotion();
  // Width moves first, then height, as one change; closing plays it backwards.
  const [box, setBox] = useState<Box>(target);
  const [goal, setGoal] = useState<Box>(target);
  if (!sameBox(goal, target)) {
    setGoal(target);
    setBox(firstMove(box, target, reduced));
  }
  useEffect(() => {
    if (sameBox(box, goal)) return;
    const t = setTimeout(() => setBox(goal), MS);
    return () => clearTimeout(t);
  }, [box, goal]);

  const showPeek = state === "peek";
  const showPanel = state === "expanded";
  const ears = useRef<HTMLButtonElement>(null);
  const radius = state === "compact" ? (island ? ear / 2 : 12) : island ? 28 : 24;
  const toggle = () => change(state === "expanded" ? "compact" : "expanded");
  const onKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape" && state !== "compact") {
        e.stopPropagation();
        change("compact");
        ears.current?.focus();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state],
  );
  const earStyle: CSSProperties = { height: ear };
  const fade = (on: boolean): CSSProperties => ({ opacity: on ? 1 : 0, transition: `opacity ${on ? MOTION.base : MOTION.fast}ms cubic-bezier(.22,1,.36,1) ${on ? MOTION.fast : 0}ms`, visibility: on ? "visible" : "hidden" });
  const trans = reduced ? "none" : `width ${MS}ms ${EASE}, height ${MS}ms ${EASE}, border-radius ${MS}ms ${EASE}`;
  const compactIsland = island && state === "compact";

  return (
    <section ref={section} aria-label={label} data-state={state} data-shape={shape} className={cn("pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center", className)} onKeyDown={onKey}>
      <div className="dark pointer-events-auto relative text-white" style={{ width: box.w || compactW, height: box.h || top + ear, transition: trans }}>
        {/* the shape: a black body, with concave shoulders for a notch */}
        <div aria-hidden="true" className="absolute bottom-0 overflow-hidden bg-black" style={{ top, left: inset, right: inset, borderBottomLeftRadius: radius, borderBottomRightRadius: radius, borderTopLeftRadius: island ? radius : 0, borderTopRightRadius: island ? radius : 0, boxShadow: island ? "0 0 0 1px rgb(255 255 255 / .08), 0 8px 24px -8px rgb(0 0 0 / .5)" : undefined, transition: reduced ? "none" : `border-radius ${MS}ms ${EASE}` }} />
        {!island && (
          <>
            <span aria-hidden="true" className="absolute top-0 left-0" style={{ width: SHOULDER, height: SHOULDER, background: `radial-gradient(circle at 0 100%, transparent ${SHOULDER - 0.5}px, #000 ${SHOULDER}px)` }} />
            <span aria-hidden="true" className="absolute top-0 right-0" style={{ width: SHOULDER, height: SHOULDER, background: `radial-gradient(circle at 100% 100%, transparent ${SHOULDER - 0.5}px, #000 ${SHOULDER}px)` }} />
          </>
        )}
        <div className="absolute bottom-0 overflow-hidden" style={{ top, left: inset, right: inset, borderBottomLeftRadius: radius, borderBottomRightRadius: radius, borderTopLeftRadius: island ? radius : 0, borderTopRightRadius: island ? radius : 0 }}>
          <button ref={ears} type="button" aria-label={label} aria-expanded={showPanel} aria-controls={showPanel ? `${label}-panel`.replace(/\s+/g, "-") : undefined} onClick={toggle} className="absolute inset-x-0 top-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset" style={earStyle}>
            <span ref={leftRef} className={cn("absolute top-1/2 left-3 flex -translate-y-1/2 items-center gap-1.5 text-[13px] font-medium whitespace-nowrap [&_svg]:size-4", compactIsland && "[&>:not(:first-child)]:hidden")}>
              {left}
            </span>
            <span ref={rightRef} className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-1.5 text-[13px] font-medium whitespace-nowrap text-white/70 tabular-nums [&_svg]:size-4">
              {right}
            </span>
          </button>
          <div aria-hidden={!showPeek} inert={!showPeek} className="absolute inset-x-0" style={{ ...fade(showPeek), top: ear }}>
            <div ref={peekRef} className="w-max px-4 pb-3">
              {peek}
            </div>
          </div>
          <div id={`${label}-panel`.replace(/\s+/g, "-")} ref={panelRef} aria-hidden={!showPanel} inert={!showPanel} className="absolute left-0" style={{ ...fade(showPanel), top: ear, width: expW - 2 * inset }}>
            {children}
          </div>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {message}
      </span>
    </section>
  );
}

"use client";
/** @registry name="card-index" type="ui" title="Card Index" description="A box of cards standing behind each other, each with a tab cut in steps so every name shows. Pick a tab and the cards in between fall forward one after another; previous and next flip one, and on touch a sideways swipe does. Any content fits on a card: recipes, answers, notes, customers' words. Tabs pattern with arrow keys." */
/* Adapted from clankclankclankclank/react-juice (MIT, Copyright (c) 2026 React Juice) src/components/juice/card-wheel.tsx at 61a0bf1.
   Rewritten for some-uiux: any content, tabs cut in rows so a dozen names stay readable, and the ARIA tabs pattern. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, decideRelease, releaseVelocity, type SpringHandle } from "@/lib/some-uiux/motion";
import { nearest, placesFor, pose, wrap, type Pose } from "./card-index-utils";

export interface IndexCard {
  id: string;
  /** On the tab. One or two short words. */
  tab: string;
  content: ReactNode;
}

export interface CardIndexProps {
  /** Two to a dozen or so. */
  cards: readonly IndexCard[];
  /** Names the box for screen readers. */
  label: string;
  /** The card in front. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Tabs side by side in a wide box. A narrow one gets three at most. Default 4. */
  cuts?: number;
  /** Buttons under the box. Default true. */
  controls?: boolean;
  /** Classes for the paper of every card, e.g. its padding or a minimum height. `--su-ci-tint` on the root colours the paper. */
  cardClassName?: string;
  className?: string;
}

const TAB = 34;
const BUTTON = cn("grid size-9 cursor-pointer place-items-center rounded-full border bg-background transition-colors hover:bg-muted pointer-coarse:size-11", focusRing);
const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4" } as const;
/** Paper gets darker the further back it stands. */
const paper = (deep: number) => `color-mix(in oklab, color-mix(in oklab, var(--card), var(--su-ci-tint, var(--card)) 16%), var(--foreground) ${(1 + Math.min(7, deep) * 1.7).toFixed(1)}%)`;

const at = (p: Pose) => ({ transform: p.transform, opacity: p.opacity, zIndex: p.z, "--su-ci-paper": paper(p.deep), "--su-ci-ink": p.ink }) as CSSProperties;

export function CardIndex({ cards, label, value, defaultValue, onValueChange, cuts: cutsProp = 4, controls = true, cardClassName, className }: CardIndexProps) {
  const base = useId();
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLDivElement | null)[]>([]);
  const papers = useRef<(HTMLDivElement | null)[]>([]);
  const [own, setOwn] = useState(defaultValue);
  const [narrow, setNarrow] = useState(false);
  const n = cards.length;
  const front = Math.max(0, cards.findIndex((c) => c.id === (value ?? own)));

  const cuts = Math.max(1, Math.min(n, Math.round(cutsProp), narrow ? 3 : Infinity));
  const places = placesFor(n, cuts);
  // A tab shows in full once the next one with its cut stands a tab's height lower.
  const rise = n > cuts ? Math.ceil((TAB + 2) / cuts) : 8;

  const wheel = useRef<SpringHandle | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; from: number; on: boolean; samples: { x: number; t: number }[] } | null>(null);
  const shape = useRef({ places, rise });
  const draw = (turn: number) => {
    for (let i = 0; i < tabs.current.length; i++) {
      const { transform, opacity, z, deep, ink } = pose(wrap(i - turn, shape.current.places), shape.current.places, shape.current.rise);
      for (const el of [tabs.current[i], papers.current[i]]) {
        if (!el) continue;
        el.style.transform = transform;
        el.style.opacity = String(opacity);
        el.style.zIndex = String(z);
        el.style.setProperty("--su-ci-paper", paper(deep));
        el.style.setProperty("--su-ci-ink", String(ink));
      }
    }
  };
  useLayoutEffect(() => {
    const spring = createSpring(0, { config: { stiffness: 70, damping: 15, rest: 0.004 }, onUpdate: draw });
    wheel.current = spring;
    return () => {
      spring.stop();
      wheel.current = null;
    };
  }, []);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const w = wheel.current;
    if (!w) return;
    const recut = shape.current.places !== places || shape.current.rise !== rise;
    shape.current = { places, rise };
    tabs.current.length = papers.current.length = n;
    if (!placed.current || recut) w.jump(front);
    else if (!drag.current?.on) {
      // The render has just written the resting places: put every card back where it is drawn before it moves.
      draw(w.value);
      w.set(nearest(w.target, front, places));
    }
    placed.current = true;
  }, [front, places, rise, n]);
  // The drawer is only there with cards in it, which can come after mount.
  const drawn = n > 0;
  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setNarrow(el.clientWidth < 520));
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawn]);

  const go = (to: number, focus = false) => {
    const i = wrap(to, n);
    const card = cards[i];
    if (!card) return;
    if (focus) tabs.current[i]?.querySelector("button")?.focus();
    if (i === front) return;
    if (value === undefined) setOwn(card.id);
    onValueChange?.(card.id);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const side = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const to = e.key === "ArrowRight" ? front + side : e.key === "ArrowLeft" ? front - side : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    go(to, true);
  };

  // Touch and pen only: with a mouse, a press on the paper selects its text.
  const down = (e: PointerEvent) => {
    if (n < 2 || e.pointerType === "mouse" || drag.current || (e.target as Element).closest("button, a, input, textarea, select, [role=slider]")) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: wheel.current?.value ?? front, on: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const far = e.clientX - d.x;
    if (!d.on) {
      if (Math.abs(far) < 8 || Math.abs(far) < Math.abs(e.clientY - d.y)) return;
      d.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    const size = Math.min(260, e.currentTarget.clientWidth * 0.7);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    wheel.current?.jump(d.from - rtl * Math.max(-0.95, Math.min(0.95, far / size)));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const dir = e.type === "pointercancel" ? 0 : decideRelease({ offset: e.clientX - d.x, velocity: releaseVelocity(d.samples, e.timeStamp), size: 260, threshold: 0.25 });
    // Back to the front card first: a page that holds on to its card keeps it.
    const w = wheel.current;
    w?.set(nearest(w.value, front, places));
    if (dir) go(front - dir * rtl);
  };

  if (!n) return null;
  const top = (places - 1) * rise + TAB + 4;
  return (
    <div ref={root} data-slot="card-index" className={cn("w-full px-1.5", className)}>
      <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="relative isolate -mx-1.5 grid touch-pan-y overflow-x-clip px-1.5 [perspective-origin:50%_30%] [perspective:2400px]" style={{ paddingTop: top }}>
        {/* The tabs are a layer of their own over the papers: a list of tabs may hold nothing else. Both move as one. */}
        <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="pointer-events-none z-10 col-start-1 row-start-1 grid [perspective:inherit] [perspective-origin:inherit]">
          {cards.map((c, i) => {
            const rest = pose(wrap(i - front, places), places, rise);
            const here = i === front;
            return (
              <div key={c.id} ref={(el) => void (tabs.current[i] = el)} role="presentation" className="relative col-start-1 row-start-1 origin-bottom" style={at(rest)}>
                <button
                  type="button"
                  role="tab"
                  id={`${base}-t${i}`}
                  aria-selected={here}
                  aria-controls={`${base}-p${i}`}
                  tabIndex={here ? 0 : -1}
                  onClick={() => go(i)}
                  className={cn(
                    "pointer-events-auto absolute cursor-pointer truncate rounded-t-lg border border-b-0 px-2.5 text-[13px] font-medium transition-colors duration-(--su-dur)",
                    here ? "bg-primary text-primary-foreground" : "bg-(--su-ci-paper) text-foreground/85 hover:text-foreground",
                    focusRing,
                    "focus-visible:-outline-offset-4",
                    here && "focus-visible:outline-primary-foreground",
                  )}
                  style={{ height: TAB, top: 1 - TAB, width: `${100 / cuts}%`, insetInlineStart: `${((i % cuts) * 100) / cuts}%` }}
                >
                  {c.tab}
                </button>
              </div>
            );
          })}
        </div>
        <div className="col-start-1 row-start-1 grid [perspective:inherit] [perspective-origin:inherit]">
          {cards.map((c, i) => {
            const rest = pose(wrap(i - front, places), places, rise);
            const here = i === front;
            return (
              <div key={c.id} ref={(el) => void (papers.current[i] = el)} className="col-start-1 row-start-1 grid min-w-0 origin-bottom" style={at(rest)}>
                <div
                  role="tabpanel"
                  id={`${base}-p${i}`}
                  aria-labelledby={`${base}-t${i}`}
                  tabIndex={here ? 0 : undefined}
                  inert={!here}
                  className={cn("min-w-0 rounded-xl border bg-(--su-ci-paper) p-4 @container shadow-[0_-1px_4px_rgb(0_0_0/0.06)] sm:p-6", (i % cuts) === 0 && "rounded-ss-none", (i % cuts) === cuts - 1 && "rounded-se-none", focusRing, "focus-visible:-outline-offset-4", cardClassName)}
                >
                  <div className="h-full opacity-(--su-ci-ink)">{c.content}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* The front edge of the box. */}
      <div aria-hidden="true" className="relative z-10 -mx-1.5 -mt-1.5 h-3 rounded-b-lg rounded-t-[3px] bg-[linear-gradient(color-mix(in_oklab,var(--foreground)_26%,var(--card)),color-mix(in_oklab,var(--foreground)_16%,var(--card)))]" />
      {controls && n > 1 ? (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button type="button" aria-label="Previous card" onClick={() => go(front - 1)} className={BUTTON}>
            <svg {...G} className="size-4 rtl:-scale-x-100">
              <path d="M9.75 3.5 5.25 8l4.5 4.5" />
            </svg>
          </button>
          <span role="status" className="min-w-16 text-center text-[13px] text-muted-foreground tabular-nums">
            <span className="sr-only">{cards[front]?.tab}, </span>
            <bdi>
              {front + 1} of {n}
            </bdi>
          </span>
          <button type="button" aria-label="Next card" onClick={() => go(front + 1)} className={BUTTON}>
            <svg {...G} className="size-4 rtl:-scale-x-100">
              <path d="M6.25 3.5 10.75 8l-4.5 4.5" />
            </svg>
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default CardIndex;

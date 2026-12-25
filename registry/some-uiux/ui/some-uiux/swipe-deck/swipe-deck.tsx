"use client";
/** @registry name="swipe-deck" type="ui" title="Swipe deck" description="A review queue for agent output: throw the top card right to approve and left to skip, with buttons, arrow keys and undo. The cards behind rise as you drag and a short drag springs back." */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { EASE } from "@/lib/some-uiux/motion-utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Button } from "@/components/ui/some-uiux/button";

export type SwipeDecision = "approve" | "skip";

export interface SwipeItem {
  id: string;
  title: string;
  kind?: ReactNode;
  /** The one big object of the card: an amount, a message bubble, a few rows. */
  visual?: ReactNode;
  /** Clamped to two lines. */
  body?: ReactNode;
  meta?: ReactNode;
}

export interface SwipeDeckProps<T extends SwipeItem = SwipeItem> {
  /** First on top. Controlled: remove an item when onDecide fires. */
  items: T[];
  /** Fires at once when a card is thrown (right approves, left skips), by pointer, button or key. */
  onDecide: (item: T, decision: SwipeDecision) => void;
  /** Undo the last decision: put the item back at the front of items. Without it the Undo button is hidden. */
  onUndo?: (item: T, decision: SwipeDecision) => void;
  /** Draw a card yourself. Default: kind, title, visual, body, meta. */
  renderCard?: (item: T) => ReactNode;
  /** Share of the card's width a drag must pass. Default 0.3. */
  threshold?: number;
  /** How many cards show. Default 3. */
  visible?: number;
  /** Card area height including the 24px where the cards behind show. Default 364. */
  height?: number;
  /** Words on the stamps and buttons. */
  labels?: { approve: string; skip: string };
  /** The empty state. */
  empty?: ReactNode;
  /** Name of the group. */
  label?: string;
  className?: string;
}

const STEP_Y = 14;
const STEP_SCALE = 0.05;
const STEP_DIM = 0.14;
const TILT = 22;
const FLING = 500;
const SPRING = { k: 400, c: 24 };
const CARD = "absolute inset-x-0 top-0 bottom-6 flex flex-col overflow-hidden p-4 rounded-2xl border bg-card text-card-foreground select-none dark:border-transparent dark:bg-[color-mix(in_srgb,var(--card),white_7%)] dark:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]";

interface Offset {
  x: number;
  y: number;
  /** Grab point as a share of the card (the card turns around it). */
  ox: number;
  oy: number;
}
const REST: Offset = { x: 0, y: 0, ox: 0.5, oy: 1 };
const tilt = (o: Offset, w: number) => (w > 0 ? (o.x / w) * TILT * Math.max(-1, Math.min(1, (0.5 - o.oy) * 4)) : 0);

interface Leaving<T> {
  key: number;
  item: T;
  from: Offset;
  rot: number;
  dir: 1 | -1;
  ms: number;
  speed: number;
}

/** The default card: kind, title, big visual, body (two lines) and meta. */
function DefaultCard({ item }: { item: SwipeItem }) {
  return (
    <>
      {item.kind && <div className="text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">{item.kind}</div>}
      <div className="mt-1 text-[17px] leading-tight font-semibold">{item.title}</div>
      {item.visual && <div className="my-3 flex min-h-0 flex-1 items-center justify-center">{item.visual}</div>}
      {item.body && <div className="mt-auto line-clamp-2 text-[13px] text-muted-foreground">{item.body}</div>}
      {item.meta && <div className="mt-2 text-[12px] text-muted-foreground">{item.meta}</div>}
    </>
  );
}

export interface SwipeDeckProfileCardProps {
  name: string;
  role?: string;
  company?: string;
  /** Portrait image src. */
  avatar?: string;
  /** The person's own soft tint behind the portrait (any CSS colour). */
  tint?: string;
  /** The agent's reason, as a chip. */
  reason?: ReactNode;
  /** Up to two tags. */
  tags?: string[];
}

/** A ready-made person card: portrait on a soft tint (top 55%), name, role and company, the reason as a chip and up to two tags. */
export function SwipeDeckProfileCard({ name, role, company, avatar, tint = "var(--muted)", reason, tags = [] }: SwipeDeckProfileCardProps) {
  const sub = [role, company].filter(Boolean).join(" · ");
  return (
    <div data-slot="swipe-profile" className="-m-4 flex h-[calc(100%+2rem)] min-h-0 flex-col">
      <div className="relative h-[55%] shrink-0 overflow-hidden" style={{ background: `color-mix(in srgb, ${tint} 30%, rgb(255, 255, 255) 70%)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {avatar && <img src={avatar} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full object-cover object-[50%_28%] select-none" />}
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-4 pt-3 pb-4">
        <div className="truncate text-[17px] leading-tight font-semibold">{name}</div>
        {sub && <div className="mt-1 truncate text-[12.5px] leading-snug text-muted-foreground">{sub}</div>}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
          {reason && <span className="rounded-full bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_14%,transparent)] px-2 py-0.5 text-[11.5px] leading-4 font-medium text-foreground">{reason}</span>}
          {tags.slice(0, 2).map((t) => (
            <span key={t} className="rounded-full px-2 py-0.5 text-[11.5px] leading-4 text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]">
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A card that has been thrown: it flies off from where it was released, then unmounts. */
function Departing<T extends SwipeItem>({ leave, width, render, onDone }: { leave: Leaving<T>; width: number; render: (item: T) => ReactNode; onDone: (key: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return onDone(leave.key);
    const { from, dir, rot } = leave;
    const toX = dir * width * 1.5;
    const a = el.animate(
      [
        { transform: `translate3d(${from.x}px, ${from.y}px, 0) rotate(${rot}deg)`, opacity: 1 },
        { transform: `translate3d(${toX}px, ${from.y + 20}px, 0) rotate(${rot + dir * 14}deg)`, opacity: 0 },
      ],
      { duration: leave.ms, easing: EASE.out, fill: "forwards" },
    );
    a.onfinish = () => onDone(leave.key);
    return () => a.cancel();
  }, [leave, width, onDone]);
  return (
    <div ref={ref} aria-hidden data-leaving="" className={cn(CARD, "pointer-events-none z-30")} style={{ transformOrigin: `${pct(leave.from.ox)} ${pct(leave.from.oy)}` }}>
      {render(leave.item)}
    </div>
  );
}
const pct = (n: number) => `${n * 100}%`;

/**
 * A review queue as a stack of cards. The top card follows the pointer and turns around the grab point; the cards behind
 * rise and a stamp fades in. Past the threshold (or a fast throw) it flies off and `onDecide` fires at once; a short drag
 * springs back. The same from the buttons and the arrow keys; U or Ctrl/Cmd+Z undoes.
 */
export function SwipeDeck<T extends SwipeItem = SwipeItem>({
  items,
  onDecide,
  onUndo,
  renderCard,
  threshold = 0.3,
  visible = 3,
  height = 364,
  labels = { approve: "Approve", skip: "Skip" },
  empty = "Queue clear",
  label = "Review queue",
  className,
}: SwipeDeckProps<T>) {
  const statusId = useId();
  const area = useRef<HTMLDivElement>(null);
  const [off, setOff] = useState<Offset>(REST);
  const [moving, setMoving] = useState(false);
  const [leaving, setLeaving] = useState<Leaving<T>[]>([]);
  const [history, setHistory] = useState<{ item: T; decision: SwipeDecision }[]>([]);
  const [status, setStatus] = useState("");
  const [width, setWidth] = useState(272);
  const raf = useRef(0);
  const live = useRef<{ off: Offset; v: { x: number; y: number } }>({ off: REST, v: { x: 0, y: 0 } });
  const drag = useRef<{ id: number; sx: number; sy: number; from: Offset; samples: { t: number; x: number; y: number }[] } | null>(null);
  const seq = useRef(0);
  const topId = items[0]?.id;
  const render = renderCard ?? ((item: T) => <DefaultCard item={item} />);
  // For render: a hook whose first value matches the server's. Event handlers read the media query directly.
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    if (area.current) setWidth(area.current.clientWidth);
  }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  // A new top card (a decision, an undo) starts at rest. Its spring stops with the commit, before another frame can move it.
  const [lastTop, setLastTop] = useState(topId);
  if (topId !== lastTop) {
    setLastTop(topId);
    setOff(REST);
    setMoving(false);
  }
  useLayoutEffect(() => {
    cancelAnimationFrame(raf.current);
    live.current = { off: REST, v: { x: 0, y: 0 } };
  }, [topId]);

  const put = (o: Offset) => {
    live.current.off = o;
    setOff(o);
  };

  const spring = useCallback(() => {
    cancelAnimationFrame(raf.current);
    if (prefersReducedMotion()) {
      put({ ...live.current.off, x: 0, y: 0 });
      setMoving(false);
      return;
    }
    setMoving(true);
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const { off: o, v } = live.current;
      v.x += (-SPRING.k * o.x - SPRING.c * v.x) * dt;
      v.y += (-SPRING.k * o.y - SPRING.c * v.y) * dt;
      const n = { ...o, x: o.x + v.x * dt, y: o.y + v.y * dt };
      const rest = Math.abs(n.x) < 0.3 && Math.abs(n.y) < 0.3 && Math.abs(v.x) < 8 && Math.abs(v.y) < 8;
      put(rest ? { ...n, x: 0, y: 0 } : n);
      if (rest) setMoving(false);
      else raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, []);

  const decide = useCallback(
    (decision: SwipeDecision, speed = 0) => {
      const item = items[0];
      if (!item) return;
      cancelAnimationFrame(raf.current);
      const dir = decision === "approve" ? 1 : -1;
      const o = live.current.off;
      if (!prefersReducedMotion()) {
        const remaining = Math.max(0, width * 1.5 - Math.abs(o.x));
        const ms = speed > 0 ? Math.max(120, Math.min(280, (remaining / speed) * 1000)) : 280;
        setLeaving((l) => [...l, { key: ++seq.current, item, from: o, rot: tilt(o, width), dir, ms, speed }]);
      }
      setHistory((h) => [...h, { item, decision }]);
      setStatus(`${decision === "approve" ? "Approved" : "Skipped"}: ${item.title}`);
      onDecide(item, decision);
    },
    [items, onDecide, width],
  );

  const undo = useCallback(() => {
    const last = history[history.length - 1];
    if (!last || !onUndo) return;
    setHistory((h) => h.slice(0, -1));
    setStatus(`Undid: ${last.item.title}`);
    onUndo(last.item, last.decision);
  }, [history, onUndo]);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || items.length === 0) return;
    cancelAnimationFrame(raf.current);
    const rect = e.currentTarget.getBoundingClientRect();
    const o = live.current.off;
    // A new grab catches a card that is still springing back: keep its offset, take the grab point.
    const grab = { ...o, ox: (e.clientX - rect.left + o.x) / rect.width, oy: (e.clientY - rect.top + o.y) / rect.height };
    live.current = { off: grab, v: { x: 0, y: 0 } };
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, from: grab, samples: [{ t: performance.now(), x: e.clientX, y: e.clientY }] };
    e.currentTarget.setPointerCapture(e.pointerId);
    setMoving(true);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const now = performance.now();
    d.samples.push({ t: now, x: e.clientX, y: e.clientY });
    while (d.samples.length > 2 && now - d.samples[0]!.t > 100) d.samples.shift();
    const dy = e.clientY - d.sy;
    // Past the edge the lift rubber-bands: little travel for a lot of pull.
    const y = dy < 0 ? -22 * Math.tanh(-dy / 80) : dy * 0.5;
    put({ ...d.from, x: d.from.x + e.clientX - d.sx, y: d.from.y + y });
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const now = performance.now();
    const first = d.samples.find((s) => now - s.t <= 100) ?? d.samples[0]!;
    const dt = Math.max(0.001, (now - first.t) / 1000);
    const vx = (e.clientX - first.x) / dt;
    const vy = (e.clientY - first.y) / dt;
    const o = live.current.off;
    const passed = Math.abs(o.x) > width * threshold;
    const thrown = Math.abs(vx) > FLING && Math.sign(vx) === Math.sign(o.x || vx) && Math.abs(o.x) > 12;
    if (passed || thrown) {
      const dir = (o.x !== 0 ? Math.sign(o.x) : Math.sign(vx)) as 1 | -1;
      decide(dir > 0 ? "approve" : "skip", Math.abs(vx));
      return;
    }
    live.current.v = { x: vx, y: vy };
    spring();
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget && (e.target as HTMLElement).tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
    if (e.key === "ArrowRight") decide("approve");
    else if (e.key === "ArrowLeft") decide("skip");
    else if (e.key.toLowerCase() === "u" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z")) undo();
    else return;
    e.preventDefault();
  };

  const p = Math.min(1, Math.abs(off.x) / (width * threshold || 1));
  const stack = items.slice(0, Math.max(1, visible));
  const approved = history.filter((h) => h.decision === "approve").length;
  const skipped = history.length - approved;

  return (
    <div
      role="group"
      aria-roledescription="review queue"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKey}
      className={cn("flex w-full max-w-[272px] flex-col gap-3 rounded-2xl outline-none", focusRing, className)}
    >
      <div ref={area} className="relative touch-pan-y" style={{ height, touchAction: "pan-y" }}>
        {items.length === 0 && leaving.length === 0 && (
          <div className="absolute inset-x-0 top-0 bottom-6 grid place-items-center rounded-2xl border border-dashed border-border text-center text-[13px] text-muted-foreground">
            <div>
              <div className="font-medium text-foreground">{empty}</div>
              <div className="mt-1">
                {approved} {labels.approve.toLowerCase()}, {skipped} {labels.skip.toLowerCase()}
              </div>
            </div>
          </div>
        )}
        {[...stack].reverse().map((item, ri) => {
          const depth = stack.length - 1 - ri;
          const top = depth === 0;
          const rise = top ? 0 : depth - p > 0 ? depth - p : 0;
          const base = top
            ? { transform: `translate3d(${off.x}px, ${off.y}px, 0) rotate(${tilt(off, width)}deg)`, transformOrigin: `${off.ox * 100}% ${off.oy * 100}%`, zIndex: 20 }
            : { transform: `translate3d(0px, ${STEP_Y * rise}px, 0) scale(${1 - STEP_SCALE * rise})`, transformOrigin: "50% 100%", filter: `brightness(${1 - STEP_DIM * rise})`, zIndex: 20 - depth };
          return (
            <div
              key={item.id}
              data-depth={depth}
              aria-hidden={!top || undefined}
              onPointerDown={top ? onDown : undefined}
              onPointerMove={top ? onMove : undefined}
              onPointerUp={top ? onUp : undefined}
              onPointerCancel={top ? onUp : undefined}
              className={cn(CARD, top ? "cursor-grab touch-pan-y [-webkit-touch-callout:none] [-webkit-user-select:none] active:cursor-grabbing" : "pointer-events-none")}
              style={{
                ...base,
                transitionProperty: moving ? "none" : "transform, filter",
                transitionDuration: moving || reduced ? "0ms" : "280ms",
                transitionTimingFunction: EASE.out,
                ...(top ? { touchAction: "pan-y" } : null),
              }}
            >
              {top && (
                <>
                  <span aria-hidden data-stamp="approve" className="pointer-events-none absolute top-4 right-4 z-10 rotate-[10deg] rounded-full bg-emerald-600 px-3 py-1 text-[13px] leading-none font-bold tracking-wide text-white uppercase" style={{ opacity: off.x > 0 ? p : 0 }}>
                    {labels.approve}
                  </span>
                  <span aria-hidden data-stamp="skip" className="pointer-events-none absolute top-4 left-4 z-10 -rotate-[10deg] rounded-full bg-foreground px-3 py-1 text-[13px] leading-none font-bold tracking-wide text-background uppercase" style={{ opacity: off.x < 0 ? p : 0 }}>
                    {labels.skip}
                  </span>
                </>
              )}
              {render(item)}
            </div>
          );
        })}
        {leaving.map((l) => (
          <Departing key={l.key} leave={l} width={width} render={render} onDone={(k) => setLeaving((all) => all.filter((x) => x.key !== k))} />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button variant="secondary" size="sm" disabled={items.length === 0} onClick={() => decide("skip")}>
          {labels.skip}
          <kbd className="ml-1.5 rounded-[4px] bg-foreground/8 px-1 font-sans text-[11px] text-muted-foreground">←</kbd>
        </Button>
        {onUndo && (
          <Button variant="ghost" size="sm" disabled={history.length === 0} onClick={undo}>
            Undo
          </Button>
        )}
        <Button size="sm" disabled={items.length === 0} onClick={() => decide("approve")}>
          {labels.approve}
          <kbd className="ml-1.5 rounded-[4px] bg-primary-foreground/20 px-1 font-sans text-[11px]">→</kbd>
        </Button>
      </div>
      <p id={statusId} role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}

export default SwipeDeck;

"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import { useLive, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { MarqueeToggle } from "@/components/ui/some-uiux/marquee/marquee";
import { useHydrated } from "@/components/site/client-hooks";
import { cn } from "@/lib/some-uiux/utils";
import type { PicItem } from "../data";
import { FOCUS, TEXT_LINK } from "../section";
import { PicFallback, Thumb } from "./thumb";

/** Cards of the first row that load with the page and first (the row is on the first screen from 1024px); the rest load near the screen. */
const EAGER = 4;
/** Reduced motion: a still grid of this many (half on a one-column phone), then the gallery link. */
const STILL = 12;
/** Steady speed of every row, px per second. */
const SPEED = 30;
const GAP = 16;
/** The peek card's width (less on a narrow wall), and how long a pointer rests on a card before it opens. */
const PEEK_W = 440;
const PEEK_DELAY = 260;
const PEEK_GRACE = 120;

/*
 * The cards' look lives in one stylesheet, not in class lists repeated on every card: the wall has dozens of them,
 * and the loop triples that.
 */
const CSS = `
.lw-card { display: block; flex: none; width: 236px; border-radius: 18px; padding: 4px; background: color-mix(in oklab, var(--foreground) 3%, transparent); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--foreground) 7%, transparent); transform: perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateY(var(--lift, 0px)); transition: transform var(--su-dur-slow) var(--su-ease-out), box-shadow var(--su-dur-slow) var(--su-ease-out); }
.lw-card:hover, .lw-card:focus-visible { --lift: -6px; box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--foreground) 12%, transparent), 0 24px 48px -24px rgb(0 0 0 / 0.35); }
.lw-card:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.lw-card > span { display: block; overflow: hidden; border-radius: 14px; border: 1px solid var(--border); background: var(--card); }
.lw-cap { display: flex; align-items: center; gap: 8px; padding: 10px 14px; font-size: 12.5px; }
.lw-cap b { font-size: 13.5px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lw-cap i { font-style: normal; color: var(--muted-foreground); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lw-group { display: flex; flex: none; gap: ${GAP}px; padding-right: ${GAP}px; }
@media (min-width: 640px) { .lw-card { width: 300px; } }
@media (min-width: 1024px) { .lw-card { width: 340px; } }
@media (prefers-reduced-motion: reduce) { .lw-card { transition: none; } }
`;

/** What a card tells the wall so it can show its peek. Stable across renders. */
interface PeekHandlers {
  enter: (card: HTMLElement, item: PicItem) => void;
  leave: () => void;
  focus: (card: HTMLElement, item: PicItem) => void;
  blur: () => void;
}

/**
 * One item: its picture in a fixed 16:10 box, its name and category under it. Lifts and leans toward the pointer.
 * A loop copy (`copy`) is the same live link for the pointer, but out of the tab order and hidden from screen readers.
 */
function WallCard({ item, copy, priority, peek }: { item: PicItem; copy?: boolean; priority?: boolean; peek?: PeekHandlers }) {
  return (
    <Link
      href={`/docs/${item.slug}`}
      prefetch={false}
      tabIndex={copy ? -1 : undefined}
      onPointerMove={tilt}
      onPointerEnter={(e) => e.pointerType === "mouse" && peek?.enter(e.currentTarget, item)}
      onPointerLeave={(e) => {
        untilt(e);
        peek?.leave();
      }}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && peek?.focus(e.currentTarget, item)}
      onBlur={() => peek?.blur()}
      className="lw-card"
    >
      <span>
        <Thumb slug={item.slug} n={item.n} small priority={priority} fallback={<PicFallback category={item.category} />} className="aspect-[16/10] border-b" />
        <span className="lw-cap">
          <b>{item.title}</b>
          <i>{item.category}</i>
        </span>
      </span>
    </Link>
  );
}

/** Leans the card under a fine pointer a few degrees toward it: CSS variables on the card, no re-render. */
function tilt(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const card = e.currentTarget;
  const r = card.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  card.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
  card.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
}

function untilt(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.removeProperty("--rx");
  e.currentTarget.style.removeProperty("--ry");
}

/** A row's moving parts, written by the shared frame loop without re-rendering. */
interface RowState {
  view: HTMLDivElement | null;
  track: HTMLDivElement | null;
  /** Width of one group of cards (the loop's period), measured. */
  period: number;
  /** How far the track is moved left, px. The original group sits at 0; a copy on each side covers the ends. */
  x: number;
  /** Held by hover or focus. */
  held: boolean;
  /** Held while a peek of one of its cards is open (the pointer may be on the peek, outside the row). */
  pinned: boolean;
  dir: 1 | -1;
}

const place = (r: RowState) => {
  if (r.track) r.track.style.transform = `translate3d(${-r.x}px, 0, 0)`;
};

/**
 * One row: the original group at the start of the track, in the same place before and after JavaScript. Once
 * hydrated a copy follows it and another sits before it (out of the flow, so nothing moves), so the loop has no seam
 * and a focused card can be centred even at the ends. Hover or focus holds the row; keyboard focus also brings the
 * focused card to the middle, so Tab never lands on a card out of sight. `eager` cards load with the page.
 */
function Row({
  items,
  label,
  dir,
  looping,
  register,
  eager = 0,
  peek,
}: {
  items: PicItem[];
  label: string;
  dir: 1 | -1;
  looping: boolean;
  register: (row: RowState) => () => void;
  eager?: number;
  peek?: PeekHandlers;
}) {
  const group = useRef<HTMLUListElement>(null);
  const stateRef = useRef<RowState>({ view: null, track: null, period: 0, x: 0, held: false, pinned: false, dir });
  useEffect(() => register(stateRef.current), [register]);

  useLayoutEffect(() => {
    const g = group.current;
    if (!looping || !g || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      stateRef.current.period = g.offsetWidth;
      place(stateRef.current);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(g);
    return () => ro.disconnect();
  }, [looping]);

  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>(".lw-card");
    const row = stateRef.current;
    if (!card || !row.view || !row.period) return;
    row.held = true;
    // A mouse press focuses the link too: moving the card then would take it from under the pointer before the click.
    if (!card.matches(":focus-visible")) return;
    // Centre the card: its place in the track, minus half the view, measured from the original group's start.
    row.x = card.offsetLeft + card.offsetWidth / 2 - row.view.clientWidth / 2;
    place(row);
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    stateRef.current.held = false;
  };

  const list = (copy: boolean, key: string, className?: string) => (
    <ul key={key} ref={copy ? undefined : group} aria-hidden={copy || undefined} aria-label={copy ? undefined : label} className={cn("lw-group", className)}>
      {items.map((it, i) => (
        <li key={it.slug}>
          <WallCard item={it} copy={copy} priority={!copy && i < eager} peek={peek} />
        </li>
      ))}
    </ul>
  );

  return (
    <div
      ref={(el) => {
        stateRef.current.view = el;
      }}
      onPointerEnter={() => {
        stateRef.current.held = true;
      }}
      onPointerLeave={(e) => {
        if (!e.currentTarget.contains(document.activeElement)) stateRef.current.held = false;
      }}
      onFocus={onFocus}
      onBlur={onBlur}
      className="overflow-hidden py-3 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]"
    >
      <div
        ref={(el) => {
          stateRef.current.track = el;
        }}
        className="relative flex w-max"
      >
        {list(false, "o")}
        {looping && list(true, "b")}
        {looping && list(true, "a", "absolute top-0 right-full")}
      </div>
    </div>
  );
}

interface Peek {
  item: PicItem;
  left: number;
  top: number;
  width: number;
  /** Opened by keyboard focus: drawn with the focus ring, since it covers the focused card. */
  kbd: boolean;
}

/**
 * The peek: a resting pointer (or keyboard focus) on a tilted card opens a flat, larger and sharper copy of it over
 * the card, with its full-size picture in the site theme, its name, category and "Open". It is a duplicate
 * for the eye and the pointer only (hidden from screen readers, out of the tab order); the card stays the real link.
 */
function PeekCard({ peek, onEnter, onLeave }: { peek: Peek; onEnter: () => void; onLeave: () => void }) {
  const { item } = peek;
  return (
    <Link
      href={`/docs/${item.slug}`}
      prefetch={false}
      tabIndex={-1}
      aria-hidden="true"
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      style={{ left: peek.left, top: peek.top, width: peek.width }}
      className={cn(
        "group/peek absolute z-20 block rounded-[22px] bg-background/70 p-1.5 shadow-[0_40px_80px_-24px_rgb(0_0_0/0.45),0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)] backdrop-blur-md",
        "animate-in duration-(--su-dur) fade-in zoom-in-95 motion-reduce:animate-none",
        peek.kbd && "outline-2 outline-offset-2 outline-ring outline-solid",
      )}
    >
      <span className="block overflow-hidden rounded-[16px] border bg-card">
        <Thumb key={item.slug} slug={item.slug} n={item.n} fallback={<PicFallback category={item.category} />} className="aspect-[16/10] border-b" />
        <span className="flex items-center gap-2 px-4 py-3 text-[13px]">
          <span className="min-w-0 truncate text-[14.5px] font-semibold">{item.title}</span>
          <span className="min-w-0 truncate text-muted-foreground">{item.category}</span>
          <span className="ml-auto flex-none font-medium whitespace-nowrap">
            Open
            <span aria-hidden="true" className="ml-1 inline-block transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/peek:translate-x-0.5 motion-reduce:transition-none">
              →
            </span>
          </span>
        </span>
      </span>
    </Link>
  );
}

/**
 * The wall: the items in rows that loop in opposite directions at a slow, steady speed, every visible card live to
 * the pointer. Hover or focus in a row holds that row; one Pause button holds them all (WCAG 2.2.2). One frame loop
 * drives every row, and only while the wall is on screen in a visible tab. With reduced motion it is a still grid.
 * A card rested on opens its peek (PeekCard), which holds its row until it closes.
 */
export function WallRows({ items, total }: { items: PicItem[]; total: number }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const [paused, setPaused] = useState(false);
  const { live } = useLive(root, paused);

  const size = Math.ceil(items.length / 3);
  const rows = [items.slice(0, size), items.slice(size, size * 2), items.slice(size * 2)].filter((r) => r.length > 0);
  const states = useRef<Set<RowState>>(new Set());
  const register = useCallback((row: RowState) => {
    states.current.add(row);
    return () => void states.current.delete(row);
  }, []);

  const [peek, setPeek] = useState<Peek | null>(null);
  const timer = useRef<{ show?: ReturnType<typeof setTimeout>; hide?: ReturnType<typeof setTimeout>; focus?: number }>({});
  const pinned = useRef<RowState | null>(null);
  const closePeek = useCallback(() => {
    clearTimeout(timer.current.show);
    clearTimeout(timer.current.hide);
    cancelAnimationFrame(timer.current.focus ?? 0);
    if (pinned.current) pinned.current.pinned = false;
    pinned.current = null;
    setPeek(null);
  }, []);
  const openPeek = useCallback((card: HTMLElement, item: PicItem, kbd: boolean) => {
    const box = root.current;
    if (!box) return;
    const r = card.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const width = Math.min(PEEK_W, b.width - 16);
    const height = (width * 10) / 16 + 56;
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    if (pinned.current) pinned.current.pinned = false;
    pinned.current = [...states.current].find((s) => s.view?.contains(card)) ?? null;
    if (pinned.current) pinned.current.pinned = true;
    // Inside the screen (under the sticky header) so all of it shows; it may rise above the wall's top edge.
    const lo = 72 - b.top;
    const hi = Math.min(b.height - height, window.innerHeight - 12 - height - b.top);
    setPeek({
      item,
      kbd,
      width,
      left: clamp(r.left + r.width / 2 - b.left - width / 2, 8, b.width - width - 8),
      top: lo <= hi ? clamp(r.top + r.height / 2 - b.top - height / 2, lo, hi) : clamp(r.top + r.height / 2 - b.top - height / 2, 0, b.height - height),
    });
  }, []);
  const handlers = useMemo<PeekHandlers>(
    () => ({
      enter: (card, item) => {
        clearTimeout(timer.current.hide);
        clearTimeout(timer.current.show);
        timer.current.show = setTimeout(() => openPeek(card, item, false), PEEK_DELAY);
      },
      leave: () => {
        clearTimeout(timer.current.show);
        clearTimeout(timer.current.hide);
        timer.current.hide = setTimeout(closePeek, PEEK_GRACE);
      },
      // A frame later: the row centres the focused card in the same focus event, after this handler.
      focus: (card, item) => {
        cancelAnimationFrame(timer.current.focus ?? 0);
        timer.current.focus = requestAnimationFrame(() => openPeek(card, item, true));
      },
      blur: closePeek,
    }),
    [openPeek, closePeek],
  );
  useEffect(() => {
    if (!peek) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePeek();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [peek, closePeek]);
  // Nothing pending may open or close a peek after the wall is gone.
  useEffect(() => {
    const t = timer.current;
    return () => {
      clearTimeout(t.show);
      clearTimeout(t.hide);
      cancelAnimationFrame(t.focus ?? 0);
    };
  }, []);

  useEffect(() => {
    if (!live || !hydrated) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function frame(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (const r of states.current) {
        if (r.held || r.pinned || !r.period) continue;
        // Back into 0..period after a focus left it centred near an end.
        r.x = (((r.x + r.dir * SPEED * dt) % r.period) + r.period) % r.period;
        place(r);
      }
      raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [live, hydrated]);

  const style = (
    <style href="lw-wall" precedence="default">
      {CSS}
    </style>
  );

  if (reduced)
    return (
      <>
        {style}
        <ul className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-4 px-4 min-[480px]:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {items.slice(0, STILL).map((it) => (
            <li key={it.slug} className="[&>a]:w-full max-[479px]:nth-[n+7]:hidden">
              <WallCard item={it} />
            </li>
          ))}
          <li className="col-span-full flex justify-center pt-2">
            <Link href="/docs/gallery" className={cn("rounded-lg text-[14px] font-semibold", TEXT_LINK, FOCUS)}>
              See all {total} in the gallery
            </Link>
          </li>
        </ul>
      </>
    );

  return (
    <div ref={root} className="relative">
      {style}
      {/* First in the tab order, over the faded top edge of the wall, so the rows start at the very top. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto flex max-w-6xl justify-end px-4 sm:px-6">
        <MarqueeToggle playing={!paused} onToggle={() => setPaused((p) => !p)} label="the item wall" className="pointer-events-auto" />
      </div>
      {/* The wall leans back a little from 1024px: a stage seen at an angle, its edges fading out. Flat below. */}
      <div className="[mask-image:linear-gradient(to_bottom,transparent,#000_8%,#000_92%,transparent)] lg:-mx-[4vw] lg:[perspective:2400px]">
        <div className="flex flex-col gap-1 sm:gap-2 lg:origin-center lg:[transform:rotateX(9deg)_rotateZ(-2.5deg)]">
          {rows.map((row, r) => (
            <Row key={r} items={row} label={`Items, row ${r + 1} of ${rows.length}`} dir={r % 2 === 1 ? -1 : 1} looping={hydrated} register={register} eager={r === 0 ? EAGER : 0} peek={handlers} />
          ))}
        </div>
      </div>
      {peek && <PeekCard peek={peek} onEnter={() => clearTimeout(timer.current.hide)} onLeave={handlers.leave} />}
    </div>
  );
}

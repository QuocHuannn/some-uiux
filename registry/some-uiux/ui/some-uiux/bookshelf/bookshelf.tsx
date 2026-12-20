"use client";
/* Adapted from ncdai/chanhdai.com (MIT, © 2026 Chánh Đại) src/registry/components/bookshelf/bookshelf.tsx @a9d52ba. */

/**
 * Bookshelf: books standing spine out on a shelf. Press one and it turns on a spring to face you, its cover swinging
 * round from behind the spine while the books beside it slide over to make room; press it again, press another, or hit
 * Escape and it turns back. The book under the pointer or the keyboard lifts a little off the shelf, and the spine
 * darkens as it turns away while the cover brightens as it comes round.
 *
 * Each book is a button (named by its title and author, aria-expanded while open) in one Tab stop: ArrowLeft /
 * ArrowRight / Home / End move between books and scroll the shelf to them, Enter or Space opens and closes, Escape
 * closes. The shelf scrolls sideways when it is wider than its box, and an opened book is scrolled fully into view.
 *
 * Every frame only writes transforms and opacity: books sit at absolute positions computed from the projected width
 * of each turned book, so the neighbours glide on transforms instead of re-laying out the shelf. One frame loop
 * steps every book's springs and stops when all are still. Reduced motion: books open and close at once with a short
 * fade, and nothing lifts.
 *
 * Changes from the source: no motion or Base UI libraries (kit springs, one frame loop), a data-driven API with our own
 * drawn spines and covers, roving keyboard focus with arrow keys, the shelf scrolls on narrow screens instead of
 * overflowing the page, and neighbours move by transform rather than by resizing each book every frame.
 */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { stepSpring, isSettled, type SpringConfig } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "../illustrations/use-in-view";

export type BookTone = "moss" | "ink" | "clay" | "saffron" | "plum" | "sky" | "rust" | "sand" | "slate";

export interface BookshelfBook {
  id: string;
  title: string;
  author?: string;
  /** Cloth colour of the drawn spine and cover. Default "slate". */
  tone?: BookTone;
  /** Height in px. Default 220. */
  height?: number;
  /** Spine thickness in px, the book's width on the shelf. Default 40. */
  thickness?: number;
  /** Your own spine artwork, replacing the drawn one. Decorative: the button is named by title and author. */
  spine?: ReactNode;
  /** Your own cover artwork, replacing the drawn one. Decorative, inside the button: no links or controls. */
  cover?: ReactNode;
}

export interface BookshelfProps {
  books: BookshelfBook[];
  /** Id of the open book, controlled. At most one is open. */
  value?: string | null;
  defaultValue?: string | null;
  /** Called with the opened book's id, or null when it closes. */
  onValueChange?: (id: string | null) => void;
  /** Accessible name of the shelf, e.g. "Reading list". */
  label: string;
  /** Cover width as a share of the book's height. Default 0.68. */
  coverRatio?: number;
  /** Gap between books in px. Default 4. */
  gap?: number;
  className?: string;
  style?: CSSProperties;
}

const TONES: Record<BookTone, { cloth: string; ink: string; accent: string }> = {
  moss: { cloth: "oklch(0.47 0.07 150)", ink: "oklch(0.97 0.02 120)", accent: "oklch(0.83 0.1 95)" },
  ink: { cloth: "oklch(0.3 0.05 265)", ink: "oklch(0.95 0.02 265)", accent: "oklch(0.78 0.11 80)" },
  clay: { cloth: "oklch(0.62 0.12 45)", ink: "oklch(0.98 0.02 70)", accent: "oklch(0.32 0.06 40)" },
  saffron: { cloth: "oklch(0.8 0.14 85)", ink: "oklch(0.28 0.05 70)", accent: "oklch(0.5 0.12 40)" },
  plum: { cloth: "oklch(0.42 0.1 340)", ink: "oklch(0.96 0.02 340)", accent: "oklch(0.82 0.08 20)" },
  sky: { cloth: "oklch(0.74 0.08 230)", ink: "oklch(0.24 0.05 250)", accent: "oklch(0.97 0.01 230)" },
  rust: { cloth: "oklch(0.5 0.13 30)", ink: "oklch(0.97 0.02 60)", accent: "oklch(0.86 0.09 85)" },
  sand: { cloth: "oklch(0.89 0.03 85)", ink: "oklch(0.3 0.03 60)", accent: "oklch(0.55 0.1 35)" },
  slate: { cloth: "oklch(0.4 0.02 250)", ink: "oklch(0.96 0.01 250)", accent: "oklch(0.8 0.06 200)" },
};

const OPEN = 90;
const LIFT = 8;
const PERSPECTIVE = 1200;
const SPRING_TURN: SpringConfig = { stiffness: 260, damping: 32, rest: 0.05 };
const SPRING_LIFT: SpringConfig = { stiffness: 260, damping: 32, rest: 0.002 };

const rad = (deg: number) => (deg * Math.PI) / 180;
/* The shelf space a book takes when turned by `deg`: its spine and cover projected onto the shelf line. */
const footprint = (deg: number, spine: number, cover: number) => spine * Math.cos(rad(deg)) + cover * Math.sin(rad(deg));

interface Motion {
  turn: { x: number; v: number };
  lift: { x: number; v: number };
}

export function Bookshelf({ books, value, defaultValue = null, onValueChange, label, coverRatio = 0.68, gap = 4, className, style }: BookshelfProps) {
  const [own, setOwn] = useState<string | null>(defaultValue);
  const open = value !== undefined ? value : own;
  const [focusId, setFocusId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [keyFocus, setKeyFocus] = useState<string | null>(null);
  const reduced = useReducedMotion();

  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const slots = useRef(new Map<string, HTMLDivElement>());
  const motion = useRef(new Map<string, Motion>());
  const raf = useRef(0);
  const last = useRef(0);

  const dims = books.map((b) => ({ id: b.id, spine: b.thickness ?? 40, cover: Math.round((b.height ?? 220) * coverRatio), height: b.height ?? 220 }));
  const tallest = Math.max(0, ...dims.map((d) => d.height));
  const rovingId = books.some((b) => b.id === focusId) ? focusId : (books.find((b) => b.id === open)?.id ?? books[0]?.id ?? null);

  // Live inputs for the frame loop, kept in a ref so the loop never reads stale props.
  const live = useRef({ dims, open, hoverId, keyFocus, reduced, gap });
  useLayoutEffect(() => {
    live.current = { dims, open, hoverId, keyFocus, reduced, gap };
  });

  const paint = () => {
    const { dims: ds, gap: g } = live.current;
    let x = 0;
    for (const d of ds) {
      const m = motion.current.get(d.id);
      const el = slots.current.get(d.id);
      const deg = m?.turn.x ?? 0;
      const lift = m?.lift.x ?? 0;
      if (el) {
        el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
        // The book lifts, not the slot, so the button under the pointer stays put and hover cannot flicker.
        const book = el.querySelector<HTMLElement>("[data-su-book]");
        if (book) book.style.transform = `translateY(${(-lift * LIFT).toFixed(2)}px) perspective(${PERSPECTIVE}px) translateX(${(d.spine * (Math.cos(rad(deg)) - 1)).toFixed(2)}px) rotateY(${(-deg).toFixed(2)}deg)`;
        const s = Math.sin(rad(deg));
        el.style.setProperty("--su-book-spine-shade", (0.45 * s).toFixed(3));
        el.style.setProperty("--su-book-cover-shade", (0.6 * (1 - s)).toFixed(3));
      }
      x += footprint(deg, d.spine, d.cover) + g;
    }
  };

  const targetOf = (id: string) => {
    const { open: o, hoverId: h, keyFocus: k, reduced: r } = live.current;
    return { turn: id === o ? OPEN : 0, lift: !r && (id === o || id === h || id === k) ? 1 : 0 };
  };

  const tick = (now: number) => {
    const dt = Math.min(64, now - last.current);
    last.current = now;
    let moving = false;
    for (const d of live.current.dims) {
      const m = motion.current.get(d.id);
      if (!m) continue;
      const t = targetOf(d.id);
      m.turn = stepSpring(m.turn, t.turn, dt, SPRING_TURN);
      m.lift = stepSpring(m.lift, t.lift, dt, SPRING_LIFT);
      if (isSettled(m.turn, t.turn, SPRING_TURN)) m.turn = { x: t.turn, v: 0 };
      else moving = true;
      if (isSettled(m.lift, t.lift, SPRING_LIFT)) m.lift = { x: t.lift, v: 0 };
      else moving = true;
    }
    paint();
    raf.current = moving ? requestAnimationFrame(tick) : 0;
  };

  // Every change of who is open, hovered or focused retargets the springs; the loop runs until they settle.
  useLayoutEffect(() => {
    for (const d of dims) {
      if (!motion.current.has(d.id)) {
        const t = targetOf(d.id);
        motion.current.set(d.id, { turn: { x: t.turn, v: 0 }, lift: { x: t.lift, v: 0 } });
      }
    }
    for (const id of motion.current.keys()) if (!dims.some((d) => d.id === id)) motion.current.delete(id);
    if (reduced) {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      for (const d of dims) {
        const t = targetOf(d.id);
        motion.current.set(d.id, { turn: { x: t.turn, v: 0 }, lift: { x: t.lift, v: 0 } });
      }
      paint();
      return;
    }
    paint();
    if (!raf.current) {
      last.current = performance.now();
      raf.current = requestAnimationFrame(tick);
    }
  });
  // Cleared to 0 as well, so a remount (Strict Mode runs effects twice) starts the loop again instead of
  // believing a cancelled frame is still pending.
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  // Reduced motion: the turn is a cut, so the opened and closed books fade in to make the change legible.
  const prevOpen = useRef(open);
  useEffect(() => {
    const before = prevOpen.current;
    prevOpen.current = open;
    if (!reduced || before === open) return;
    for (const id of [before, open]) {
      slots.current.get(id ?? "")?.querySelector<HTMLElement>("[data-su-book]")?.animate?.({ opacity: [0, 1] }, { duration: 150, easing: "ease-out" });
    }
  }, [open, reduced]);

  // Keep an opened book fully in view: its final footprint is known before it turns.
  useEffect(() => {
    const box = scroller.current;
    if (!open || !box || box.scrollWidth <= box.clientWidth) return;
    let x = 0;
    let span: [number, number] | null = null;
    for (const d of dims) {
      const w = d.id === open ? d.cover : d.spine;
      if (d.id === open) span = [x, x + w];
      x += w + gap;
    }
    if (!span) return;
    const pad = 16;
    const [a, b] = span;
    const left = box.scrollLeft;
    const next = a - pad < left ? a - pad : b + pad > left + box.clientWidth ? b + pad - box.clientWidth : left;
    if (next !== left) box.scrollTo({ left: Math.max(0, next), behavior: reduced ? "auto" : "smooth" });
    // Only a new open book scrolls the shelf.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const choose = (id: string | null) => {
    if (value === undefined) setOwn(id);
    onValueChange?.(id);
  };

  // The track is as wide as the shelf will be once the open book has turned, so the scroll range is right at once.
  let width = 0;
  for (const d of dims) width += (d.id === open ? d.cover : d.spine) + gap;
  width = Math.max(0, width - gap);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") {
      if (!open) return;
      // An enclosing dialog stays open when Escape only closed a book.
      event.stopPropagation();
      event.preventDefault();
      choose(null);
      return;
    }
    const at = books.findIndex((b) => b.id === rovingId);
    if (at < 0) return;
    let next = -1;
    if (event.key === "ArrowRight") next = Math.min(books.length - 1, at + 1);
    else if (event.key === "ArrowLeft") next = Math.max(0, at - 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = books.length - 1;
    if (next < 0) return;
    event.preventDefault();
    const id = books[next].id;
    setFocusId(id);
    setKeyFocus(id);
    const btn = slots.current.get(id)?.querySelector<HTMLButtonElement>("button");
    btn?.focus({ preventScroll: true });
    btn?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className={cn("relative w-full", className)} style={style}>
      {/* Left to right in every writing direction: the shelf geometry and its scroll maths are physical. */}
      <div
        ref={scroller}
        dir="ltr"
        role="group"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="overflow-x-auto overflow-y-hidden overscroll-x-contain px-2 pt-4 [scrollbar-width:thin]"
      >
        <div ref={track} className="relative mx-auto" style={{ width, height: tallest }}>
          {books.map((b, i) => {
            const d = dims[i];
            const tone = TONES[b.tone ?? "slate"];
            const isOpen = b.id === open;
            // Resting place for the first paint (server HTML included); the frame loop takes over from there.
            const restX = dims.slice(0, i).reduce((sum, p) => sum + (p.id === open ? p.cover : p.spine) + gap, 0);
            const restBook = isOpen ? `perspective(${PERSPECTIVE}px) translateX(${-d.spine}px) rotateY(-${OPEN}deg)` : undefined;
            return (
              <div
                key={b.id}
                ref={(el) => {
                  if (el) slots.current.set(b.id, el);
                  else slots.current.delete(b.id);
                }}
                className="group/book absolute bottom-0 left-0 will-change-transform"
                style={{ width: d.spine, height: d.height, transform: `translate3d(${restX}px, 0, 0)`, "--su-book-spine-shade": isOpen ? 0.45 : 0, "--su-book-cover-shade": isOpen ? 0 : 0.6 } as CSSProperties}
              >
                {/* The hit area is the book's footprint once turned; the drawn book turns inside it. */}
                <button
                  type="button"
                  tabIndex={b.id === rovingId ? 0 : -1}
                  aria-label={b.author ? `${b.title}, ${b.author}` : b.title}
                  aria-expanded={isOpen}
                  onClick={() => choose(isOpen ? null : b.id)}
                  onFocus={(e) => {
                    setFocusId(b.id);
                    setKeyFocus(e.currentTarget.matches(":focus-visible") ? b.id : null);
                  }}
                  onBlur={() => setKeyFocus((k) => (k === b.id ? null : k))}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHoverId(b.id)}
                  onPointerLeave={() => setHoverId((h) => (h === b.id ? null : h))}
                  className="absolute inset-y-0 left-0 z-10 cursor-pointer rounded-[3px] outline-none"
                  style={{ width: isOpen ? d.cover : d.spine }}
                />
                <div data-su-book="" aria-hidden className="pointer-events-none absolute inset-0 origin-right transform-3d" style={{ width: d.spine, transform: restBook }}>
                  <div
                    className={cn("absolute inset-0 overflow-hidden rounded-[3px]", !isOpen && "group-has-focus-visible/book:ring-2 group-has-focus-visible/book:ring-ring group-has-focus-visible/book:ring-offset-2 group-has-focus-visible/book:ring-offset-background")}
                    style={{ background: tone.cloth, color: tone.ink }}
                  >
                    {b.spine ?? <DrawnSpine book={b} tone={tone} />}
                    <span className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: "var(--su-book-spine-shade)" }} />
                  </div>
                  <div
                    className={cn(
                      "absolute top-0 left-full h-full origin-left rounded-e-[3px] backface-hidden",
                      isOpen && "group-has-focus-visible/book:ring-2 group-has-focus-visible/book:ring-ring group-has-focus-visible/book:ring-offset-2 group-has-focus-visible/book:ring-offset-background",
                    )}
                    style={{ width: d.cover, transform: "rotateY(90deg)", background: tone.cloth, color: tone.ink }}
                  >
                    <div className="absolute inset-0 overflow-hidden rounded-e-[3px]">
                      {b.cover ?? <DrawnCover book={b} tone={tone} />}
                      <span className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: "var(--su-book-cover-shade)" }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div aria-hidden className="mx-auto h-1.5 rounded-full bg-foreground/75 shadow-[0_6px_12px_-6px] shadow-foreground/40" style={{ width: Math.max(width + 16, 0) }} />
      </div>
    </div>
  );
}

function DrawnSpine({ book, tone }: { book: BookshelfBook; tone: (typeof TONES)[BookTone] }) {
  return (
    <div className="relative flex h-full flex-col items-center justify-between px-1 py-3">
      <span className="absolute inset-y-0 start-0 w-1.5 bg-linear-to-r from-white/18 to-transparent" />
      <span className="absolute inset-y-0 end-0 w-1.5 bg-linear-to-l from-black/22 to-transparent" />
      <span className="flex w-full flex-col gap-0.5">
        <span className="h-px w-full" style={{ background: tone.accent }} />
        <span className="h-px w-full" style={{ background: tone.accent }} />
      </span>
      <span className="line-clamp-2 min-h-0 flex-1 py-2 text-center font-serif text-[12px] leading-[1.15] font-medium text-balance [writing-mode:vertical-rl]">{book.title}</span>
      {book.author && <span className="pb-1 text-[9px] font-semibold tracking-wider uppercase opacity-80">{initials(book.author)}</span>}
      <span className="flex w-full flex-col gap-0.5">
        <span className="h-px w-full" style={{ background: tone.accent }} />
        <span className="h-px w-full" style={{ background: tone.accent }} />
      </span>
    </div>
  );
}

function DrawnCover({ book, tone }: { book: BookshelfBook; tone: (typeof TONES)[BookTone] }) {
  return (
    <div className="relative flex h-full flex-col justify-between p-4 text-start">
      <span className="absolute inset-y-0 start-0 w-2 bg-linear-to-r from-black/25 to-transparent" />
      <span className="absolute inset-2.5 rounded-[2px] border opacity-50" style={{ borderColor: tone.accent }} />
      <span className="relative font-serif text-[17px] leading-tight font-medium text-balance">{book.title}</span>
      <span className="relative flex flex-col items-start gap-2">
        <span className="h-0.5 w-6 rounded-full" style={{ background: tone.accent }} />
        {book.author && <span className="text-[11.5px] leading-snug text-pretty opacity-85">{book.author}</span>}
      </span>
    </div>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 3)
    .join("");
}

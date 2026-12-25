"use client";

/**
 * WalletStack: a few payment cards held as a stack. Hover fans the stack, a vertical drag or the arrow keys cycle the
 * front card down into a pocket and bring the next one forward, and pressing a card raises it above the others while its
 * balance counts up and its latest activity rows come in. Every card's pose is one function of four springs (stack
 * position, fan, open and the card's own lift), stepped in one rAF loop that sleeps when everything rests (time
 * step capped at 64 ms); React renders only when the front card or the open card changes.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { isSettled, releaseVelocity, rubberBand, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion-utils";
import { TickNumber } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { sampleWalletCards } from "./wallet-stack-data";

export type WalletStackMaterial = "linen" | "slate" | "tint";
export type WalletStackActivityKind = "shop" | "food" | "bill" | "travel" | "refund";

export interface WalletStackActivity {
  id: string;
  title: string;
  /** A short second line: category and when. */
  detail: string;
  /** Below zero is spending, above zero money in. */
  amount: number;
  /** Picks the row's glyph. Default "shop". */
  kind?: WalletStackActivityKind;
  /** Your own glyph in place of the kind's. */
  icon?: ReactNode;
}

export interface WalletStackCard {
  id: string;
  issuer: string;
  product: string;
  last4: string;
  holder: string;
  /** Printed as the expiry, e.g. "04/30". */
  expires?: string;
  /** Card stock. Default "linen". */
  material?: WalletStackMaterial;
  /** Colour of the "tint" stock: a CSS colour or variable. Default var(--primary). */
  tint?: string;
  balance: number;
  /** What the balance is: "Available", "Spent this month". */
  balanceLabel: string;
  /** Latest first; the open card shows the first four. */
  activity: WalletStackActivity[];
}

export interface WalletStackProps {
  /** Front card first. Default sampleWalletCards. */
  cards?: WalletStackCard[];
  /** Heading over the stack and the name of its group. Default "Cards". */
  label?: string;
  /** ISO currency code. Default "USD". */
  currency?: string;
  /** Number formatting locale. Default "en-US". */
  locale?: string;
  /** The open card changed: the card, or null when it went back into the stack. */
  onOpenChange?: (card: WalletStackCard | null) => void;
  className?: string;
  style?: CSSProperties;
}

const POS: SpringConfig = { stiffness: 260, damping: 32, rest: 0.002 };
const FAN: SpringConfig = { stiffness: 320, damping: 36, rest: 0.002 };
const OPEN: SpringConfig = { stiffness: 230, damping: 30, rest: 0.002 };
const PULL: SpringConfig = { stiffness: 320, damping: 32, rest: 0.3 };
const RATIO = 1.586;
const PEEK = 15;
const FAN_PEEK = 34;
const ROWS = 4;
const PANEL_H = 60 + ROWS * 46;
const POCKET = 26;
const GAP = 14;
const DRAG_SLOP = 6;

type Sp = { x: number; v: number; to: number; cfg: SpringConfig };
const sp = (x: number, cfg: SpringConfig): Sp => ({ x, v: 0, to: x, cfg });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const STOCK: Record<WalletStackMaterial, (tint: string) => { bg: string; ink: string; sub: string }> = {
  linen: () => ({
    bg: "repeating-linear-gradient(90deg, rgb(120 100 70 / 0.05) 0 1px, transparent 1px 4px), repeating-linear-gradient(0deg, rgb(120 100 70 / 0.04) 0 1px, transparent 1px 5px), linear-gradient(160deg, oklch(0.97 0.012 85), oklch(0.9 0.02 80))",
    ink: "oklch(0.26 0.02 70)",
    sub: "oklch(0.26 0.02 70 / 0.66)",
  }),
  slate: () => ({
    bg: "radial-gradient(circle at 1px 1px, rgb(255 255 255 / 0.08) 1px, transparent 1.5px) 0 0 / 7px 7px, linear-gradient(160deg, oklch(0.34 0.012 250), oklch(0.2 0.01 255))",
    ink: "oklch(0.97 0 0)",
    sub: "oklch(0.97 0 0 / 0.62)",
  }),
  tint: (t) => ({
    bg: `radial-gradient(120% 90% at 100% 0%, color-mix(in oklab, ${t} 55%, white), transparent 60%), linear-gradient(160deg, color-mix(in oklab, ${t} 80%, black), color-mix(in oklab, ${t} 45%, black))`,
    ink: "oklch(0.99 0 0)",
    sub: "oklch(0.99 0 0 / 0.72)",
  }),
};

function KindGlyph({ kind }: { kind: WalletStackActivityKind }) {
  const d: Record<WalletStackActivityKind, string> = {
    shop: "M3.5 6h9l-.8 7H4.3ZM6 6V4.8a2 2 0 0 1 4 0V6",
    food: "M5 2.5v11M3.5 2.5v3a1.5 1.5 0 0 0 3 0v-3M11 13.5v-11c-1.7 1-2.2 3-2.2 5.2H11",
    bill: "M4 2.5h8v11l-2-1.2-2 1.2-2-1.2-2 1.2ZM6 6h4M6 8.5h4",
    travel: "M4 11.5V4.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v7ZM4 8h8M5.5 13.5l1-2M10.5 13.5l-1-2",
    refund: "M5 4.5 2.5 7 5 9.5M2.5 7h7a3.5 3.5 0 0 1 0 7H8",
  };
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={d[kind]} />
    </svg>
  );
}

function CardFace({ card }: { card: WalletStackCard }) {
  const m = STOCK[card.material ?? "linen"](card.tint ?? "var(--primary)");
  return (
    <span aria-hidden="true" className="@container absolute inset-0 overflow-hidden rounded-[inherit]" style={{ background: m.bg, color: m.ink }}>
      <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14),inset_0_-1px_0_rgb(0_0_0/0.12)]" />
      <span className="absolute top-[7.5%] left-[7%] max-w-[55%] truncate text-[5.4cqw] font-semibold tracking-tight">{card.issuer}</span>
      <span className="absolute top-[8.5%] right-[7%] max-w-[36%] truncate text-right text-[3.4cqw]" style={{ color: m.sub }}>
        {card.product}
      </span>
      <svg viewBox="0 0 40 30" className="absolute top-[34%] left-[7%] w-[13cqw]">
        <rect x="0.5" y="0.5" width="39" height="29" rx="5" fill="oklch(0.84 0.07 85)" stroke="oklch(0.62 0.07 75)" />
        <path d="M0.5 10h12M0.5 20h12M27.5 10h12M27.5 20h12M12.5 0.5v29M27.5 0.5v29" stroke="oklch(0.62 0.07 75)" fill="none" />
      </svg>
      <span className="absolute top-[57%] left-[7%] font-mono text-[5.2cqw] tracking-[0.08em] tabular-nums">
        <span style={{ color: m.sub }}>•••• </span>
        {card.last4}
      </span>
      <span className="absolute bottom-[8%] left-[7%] max-w-[46%] truncate text-[3.5cqw]">{card.holder}</span>
      {card.expires && (
        <span className="absolute bottom-[8%] left-[56%] font-mono text-[3.4cqw] tabular-nums" style={{ color: m.sub }}>
          {card.expires}
        </span>
      )}
      <svg viewBox="0 0 24 12" className="absolute right-[7%] bottom-[8%] w-[9cqw]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M1.5 8c2.5-5 5-5 7.5 0s5 5 7.5 0 3.5-3.6 5.5-2" />
      </svg>
    </span>
  );
}

export function WalletStack(props: WalletStackProps) {
  // Data that comes after the sample starts afresh.
  return <WalletStackView key={props.cards ? "data" : "sample"} {...props} />;
}

function WalletStackView({ cards = sampleWalletCards, label = "Cards", currency = "USD", locale = "en-US", onOpenChange, className, style }: WalletStackProps) {
  const n = cards.length;
  const uid = useId();
  const panelId = `${uid}-panel`;
  const hintId = `${uid}-hint`;
  const reduced = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const cardEls = useRef<(HTMLElement | null)[]>([]);
  const [w, setW] = useState(304);
  const [index, setIndex] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [openSeq, setOpenSeq] = useState(0);
  // The card the panel shows: kept while the panel fades out after closing.
  const [shownId, setShownId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  // Clamp when the list shrinks.
  const front = Math.min(index, Math.max(0, n - 1));
  const openIndex = openId == null ? -1 : cards.findIndex((c) => c.id === openId);
  const open = openIndex >= 0;
  const openCard = open ? cards[openIndex]! : (cards.find((c) => c.id === shownId) ?? null);

  const money = new Intl.NumberFormat(locale, { style: "currency", currency });
  const cardH = w / RATIO;
  const stageH = Math.round(cardH + GAP + PANEL_H + POCKET);

  const springs = useRef({ p: sp(0, POS), f: sp(0, FAN), o: sp(0, OPEN), pull: sp(0, PULL), lift: [] as Sp[] });
  const geo = useRef({ w, cardH, stageH, n, reduced });
  useLayoutEffect(() => {
    geo.current = { w, cardH, stageH, n, reduced };
    const lifts = springs.current.lift;
    while (lifts.length < n) lifts.push(sp(0, OPEN));
    lifts.length = n;
  });

  const openIndexRef = useRef(openIndex);
  useLayoutEffect(() => {
    openIndexRef.current = openIndex;
  });

  const paint = useCallback(() => {
    const { cardH: H, stageH: SH, n: count, reduced: red } = geo.current;
    const s = springs.current;
    const p = s.p.x;
    const o = s.o.x;
    const peek = lerp(PEEK, FAN_PEEK, s.f.x);
    const deep = Math.min(count - 1, 2);
    // A little above centre, leaving room for the fan to grow upward.
    const baseY = (H + GAP + PANEL_H - (H + PEEK * deep)) * 0.46 + PEEK * deep + FAN_PEEK * deep * 0.25;
    const pocketY = SH - POCKET + 4;
    for (let i = 0; i < count; i++) {
      const el = cardEls.current[i];
      if (!el) continue;
      const r = i - p;
      // Closed pose: behind cards step up and shrink; passed cards slide into the pocket.
      let y: number;
      let sc: number;
      let op = 1;
      if (r >= 0) {
        const k = Math.min(r, 3);
        y = baseY - k * peek;
        sc = 1 - 0.045 * k;
        if (r > 2) op = clamp(3 - r, 0, 1);
      } else {
        const t = Math.min(1, -r);
        y = lerp(baseY, pocketY, t) + Math.max(0, -r - 1) * 5;
        sc = lerp(1, 0.9, t);
      }
      // Open: the lifted card rises to the top, the rest tuck into the pocket.
      const l = s.lift[i]?.x ?? 0;
      const tuck = o * (1 - l);
      y = lerp(y, pocketY, tuck);
      sc = lerp(sc, 0.9, tuck);
      op = lerp(op, 1, tuck);
      y = lerp(y, s.pull.x, l);
      sc = lerp(sc, 1, l);
      if (red) op = op > 0.5 ? 1 : 0;
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
      el.style.opacity = op.toFixed(3);
      const shade = el.querySelector<HTMLElement>("[data-shade]");
      if (shade) shade.style.opacity = (0.6 + 0.4 * l).toFixed(3);
    }
    if (panel.current) {
      panel.current.style.opacity = o.toFixed(3);
      panel.current.style.transform = `translate3d(0, ${((1 - o) * 18 + Math.max(0, s.pull.x) * 0.6).toFixed(2)}px, 0)`;
    }
  }, []);

  const kickRef = useRef<() => void>(() => {});
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const all = () => {
      const s = springs.current;
      return [s.p, s.f, s.o, s.pull, ...s.lift];
    };
    const frame = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      let moving = false;
      for (const x of all()) {
        const next = stepSpring(x, x.to, dt, x.cfg);
        x.x = next.x;
        x.v = next.v;
        if (isSettled(x, x.to, x.cfg)) {
          x.x = x.to;
          x.v = 0;
        } else moving = true;
      }
      paint();
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    kickRef.current = () => {
      if (geo.current.reduced) {
        for (const x of all()) {
          x.x = x.to;
          x.v = 0;
        }
        paint();
        return;
      }
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    return () => {
      cancelAnimationFrame(raf);
      kickRef.current = () => {};
    };
  }, [paint]);
  const kick = useCallback(() => kickRef.current(), []);

  // Measure the stage width: every printed detail on the cards is sized from it.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setW(el.clientWidth || 304);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // State → spring targets. Paint once after every render too, so geometry changes land without motion.
  const dragging = useRef(false);
  useLayoutEffect(() => {
    const s = springs.current;
    if (!dragging.current) s.p.to = front;
    s.o.to = open ? 1 : 0;
    if (open) s.f.to = 0;
    s.lift.forEach((x, i) => (x.to = i === openIndex ? 1 : 0));
    paint();
    kick();
  });

  const focusCard = (i: number) => requestAnimationFrame(() => cardEls.current[i]?.focus({ preventScroll: true }));
  const say = (i: number, how: "front" | "open" | "closed") => {
    const c = cards[i];
    if (!c) return;
    setAnnounce(how === "open" ? `${c.issuer} ${c.product} open. ${c.balanceLabel} ${money.format(c.balance)}.` : how === "closed" ? `Back to the stack, ${c.issuer} in front.` : `${c.issuer} ${c.product}, ${i + 1} of ${n}.`);
  };

  const setOpen = (i: number | null) => {
    const c = i == null ? null : (cards[i] ?? null);
    setOpenId(c?.id ?? null);
    if (c) {
      setOpenSeq((k) => k + 1);
      setShownId(c.id);
    }
    onOpenChange?.(c);
  };

  const go = (i: number, moveFocus: boolean) => {
    const to = clamp(i, 0, n - 1);
    if (to === front && !open) return;
    setIndex(to);
    if (open) setOpen(to);
    say(to, open ? "open" : "front");
    if (moveFocus) focusCard(to);
  };

  const choose = (i: number) => {
    if (open && i === openIndex) {
      setOpen(null);
      say(i, "closed");
      return;
    }
    setIndex(i);
    setOpen(i);
    say(i, "open");
    if (i !== front) focusCard(i);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowRight") go(i + 1, true);
    else if (k === "ArrowUp" || k === "ArrowLeft") go(i - 1, true);
    else if (k === "Home") go(0, true);
    else if (k === "End") go(n - 1, true);
    else if (k === "Escape" && open) {
      setOpen(null);
      say(i, "closed");
    } else return;
    e.preventDefault();
  };

  // Drag: vertical moves on the stage cycle cards (closed) or pull the open card down (open).
  const drag = useRef<{ id: number; y0: number; x0: number; p0: number; samples: { x: number; t: number }[]; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // A drag that ended without a click (pointercancel, release off the card) must not eat the next press.
    swallowClick.current = false;
    // Only the cards are handles: the activity panel and the empty stage leave touch scrolling to the page.
    if (e.button !== 0 || !(e.target as Element).closest("[data-wallet-card]")) return;
    drag.current = { id: e.pointerId, y0: e.clientY, x0: e.clientX, p0: springs.current.p.x, samples: [{ x: e.clientY, t: e.timeStamp }], moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y0;
    if (!d.moved) {
      if (Math.abs(dy) < DRAG_SLOP || Math.abs(dy) < Math.abs(e.clientX - d.x0)) return;
      d.moved = true;
      dragging.current = true;
      stage.current?.setPointerCapture(e.pointerId);
    }
    d.samples.push({ x: e.clientY, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    const s = springs.current;
    if (geo.current.reduced) return;
    if (openIndexRef.current >= 0) {
      const pull = dy >= 0 ? dy : -rubberBand(-dy, 24);
      s.pull.x = s.pull.to = pull;
      s.pull.v = 0;
    } else {
      const H = geo.current.cardH * 0.85;
      const raw = d.p0 + dy / H;
      const lo = 0;
      const hi = geo.current.n - 1;
      const p = raw < lo ? lo - rubberBand((lo - raw) * H, 36) / H : raw > hi ? hi + rubberBand((raw - hi) * H, 36) / H : raw;
      s.p.x = s.p.to = p;
      s.p.v = 0;
    }
    paint();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || !d.moved) {
      dragging.current = false;
      return;
    }
    swallowClick.current = true;
    dragging.current = false;
    const vy = releaseVelocity(d.samples, e.timeStamp); // px per ms
    const s = springs.current;
    const dy = e.clientY - d.y0;
    if (openIndexRef.current >= 0) {
      const i = openIndexRef.current;
      s.pull.to = 0;
      s.pull.v = vy * 1000;
      if (dy > 72 || vy > 0.6) {
        setOpen(null);
        say(i, "closed");
      }
      kick();
      return;
    }
    const H = geo.current.cardH * 0.85;
    s.p.v = (vy * 1000) / H;
    // Land where the throw projects, one card at most from where the drag started.
    const projected = s.p.x + (vy * 180) / H;
    const to = clamp(Math.round(clamp(projected, d.p0 - 1, d.p0 + 1)), 0, geo.current.n - 1);
    if (to !== front) {
      setIndex(to);
      say(to, "front");
      focusCard(to);
    } else s.p.to = front;
    kick();
  };

  const onEnter = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || open) return;
    springs.current.f.to = 1;
    kick();
  };
  const onLeave = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    springs.current.f.to = 0;
    kick();
  };

  const rows = openCard?.activity.slice(0, ROWS) ?? [];

  return (
    <section data-slot="wallet-stack" aria-labelledby={`${uid}-label`} className={cn("mx-auto w-[min(100%,19rem)]", className)} style={style}>
      <div className="mb-3 flex h-8 items-center justify-between gap-3">
        <h3 id={`${uid}-label`} className="truncate text-[15px] font-semibold tracking-tight">
          {label}
        </h3>
        {open ? (
          <button
            type="button"
            onClick={() => {
              const i = openIndex;
              setOpen(null);
              say(i, "closed");
              // This button goes away with the open state: focus moves to the card that was open.
              focusCard(i);
            }}
            className={cn("inline-flex h-8 items-center gap-1 rounded-full border bg-background px-3 text-[13px] font-medium shadow-xs transition-colors hover:bg-muted", focusRing)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 12.5V3.5M4 7.5l4-4 4 4" />
            </svg>
            Stack
          </button>
        ) : (
          <span className="flex items-center gap-1.5" aria-hidden="true">
            {cards.map((c, i) => (
              <span key={c.id} className={cn("h-1.5 rounded-full transition-[width,background-color] duration-200", i === front ? "w-4 bg-foreground" : "w-1.5 bg-muted-foreground/40")} />
            ))}
          </span>
        )}
      </div>
      <div
        ref={stage}
        role="group"
        aria-labelledby={`${uid}-label`}
        aria-describedby={hintId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        onClickCapture={(e) => {
          if (!swallowClick.current) return;
          swallowClick.current = false;
          e.stopPropagation();
          e.preventDefault();
        }}
        className="relative w-full overflow-hidden select-none"
        style={{ height: stageH }}
      >
        <span id={hintId} className="sr-only">
          Arrow keys bring the next or previous card to the front. Enter opens a card&apos;s activity; Escape puts it back.
        </span>
        {cards.map((c, i) => {
          const isOpen = i === openIndex;
          return (
            <button
              key={c.id}
              ref={(el) => {
                cardEls.current[i] = el;
              }}
              type="button"
              data-wallet-card=""
              tabIndex={i === front ? 0 : -1}
              aria-expanded={isOpen}
              aria-controls={panelId}
              aria-label={`${c.issuer} ${c.product} ending in ${c.last4}, ${i + 1} of ${n}, ${c.balanceLabel.toLowerCase()} ${money.format(c.balance)}`}
              onClick={() => choose(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn("absolute top-0 left-0 block origin-top will-change-transform", open ? "touch-none" : "touch-pan-x", focusRing)}
              style={{ width: w, height: cardH, zIndex: n - i, borderRadius: w * 0.042 }}
            >
              <span data-shade="" aria-hidden="true" className="absolute inset-0 rounded-[inherit] shadow-[0_2px_4px_rgb(0_0_0/0.1),0_18px_30px_-16px_rgb(0_0_0/0.5)]" />
              <CardFace card={c} />
            </button>
          );
        })}
        <div
          ref={panel}
          id={panelId}
          inert={!open}
          aria-hidden={!open || undefined}
          className="absolute inset-x-0 opacity-0"
          style={{ top: cardH + GAP, height: PANEL_H }}
        >
          {openCard && (
            <div>
              <div className="flex h-[52px] items-baseline justify-between gap-3 border-b pb-2">
                <span className="truncate text-[13px] text-muted-foreground">{openCard.balanceLabel}</span>
                <TickNumber value={open ? openCard.balance : 0} format={(v) => money.format(v)} ms={520} className="text-[22px] font-semibold tracking-tight" />
              </div>
              <ul key={`${openCard.id}-${openSeq}`} aria-label={`Latest activity on ${openCard.issuer}`}>
                {rows.map((t, k) => (
                  <li
                    key={t.id}
                    className="flex h-[46px] items-center gap-3 [animation:su-wallet-stack-row_360ms_var(--su-ease-out,ease-out)_both]"
                    style={{ animationDelay: `${120 + k * 55}ms` }}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">{t.icon ?? <KindGlyph kind={t.kind ?? "shop"} />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{t.title}</span>
                      <span className="block truncate text-[12px] text-muted-foreground">{t.detail}</span>
                    </span>
                    <span className={cn("shrink-0 text-[13.5px] font-medium tabular-nums", t.amount > 0 && "text-emerald-700 dark:text-emerald-400")}>
                      {t.amount > 0 ? "+" : "−"}
                      {money.format(Math.abs(t.amount))}
                    </span>
                  </li>
                ))}
                {rows.length === 0 && <li className="py-6 text-center text-[13px] text-muted-foreground">No activity yet.</li>}
              </ul>
            </div>
          )}
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </section>
  );
}

export default WalletStack;

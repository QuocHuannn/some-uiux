"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/**
 * Cart Fly. Three parts: <CartFly> owns the total and the flights in progress, <CartFlyTarget> is where they land
 * (a cart, or any counter that collects things), <CartFlyAdd> is the button on each product. A press counts at once
 * and, when both ends are visible, launches one fixed, aria-hidden copy of the product picture that travels to the
 * target in a single transform per frame; the target's badge only counts copies that have arrived.
 */

import { createContext, useCallback, useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode, type Ref, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Odometer, createSpring, prefersReducedMotion, type SpringConfig, type SpringHandle } from "@/lib/some-uiux/motion";
import { buttonClass, type ButtonSize } from "../button";

export interface CartFlyAddEvent {
  name?: string;
  quantity: number;
  /** The picture that flew, when there was one. */
  image?: string;
  /** The total after this add. */
  count: number;
}

export interface CartFlyProps {
  /** Controlled total. */
  count?: number;
  /** Starting total when you leave `count` out. Default 0. */
  defaultCount?: number;
  /** The new total, at once on press (the badge only catches up when the copy lands). */
  onCountChange?: (count: number) => void;
  /** Once per add, as the copy takes off. */
  onAdd?: (event: CartFlyAddEvent) => void;
  /** Words for a number, reused by the target's name and by `announce`. Default "no items" / "1 item" / "4 items". */
  countLabel?: (count: number) => string;
  /** Builds the polite message sent on each press. Default "Added Ink bottle. 4 items in your cart." */
  announce?: (name: string | undefined, count: number, countLabel: string) => string;
  children: ReactNode;
}

interface Flight {
  id: number;
  src?: string;
  from: DOMRect;
  radius: number;
  quantity: number;
}

interface CartFlyContextValue {
  /** What the badge reads: the total minus copies still on their way. */
  landed: number;
  countLabel: (count: number) => string;
  target: RefObject<HTMLElement | null>;
  setTarget: (el: HTMLElement | null) => void;
  catchRef: RefObject<(() => void) | null>;
  launch: (opts: { source: HTMLElement | null; image?: string; name?: string; quantity: number }) => void;
}

const CartFlyContext = createContext<CartFlyContextValue | null>(null);

function useCartFly(part: string) {
  const ctx = useContext(CartFlyContext);
  if (!ctx) throw new Error(`<${part}> must be inside <CartFly>.`);
  return ctx;
}

const defaultCountLabel = (n: number) => (n === 0 ? "no items" : n === 1 ? "1 item" : `${n} items`);
const defaultAnnounce = (name: string | undefined, _count: number, label: string) => `${name ? `Added ${name}` : "Added"}. ${label[0]?.toUpperCase()}${label.slice(1)} in your cart.`;

const onScreen = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;

export function CartFly({ count, defaultCount = 0, onCountChange, onAdd, countLabel = defaultCountLabel, announce = defaultAnnounce, children }: CartFlyProps) {
  const [inner, setInner] = useState(defaultCount);
  const total = count ?? inner;
  const [flights, setFlights] = useState<Flight[]>([]);
  // Quantities still in the air: the badge shows the total minus these.
  const [pending, setPending] = useState(0);
  const landed = Math.max(0, total - pending);
  const [said, setSaid] = useState("");
  const target = useRef<HTMLElement | null>(null);
  const catchRef = useRef<(() => void) | null>(null);
  const totalRef = useRef(total);
  const nextId = useRef(1);
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the portal needs document.body, which exists only after mount
  useEffect(() => setMounted(true), []);
  useLayoutEffect(() => {
    totalRef.current = total;
  }, [total]);

  const launch = useCallback<CartFlyContextValue["launch"]>(
    ({ source, image, name, quantity }) => {
      const next = totalRef.current + quantity;
      totalRef.current = next;
      if (count === undefined) setInner(next);
      onCountChange?.(next);
      setSaid(announce(name, next, countLabel(next)));

      const img = source instanceof HTMLImageElement ? source : source?.querySelector("img");
      const src = image ?? (img ? img.currentSrc || img.src : undefined);
      onAdd?.({ name, quantity, image: src, count: next });
      const from = source?.getBoundingClientRect();
      const to = target.current?.getBoundingClientRect();
      // No copy without a visible source and target, in a background tab or with reduced motion; catch immediately.
      if (!source || !from || !to || !src || prefersReducedMotion() || document.visibilityState === "hidden" || !onScreen(from) || !onScreen(to)) {
        catchRef.current?.();
        return;
      }
      const radius = parseFloat(getComputedStyle(source).borderTopLeftRadius) || 0;
      // A small dip on the source. Animating `scale` (not `transform`) keeps any transform the page set on it.
      source.animate?.([{ scale: "1" }, { scale: "0.97", offset: 0.35 }, { scale: "1" }], { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" });
      setPending((p) => p + quantity);
      setFlights((f) => [...f, { id: nextId.current++, src, from, radius, quantity }]);
    },
    [count, onCountChange, onAdd, announce, countLabel],
  );

  const land = useCallback((f: Flight) => {
    setPending((p) => Math.max(0, p - f.quantity));
    catchRef.current?.();
  }, []);
  const finish = useCallback((id: number) => setFlights((all) => all.filter((x) => x.id !== id)), []);

  const setTarget = useCallback((el: HTMLElement | null) => {
    target.current = el;
  }, []);
  const value = useMemo<CartFlyContextValue>(() => ({ landed, countLabel, target, setTarget, catchRef, launch }), [landed, countLabel, setTarget, launch]);

  return (
    <CartFlyContext.Provider value={value}>
      {children}
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {said}
      </span>
      {mounted &&
        flights.length > 0 &&
        createPortal(
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
            {flights.map((f) => (
              <FlightCopy key={f.id} flight={f} target={target} onLand={land} onDone={finish} />
            ))}
          </div>,
          document.body,
        )}
    </CartFlyContext.Provider>
  );
}

/* ── The flight ────────────────────────────────────────────────────────────────────────────────────────────────────── */

const TILE = 28;
const CATCH_AT = 0.9;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const bez = (a: number, b: number, c: number, d: number, t: number) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

/**
 * A copy in flight. Position is a cubic Bézier from the source centre to the target centre with both control points
 * raised by `lift`, so the path rises before it descends. The target rect is re-read each frame (it may scroll).
 */
function FlightCopy({ flight, target, onLand, onDone }: { flight: Flight; target: RefObject<HTMLElement | null>; onLand: (f: Flight) => void; onDone: (id: number) => void }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    const { from } = flight;
    const sx = from.left + from.width / 2;
    const sy = from.top + from.height / 2;
    const side = Math.min(from.width, from.height);
    const firstTo = target.current?.getBoundingClientRect();
    const dist = firstTo ? Math.hypot(firstTo.left + firstTo.width / 2 - sx, firstTo.top + firstTo.height / 2 - sy) : 400;
    // Duration from distance, clamped to 560–880ms.
    const duration = Math.min(880, Math.max(560, 500 + dist * 0.34));
    let elapsed = 0;
    let last = performance.now();
    let caught = false;
    let raf = 0;
    const frame = (now: number) => {
      // Capped step, so a frame after a long pause (a background tab) does not skip the trip.
      elapsed += Math.min(64, now - last);
      last = now;
      const t = Math.min(1, elapsed / duration);
      const to = target.current?.getBoundingClientRect() ?? firstTo;
      const tx = to ? to.left + to.width / 2 : sx;
      const ty = to ? to.top + to.height / 2 : sy;
      const lift = Math.min(140, 48 + dist * 0.22);
      const p = easeInOut(t);
      const x = bez(sx, sx + (tx - sx) * 0.12, tx, tx, p);
      const y = bez(sy, sy - lift, Math.min(sy, ty) - lift * 0.9, ty, p);
      // clip-path inset to a centred square over the first 30%; scale toward TILE px on an ease-out.
      const crop = easeOut(t / 0.3);
      const insetX = ((from.width - side) / 2) * crop;
      const insetY = ((from.height - side) / 2) * crop;
      const scale = 1 + (TILE / side - 1) * easeOut(t * 1.35);
      // +4% scale bump during the first 18%.
      const pop = 1 + 0.04 * Math.sin(Math.min(1, t / 0.18) * Math.PI);
      // ±7° rotation, sign from the horizontal direction, back to 0° by 85%.
      const tilt = (tx > sx ? 1 : -1) * 7 * Math.sin(Math.min(1, t / 0.85) * Math.PI);
      const radius = flight.radius + (side * 0.24 - flight.radius) * crop;
      node.style.transform = `translate3d(${x - from.width / 2}px, ${y - from.height / 2}px, 0) scale(${scale * pop}) rotate(${tilt}deg)`;
      node.style.clipPath = `inset(${insetY}px ${insetX}px round ${radius}px)`;
      node.style.opacity = String(t < 0.94 ? 1 : 1 - (t - 0.94) / 0.06);
      if (!caught && t >= CATCH_AT) {
        caught = true;
        onLand(flight);
      }
      if (t >= 1) return onDone(flight.id);
      raf = requestAnimationFrame(frame);
    };
    frame(last);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      ref={el}
      className="absolute top-0 left-0 origin-center will-change-transform"
      style={{ width: flight.from.width, height: flight.from.height, filter: "drop-shadow(0 6px 10px rgb(0 0 0 / 0.18))" }}
    >
      {/* Same URL as the card's own <img> (currentSrc), so the browser has it already. */}
      <img src={flight.src} alt="" draggable={false} className="size-full object-cover" />
    </div>
  );
}

/* ── The cart ──────────────────────────────────────────────────────────────────────────────────────────────────────── */

export interface CartFlyTargetProps {
  /** Visible word after the icon ("Basket"). The accessible name comes from `accessibleName`, with or without it. */
  label?: ReactNode;
  /** Builds the name from `countLabel(landed)`. Default `Cart, ${label}`. */
  accessibleName?: (countLabel: string) => string;
  /** 20px icon; scaled with transform-origin bottom on a catch. Default a basket. */
  icon?: ReactNode;
  /** With it, the target renders as a <button>; without it, as a span with role="img" and the same name. */
  onClick?: () => void;
  /** Spread onto that <button> (for example aria-expanded and aria-controls of your drawer). */
  buttonProps?: ButtonHTMLAttributes<HTMLButtonElement>;
  ref?: Ref<HTMLButtonElement>;
  className?: string;
}

const BasketIcon = () => (
  <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8h14l-1.4 7.2a1.6 1.6 0 0 1-1.57 1.3H5.97a1.6 1.6 0 0 1-1.57-1.3z" />
    <path d="M6.5 8 9 3.5M13.5 8 11 3.5M8 11.25v2.25M12 11.25v2.25" />
  </svg>
);

const CATCH: SpringConfig = { stiffness: 520, damping: 16, rest: 0.001 };

export function CartFlyTarget({ label, accessibleName = (c) => `Cart, ${c}`, icon, onClick, buttonProps, ref, className }: CartFlyTargetProps) {
  const { landed, countLabel, setTarget, catchRef } = useCartFly("CartFlyTarget");
  const box = useRef<HTMLElement | null>(null);
  useImperativeHandle(ref, () => box.current as HTMLButtonElement, []);
  useLayoutEffect(() => {
    setTarget(box.current);
    return () => setTarget(null);
  }, [setTarget, onClick === undefined]); // eslint-disable-line react-hooks/exhaustive-deps
  const iconBox = useRef<HTMLSpanElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  const springs = useRef<{ dip: SpringHandle; squash: SpringHandle; rock: SpringHandle; pop: SpringHandle } | null>(null);
  const side = useRef(1);

  useEffect(() => {
    const write = () => {
      const s = springs.current;
      const i = iconBox.current;
      if (!s || !i) return;
      i.style.transform = `translateY(${s.dip.value}px) rotate(${s.rock.value}deg) scale(${1 + s.squash.value * 0.6}, ${1 - s.squash.value})`;
      if (badge.current) badge.current.style.scale = String(1 + s.pop.value);
    };
    const make = () => createSpring(0, { config: CATCH, onUpdate: write });
    springs.current = { dip: make(), squash: make(), rock: make(), pop: make() };
    // Each catch adds to the springs' current velocity instead of resetting them, so overlapping catches accumulate.
    catchRef.current = () => {
      const s = springs.current;
      if (!s || prefersReducedMotion()) return;
      side.current = -side.current;
      s.dip.set(0, { velocity: s.dip.velocity + 70 });
      s.squash.set(0, { velocity: s.squash.velocity + 2.2 });
      s.rock.set(0, { velocity: s.rock.velocity + 90 * side.current });
      s.pop.set(0, { velocity: s.pop.velocity + 4 });
    };
    return () => {
      catchRef.current = null;
      for (const s of Object.values(springs.current ?? {})) s.stop();
    };
  }, [catchRef]);

  const spoken = accessibleName(countLabel(landed));
  const content = (
    <>
      <span ref={iconBox} className="relative grid size-5 origin-bottom place-items-center [&_svg]:size-5">
        {icon ?? <BasketIcon />}
      </span>
      {label && <span className="text-[13.5px] font-medium">{label}</span>}
      {/* The outer span appears with the first item; the inner one takes the pop of every catch. */}
      <span
        aria-hidden="true"
        data-on={landed > 0 ? "" : undefined}
        className={cn(
          "absolute -top-1 left-[22px] origin-bottom-left",
          "scale-50 opacity-0 transition-[opacity,scale] duration-(--su-dur-slow) ease-(--su-ease-spring,cubic-bezier(.34,1.56,.64,1)) data-on:scale-100 data-on:opacity-100",
          "motion-reduce:scale-100 motion-reduce:transition-opacity",
        )}
      >
        <span
          ref={badge}
          className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[color:var(--su-accent,var(--primary))] px-1 text-[11px] leading-none font-semibold text-[color:var(--su-accent-foreground,var(--primary-foreground))] tabular-nums shadow-[0_0_0_2px_var(--su-cart-fly-ring,var(--background))]"
        >
          <Odometer value={landed} />
        </span>
      </span>
    </>
  );
  const shared = "relative inline-flex h-9 flex-none items-center gap-2 rounded-full px-2.5 text-foreground";
  if (onClick)
    return (
      <button
        {...buttonProps}
        ref={(node) => {
          box.current = node;
        }}
        type="button"
        aria-label={spoken}
        onClick={onClick}
        className={cn(shared, "cursor-pointer transition-colors duration-(--su-dur-fast) hover:bg-muted", focusRing, className)}
      >
        {content}
      </button>
    );
  return (
    <span
      ref={(node) => {
        box.current = node;
      }}
      role="img"
      aria-label={spoken}
      className={cn(shared, className)}
    >
      {content}
    </span>
  );
}

/* ── The add button ────────────────────────────────────────────────────────────────────────────────────────────────── */

export interface CartFlyAddProps {
  /** Product name. Appended to the button's accessible name after a comma, and passed to `announce`. */
  name?: string;
  /** URL of the picture that travels. Default: currentSrc of the <img> in (or being) the source. */
  image?: string;
  /** Start element. Default: look up `[data-su-cart-fly-item]` from the button, take its `[data-su-cart-fly-image]`; fall back to the button. */
  sourceRef?: RefObject<HTMLElement | null>;
  /** Added to the total per press. Default 1. */
  quantity?: number;
  /** Resting face. Default "Add to cart". */
  label?: string;
  /** Face shown after a press (and while `added`). Default "In your cart". */
  doneLabel?: string;
  /** Milliseconds before the face returns to rest. Default 1500. */
  confirmFor?: number;
  /** Maps to the kit Button: "solid" = primary, "outline" = secondary. Default "solid". */
  variant?: "solid" | "outline";
  size?: ButtonSize;
  /** Runs on each accepted press; update your own line items here. */
  onAdd?: () => void;
  /** Already collected and only one is allowed (a saved story, a one-per-customer item): the done face stays and
   *  presses do nothing. The button stays focusable (aria-disabled), so focus is never dropped when it turns on. */
  added?: boolean;
  /** Native disabled (e.g. out of stock). */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function CartFlyAdd({
  name,
  image,
  sourceRef,
  quantity = 1,
  label = "Add to cart",
  doneLabel = "In your cart",
  confirmFor = 1500,
  variant = "solid",
  size = "md",
  onAdd,
  added = false,
  disabled,
  className,
  style,
}: CartFlyAddProps) {
  const { launch } = useCartFly("CartFlyAdd");
  const self = useRef<HTMLButtonElement>(null);
  // `round` restarts the tick when a press lands during the confirmation; 0 means at rest.
  const [round, setRound] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const press = () => {
    if (disabled || added) return;
    const btn = self.current;
    const source = sourceRef?.current ?? btn?.closest("[data-su-cart-fly-item]")?.querySelector<HTMLElement>("[data-su-cart-fly-image]") ?? btn ?? null;
    launch({ source, image, name, quantity });
    onAdd?.();
    setRound((r) => r + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setRound(0), confirmFor);
  };

  const done = added || round > 0;
  return (
    <button
      ref={self}
      type="button"
      disabled={disabled}
      aria-label={name ? `${added ? doneLabel : label}, ${name}` : added ? doneLabel : label}
      aria-disabled={added || undefined}
      onClick={press}
      data-done={done ? "" : undefined}
      className={buttonClass(variant === "solid" ? "primary" : "secondary", size, false, cn(added ? "cursor-default not-disabled:active:scale-100" : "not-disabled:active:scale-[.96]", className))}
      style={style}
    >
      {/* The two faces are stacked in the same grid area, which sizes to the wider one. They are aria-hidden; the
          button's aria-label carries the name, so it does not change mid-press. */}
      <span aria-hidden="true" className="grid items-center">
        <span
          className={cn(
            "col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-[opacity,translate,filter] duration-(--su-dur) ease-(--su-ease-out)",
            done ? "-translate-y-1 opacity-0 blur-[2px]" : "opacity-100",
            "motion-reduce:translate-y-0 motion-reduce:blur-none",
          )}
        >
          {label}
        </span>
        <span
          className={cn(
            "col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-[opacity,translate,filter] duration-(--su-dur) ease-(--su-ease-out)",
            done ? "opacity-100" : "translate-y-1 opacity-0 blur-[2px]",
            "motion-reduce:translate-y-0 motion-reduce:blur-none",
          )}
        >
          <svg key={round} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
            <path d="m3.5 8.5 3 3 6-7" pathLength={1} className={cn("[stroke-dasharray:1]", done && "motion-safe:animate-[su-cart-fly-tick_280ms_var(--su-ease-out)_80ms_both]")} />
          </svg>
          {doneLabel}
        </span>
      </span>
    </button>
  );
}

export default CartFly;

"use client";
/** @registry name="agent-shopping-panel" type="ui" title="Agent Shopping Panel" description="A side panel where a shopping agent searches the catalogue and answers with product cards you add to the cart, an inline option picker, the cart with quantities and an order to confirm." */
// Adapted from vercel/shop (MIT, © 2025 Vercel, Inc.) components/agent/agent-panel.tsx, components/agent/shopping-results.tsx,
// components/agent/chat-message.tsx and components/agent/thinking.tsx @ed8afb2.

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { OrderCard } from "@/components/ui/some-uiux/order-card/order-card";
import { ThinkingState, type ThinkingStatus, type ThinkingStep } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import { BackGlyph, CheckGlyph, ChevronGlyph, CrossGlyph, SparkGlyph, formatMoney } from "@/lib/some-uiux/answer-card";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";

/* ── Types ── */

export interface ShoppingOption {
  /** "Colour", "Size". */
  name: string;
  values: { value: string; available?: boolean; /** A CSS colour: the value shows as a swatch. */ swatch?: string }[];
}

export interface ShoppingProduct {
  id: string;
  name: string;
  /** One line under the name: a material, a size, a detail. */
  subtitle?: string;
  price: number;
  /** The price before a sale, struck through. */
  compareAt?: number;
  rating?: number;
  reviews?: number;
  /** A short tag on the picture: "Best match", "New". */
  badge?: string;
  /** A picture URL. */
  image?: string;
  /** Any node as the picture, e.g. a drawing. Wins over `image`. */
  media?: ReactNode | ((selection: Record<string, string>) => ReactNode);
  /** Options to choose before adding, e.g. colour and size. Without them Add to cart adds at once. */
  options?: ShoppingOption[];
  /** False shows the card as sold out. Default true. */
  available?: boolean;
}

export interface ShoppingCartLine {
  id: string;
  name: string;
  /** "Sage · M". */
  variant?: string;
  price: number;
  quantity: number;
  image?: string;
  media?: ReactNode;
}

export type ShoppingMessage =
  | { id: string; role: "user"; text: string }
  | {
      id: string;
      role: "assistant";
      /** Default "done". */
      status?: "thinking" | "streaming" | "done" | "stopped" | "error";
      /** What the agent did before answering: searches, stock checks. */
      steps?: ThinkingStep[];
      text?: ReactNode;
      /** Results shown as a row of cards. */
      products?: ShoppingProduct[];
      /** Shows the cart, editable, under the text. */
      cart?: boolean;
      /** Shows an order to confirm: `items` as they were ordered, or the live cart while it is the latest answer. */
      checkout?: { items?: ShoppingCartLine[]; /** 0 reads "Free". */ shipping?: number; submitted?: boolean; orderId?: string; note?: ReactNode };
      /** Shown in red under the text, with Try again when `onRetry` is set. */
      error?: string;
    };

export interface AgentShoppingPanelProps {
  messages: ShoppingMessage[];
  /** A turn is running: the send button becomes Stop. */
  busy?: boolean;
  onSend: (text: string) => void;
  onStop?: () => void;
  /** Retries the last turn after an error. */
  onRetry?: () => void;
  cart: ShoppingCartLine[];
  /** Adds a product with its chosen options. A promise keeps that button busy; a rejection shows the reason. */
  onAddToCart: (product: ShoppingProduct, selection: Record<string, string>) => void | Promise<unknown>;
  onQuantityChange?: (lineId: string, quantity: number) => void;
  onRemove?: (lineId: string) => void;
  /** Opens the product in the store. Makes the product name a link. */
  onOpenProduct?: (product: ShoppingProduct) => void;
  /** Places the order shown in a checkout message. A promise keeps the button busy. */
  onPlaceOrder?: () => void | Promise<unknown>;
  /** Shows a Clear button that starts over. */
  onClear?: () => void;
  /** Shows a close button. */
  onClose?: () => void;
  /** Default "Shopping assistant". */
  title?: string;
  /** Default "Finds products and fills your cart". */
  subtitle?: string;
  /** First message while the conversation is empty. */
  greeting?: ReactNode;
  /** One-tap requests under the greeting. */
  suggestions?: string[];
  /** Default "Ask for a product…". */
  placeholder?: string;
  /** ISO code. Default "USD". */
  currency?: string;
  locale?: string;
  /** Lines of the cart before a checkout message reads "Show n more". Default 4. */
  maxCartLines?: number;
  /** The most of one line the cart's + allows. Default 10. */
  maxQuantity?: number;
  className?: string;
  style?: CSSProperties;
}

/* ── Pieces ── */

const initials = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function Picture({ name, image, media, className }: { name: string; image?: string; media?: ReactNode; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (media) return <span className={cn("block overflow-hidden [&>*]:size-full", className)}>{media}</span>;
  if (image && !broken)
    return (
      // A plain img: the source is data from the agent, any host, so next/image config cannot be assumed.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" loading="lazy" draggable={false} onError={() => setBroken(true)} className={cn("object-cover", className)} />
    );
  return (
    <span aria-hidden="true" className={cn("grid place-items-center bg-muted text-[13px] font-semibold text-muted-foreground", className)}>
      {initials(name)}
    </span>
  );
}

const mediaOf = (p: ShoppingProduct, selection: Record<string, string>) => (typeof p.media === "function" ? p.media(selection) : p.media);
const firstSelection = (p: ShoppingProduct) => Object.fromEntries((p.options ?? []).map((o) => [o.name, (o.values.find((v) => v.available !== false) ?? o.values[0])?.value ?? ""]));
const variantText = (p: ShoppingProduct, s: Record<string, string>) => (p.options ?? []).map((o) => s[o.name]).filter(Boolean).join(" · ");

const ARROW = cn(
  "grid size-7 place-items-center rounded-full border bg-background text-foreground transition-colors duration-(--su-dur-fast) hover:bg-accent aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-background pointer-coarse:size-9",
  focusRing,
);

/** A row of cards on native scroll-snap; the arrows and the arrow keys (on the row) step one card. */
function ResultRow({ label, children }: { label: string; children: ReactNode[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const sync = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setEdge((e) => (e.start === start && e.end === end ? e : { start, end }));
  }, []);
  useEffect(() => {
    sync();
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [sync, children.length]); // more results widen the track, not its box
  const step = (dir: 1 | -1) => {
    const el = track.current;
    const first = el?.firstElementChild;
    if (!el || !first) return;
    el.scrollBy({ left: dir * (first.getBoundingClientRect().width + 10), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") step(e.key === "ArrowRight" ? 1 : -1);
    else return;
    e.preventDefault();
  };
  const scrolls = !(edge.start && edge.end);
  return (
    <div className="flex flex-col gap-2">
      <ul
        ref={track}
        tabIndex={scrolls ? 0 : -1}
        aria-label={label}
        onScroll={sync}
        onKeyDown={onKeyDown}
        className={cn("-mx-1 flex snap-x snap-mandatory scroll-px-1 gap-2.5 overflow-x-auto overscroll-x-contain rounded-xl px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", focusRing)}
      >
        {children.map((c, i) => (
          <li key={i} className="min-w-0 flex-[0_0_calc((100%-0.625rem)/1.6)] snap-start @[26rem]/shop:flex-[0_0_calc((100%-1.25rem)/2.4)]">
            {c}
          </li>
        ))}
      </ul>
      {scrolls && (
        <div className="flex justify-end gap-1.5">
          <button type="button" aria-label="Previous results" aria-disabled={edge.start || undefined} onClick={() => !edge.start && step(-1)} className={ARROW}>
            <BackGlyph className="size-3.5" />
          </button>
          <button type="button" aria-label="More results" aria-disabled={edge.end || undefined} onClick={() => !edge.end && step(1)} className={ARROW}>
            <ChevronGlyph className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

/** Option values as a radio group of pills (or swatches); arrow keys move and choose. */
function OptionGroup({ option, value, onChange }: { option: ShoppingOption; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const group = useRef<HTMLDivElement>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const radios = [...(group.current?.querySelectorAll<HTMLElement>("[role=radio]") ?? [])];
    const at = Math.max(0, radios.indexOf(e.target as HTMLElement));
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (at + dir + radios.length) % radios.length;
    onChange(option.values[next].value);
    radios[next]?.focus();
  };
  const current = option.values.find((v) => v.value === value);
  return (
    <div className="flex flex-col gap-1.5">
      <p id={id} className="text-[12.5px] text-muted-foreground">
        {option.name}: <span className="font-medium text-foreground">{value}</span>
        {current?.available === false && " · sold out"}
      </p>
      <div ref={group} role="radiogroup" aria-labelledby={id} onKeyDown={onKeyDown} className="flex flex-wrap gap-1.5">
        {option.values.map((v) => {
          const on = v.value === value;
          const off = v.available === false;
          return v.swatch ? (
            <button
              key={v.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${v.value}${off ? ", sold out" : ""}`}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(v.value)}
              className={cn(
                "relative size-7 rounded-full transition-shadow duration-(--su-dur-fast) pointer-coarse:size-9",
                on ? "shadow-[0_0_0_2px_var(--card),0_0_0_3.5px_var(--foreground)]" : "hover:shadow-[0_0_0_2px_var(--card),0_0_0_3.5px_color-mix(in_srgb,var(--foreground)_30%,transparent)]",
                focusRing,
              )}
            >
              <span className="block size-full rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent)]" style={{ background: v.swatch }} />
              {off && (
                <svg viewBox="0 0 28 28" aria-hidden="true" className="absolute inset-0 size-full text-foreground/70">
                  <path d="M7 21 21 7" stroke="var(--card)" strokeWidth="4" strokeLinecap="round" />
                  <path d="M7 21 21 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              )}
            </button>
          ) : (
            <button
              key={v.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${v.value}${off ? ", sold out" : ""}`}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(v.value)}
              className={cn(
                "h-8 min-w-10 rounded-lg border px-2.5 text-[12.5px] transition-colors duration-(--su-dur-fast) pointer-coarse:h-10",
                on ? "border-foreground font-medium" : "border-border text-foreground/80 hover:border-foreground/40",
                off && "border-dashed text-muted-foreground line-through",
                focusRing,
              )}
            >
              {v.value}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type AddState = "idle" | "adding" | "added";

function useAdd(onAddToCart: AgentShoppingPanelProps["onAddToCart"], announce: (s: string) => void) {
  const [state, setState] = useState<Record<string, AddState>>({});
  const [error, setError] = useState<Record<string, string>>({});
  const timers = useRef(new Map<string, number>());
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const add = async (p: ShoppingProduct, selection: Record<string, string>) => {
    setState((s) => ({ ...s, [p.id]: "adding" }));
    setError((e) => ({ ...e, [p.id]: "" }));
    try {
      await onAddToCart(p, selection);
      setState((s) => ({ ...s, [p.id]: "added" }));
      const v = variantText(p, selection);
      announce(`Added ${p.name}${v ? `, ${v},` : ""} to the cart`);
      clearTimeout(timers.current.get(p.id));
      timers.current.set(
        p.id,
        window.setTimeout(() => setState((s) => ({ ...s, [p.id]: "idle" })), 1800),
      );
    } catch (err) {
      setState((s) => ({ ...s, [p.id]: "idle" }));
      setError((e) => ({ ...e, [p.id]: err instanceof Error ? err.message : "Could not add this to the cart." }));
    }
  };
  return { state, error, add };
}

function Results({
  products,
  money,
  onAddToCart,
  onOpenProduct,
  announce,
}: {
  products: ShoppingProduct[];
  money: (n: number) => string;
  onAddToCart: AgentShoppingPanelProps["onAddToCart"];
  onOpenProduct?: (p: ShoppingProduct) => void;
  announce: (s: string) => void;
}) {
  const [picking, setPicking] = useState<string | null>(null);
  // Closing the picker gives focus back to the card button that opened it.
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const closePicker = () => {
    const id = picking;
    setPicking(null);
    if (id) triggers.current.get(id)?.focus();
  };
  const [selection, setSelection] = useState<Record<string, Record<string, string>>>({});
  const { state, error, add } = useAdd(onAddToCart, announce);
  const pickerId = useId();
  const chosen = products.find((p) => p.id === picking);
  const selOf = (p: ShoppingProduct) => selection[p.id] ?? firstSelection(p);
  const chosenSel = chosen ? selOf(chosen) : {};
  const chosenAvailable = chosen ? (chosen.options ?? []).every((o) => o.values.find((v) => v.value === chosenSel[o.name])?.available !== false) : false;

  const addLabel = (p: ShoppingProduct) => (state[p.id] === "added" ? "Added" : "Add to cart");

  return (
    <div className="flex flex-col gap-2.5">
      <ResultRow label={`${products.length} ${products.length === 1 ? "result" : "results"}`}>
        {products.map((p) => {
          const sold = p.available === false;
          const hasOptions = !!p.options?.length;
          const open = picking === p.id;
          return (
            <article key={p.id} aria-label={p.name} className={cn("flex h-full flex-col overflow-hidden rounded-xl border bg-background transition-shadow duration-(--su-dur-fast)", open && "shadow-[0_0_0_1.5px_var(--foreground)]")}>
              <div className="relative">
                <Picture name={p.name} image={p.image} media={mediaOf(p, selOf(p))} className={cn("aspect-[5/4] w-full", sold && "opacity-60")} />
                {(p.badge || sold) && (
                  <span className="absolute top-2 left-2 inline-flex h-5 items-center rounded-[5px] bg-background/90 px-1.5 text-[11px] font-medium shadow-xs backdrop-blur-sm">{sold ? "Sold out" : p.badge}</span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-0.5 p-2.5">
                {onOpenProduct ? (
                  <button type="button" onClick={() => onOpenProduct(p)} className={cn("w-fit rounded-[4px] text-left text-[13px] leading-snug font-medium underline-offset-4 hover:underline", focusRing)}>
                    <span className="line-clamp-2">{p.name}</span>
                  </button>
                ) : (
                  <h4 className="line-clamp-2 text-[13px] leading-snug font-medium">{p.name}</h4>
                )}
                {p.subtitle && <p className="line-clamp-1 text-[12px] text-muted-foreground">{p.subtitle}</p>}
                <p className="flex flex-wrap items-baseline gap-x-1.5 text-[13px] tabular-nums">
                  <span className="font-semibold">{money(p.price)}</span>
                  {p.compareAt !== undefined && p.compareAt > p.price && (
                    <span className="text-[12px] text-muted-foreground line-through">
                      <span className="sr-only">was </span>
                      {money(p.compareAt)}
                    </span>
                  )}
                  {p.rating !== undefined && (
                    <span className="ml-auto text-[11.5px] text-muted-foreground">
                      <span aria-hidden="true">★ {p.rating.toFixed(1)}</span>
                      <span className="sr-only">{`Rated ${p.rating} out of 5${p.reviews ? ` from ${p.reviews} reviews` : ""}`}</span>
                    </span>
                  )}
                </p>
                <div className="mt-auto pt-2">
                  {hasOptions ? (
                    <Button
                      ref={(el) => {
                        if (el) triggers.current.set(p.id, el);
                        else triggers.current.delete(p.id);
                      }}
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      disabled={sold}
                      aria-expanded={open}
                      aria-controls={open ? pickerId : undefined}
                      aria-label={sold ? `${p.name}, sold out` : `${open ? "Hide" : "Choose"} options for ${p.name}`}
                      onClick={() => setPicking(open ? null : p.id)}
                    >
                      {sold ? "Sold out" : open ? "Hide options" : "Choose options"}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      disabled={sold}
                      loading={state[p.id] === "adding"}
                      icon={state[p.id] === "added" ? <CheckGlyph className="size-3.5" /> : undefined}
                      aria-label={sold ? `${p.name}, sold out` : `Add ${p.name} to the cart`}
                      onClick={() => void add(p, {})}
                    >
                      {sold ? "Sold out" : addLabel(p)}
                    </Button>
                  )}
                </div>
                {error[p.id] && !hasOptions && (
                  <p role="alert" className="pt-1 text-[12px] text-red-700 dark:text-red-300">
                    {error[p.id]}
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </ResultRow>

      {chosen && (
        <section id={pickerId} aria-label={`Options for ${chosen.name}`} className="overflow-hidden rounded-xl border bg-card motion-safe:animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]">
          <div className="flex items-center gap-2.5 border-b p-2.5">
            <Picture name={chosen.name} image={chosen.image} media={mediaOf(chosen, chosenSel)} className="size-11 flex-none rounded-lg" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[13px] font-medium">{chosen.name}</span>
              <span className="text-[12.5px] text-muted-foreground tabular-nums">{money(chosen.price)}</span>
            </div>
            <button type="button" aria-label="Close options" onClick={closePicker} className={cn("grid size-7 flex-none place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-9", focusRing)}>
              <CrossGlyph className="size-3.5" />
            </button>
          </div>
          <div className="flex flex-col gap-3 p-2.5">
            {chosen.options!.map((o) => (
              <OptionGroup key={o.name} option={o} value={chosenSel[o.name] ?? ""} onChange={(v) => setSelection((s) => ({ ...s, [chosen.id]: { ...selOf(chosen), [o.name]: v } }))} />
            ))}
            <Button
              size="md"
              className="w-full"
              disabled={!chosenAvailable}
              loading={state[chosen.id] === "adding"}
              icon={state[chosen.id] === "added" ? <CheckGlyph className="size-4" /> : undefined}
              onClick={() => void add(chosen, chosenSel)}
            >
              {!chosenAvailable ? "Sold out in this option" : state[chosen.id] === "added" ? `Added · ${variantText(chosen, chosenSel)}` : `Add to cart · ${money(chosen.price)}`}
            </Button>
            {error[chosen.id] && (
              <p role="alert" className="text-[12px] text-red-700 dark:text-red-300">
                {error[chosen.id]}
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function CartCard({
  cart,
  money,
  onQuantityChange,
  onRemove,
  onCheckout,
  maxQuantity,
}: {
  cart: ShoppingCartLine[];
  money: (n: number) => string;
  onQuantityChange?: (id: string, q: number) => void;
  onRemove?: (id: string) => void;
  onCheckout?: () => void;
  maxQuantity: number;
}) {
  const subtotal = cart.reduce((s, l) => s + l.price * l.quantity, 0);
  const count = cart.reduce((n, l) => n + l.quantity, 0);
  const stepBtn = cn("grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 pointer-coarse:size-9", focusRing);
  if (!cart.length) return <p className="rounded-xl border border-dashed px-3 py-3 text-[12.5px] text-muted-foreground">The cart is empty.</p>;
  return (
    <section aria-label="Cart" className="rounded-xl border bg-card">
      <div className="flex items-center justify-between border-b px-3 py-2 text-[12.5px]">
        <span className="font-medium">Cart</span>
        <span className="text-muted-foreground tabular-nums">{count === 1 ? "1 item" : `${count} items`}</span>
      </div>
      <ul className="flex flex-col px-3">
        {cart.map((l) => (
          <li key={l.id} className="flex items-center gap-2.5 border-b py-2.5 last:border-b-0">
            <Picture name={l.name} image={l.image} media={l.media} className="size-10 flex-none rounded-lg" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[13px] leading-snug">{l.name}</span>
              <span className="truncate text-[12px] text-muted-foreground tabular-nums">
                {l.variant ? `${l.variant} · ` : ""}
                {money(l.price * l.quantity)}
              </span>
            </div>
            {onQuantityChange && (
              <div className="flex flex-none items-center rounded-lg border" role="group" aria-label={`Quantity of ${l.name}`}>
                <button type="button" aria-label={`One fewer ${l.name}`} className={stepBtn} disabled={l.quantity <= 1} onClick={() => onQuantityChange(l.id, l.quantity - 1)}>
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                    <path d="M4 8h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
                <span className="min-w-6 text-center text-[12.5px] tabular-nums" aria-live="polite">
                  {l.quantity}
                </span>
                <button type="button" aria-label={`One more ${l.name}`} className={stepBtn} disabled={l.quantity >= maxQuantity} onClick={() => onQuantityChange(l.id, l.quantity + 1)}>
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                    <path d="M8 4v8M4 8h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            )}
            {onRemove && (
              <button type="button" aria-label={`Remove ${l.name}`} onClick={() => onRemove(l.id)} className={stepBtn}>
                <CrossGlyph className="size-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t px-3 py-2.5">
        <span className="text-[13px]">
          <span className="text-muted-foreground">Subtotal </span>
          <span className="font-semibold tabular-nums">{money(subtotal)}</span>
        </span>
        {onCheckout && (
          <Button size="sm" onClick={onCheckout}>
            Check out
          </Button>
        )}
      </div>
    </section>
  );
}

/* ── Panel ── */

/**
 * A shopping agent in a side panel: the conversation, with each answer able to carry its search steps, a row of
 * product cards to add to the cart (an inline picker for options), the editable cart and an order to confirm, then
 * the composer. Every turn and every write is yours: the panel renders `messages` and calls back.
 */
export function AgentShoppingPanel({
  messages,
  busy = false,
  onSend,
  onStop,
  onRetry,
  cart,
  onAddToCart,
  onQuantityChange,
  onRemove,
  onOpenProduct,
  onPlaceOrder,
  onClear,
  onClose,
  title = "Shopping assistant",
  subtitle = "Finds products and fills your cart",
  greeting = "Hi! Tell me what you are looking for, a budget or who it is for, and I will find it and add it to your cart.",
  suggestions,
  placeholder = "Ask for a product…",
  currency = "USD",
  locale,
  maxCartLines = 4,
  maxQuantity = 10,
  className,
  style,
}: AgentShoppingPanelProps) {
  const uid = useId();
  const money = useCallback((n: number) => formatMoney(n, currency, locale), [currency, locale]);
  const [said, setSaid] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const userScroll = useRef(false);
  const count = cart.reduce((n, l) => n + l.quantity, 0);
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")?.id;

  // Stay at the bottom while answers grow, unless the person scrolled up to read.
  const content = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const s = scroller.current;
      if (s && pinned.current) s.scrollTop = s.scrollHeight;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const onScroll = () => {
    const s = scroller.current;
    if (!s) return;
    const atBottom = s.scrollHeight - s.scrollTop - s.clientHeight < 48;
    if (atBottom) pinned.current = true;
    else if (userScroll.current) pinned.current = false;
    userScroll.current = false;
  };
  const send = (text: string) => {
    if (!text.trim() || busy) return;
    pinned.current = true;
    onSend(text.trim());
  };

  const orderLines = (lines: ShoppingCartLine[]) => lines.map((l) => ({ id: l.id, name: l.name, description: l.variant, quantity: l.quantity, unitPrice: l.price, image: l.image }));

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn("@container/shop flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-background text-foreground", className)}
      style={style}
    >
      <header className="flex h-14 flex-none items-center gap-2.5 border-b px-3">
        <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-full bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_12%,var(--card))] text-[color:var(--su-accent,var(--primary))]">
          <SparkGlyph className="size-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 id={`${uid}-title`} className="truncate text-[14px] leading-tight font-semibold">
            {title}
          </h2>
          <p className="truncate text-[12px] text-muted-foreground">{subtitle}</p>
        </div>
        <span className="flex-none rounded-full bg-muted px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground tabular-nums" aria-live="polite">
          {count} in cart
        </span>
        {onClear && (
          <button type="button" aria-label="Start over" disabled={!messages.length || busy} onClick={onClear} className={cn("grid size-8 flex-none place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 pointer-coarse:size-10", focusRing)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 9h6l.5-9" />
            </svg>
          </button>
        )}
        {onClose && (
          <button type="button" aria-label={`Close ${title}`} onClick={onClose} className={cn("grid size-8 flex-none place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:size-10", focusRing)}>
            <CrossGlyph className="size-4" />
          </button>
        )}
      </header>

      <div
        ref={scroller}
        onScroll={onScroll}
        onWheel={() => (userScroll.current = true)}
        onTouchMove={() => (userScroll.current = true)}
        onKeyDown={() => (userScroll.current = true)}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
      >
        <div ref={content} role="log" aria-label="Conversation" aria-busy={busy} className="flex min-h-full flex-col justify-end gap-5 px-3 py-4">
          {messages.length === 0 && (
            <div className="flex flex-col gap-3">
              <p className="max-w-[90%] rounded-2xl rounded-tl-md bg-muted px-3.5 py-2.5 text-[13.5px] leading-relaxed text-pretty">{greeting}</p>
              {suggestions && suggestions.length > 0 && (
                <ul aria-label="Suggestions" className="flex flex-wrap gap-1.5">
                  {suggestions.map((s) => (
                    <li key={s}>
                      <button type="button" disabled={busy} onClick={() => send(s)} className={cn("rounded-full border bg-card px-3 py-1.5 text-left text-[12.5px] leading-snug transition-colors duration-(--su-dur-fast) hover:bg-muted disabled:opacity-50 pointer-coarse:py-2.5", focusRing)}>
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {messages.map((m) => {
            if (m.role === "user")
              return (
                <div key={m.id} className="flex flex-col items-end">
                  <p className="sr-only">You said:</p>
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-[13.5px] leading-relaxed break-words">{m.text}</p>
                </div>
              );
            const status = m.status ?? "done";
            const thinking: ThinkingStatus = status === "thinking" || status === "streaming" ? "thinking" : status === "error" ? "failed" : status === "stopped" ? "stopped" : "done";
            const latest = m.id === lastAssistant;
            return (
              <div key={m.id} className="flex min-w-0 flex-col gap-2.5">
                <p className="sr-only">{title}:</p>
                {m.steps && m.steps.length > 0 && <ThinkingState variant="compact" steps={m.steps} status={thinking} label="Looking…" />}
                {m.text && <div className="text-[13.5px] leading-relaxed text-pretty">{m.text}</div>}
                {m.products && m.products.length > 0 && <Results products={m.products} money={money} onAddToCart={onAddToCart} onOpenProduct={onOpenProduct} announce={setSaid} />}
                {/* Only the latest answer shows the live cart; older ones keep their text. */}
                {m.cart && latest && <CartCard cart={cart} money={money} maxQuantity={maxQuantity} onQuantityChange={onQuantityChange} onRemove={onRemove} onCheckout={onPlaceOrder ? () => send("Check out") : undefined} />}
                {m.checkout && (m.checkout.submitted || m.checkout.items || latest) && (
                  <OrderCard
                    items={orderLines(m.checkout.items ?? cart)}
                    currency={currency}
                    locale={locale}
                    title="Your order"
                    description={m.checkout.submitted ? undefined : "Confirm and I will place it."}
                    shipping={m.checkout.shipping === undefined ? undefined : { label: "Shipping", amount: m.checkout.shipping }}
                    note={m.checkout.note}
                    maxVisibleItems={maxCartLines}
                    submitted={m.checkout.submitted}
                    orderId={m.checkout.orderId}
                    onSubmit={onPlaceOrder}
                    disabled={!m.checkout.submitted && !(m.checkout.items ?? cart).length}
                    disabledNote="The cart is empty"
                    className="max-w-none"
                  />
                )}
                {m.error && (
                  <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-red-700 dark:text-red-300">
                    <span>{m.error}</span>
                    {onRetry && latest && (
                      <Button size="sm" variant="secondary" onClick={onRetry}>
                        Try again
                      </Button>
                    )}
                  </div>
                )}
                {status === "stopped" && !m.error && <p className="text-[12.5px] text-muted-foreground">Stopped.</p>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex-none border-t p-2.5">
        <ChatComposer
          frame={false}
          onSubmit={(msg) => send(msg.text)}
          busy={busy}
          onStop={onStop}
          placeholder={placeholder}
          models={[]}
          attachMenu={false}
          modeMenu={false}
          footer={false}
          maxRows={4}
          className="max-w-none rounded-xl bg-muted/50 px-2 py-1.5"
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </section>
  );
}

export default AgentShoppingPanel;

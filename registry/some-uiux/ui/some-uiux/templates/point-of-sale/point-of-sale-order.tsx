"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/pos/_components/checkout.tsx @fe2ab2e.
 *
 * The order side of the Point of Sale: the lines with a stepper each, a member discount, the totals, the payment
 * method (card, cash with the change to hand back, or split between people) and Charge. Every control that can
 * vanish or turn disabled under the focus hands it to a named target: the other stepper button, the next line or
 * the "Current order" heading.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import { PosPicture } from "./point-of-sale-art";
import { glyph, ICON } from "./point-of-sale-catalog";
import { DISCOUNTS, PRODUCT_BY_SKU, TAX_RATE, money, priceOf, tenderOptions, totalsOf, type PaymentMethod, type PosLine, type PosOrder, type PosProduct } from "./point-of-sale-data";

const METHOD_OPTIONS = [
  { value: "Card", label: "Card", icon: glyph(ICON.card) },
  { value: "Cash", label: "Cash", icon: glyph(ICON.cash) },
  { value: "Split", label: "Split", icon: glyph(ICON.split) },
];
const WAYS_OPTIONS = [2, 3, 4].map((n) => ({ value: String(n), label: `${n} ways` }));

const keyOf = (l: Pick<PosLine, "sku" | "option">) => `${l.sku}|${l.option}`;

/** "2 × $6.13" or "1 × $6.14, 2 × $6.13": shares that add up to the cent. */
function splitText(total: number, ways: number) {
  const base = Math.floor(total / ways);
  const extra = total - base * ways;
  if (!extra) return `${ways} × ${money(base)}`;
  return `${extra} × ${money(base + 1)}, ${ways - extra} × ${money(base)}`;
}

export interface ChargeDetails {
  method: PaymentMethod;
  /** Cash handed over, in cents (cash only). */
  tendered?: number;
  /** How many people share the bill (split only). */
  ways?: number;
}

export interface OrderPanelProps {
  order: PosOrder;
  onChange: (order: PosOrder) => void;
  available: (product: PosProduct) => number;
  method: PaymentMethod;
  onMethodChange: (method: PaymentMethod) => void;
  onCharge: (details: ChargeDetails) => void;
  onReset: () => void;
  /** Key of the line the catalog last added to; it flashes and scrolls into view. */
  flash: { key: string; turn: number } | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  className?: string;
}

export function OrderPanel({ order, onChange, available, method, onMethodChange, onCharge, onReset, flash, headingRef, className }: OrderPanelProps) {
  const { subtotal, savings, tax, total, units } = totalsOf(order);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [tendered, setTendered] = useState<number | null>(null);
  const [ways, setWays] = useState(2);
  const listRef = useRef<HTMLUListElement>(null);
  const discountRef = useRef<HTMLButtonElement>(null);
  const cash = tendered !== null && tendered >= total ? tendered : total;

  // A line the catalog just added to: bring it into view and give it a short lift.
  useLayoutEffect(() => {
    if (!flash) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-line="${CSS.escape(flash.key)}"]`);
    if (!el) return;
    el.scrollIntoView({ block: "nearest" });
    if (prefersReducedMotion()) return;
    el.animate(
      [
        { transform: "translateY(4px)", backgroundColor: "color-mix(in srgb, var(--foreground) 6%, var(--card))" },
        { transform: "none", backgroundColor: "var(--card)" },
      ],
      { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" },
    );
  }, [flash]);

  // Cash chosen for an older, smaller total no longer covers it: start again from the exact amount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset a stale pick when the total moves past it
    if (tendered !== null && tendered < total) setTendered(null);
  }, [tendered, total]);

  const focusLater = (find: () => HTMLElement | null | undefined) => requestAnimationFrame(() => (find() ?? headingRef.current)?.focus());
  const lineButton = (key: string, part: string) => listRef.current?.querySelector<HTMLButtonElement>(`[data-line="${CSS.escape(key)}"] [data-part="${part}"]:not(:disabled)`);

  const setQuantity = (line: PosLine, quantity: number) => {
    const key = keyOf(line);
    const lines = order.lines.map((l) => (keyOf(l) === key ? { ...l, quantity } : l)).filter((l) => l.quantity > 0);
    onChange({ ...order, lines });
    const product = PRODUCT_BY_SKU.get(line.sku);
    // The pressed stepper button can turn disabled: hand the focus to its partner on the same line.
    if (quantity === 1) focusLater(() => lineButton(key, "inc"));
    else if (product && quantity > line.quantity && available(product) <= 1) focusLater(() => lineButton(key, "dec"));
  };

  const remove = (line: PosLine) => {
    const i = order.lines.findIndex((l) => keyOf(l) === keyOf(line));
    const next = order.lines[i + 1] ?? order.lines[i - 1];
    onChange({ ...order, lines: order.lines.filter((_, j) => j !== i) });
    focusLater(() => (next ? lineButton(keyOf(next), "remove") : null));
  };

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-col gap-3 rounded-2xl border bg-muted/40 p-3", className)}>
      <div className="flex items-center gap-2 px-0.5">
        <h2 ref={headingRef} tabIndex={-1} className="rounded-[6px] text-[15px] font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Current order
        </h2>
        <Badge size="sm" variant="outline">
          <span className="tabular-nums">{units}</span>
          <span className="sr-only">{units === 1 ? " item" : " items"}</span>
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          icon={glyph(ICON.reset)}
          disabled={!order.lines.length && !order.discount}
          onClick={() => {
            onReset();
            focusLater(() => headingRef.current);
          }}
        >
          Clear
        </Button>
      </div>

      <ul ref={listRef} aria-label="Order lines" className="-mr-1.5 flex min-h-24 flex-auto flex-col gap-2 overflow-y-auto pr-1.5 [scrollbar-gutter:stable]">
        {order.lines.length === 0 && (
          <li className="grid flex-1 place-items-center">
            <Empty size="sm" icon={glyph(ICON.bag)} title="No items yet" description="Add a product, or scan its SKU into search." />
          </li>
        )}
        {order.lines.map((line) => {
          const product = PRODUCT_BY_SKU.get(line.sku);
          if (!product) return null;
          const key = keyOf(line);
          const label = product.options.length > 1 ? `${product.name}, ${line.option}` : product.name;
          const price = priceOf(line);
          return (
            <li key={key} data-line={key} className="flex flex-none gap-3 rounded-xl border bg-card p-2">
              <div className="w-14 flex-none self-start overflow-hidden rounded-lg">
                <PosPicture art={product.art} tint={product.tint} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[13.5px] font-medium">{product.name}</h3>
                    <p className="truncate text-xs text-muted-foreground">
                      {line.option} · <span className="tabular-nums">{money(price)}</span>
                    </p>
                  </div>
                  <Button data-part="remove" variant="ghost" size="xs" aria-label={`Remove ${label}`} icon={glyph(ICON.trash)} onClick={() => remove(line)} className="-mr-0.5 -mt-0.5" />
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Button data-part="dec" variant="secondary" size="xs" aria-label={`One less ${label}`} icon={glyph(ICON.minus)} disabled={line.quantity <= 1} onClick={() => setQuantity(line, line.quantity - 1)} />
                  <span className="min-w-5 text-center text-[13px] font-medium tabular-nums">
                    <span className="sr-only">Quantity </span>
                    {line.quantity}
                  </span>
                  <Button data-part="inc" variant="secondary" size="xs" aria-label={`One more ${label}`} icon={glyph(ICON.plus)} disabled={available(product) <= 0} onClick={() => setQuantity(line, line.quantity + 1)} />
                  <span className="ml-auto text-[13.5px] font-medium tabular-nums">{money(price * line.quantity)}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-none items-center gap-2 rounded-xl border bg-card px-3 py-2 text-[13px]">
        <span className="grid size-6 flex-none place-items-center rounded-md bg-muted text-muted-foreground">{glyph(ICON.tag, "size-3.5")}</span>
        <span className="min-w-0 flex-1 truncate">{order.discount ? `Member discount, ${order.discount}% off` : "No discount"}</span>
        <Button ref={discountRef} variant="secondary" size="xs" onClick={() => setDiscountOpen(true)} aria-haspopup="dialog">
          {order.discount ? "Change" : "Add discount"}
        </Button>
      </div>

      <dl className="grid flex-none grid-cols-[1fr_auto] gap-y-1.5 rounded-xl border bg-card px-3 py-2.5 text-[13px] tabular-nums [&>dd]:text-right">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd>{money(subtotal)}</dd>
        <dt className="text-muted-foreground">Discount</dt>
        <dd>{savings ? `−${money(savings)}` : money(0)}</dd>
        <dt className="text-muted-foreground">Tax ({Math.round(TAX_RATE * 100)}%)</dt>
        <dd>{money(tax)}</dd>
        <dt className="mt-1 border-t border-dashed pt-2 text-base font-semibold">Total</dt>
        <dd className="mt-1 border-t border-dashed pt-2 text-base font-semibold">
          <AnimatedNumber value={total} format={money} />
        </dd>
      </dl>

      <div className="flex flex-none flex-col gap-2">
        <SegmentedControl aria-label="Payment method" options={METHOD_OPTIONS} value={method} onValueChange={(v) => onMethodChange(v as PaymentMethod)} className="w-full [&>button]:flex-1" />
        {method === "Cash" && total > 0 && (
          <div className="rounded-xl border bg-card px-3 py-2.5">
            <div role="group" aria-label="Cash received" className="flex flex-wrap gap-1.5">
              {tenderOptions(total).map((amount, i) => (
                <button
                  key={amount}
                  type="button"
                  aria-pressed={cash === amount}
                  onClick={() => setTendered(amount)}
                  className={cn(
                    "h-7 cursor-pointer rounded-[8px] border px-2.5 text-[12.5px] font-medium tabular-nums transition-colors duration-(--su-dur-fast) pointer-coarse:h-9",
                    "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                    cash === amount ? "border-foreground bg-foreground text-background" : "bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {i === 0 ? "Exact" : money(amount)}
                </button>
              ))}
            </div>
            <p className="mt-2 flex justify-between text-[13px]">
              <span className="text-muted-foreground">Change to hand back</span>
              <span className="font-semibold tabular-nums">{money(cash - total)}</span>
            </p>
          </div>
        )}
        {method === "Split" && total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2.5">
            <SegmentedControl aria-label="Split between" size="sm" options={WAYS_OPTIONS} value={String(ways)} onValueChange={(v) => setWays(Number(v))} />
            <span className="text-[13px] font-medium tabular-nums">{splitText(total, ways)}</span>
          </div>
        )}
        <Button
          size="lg"
          className="h-11 w-full text-[15px]"
          disabled={!order.lines.length}
          iconRight={glyph(ICON.arrowRight)}
          onClick={() => {
            onCharge({ method, tendered: method === "Cash" ? cash : undefined, ways: method === "Split" ? ways : undefined });
            setTendered(null);
            focusLater(() => headingRef.current);
          }}
        >
          {order.lines.length ? `Charge ${money(total)}` : "Charge"}
        </Button>
      </div>

      <Dialog
        open={discountOpen}
        onOpenChange={(open) => {
          setDiscountOpen(open);
          if (!open) focusLater(() => discountRef.current);
        }}
        size="sm"
        sheet
        title="Member discount"
        description="Taken off the subtotal, before tax."
      >
        <div role="group" aria-label="Discount" className="grid grid-cols-5 gap-1.5 pb-4 pt-1 max-[360px]:grid-cols-3">
          {DISCOUNTS.map((rate) => (
            <button
              key={rate}
              type="button"
              aria-pressed={order.discount === rate}
              data-autofocus={order.discount === rate || undefined}
              onClick={() => {
                onChange({ ...order, discount: rate });
                setDiscountOpen(false);
                focusLater(() => discountRef.current);
              }}
              className={cn(
                "h-10 cursor-pointer rounded-[10px] border text-[13.5px] font-medium tabular-nums transition-colors duration-(--su-dur-fast)",
                "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                order.discount === rate ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-muted",
              )}
            >
              {rate ? `${rate}%` : "None"}
            </button>
          ))}
        </div>
      </Dialog>
    </div>
  );
}

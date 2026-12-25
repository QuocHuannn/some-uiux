"use client";

/**
 * Adapted from vercel/shop (MIT, © 2025 Vercel, Inc.) components/cart/overlay.tsx, components/cart/line-item.tsx,
 * components/cart/discount-form.tsx and components/cart/summary.tsx @ed8afb2.
 *
 * The cart drawer: progress to free shipping, each line with its quantity and a remove that leaves an Undo in
 * place, a discount code, the totals and Checkout. Empty, it offers to keep shopping.
 */
import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ProductArt } from "./storefront-art";
import { cartTotals, colorOf, DISCOUNTS, FREE_SHIPPING, MAX_QTY, PRODUCT_BY_ID, usd2, variantLabel, type CartLine } from "./storefront-data";
import { glyph, ICON } from "./storefront-parts";

export interface CartDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: CartLine[];
  onQuantity: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  /** Puts a removed line back where it was. */
  onRestore: (line: CartLine, index: number) => void;
  code: string | null;
  onCodeChange: (code: string | null) => void;
  /** Places the order. A rejection keeps the drawer open with the reason. */
  onCheckout: () => Promise<void>;
  onOpenProduct: (id: string, color?: string) => void;
  onContinue: () => void;
}

type Removed = { line: CartLine; index: number };

export function CartDrawer({ open, onOpenChange, lines, onQuantity, onRemove, onRestore, code, onCodeChange, onCheckout, onOpenProduct, onContinue }: CartDrawerProps) {
  const uid = useId();
  const [removed, setRemoved] = useState<Removed[]>([]);
  const [draft, setDraft] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // After Remove focus goes to that line's Undo; after Undo, to the line's Remove. Both are found once rendered.
  const focusTo = useRef<string | null>(null);
  useEffect(() => {
    if (!focusTo.current) return;
    document.querySelector<HTMLElement>(`[data-cart-focus="${CSS.escape(`${uid}${focusTo.current}`)}"]`)?.focus();
    focusTo.current = null;
  });
  const t = cartTotals(lines, code);
  const toFree = Math.max(0, FREE_SHIPPING - (t.subtotal - t.discount));
  const progress = Math.min(1, (t.subtotal - t.discount) / FREE_SHIPPING);

  const change = (o: boolean) => {
    if (placing) return;
    if (!o) {
      setRemoved([]);
      setCodeError(null);
      setError(null);
    }
    onOpenChange(o);
  };

  const remove = (key: string) => {
    const index = lines.findIndex((l) => l.key === key);
    if (index < 0) return;
    setRemoved((r) => [...r.filter((x) => x.line.key !== key), { line: lines[index], index }]);
    onRemove(key);
    focusTo.current = `undo:${key}`;
  };

  const undo = (r: Removed) => {
    setRemoved((all) => all.filter((x) => x !== r));
    onRestore(r.line, r.index);
    focusTo.current = `remove:${r.line.key}`;
  };

  const apply = (e: SubmitEvent) => {
    e.preventDefault();
    const c = draft.trim().toUpperCase();
    if (!c) return;
    if (!(c in DISCOUNTS)) {
      setCodeError(`“${draft.trim()}” is not a valid code.`);
      return;
    }
    onCodeChange(c);
    setDraft("");
    setCodeError(null);
  };

  const checkout = async () => {
    setPlacing(true);
    setError(null);
    try {
      await onCheckout();
      setRemoved([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The order could not be placed. Try again.");
    } finally {
      setPlacing(false);
    }
  };

  const empty = lines.length === 0;

  return (
    <Sheet
      open={open}
      onOpenChange={change}
      side="right"
      size="lg"
      title={t.count ? `Cart (${t.count})` : "Cart"}
      bodyClassName="flex min-h-0 flex-1 flex-col px-0 py-0"
      footer={
        empty ? undefined : (
          <div className="flex w-full flex-col gap-4">
            <dl className="grid gap-1.5 text-[13.5px] tabular-nums">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{usd2(t.subtotal)}</dd>
              </div>
              {t.discount > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Discount ({code})</dt>
                  <dd className="text-emerald-700 dark:text-emerald-400">−{usd2(t.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Shipping</dt>
                <dd>{t.shipping ? usd2(t.shipping) : "Free"}</dd>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-3 border-t pt-2.5">
                <dt className="font-medium">Total</dt>
                <dd className="text-[17px] font-semibold tracking-tight">{usd2(t.total)}</dd>
              </div>
            </dl>
            {error && (
              <p role="alert" className="text-[13px] text-red-700 dark:text-red-300">
                {error}
              </p>
            )}
            <Button size="lg" className="w-full" loading={placing} onClick={() => void checkout()}>
              {placing ? "Placing order…" : `Check out · ${usd2(t.total)}`}
            </Button>
            <p className="-mt-1 text-center text-[12px] text-muted-foreground">Taxes are worked out at checkout.</p>
          </div>
        )
      }
    >
      <fieldset disabled={placing} className="contents">
        <legend className="sr-only">Cart</legend>
        <div className="flex flex-col gap-5 px-5 py-4">
          {!empty && (
            <div className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3.5">
              <p className="text-[13px]" aria-live="polite">
                {toFree > 0 ? (
                  <>
                    Add <span className="font-medium tabular-nums">{usd2(toFree)}</span> more for free shipping.
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    {glyph(ICON.check, "size-3.5 text-emerald-600 dark:text-emerald-400")}
                    Your order ships free.
                  </span>
                )}
              </p>
              <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10" role="progressbar" aria-label="Progress to free shipping" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
                <div className="h-full origin-left rounded-full bg-foreground transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" style={{ transform: `scaleX(${progress})` }} />
              </div>
            </div>
          )}

          <ul className="flex flex-col" aria-label="Items in your cart">
            {lines.map((l) => {
              const p = PRODUCT_BY_ID.get(l.productId);
              if (!p) return null;
              return (
                <li key={l.key} className="flex gap-3.5 border-b py-4 first:pt-0 last:border-b-0">
                  <ProductArt kind={p.kind} color={colorOf(p, l.color).hex} className="h-24 w-20 flex-none rounded-lg" />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <a
                          href={`#/product/${p.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            if (placing) return;
                            change(false);
                            onOpenProduct(p.id, l.color);
                          }}
                          className={cn("w-fit rounded-[4px] text-[14px] leading-snug font-medium underline-offset-4 hover:underline", focusRing)}
                        >
                          {p.name}
                        </a>
                        <span className="text-[12.5px] text-muted-foreground">{variantLabel(l.color, l.size)}</span>
                        <span className="text-[12.5px] text-muted-foreground tabular-nums">{usd2(p.price)} each</span>
                      </div>
                      <span className="text-[14px] font-medium tabular-nums">{usd2(p.price * l.qty)}</span>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-3">
                      <NumberField
                        aria-label={`Quantity of ${p.name}, ${variantLabel(l.color, l.size)}`}
                        value={l.qty}
                        onValueChange={(v) => v && onQuantity(l.key, v)}
                        min={1}
                        max={MAX_QTY}
                        size="sm"
                        stepper="split"
                        incrementLabel={`Add one ${p.name}`}
                        decrementLabel={`Remove one ${p.name}`}
                        className="w-[6.5rem]"
                      />
                      <Button variant="quiet" size="sm" icon={glyph(ICON.trash, "size-3.5")} onClick={() => remove(l.key)} aria-label={`Remove ${p.name}, ${variantLabel(l.color, l.size)}`} data-cart-focus={`${uid}remove:${l.key}`}>
                        Remove
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {removed.length > 0 && (
            <ul className="flex flex-col gap-2" aria-label="Removed items">
              {removed.map((r) => {
                const p = PRODUCT_BY_ID.get(r.line.productId);
                return (
                  <li key={r.line.key} className="flex items-center justify-between gap-3 rounded-xl border border-dashed px-3.5 py-2.5 text-[13px] motion-safe:animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]">
                    <span className="min-w-0 text-pretty text-muted-foreground">
                      Removed <span className="text-foreground">{p?.name}</span> ({variantLabel(r.line.color, r.line.size)})
                    </span>
                    <Button variant="quiet" size="sm" onClick={() => undo(r)} aria-label={`Undo removing ${p?.name}`} data-cart-focus={`${uid}undo:${r.line.key}`} className="flex-none">
                      Undo
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}

          {empty && (
            <Empty
              size="sm"
              icon={glyph(ICON.bag)}
              title="Your cart is empty"
              description="Find something you will use every day."
              actions={
                <Button
                  onClick={() => {
                    change(false);
                    onContinue();
                  }}
                >
                  Continue shopping
                </Button>
              }
              className={removed.length ? undefined : "py-16"}
            />
          )}

          {!empty && (
            <div className="flex flex-col gap-2 border-t pt-4">
              {code ? (
                <div className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="flex items-center gap-2">
                    {glyph(ICON.tag, "size-3.5 text-muted-foreground")}
                    <span>
                      <span className="font-medium">{code}</span> applied, {Math.round((DISCOUNTS[code] ?? 0) * 100)}% off
                    </span>
                  </span>
                  <Button variant="quiet" size="sm" onClick={() => onCodeChange(null)} aria-label={`Remove code ${code}`}>
                    Remove
                  </Button>
                </div>
              ) : (
                <form onSubmit={apply} className="flex flex-col gap-1.5" noValidate>
                  <label htmlFor={`${uid}-code`} className="text-[13px] font-medium">
                    Discount code
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id={`${uid}-code`}
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.currentTarget.value);
                        setCodeError(null);
                      }}
                      placeholder="Enter a code"
                      autoComplete="off"
                      invalid={!!codeError}
                      aria-describedby={`${uid}-code-hint`}
                      className="min-w-0 flex-1"
                    />
                    <Button type="submit" variant="secondary" disabled={!draft.trim()}>
                      Apply
                    </Button>
                  </div>
                  <p id={`${uid}-code-hint`} role={codeError ? "alert" : undefined} className={cn("text-[12.5px]", codeError ? "text-red-700 dark:text-red-300" : "text-muted-foreground")}>
                    {codeError ?? "Try WELCOME10 for 10% off."}
                  </p>
                </form>
              )}
            </div>
          )}
        </div>
      </fieldset>
    </Sheet>
  );
}

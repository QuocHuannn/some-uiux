"use client";
/** @registry name="order-card" type="ui" title="Order Card" description="An order an agent puts together in its reply, for the person to confirm before anything is bought: the lines with quantity and price, discount, shipping, tax and the total, in the order's currency. Place order and Not now send the decision and leave a receipt." */
// Adapted from assistant-ui/tool-ui (MIT, © 2025 AgentbaseAI Inc.) apps/www/components/tool-ui/order-summary/order-summary.tsx @49a8702.

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { cn } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, AnswerCardHeader, CrossGlyph, FooterNote, LiveNote, ReceiptNote, SubmitError, answerCardClass, formatMoney, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

export interface OrderLine {
  id: string;
  name: string;
  /** A size, a colour, a variant. */
  description?: string;
  /** Default 1. */
  quantity?: number;
  unitPrice: number;
  /** A small picture. Without one the line shows its initials. */
  image?: string;
  imageAlt?: string;
}

export interface OrderAdjustment {
  label: string;
  amount: number;
}

/** Subtotal, total and the adjustments of an order, with the totals computed when they are not given. */
export function orderTotals(items: OrderLine[], o: { subtotal?: number; discount?: OrderAdjustment; shipping?: OrderAdjustment; tax?: OrderAdjustment; total?: number }) {
  const subtotal = o.subtotal ?? items.reduce((sum, i) => sum + i.unitPrice * (i.quantity ?? 1), 0);
  const total = o.total ?? subtotal - Math.abs(o.discount?.amount ?? 0) + (o.shipping?.amount ?? 0) + (o.tax?.amount ?? 0);
  return { subtotal, total };
}

export interface OrderCardProps {
  items: OrderLine[];
  title?: ReactNode;
  description?: ReactNode;
  /** ISO code. Default "USD". */
  currency?: string;
  /** Number format locale. Default "en-US". */
  locale?: string;
  /** Default: the sum of the lines. */
  subtotal?: number;
  /** Taken off the subtotal; write it as a positive amount. */
  discount?: OrderAdjustment;
  /** An amount of 0 reads "Free". */
  shipping?: OrderAdjustment;
  tax?: OrderAdjustment;
  /** Default: subtotal - discount + shipping + tax. */
  total?: number;
  /** A line under the total: delivery date, payment method. */
  note?: ReactNode;
  /** Lines shown before "Show n more". Default 4. */
  maxVisibleItems?: number;
  /** The order was placed. Controlled. */
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Places the order. A promise keeps the button busy; a rejection keeps the card open with the reason. */
  onSubmit?: () => void | Promise<unknown>;
  /** The order was turned down. Controlled. */
  cancelled?: boolean;
  defaultCancelled?: boolean;
  /** Shows Not now. A promise keeps it busy. */
  onCancel?: () => void | Promise<unknown>;
  /** Default "Place order". */
  submitLabel?: string;
  /** Default "Not now". */
  cancelLabel?: string;
  /** Default "Order placed". */
  submittedLabel?: string;
  /** Default "Not ordered". */
  cancelledLabel?: string;
  /** Shown in the receipt, e.g. "#4821". */
  orderId?: string;
  disabled?: boolean;
  /** Default "This order can no longer be placed". */
  disabledNote?: ReactNode;
  className?: string;
}

const initials = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function Thumb({ line }: { line: OrderLine }) {
  const [broken, setBroken] = useState(false);
  if (line.image && !broken)
    return (
      // A plain img: the source is data from the agent, any host, so next/image config cannot be assumed.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={line.image} alt={line.imageAlt ?? ""} onError={() => setBroken(true)} className="size-10 shrink-0 rounded-lg border object-cover" />
    );
  return (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg border bg-muted text-[12px] font-semibold text-muted-foreground">
      {initials(line.name)}
    </span>
  );
}

/**
 * An order to confirm: each line with its quantity and price, then subtotal, discount, shipping, tax and the total,
 * formatted with `locale`. Place order sends it (a promise keeps the button busy and Not now off); Not now
 * turns it down. Either way the lines and totals stay as the receipt, with what was decided under them.
 */
export function OrderCard({
  items,
  title = "Order summary",
  description,
  currency = "USD",
  locale,
  subtotal: subtotalProp,
  discount,
  shipping,
  tax,
  total: totalProp,
  note,
  maxVisibleItems = 4,
  submitted,
  defaultSubmitted,
  onSubmit,
  cancelled,
  defaultCancelled,
  onCancel,
  submitLabel = "Place order",
  cancelLabel = "Not now",
  submittedLabel = "Order placed",
  cancelledLabel = "Not ordered",
  orderId,
  disabled = false,
  disabledNote = "This order can no longer be placed",
  className,
}: OrderCardProps) {
  const uid = useId();
  const [showAll, setShowAll] = useState(false);
  const place = useAnswerSubmit<[]>({ submitted, defaultSubmitted, onSubmit, disabled: disabled || cancelled === true });
  const drop = useAnswerSubmit<[]>({ submitted: cancelled, defaultSubmitted: defaultCancelled, onSubmit: onCancel, disabled: disabled || place.done });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const done = place.done || drop.done;
  const pending = place.pending || drop.pending;
  const money = (n: number) => formatMoney(n, currency, locale);
  const { subtotal, total } = orderTotals(items, { subtotal: subtotalProp, discount, shipping, tax, total: totalProp });
  const extra = Math.max(0, items.length - maxVisibleItems);
  const visible = showAll || done ? items : items.slice(0, maxVisibleItems);
  const count = items.reduce((n, i) => n + (i.quantity ?? 1), 0);
  const receipt = place.done ? `${submittedLabel}${orderId ? `, ${orderId}` : ""}` : cancelledLabel;
  const error = place.error ?? drop.error;

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="order-card"
      data-state={place.done ? "submitted" : drop.done ? "cancelled" : pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={title ? `${uid}-t` : undefined}
      aria-label={title ? undefined : "Order summary"}
      aria-busy={pending || undefined}
      className={cn(answerCardClass, "max-w-md", className)}
    >
      <AnswerCardHeader
        id={`${uid}-t`}
        title={title}
        description={description}
        aside={<span className="text-[12.5px] text-muted-foreground tabular-nums">{count === 1 ? "1 item" : `${count} items`}</span>}
      />
      <ul className="grid gap-3" aria-label="Items">
        {visible.map((line) => {
          const qty = line.quantity ?? 1;
          return (
            <li key={line.id} className="flex items-center gap-3">
              <Thumb line={line} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="leading-snug break-words">{line.name}</span>
                <span className="text-[12.5px] leading-snug text-muted-foreground tabular-nums">
                  {line.description ? `${line.description} · ` : ""}
                  {qty > 1 ? `${qty} × ${money(line.unitPrice)}` : `Qty 1`}
                </span>
              </span>
              <span className="shrink-0 font-medium tabular-nums">{money(line.unitPrice * qty)}</span>
            </li>
          );
        })}
      </ul>
      {extra > 0 && !done ? (
        <Button variant="quiet" size="sm" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)} className="mt-2">
          {showAll ? "Show fewer" : `Show ${extra} more`}
        </Button>
      ) : null}

      <dl className="mt-4 grid gap-1.5 border-t pt-3 text-[13px] tabular-nums">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{money(subtotal)}</dd>
        </div>
        {discount ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{discount.label}</dt>
            <dd className="text-emerald-700 dark:text-emerald-400">−{money(Math.abs(discount.amount))}</dd>
          </div>
        ) : null}
        {shipping ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{shipping.label}</dt>
            <dd>{shipping.amount === 0 ? "Free" : money(shipping.amount)}</dd>
          </div>
        ) : null}
        {tax ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{tax.label}</dt>
            <dd>{money(tax.amount)}</dd>
          </div>
        ) : null}
        <div className="mt-1 flex items-baseline justify-between gap-3 border-t pt-2.5">
          <dt className="text-[13.5px] font-medium">Total</dt>
          <dd className="text-[16px] font-semibold tracking-tight">{money(total)}</dd>
        </div>
      </dl>
      {note ? <p className="mt-2 text-[12.5px] leading-snug text-pretty text-muted-foreground">{note}</p> : null}

      <SubmitError message={done || disabled ? null : error} />
      <AnswerCardFooter>
        {place.done ? (
          <ReceiptNote>{receipt}</ReceiptNote>
        ) : drop.done ? (
          <span className="mr-auto flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <CrossGlyph className="size-3.5" />
            {cancelledLabel}
          </span>
        ) : disabled ? (
          <FooterNote>{disabledNote}</FooterNote>
        ) : (
          <>
            {onCancel ? (
              <Button
                variant="ghost"
                size="md"
                loading={drop.pending}
                disabled={place.pending}
                onClick={() => {
                  place.clearError();
                  void drop.submit();
                }}
              >
                {cancelLabel}
              </Button>
            ) : null}
            <Button
              size="md"
              loading={place.pending}
              disabled={drop.pending}
              onClick={() => {
                drop.clearError();
                void place.submit();
              }}
            >
              {submitLabel}
            </Button>
          </>
        )}
      </AnswerCardFooter>
      <LiveNote>{done ? receipt : pending ? "Sending" : ""}</LiveNote>
    </section>
  );
}

export default OrderCard;

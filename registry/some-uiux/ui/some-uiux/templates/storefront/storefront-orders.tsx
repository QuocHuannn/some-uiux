"use client";

/**
 * Adapted from vercel/shop (MIT, © 2025 Vercel, Inc.) components/account/order-display.tsx and the account order
 * pages under app/account @ed8afb2.
 *
 * Order history: each order with its status, items, total and Buy again; an order page with the delivery steps,
 * tracking, the lines, the payment summary and the address.
 */
import { useId } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Empty } from "@/components/ui/some-uiux/empty";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ProductArt } from "./storefront-art";
import { colorOf, longDate, orderCount, orderSubtotal, orderTotal, PRODUCT_BY_ID, shortDate, usd2, variantLabel, type Order, type OrderStatus } from "./storefront-data";
import { glyph, ICON } from "./storefront-parts";

const TONE: Record<OrderStatus, BadgeTone> = { Processing: "info", Shipped: "accent", Delivered: "success", Cancelled: "neutral" };

function Thumbs({ order }: { order: Order }) {
  return (
    <div className="flex -space-x-2" aria-hidden="true">
      {order.lines.slice(0, 4).map((l, i) => {
        const p = PRODUCT_BY_ID.get(l.productId);
        if (!p) return null;
        return <ProductArt key={i} kind={p.kind} color={colorOf(p, l.color).hex} className="size-14 rounded-lg ring-2 ring-card" />;
      })}
    </div>
  );
}

export interface OrdersViewProps {
  orders: Order[];
  /** An order placed just now: highlighted, with a note on top. */
  fresh: string | null;
  onOpenOrder: (id: string) => void;
  onBuyAgain: (order: Order) => void;
  onShop: () => void;
}

export function OrdersView({ orders, fresh, onOpenOrder, onBuyAgain, onShop }: OrdersViewProps) {
  const placed = fresh ? orders.find((o) => o.id === fresh) : undefined;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="font-heading text-[26px] font-semibold tracking-tight sm:text-[30px]">Orders</h1>
        <p className="text-[14px] text-muted-foreground">Track what is on its way and buy your favourites again.</p>
      </header>

      {placed && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-emerald-600/25 bg-emerald-500/[0.07] px-4 py-3.5 text-[13.5px]">
          <span className="mt-0.5 grid size-5 flex-none place-items-center rounded-full bg-emerald-600 text-white">{glyph(ICON.check, "size-3")}</span>
          <p className="text-pretty">
            <span className="font-medium">Order #{placed.number} is placed.</span> We sent a confirmation to your email and will let you know when it ships.
          </p>
        </div>
      )}

      {orders.length === 0 ? (
        <Empty bordered icon={glyph(ICON.box)} title="No orders yet" description="When you place an order it shows up here, with its tracking." actions={<Button onClick={onShop}>Start shopping</Button>} />
      ) : (
        <ul className="flex flex-col gap-4" aria-label="Your orders">
          {orders.map((o) => {
            const names = o.lines.map((l) => PRODUCT_BY_ID.get(l.productId)?.name).filter(Boolean) as string[];
            const count = orderCount(o);
            return (
              <li key={o.id} className={cn("rounded-2xl border bg-card transition-shadow duration-(--su-dur)", o.id === fresh && "shadow-[0_0_0_2px_color-mix(in_srgb,var(--color-emerald-500)_45%,transparent)]")}>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b px-4 py-3 text-[13px] sm:px-5">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground">Order</span>
                    <span className="font-medium tabular-nums">#{o.number}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-muted-foreground">Placed</span>
                    <span className="tabular-nums">{longDate(o.placedAt)}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-muted-foreground">Total</span>
                    <span className="font-medium tabular-nums">{usd2(orderTotal(o))}</span>
                  </div>
                  <Badge tone={TONE[o.status]} dot className="ml-auto">
                    {o.status}
                  </Badge>
                </div>
                <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                  <Thumbs order={o} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="line-clamp-2 text-[14px] leading-snug font-medium">{names.join(", ")}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {count} {count === 1 ? "item" : "items"}
                      {o.status === "Delivered" && o.steps.delivered ? ` · Delivered ${shortDate(o.steps.delivered)}` : ""}
                      {o.status === "Shipped" && o.steps.shipped ? ` · Shipped ${shortDate(o.steps.shipped)}` : ""}
                      {o.status === "Processing" ? " · Getting it ready" : ""}
                      {o.status === "Cancelled" ? " · Refunded in full" : ""}
                    </p>
                  </div>
                  <div className="flex flex-none gap-2">
                    <Button variant="secondary" size="md" onClick={() => onBuyAgain(o)} icon={glyph(ICON.repeat)} aria-label={`Buy again, order ${o.number}`}>
                      Buy again
                    </Button>
                    <Button variant="ghost" size="md" onClick={() => onOpenOrder(o.id)} iconRight={glyph(ICON.chevronRight)} aria-label={`View order ${o.number}`}>
                      View
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const STEPS = [
  { id: "placed", label: "Placed" },
  { id: "packed", label: "Packed" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
] as const;

export interface OrderDetailProps {
  order: Order;
  onBack: () => void;
  onBuyAgain: (order: Order) => void;
  onOpenProduct: (id: string, color?: string) => void;
}

export function OrderDetail({ order, onBack, onBuyAgain, onOpenProduct }: OrderDetailProps) {
  const uid = useId();
  const cancelled = order.status === "Cancelled";
  const reached = STEPS.filter((s) => order.steps[s.id]).length;
  const subtotal = orderSubtotal(order);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-4">
        <a href="#/orders" onClick={(e) => (e.preventDefault(), onBack())} className={cn("flex w-fit items-center gap-1 rounded-[4px] text-[13px] text-muted-foreground hover:text-foreground", focusRing)}>
          {glyph(ICON.chevronLeft, "size-3.5")}
          All orders
        </a>
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-heading flex flex-wrap items-center gap-3 text-[26px] font-semibold tracking-tight sm:text-[30px]">
              Order #{order.number}
              <Badge tone={TONE[order.status]} dot size="lg">
                {order.status}
              </Badge>
            </h1>
            <p className="text-[14px] text-muted-foreground">Placed {longDate(order.placedAt)}</p>
          </div>
          <Button variant="secondary" icon={glyph(ICON.repeat)} onClick={() => onBuyAgain(order)}>
            Buy again
          </Button>
        </header>
      </div>

      <section aria-label="Delivery" className="rounded-2xl border bg-card p-4 sm:p-5">
        {cancelled ? (
          <p className="text-[13.5px] text-pretty text-muted-foreground">This order was cancelled on {longDate(order.placedAt)} and refunded in full to your card.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <ol className="grid grid-cols-4 gap-2">
              {STEPS.map((s, i) => {
                const done = i < reached;
                const at = order.steps[s.id];
                return (
                  <li key={s.id} className="flex flex-col gap-2" aria-current={i === reached - 1 ? "step" : undefined}>
                    <span className={cn("h-1.5 rounded-full", done ? "bg-foreground" : "bg-foreground/10")} />
                    <span className={cn("text-[13px] font-medium", !done && "text-muted-foreground")}>
                      {s.label}
                      {!done && <span className="sr-only">, not yet</span>}
                    </span>
                    <span className="text-[12px] text-muted-foreground tabular-nums">{at ? shortDate(at) : "—"}</span>
                  </li>
                );
              })}
            </ol>
            {order.tracking && (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t pt-3.5 text-[13px]">
                {glyph(ICON.truck, "size-4 text-muted-foreground")}
                <span className="text-muted-foreground">Tracking</span>
                <span className="font-mono text-[12.5px] tabular-nums">{order.tracking}</span>
              </p>
            )}
          </div>
        )}
      </section>

      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_240px]">
        <section aria-labelledby={`${uid}-items`} className="rounded-2xl border bg-card">
          <h2 id={`${uid}-items`} className="font-heading border-b px-4 py-3 text-[14px] font-semibold sm:px-5">
            Items
          </h2>
          <ul className="flex flex-col px-4 sm:px-5">
            {order.lines.map((l, i) => {
              const p = PRODUCT_BY_ID.get(l.productId);
              if (!p) return null;
              return (
                <li key={i} className="flex items-center gap-3.5 border-b py-3.5 last:border-b-0">
                  <ProductArt kind={p.kind} color={colorOf(p, l.color).hex} className="size-16 flex-none rounded-lg" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <a href={`#/product/${p.id}`} onClick={(e) => (e.preventDefault(), onOpenProduct(p.id, l.color))} className={cn("w-fit rounded-[4px] text-[14px] leading-snug font-medium underline-offset-4 hover:underline", focusRing)}>
                      {p.name}
                    </a>
                    <span className="text-[12.5px] text-muted-foreground">
                      {variantLabel(l.color, l.size)} · Qty {l.qty}
                    </span>
                  </div>
                  <span className="text-[14px] tabular-nums">{usd2(l.price * l.qty)}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="flex flex-col gap-6">
          <section aria-labelledby={`${uid}-pay`} className="rounded-2xl border bg-card p-4 sm:p-5">
            <h2 id={`${uid}-pay`} className="font-heading mb-3 text-[14px] font-semibold">
              Payment
            </h2>
            <dl className="grid gap-1.5 text-[13px] tabular-nums">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{usd2(subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Discount</dt>
                  <dd className="text-emerald-700 dark:text-emerald-400">−{usd2(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Shipping</dt>
                <dd>{order.shipping ? usd2(order.shipping) : "Free"}</dd>
              </div>
              <div className="mt-1 flex justify-between gap-3 border-t pt-2.5 font-medium">
                <dt>Total</dt>
                <dd>{usd2(orderTotal(order))}</dd>
              </div>
            </dl>
            <p className="mt-3 flex items-center gap-2 text-[12.5px] text-muted-foreground">
              {glyph(ICON.card, "size-3.5")}
              Card ending 4242
            </p>
          </section>
          <section aria-labelledby={`${uid}-ship`} className="rounded-2xl border bg-card p-4 sm:p-5">
            <h2 id={`${uid}-ship`} className="font-heading mb-3 text-[14px] font-semibold">
              Shipping to
            </h2>
            <address className="text-[13px] leading-relaxed text-foreground/80 not-italic">
              {order.address.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
          </section>
        </div>
      </div>
    </div>
  );
}

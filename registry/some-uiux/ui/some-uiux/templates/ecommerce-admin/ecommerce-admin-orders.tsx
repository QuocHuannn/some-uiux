"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/ecommerce/_components/recent-orders.tsx and recent-orders-table/{columns.tsx,schema.ts} @5758ace.
 *
 * The Orders view and the order sheet. The table has quick tabs (All, To ship, Unpaid, Refunded), payment,
 * fulfillment, date and total filters, search, and bulk actions (mark fulfilled, export CSV). A row opens the order:
 * line items, customer, shipping address and timeline, with Mark paid, Mark fulfilled and Refund (confirmed in a
 * dialog). Every change lands in the table at once and can be undone.
 */
import { useId, useMemo, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { useToast } from "@/components/ui/some-uiux/toast";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { subtotalOf, totalOf, trackingOf, unitsOf, type Customer, type Order, type Product } from "./ecommerce-admin-data";
import { downloadCsv, formatDate, formatDateTime, formatTime, FulfillmentBadge, glyph, ICON, localDay, PageHeader, PaymentBadge, ProductThumb, usd, usd0, useCompact } from "./ecommerce-admin-parts";

export type OrderTab = "all" | "unfulfilled" | "unpaid" | "refunded";
export type Undo = () => void;

/** An order can be fulfilled while it is unfulfilled and not refunded. */
export const canFulfil = (o: Order) => o.fulfillment === "Unfulfilled" && o.payment !== "Refunded";

const TABS: { id: OrderTab; label: string; test: (o: Order) => boolean; empty: string }[] = [
  { id: "all", label: "All", test: () => true, empty: "No orders yet." },
  { id: "unfulfilled", label: "To ship", test: canFulfil, empty: "Nothing left to ship: every paid order is fulfilled." },
  { id: "unpaid", label: "Unpaid", test: (o) => o.payment === "Pending", empty: "No unpaid orders." },
  { id: "refunded", label: "Refunded", test: (o) => o.payment === "Refunded", empty: "No refunded orders." },
];

/** The CSV of a list of orders, one row per order. */
export function exportOrders(filename: string, list: Order[], customers: Map<string, Customer>) {
  downloadCsv(filename, [
    ["Order", "Placed (UTC)", "Customer", "Email", "Items", "Subtotal", "Shipping", "Total", "Payment", "Fulfillment"],
    ...list.map((o) => {
      const c = customers.get(o.customerId);
      return [`#${o.number}`, new Date(o.placed).toISOString(), c?.name ?? "", c?.email ?? "", unitsOf(o), subtotalOf(o).toFixed(2), o.shipping.toFixed(2), totalOf(o).toFixed(2), o.payment, o.fulfillment];
    }),
  ]);
}

/* ── The Orders view ── */

export interface OrdersViewProps {
  orders: Order[];
  customers: Map<string, Customer>;
  tab: OrderTab;
  onTabChange: (tab: OrderTab) => void;
  onOpenOrder: (id: string) => void;
  /** Marks the orders fulfilled; returns how many changed and how to undo it. */
  onFulfil: (ids: string[]) => { count: number; undo: Undo };
}

export function OrdersView({ orders, customers, tab, onTabChange, onOpenOrder, onFulfil }: OrdersViewProps) {
  const toast = useToast();
  const compact = useCompact();
  const [selected, setSelected] = useState<string[]>([]);
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.id, orders.filter(t.test).length])) as Record<OrderTab, number>, [orders]);
  const rowFilter = useMemo(() => TABS.find((t) => t.id === tab)!.test, [tab]);
  const revenue = useMemo(() => orders.reduce((s, o) => (o.payment === "Refunded" ? s : s + totalOf(o)), 0), [orders]);

  const columns = useMemo<DataColumn<Order>[]>(
    () => [
      {
        id: "number",
        header: "Order",
        label: "Order",
        accessor: (o) => `#${o.number}`,
        compare: (a, b) => a.number - b.number,
        sortable: true,
        hideable: false,
        width: 92,
        cell: (o) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenOrder(o.id);
            }}
            className={cn("rounded-[6px] font-medium tabular-nums underline-offset-4 hover:underline", focusRing)}
          >
            #{o.number}
            <span className="sr-only">, open order</span>
          </button>
        ),
      },
      { id: "date", header: "Date", label: "Date", accessor: (o) => localDay(o.placed), compare: (a, b) => a.placed - b.placed, sortable: true, searchable: false, variant: "date", width: 148, cell: (o) => <span className="text-muted-foreground tabular-nums">{formatDateTime(o.placed)}</span> },
      {
        id: "customer",
        header: "Customer",
        label: "Customer",
        accessor: (o) => customers.get(o.customerId)?.name ?? "",
        sortable: true,
        cell: (o) => {
          const name = customers.get(o.customerId)?.name ?? "Guest";
          return (
            <span className="flex items-center gap-2.5">
              <Avatar label={name} size="xs" shape="circle" decorative />
              <span className="max-w-48 truncate">{name}</span>
            </span>
          );
        },
      },
      { id: "payment", header: "Payment", label: "Payment", accessor: "payment", sortable: true, searchable: false, variant: "select", options: [{ value: "Paid" }, { value: "Pending" }, { value: "Refunded" }], cell: (o) => <PaymentBadge value={o.payment} /> },
      { id: "fulfillment", header: "Fulfillment", label: "Fulfillment", accessor: "fulfillment", sortable: true, searchable: false, variant: "select", options: [{ value: "Unfulfilled" }, { value: "Fulfilled" }], cell: (o) => <FulfillmentBadge value={o.fulfillment} /> },
      { id: "items", header: "Items", label: "Items", accessor: (o) => unitsOf(o), align: "end", sortable: true, searchable: false, width: 72 },
      { id: "total", header: "Total", label: "Total", accessor: (o) => totalOf(o), align: "end", sortable: true, searchable: false, variant: "range", formatFilter: (n) => usd0(n), width: 104, cell: (o) => <span className={cn("font-medium", o.payment === "Refunded" && "text-muted-foreground line-through decoration-1")}>{usd(totalOf(o))}</span> },
    ],
    [customers, onOpenOrder],
  );

  const bulkFulfil = (ids: string[], clear: () => void) => {
    const { count, undo } = onFulfil(ids);
    const skipped = ids.length - count;
    clear();
    toast({
      title: count ? `${count} ${count === 1 ? "order" : "orders"} marked fulfilled` : "Nothing to fulfil",
      description: skipped ? `${skipped} skipped: already fulfilled or refunded.` : undefined,
      tone: count ? "success" : "warning",
      action: count ? { label: "Undo", onClick: undo } : undefined,
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Orders" description={`${orders.length.toLocaleString("en-US")} orders in the last six months, ${usd0(revenue)} after refunds.`}>
        <Button variant="secondary" size="sm" icon={glyph(ICON.download)} disabled={counts[tab] === 0} onClick={() => exportOrders(`halden-orders-${tab}.csv`, orders.filter(rowFilter), customers)}>
          Export
        </Button>
      </PageHeader>
      <div className="flex flex-col gap-4">
        <div className="shadow-[inset_0_-1px_0_var(--border)]">
          <Tabs
            value={tab}
            onValueChange={(v) => {
              setSelected([]);
              onTabChange(v as OrderTab);
            }}
            variant="underline"
          >
            <TabsList aria-label="Order views" flush>
              {TABS.map((t) => (
                <TabsTrigger key={t.id} value={t.id} badge={<Badge size="sm" shape="pill">{counts[t.id].toLocaleString("en-US")}</Badge>}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <DataTable
          aria-label="Orders"
          rows={orders}
          rowFilter={rowFilter}
          columns={columns}
          getRowId={(o) => o.id}
          defaultSort={[{ id: "date", desc: true }]}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          filterBar
          controls={!compact}
          pageSize={25}
          bulkNoun={["order", "orders"]}
          bulkActions={({ ids, rows, clear }) => (
            <>
              <Button size="sm" variant="secondary" icon={glyph(ICON.check)} onClick={() => bulkFulfil(ids, clear)}>
                Mark fulfilled
              </Button>
              <Button size="sm" variant="secondary" icon={glyph(ICON.download)} onClick={() => exportOrders(`halden-orders-${rows.length}.csv`, rows, customers)}>
                Export CSV
              </Button>
            </>
          )}
          onRowClick={(o) => onOpenOrder(o.id)}
          empty={<span>{counts[tab] === 0 ? TABS.find((t) => t.id === tab)!.empty : "No orders match these filters."}</span>}
        />
      </div>
    </div>
  );
}

/* ── The order sheet ── */

const REASONS = ["Customer request", "Damaged in transit", "Wrong item sent", "Other"];

export interface OrderSheetProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customers: Map<string, Customer>;
  products: Map<string, Product>;
  customerStats: Map<string, { orders: number; spend: number }>;
  compact: boolean;
  onFulfil: (ids: string[]) => { count: number; undo: Undo };
  onMarkPaid: (id: string) => Undo;
  /** Refunds the order; returns how to undo it. The sheet closes first so the toast and its Undo are reachable. */
  onRefund: (id: string, opts: { restock: boolean; reason: string }) => void;
  onOpenCustomer: (id: string) => void;
}

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2.5">
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h3 id={id} className="text-[12px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function OrderSheet({ order, open, onOpenChange, customers, products, customerStats, compact, onFulfil, onMarkPaid, onRefund, onOpenCustomer }: OrderSheetProps) {
  const [notice, setNotice] = useState<{ text: string; undo: Undo } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [restock, setRestock] = useState(true);
  const restockId = useId();
  const reasonId = useId();

  // A different order starts clean.
  const orderId = order?.id;
  const [shownId, setShownId] = useState(orderId);
  if (orderId !== shownId) {
    setShownId(orderId);
    setNotice(null);
    setConfirm(false);
    setReason(REASONS[0]);
    setRestock(true);
  }

  if (!order) return <Sheet open={false} onOpenChange={onOpenChange} label="Order" />;
  const c = customers.get(order.customerId);
  const stats = customerStats.get(order.customerId);
  const units = unitsOf(order);
  const fulfilled = order.fulfillment === "Fulfilled";

  const fulfil = () => {
    const { undo } = onFulfil([order.id]);
    setNotice({ text: `Marked fulfilled. Tracking ${trackingOf(order.number)} sent to the customer.`, undo });
  };
  const markPaid = () => setNotice({ text: `Payment of ${usd(totalOf(order))} recorded.`, undo: onMarkPaid(order.id) });

  const actions = (
    <div className="flex w-full flex-wrap items-center gap-2">
      {order.payment === "Paid" && (
        <Button variant="destructive" size="sm" icon={glyph(ICON.refund)} onClick={() => setConfirm(true)}>
          Refund
        </Button>
      )}
      <span className="flex-1" />
      {order.payment === "Pending" && (
        <Button variant="secondary" size="sm" icon={glyph(ICON.card)} onClick={markPaid}>
          Mark paid
        </Button>
      )}
      {canFulfil(order) ? (
        <Button size="sm" icon={glyph(ICON.check)} onClick={fulfil}>
          Mark fulfilled
        </Button>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      )}
    </div>
  );

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={onOpenChange}
        side={compact ? "bottom" : "right"}
        size="lg"
        title={`Order #${order.number}`}
        description={`Placed ${formatDate(order.placed)} at ${formatTime(order.placed)} · ${units} ${units === 1 ? "item" : "items"}`}
        footer={actions}
        bodyClassName="px-5 pt-1 pb-5"
      >
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <PaymentBadge value={order.payment} />
            <FulfillmentBadge value={order.fulfillment} />
          </div>

          <div role="status" aria-live="polite" className="empty:hidden">
            {notice && (
              <div className="flex items-center gap-3 rounded-xl border bg-muted/40 px-3 py-2.5 text-[13px]">
                <span className="grid size-5 flex-none place-items-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">{glyph(ICON.check, "size-3")}</span>
                <span className="min-w-0 flex-1">{notice.text}</span>
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => {
                    notice.undo();
                    setNotice(null);
                  }}
                >
                  Undo
                </Button>
              </div>
            )}
          </div>

          <Section title="Items">
            <ul className="flex flex-col divide-y rounded-xl border [&>li]:[border-color:color-mix(in_srgb,var(--foreground)_7%,transparent)]">
              {order.items.map((li) => {
                const p = products.get(li.productId);
                return (
                  <li key={li.productId} className="flex items-center gap-3 px-3 py-2.5">
                    {p && <ProductThumb product={p} size={36} />}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[13.5px] font-medium">{p?.name ?? "Removed product"}</span>
                      <span className="text-[12px] text-muted-foreground tabular-nums">
                        {p && <span className="font-mono">{p.sku} · </span>}
                        {li.qty} × {usd(li.price)}
                      </span>
                    </span>
                    <span className="text-[13.5px] tabular-nums">{usd(li.qty * li.price)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 px-3 text-[13px] tabular-nums">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="text-right">{usd(subtotalOf(order))}</dd>
              <dt className="text-muted-foreground">Shipping</dt>
              <dd className="text-right">{order.shipping ? usd(order.shipping) : "Free"}</dd>
              <dt className="font-medium">Total</dt>
              <dd className={cn("text-right font-medium", order.payment === "Refunded" && "text-muted-foreground line-through decoration-1")}>{usd(totalOf(order))}</dd>
              {order.payment === "Refunded" && (
                <>
                  <dt className="text-muted-foreground">Refunded</dt>
                  <dd className="text-right">−{usd(totalOf(order))}</dd>
                </>
              )}
            </dl>
          </Section>

          {c && (
            <Section
              title="Customer"
              action={
                <Button variant="ghost" size="xs" iconRight={glyph(ICON.arrowRight)} onClick={() => onOpenCustomer(c.id)}>
                  View customer
                </Button>
              }
            >
              <div className="flex items-center gap-3">
                <Avatar label={c.name} size="md" shape="circle" decorative />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-[13.5px] font-medium">{c.name}</span>
                  <a href={`mailto:${c.email}`} className={cn("truncate rounded-[4px] text-[12.5px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline", focusRing)}>
                    {c.email}
                  </a>
                </div>
                {stats && (
                  <span className="ml-auto flex-none text-right text-[12.5px] text-muted-foreground tabular-nums">
                    {stats.orders} {stats.orders === 1 ? "order" : "orders"}
                    <br />
                    {usd0(stats.spend)} spent
                  </span>
                )}
              </div>
            </Section>
          )}

          {c && (
            <Section title="Shipping address">
              <address className="flex gap-2.5 text-[13px] leading-5 not-italic">
                {glyph(ICON.pin, "mt-0.5 size-4 flex-none text-muted-foreground")}
                <span>
                  {c.name}
                  <br />
                  {c.street}
                  <br />
                  {c.cityLine}
                  <br />
                  {c.country}
                </span>
              </address>
              <p className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
                {glyph(ICON.truck, "size-4 flex-none")}
                {fulfilled ? (
                  <span>
                    Standard shipping · <span className="font-mono text-foreground">{trackingOf(order.number)}</span>
                  </span>
                ) : (
                  <span>Standard shipping · not shipped yet</span>
                )}
              </p>
            </Section>
          )}

          <Section title="Timeline">
            <ol className="relative flex flex-col gap-3.5 pl-5 before:absolute before:top-1.5 before:bottom-1.5 before:left-[5px] before:w-px before:bg-border">
              {[...order.timeline].reverse().map((e, i) => (
                <li key={`${e.at}-${i}`} className="relative flex flex-col gap-0.5">
                  <span aria-hidden="true" className={cn("absolute top-1.5 -left-5 size-[11px] rounded-full border-2 border-popover", i === 0 ? "bg-foreground" : "bg-muted-foreground/40")} />
                  <span className="text-[13px]">{e.text}</span>
                  <span className="text-[12px] text-muted-foreground tabular-nums">{formatDateTime(e.at)}</span>
                </li>
              ))}
            </ol>
          </Section>
        </div>
      </Sheet>

      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        sheet
        title={`Refund order #${order.number}?`}
        description={`${c?.name ?? "The customer"} gets ${usd(totalOf(order))} back on the card they paid with.`}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              data-autofocus
              onClick={() => {
                setConfirm(false);
                onRefund(order.id, { restock, reason });
              }}
            >
              Refund {usd(totalOf(order))}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4 pb-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={reasonId} className="text-[13px] font-medium">
              Reason
            </label>
            <Select id={reasonId} value={reason} onChange={(e) => setReason(e.target.value)} options={REASONS} />
          </div>
          <Checkbox id={restockId} checked={restock} onChange={(e) => setRestock(e.target.checked)} label={`Put ${units} ${units === 1 ? "item" : "items"} back in stock`} description="Adds the quantities back to each product." />
        </div>
      </Dialog>
    </>
  );
}

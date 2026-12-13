"use client";

/**
 * The Customers view and the customer sheet of the E-commerce Admin: who bought, how often, how much and from
 * where. Orders, lifetime spend and the last order come from the orders, so a refund lowers the spend at once.
 * A row opens the customer with their orders; an order opens in the order sheet.
 */
import { useMemo, useState } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { useToast } from "@/components/ui/some-uiux/toast";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { totalOf, unitsOf, type Customer, type Order } from "./ecommerce-admin-data";
import { downloadCsv, formatDate, formatShort, FulfillmentBadge, glyph, ICON, localDay, PageHeader, PaymentBadge, usd, usd0, useCompact } from "./ecommerce-admin-parts";

export interface CustomerStats {
  orders: number;
  /** Lifetime spend, refunds excluded. */
  spend: number;
  /** Timestamp of the latest order, or null. */
  last: number | null;
}

/** Per-customer totals from the orders. */
export function customerStats(customers: Customer[], orders: Order[]): Map<string, CustomerStats> {
  const m = new Map<string, CustomerStats>(customers.map((c) => [c.id, { orders: 0, spend: 0, last: null }]));
  for (const o of orders) {
    const s = m.get(o.customerId);
    if (!s) continue;
    s.orders++;
    if (o.payment !== "Refunded") s.spend += totalOf(o);
    if (s.last === null || o.placed > s.last) s.last = o.placed;
  }
  return m;
}

type Row = Customer & CustomerStats;

export interface CustomersViewProps {
  customers: Customer[];
  stats: Map<string, CustomerStats>;
  onOpenCustomer: (id: string) => void;
}

export function CustomersView({ customers, stats, onOpenCustomer }: CustomersViewProps) {
  const compact = useCompact();
  const rows = useMemo<Row[]>(() => customers.map((c) => ({ ...c, ...stats.get(c.id)! })), [customers, stats]);
  const lifetime = rows.reduce((s, r) => s + r.spend, 0);
  const repeat = rows.filter((r) => r.orders > 1).length;

  const columns = useMemo<DataColumn<Row>[]>(
    () => [
      {
        id: "name",
        header: "Customer",
        label: "Customer",
        accessor: "name",
        sortable: true,
        hideable: false,
        cell: (r) => (
          <span className="flex items-center gap-3">
            <Avatar label={r.name} size="sm" shape="circle" decorative />
            <span className="flex min-w-0 flex-col">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCustomer(r.id);
                }}
                className={cn("max-w-56 truncate rounded-[4px] text-left font-medium underline-offset-4 hover:underline", focusRing)}
              >
                {r.name}
                <span className="sr-only">, open customer</span>
              </button>
              <span className="max-w-56 truncate text-[12px] text-muted-foreground">{r.email}</span>
            </span>
          </span>
        ),
      },
      { id: "email", header: "Email", label: "Email", accessor: "email", defaultHidden: true },
      { id: "orders", header: "Orders", label: "Orders", accessor: "orders", align: "end", sortable: true, searchable: false, variant: "range", width: 88 },
      { id: "spend", header: "Lifetime spend", label: "Lifetime spend", accessor: "spend", align: "end", sortable: true, searchable: false, variant: "range", formatFilter: (n) => usd0(n), width: 132, cell: (r) => <span className="font-medium">{usd(r.spend)}</span> },
      { id: "last", header: "Last order", label: "Last order", accessor: (r) => (r.last === null ? null : localDay(r.last)), compare: (a, b) => (a.last ?? 0) - (b.last ?? 0), sortable: true, searchable: false, variant: "date", width: 128, cell: (r) => <span className="text-muted-foreground tabular-nums">{r.last === null ? "None yet" : formatDate(r.last)}</span> },
      { id: "location", header: "Location", label: "Location", accessor: (r) => `${r.city}, ${r.country}`, sortable: true, cell: (r) => <span className="text-muted-foreground">{r.city}, {r.country}</span> },
      { id: "country", header: "Country", label: "Country", accessor: "country", variant: "select", defaultHidden: true },
    ],
    [onOpenCustomer],
  );

  const exportCsv = (list: Row[], name: string) =>
    downloadCsv(name, [["Name", "Email", "Orders", "Lifetime spend (USD)", "Last order (UTC)", "City", "Country"], ...list.map((r) => [r.name, r.email, r.orders, r.spend.toFixed(2), r.last === null ? "" : new Date(r.last).toISOString().slice(0, 10), r.city, r.country])]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Customers" description={`${rows.length} customers, ${repeat} of them repeat buyers, ${usd0(lifetime)} lifetime spend.`}>
        <Button variant="secondary" size="sm" icon={glyph(ICON.download)} onClick={() => exportCsv(rows, "halden-customers.csv")}>
          Export
        </Button>
      </PageHeader>
      <DataTable
        aria-label="Customers"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.id}
        defaultSort={[{ id: "spend", desc: true }]}
        selectable
        filterBar
        controls={!compact}
        defaultDensity="comfortable"
        pageSize={25}
        bulkNoun={["customer", "customers"]}
        bulkActions={({ rows: picked, clear }) => (
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={glyph(ICON.download)}
              onClick={() => {
                exportCsv(picked, `halden-customers-${picked.length}.csv`);
                clear();
              }}
            >
              Export CSV
            </Button>
          </>
        )}
        onRowClick={(r) => onOpenCustomer(r.id)}
        empty={<span>No customers match these filters.</span>}
      />
    </div>
  );
}

/* ── The customer sheet ── */

export interface CustomerSheetProps {
  customer: Customer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orders: Order[];
  stats: CustomerStats | undefined;
  compact: boolean;
  onOpenOrder: (id: string) => void;
}

const SHOW = 8;

export function CustomerSheet({ customer, open, onOpenChange, orders, stats, compact, onOpenOrder }: CustomerSheetProps) {
  const toast = useToast();
  const [all, setAll] = useState(false);
  const [shownFor, setShownFor] = useState(customer?.id);
  // A different customer starts with the short list again.
  if (shownFor !== customer?.id) {
    setShownFor(customer?.id);
    setAll(false);
  }
  const theirs = useMemo(() => (customer ? orders.filter((o) => o.customerId === customer.id) : []), [orders, customer]);

  if (!customer) return <Sheet open={false} onOpenChange={onOpenChange} label="Customer" />;
  const list = all ? theirs : theirs.slice(0, SHOW);
  const aov = stats && stats.orders ? stats.spend / Math.max(1, theirs.filter((o) => o.payment !== "Refunded").length) : 0;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(customer.email);
      toast({ title: "Email copied", description: customer.email, tone: "success" });
    } catch {
      toast({ title: "Could not copy", description: "Your browser blocked the clipboard. Select the address instead.", tone: "warning" });
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side={compact ? "bottom" : "right"}
      size="lg"
      title={customer.name}
      description={`${customer.city}, ${customer.country}`}
      bodyClassName="px-5 pt-1 pb-5"
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={glyph(ICON.copy)} onClick={copy}>
            Copy email
          </Button>
          <span className="flex-1" />
          <a href={`mailto:${customer.email}`} className={buttonClass("primary", "sm")}>
            {glyph(ICON.mail)}
            Email {customer.name.split(" ")[0]}
          </a>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Avatar label={customer.name} size="lg" shape="circle" decorative />
          <div className="flex min-w-0 flex-col gap-0.5">
            <a href={`mailto:${customer.email}`} className={cn("truncate rounded-[4px] text-[13.5px] underline-offset-4 hover:underline", focusRing)}>
              {customer.email}
            </a>
            <span className="text-[12.5px] text-muted-foreground">
              {customer.street}, {customer.cityLine}
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-3 divide-x rounded-xl border [&>div]:[border-color:color-mix(in_srgb,var(--foreground)_7%,transparent)]">
          {[
            { label: "Orders", value: String(stats?.orders ?? 0) },
            { label: "Lifetime", value: usd0(stats?.spend ?? 0) },
            { label: "Avg. order", value: aov ? usd(aov) : "None" },
          ].map((s) => (
            <div key={s.label} className="flex min-w-0 flex-col gap-0.5 px-3 py-2.5">
              <dt className="text-[12px] text-muted-foreground">{s.label}</dt>
              <dd className="truncate text-[16px] font-medium tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>

        <section aria-label="Orders" className="flex flex-col gap-2.5">
          <h3 className="text-[12px] font-medium tracking-[0.06em] text-muted-foreground uppercase">Orders</h3>
          {theirs.length === 0 ? (
            <Empty size="sm" bordered title="No orders yet" description="Their orders show here once they buy." />
          ) : (
            <>
              <ul className="flex flex-col divide-y rounded-xl border [&>li]:[border-color:color-mix(in_srgb,var(--foreground)_7%,transparent)]">
                {list.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => onOpenOrder(o.id)}
                      aria-label={`Order #${o.number}, ${formatDate(o.placed)}, ${usd(totalOf(o))}, ${o.payment}, ${o.fulfillment}`}
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left outline-none first:rounded-t-xl last:rounded-b-xl hover:bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
                    >
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="flex items-baseline gap-2">
                          <span className="text-[13.5px] font-medium tabular-nums">#{o.number}</span>
                          <span className="text-[12px] text-muted-foreground">
                            {formatShort(o.placed)} · {unitsOf(o)} {unitsOf(o) === 1 ? "item" : "items"}
                          </span>
                        </span>
                        <span className="flex flex-wrap gap-1.5">
                          <PaymentBadge value={o.payment} />
                          <FulfillmentBadge value={o.fulfillment} />
                        </span>
                      </span>
                      <span className="text-[13.5px] tabular-nums">{usd(totalOf(o))}</span>
                      {glyph(ICON.arrowRight, "size-3.5 flex-none text-muted-foreground")}
                    </button>
                  </li>
                ))}
              </ul>
              {theirs.length > SHOW && (
                <Button variant="quiet" size="sm" className="self-start" onClick={() => setAll((a) => !a)} aria-expanded={all}>
                  {all ? "Show fewer" : `Show all ${theirs.length} orders`}
                </Button>
              )}
            </>
          )}
        </section>
      </div>
    </Sheet>
  );
}

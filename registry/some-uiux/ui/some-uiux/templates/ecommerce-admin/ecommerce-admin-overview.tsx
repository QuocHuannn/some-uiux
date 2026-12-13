"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/ecommerce/_components/{kpi-strip,top-products,inventory,recent-orders}.tsx @5758ace.
 *
 * The Overview view: four KPIs with their change against the previous period, revenue or orders over the period,
 * the best sellers, the products running low and the latest orders. Every figure is computed from the orders, so a
 * refund elsewhere in the app moves them.
 */
import { useMemo } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart, Sparkline } from "@/components/ui/some-uiux/chart/chart";
import { Empty } from "@/components/ui/some-uiux/empty";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import { LOW_STOCK, totalOf, unitsOf, type Customer, type Order, type Product } from "./ecommerce-admin-data";
import { change, downloadCsv, formatAgo, FulfillmentBadge, glyph, ICON, PageHeader, Panel, PaymentBadge, PERIODS, periodStats, ProductThumb, stockLevel, usd, usd0, type Period, type Totals } from "./ecommerce-admin-parts";

export type Metric = "revenue" | "orders";

const KPIS: { key: keyof Totals; title: string; icon: string; format: (n: number) => string }[] = [
  { key: "revenue", title: "Revenue", icon: ICON.revenue, format: (n) => usd0(n) },
  { key: "orders", title: "Orders", icon: ICON.orders, format: (n) => Math.round(n).toLocaleString("en-US") },
  { key: "aov", title: "Avg. order value", icon: ICON.aov, format: (n) => usd(n) },
  { key: "conversion", title: "Conversion", icon: ICON.conversion, format: (n) => `${(n * 100).toFixed(2)}%` },
];

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-[12.5px] text-muted-foreground">No earlier data</span>;
  const up = value >= 0;
  const text = `${up ? "+" : "−"}${Math.abs(value * 100).toFixed(1)}%`;
  return (
    <Badge tone={up ? "success" : "danger"} size="sm" shape="pill" icon={glyph(up ? ICON.up : ICON.down)}>
      <span className="sr-only">{up ? "Up" : "Down"} </span>
      {text}
    </Badge>
  );
}

function KpiCard({ title, icon, value, prev, format, spark, days }: { title: string; icon: string; value: number; prev: number; format: (n: number) => string; spark: number[]; days: Period }) {
  return (
    <section aria-label={title} className="flex min-w-0 flex-col gap-2 rounded-2xl border bg-card p-4 pb-3 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <h2 className="flex items-center gap-2 text-[13.5px] text-muted-foreground">
        {glyph(icon, "size-4 flex-none")}
        <span className="truncate">{title}</span>
      </h2>
      <AnimatedNumber value={value} format={format} className="text-[24px] leading-8 tracking-[-0.01em] tabular-nums" />
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Delta value={change(value, prev)} />
        <span className="text-[12.5px] text-muted-foreground">
          vs {format(prev)}
          <span className="sr-only"> in the previous {days} days</span>
        </span>
      </p>
      <div className="mt-auto pt-1">
        <Sparkline values={spark} label={`${title}, last ${days} days`} fluid height={28} color="var(--chart-1)" area />
      </div>
    </section>
  );
}

/** A row of the overview lists: a button that fills the row, with a hover tint and a focus ring inside the card. */
const ROW = "flex w-full min-w-0 items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors duration-(--su-dur-fast) hover:bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset";

export interface OverviewViewProps {
  orders: Order[];
  products: Product[];
  customers: Map<string, Customer>;
  period: Period;
  onPeriodChange: (p: Period) => void;
  /** What the chart shows. Kept by the parent so it survives a trip to another view. */
  metric: Metric;
  onMetricChange: (m: Metric) => void;
  onOpenOrder: (id: string) => void;
  onOpenProduct: (id: string, focus?: "stock") => void;
  onGo: (view: "orders" | "products") => void;
}

export function OverviewView({ orders, products, customers, period, onPeriodChange, metric, onMetricChange, onOpenOrder, onOpenProduct, onGo }: OverviewViewProps) {
  const stats = useMemo(() => periodStats(orders, period), [orders, period]);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const top = [...stats.byProduct.entries()]
    .filter(([id]) => byId.has(id))
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 5);
  const topMax = top[0]?.[1].revenue ?? 1;

  const live = products.filter((p) => p.status === "Active");
  const low = live.filter((p) => stockLevel(p.stock) !== "ok").sort((a, b) => a.stock - b.stock);
  const counts = { ok: live.length - low.length, low: low.filter((p) => p.stock > 0).length, out: low.filter((p) => p.stock <= 0).length };
  const recent = orders.slice(0, 6);
  const waiting = orders.filter((o) => o.fulfillment === "Unfulfilled" && o.payment !== "Refunded").length;

  const exportReport = () =>
    downloadCsv(`halden-overview-${period}d.csv`, [
      ["Period start", "Orders", "Revenue (USD)", "Average order (USD)", "Conversion (%)"],
      ...stats.series.map((s) => [s.x, s.orders, s.revenue.toFixed(2), s.aov.toFixed(2), (s.conversion * 100).toFixed(2)]),
    ]);

  const metricTotal = metric === "revenue" ? usd0(stats.now.revenue) : `${stats.now.orders.toLocaleString("en-US")} orders`;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Overview" description={`How the Halden store did in the last ${period} days, to Dec 4, 2026.`}>
        <SegmentedControl aria-label="Period" size="sm" value={String(period)} onValueChange={(v) => onPeriodChange(Number(v) as Period)} options={PERIODS.map((p) => ({ value: String(p.value), label: p.label }))} />
        <Button variant="secondary" size="sm" icon={glyph(ICON.download)} onClick={exportReport}>
          Export
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {KPIS.map((k) => (
          <KpiCard key={k.key} title={k.title} icon={k.icon} value={stats.now[k.key]} prev={stats.prev[k.key]} format={k.format} spark={stats.series.map((s) => s[k.key])} days={period} />
        ))}
      </div>

      <div className="grid gap-3 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={metric === "revenue" ? "Revenue" : "Orders"}
          description={`${metricTotal} in the last ${period} days · ${period === 90 ? "weekly" : "daily"}`}
          action={<SegmentedControl aria-label="Chart shows" size="sm" value={metric} onValueChange={(v) => onMetricChange(v as Metric)} options={[{ value: "revenue", label: "Revenue" }, { value: "orders", label: "Orders" }]} />}
        >
          <div className="flex min-h-[264px] flex-1 flex-col px-3 pb-3">
            <Chart
              key={metric}
              type={metric === "revenue" ? "area" : "bar"}
              data={stats.series}
              x="x"
              series={[{ key: metric, label: metric === "revenue" ? "Revenue" : "Orders", color: "var(--chart-1)" }]}
              label={`${metric === "revenue" ? "Revenue" : "Orders"} ${period === 90 ? "per week" : "per day"}, last ${period} days`}
              height="fill"
              className="flex-1"
              legend={false}
              curve="smooth"
              fadeArea
              format={metric === "revenue" ? (v) => usd0(v) : (v) => Math.round(v).toLocaleString("en-US")}
            />
          </div>
        </Panel>

        <Panel
          title="Top products"
          description={`By revenue, last ${period} days`}
          action={
            <Button variant="ghost" size="sm" iconRight={glyph(ICON.arrowRight)} onClick={() => onGo("products")}>
              All products
            </Button>
          }
          bodyClassName="pb-2"
        >
          {top.length === 0 ? (
            <Empty size="sm" title="No sales yet" description="Products show here once orders come in." />
          ) : (
            <ol className="flex flex-col">
              {top.map(([id, s], i) => {
                const p = byId.get(id)!;
                return (
                  <li key={id}>
                    <button type="button" className={ROW} onClick={() => onOpenProduct(id)}>
                      <span className="w-4 flex-none text-[12.5px] text-muted-foreground tabular-nums">{i + 1}</span>
                      <ProductThumb product={p} size={32} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="truncate text-[13.5px] font-medium">{p.name}</span>
                          <span className="flex-none text-[13px] tabular-nums">{usd0(s.revenue)}</span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="h-1 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]">
                            <span className="block h-full rounded-full bg-[color:var(--chart-1)]" style={{ width: `${(s.revenue / topMax) * 100}%` }} />
                          </span>
                          <span className="w-14 flex-none text-right text-[12px] text-muted-foreground tabular-nums">{s.units} sold</span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
      </div>

      <div className="grid gap-3 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Recent orders"
          description={waiting ? `${waiting} waiting to ship` : "Nothing waiting to ship"}
          action={
            <Button variant="ghost" size="sm" iconRight={glyph(ICON.arrowRight)} onClick={() => onGo("orders")}>
              All orders
            </Button>
          }
          bodyClassName="pb-2"
        >
          {/* The rows follow the card's width, not the window's: one line from 36rem, two below. */}
          <ul className="@container flex flex-col">
            {recent.map((o) => {
              const c = customers.get(o.customerId)!;
              return (
                <li key={o.id} className="border-t first:border-t-0 [border-color:color-mix(in_srgb,var(--foreground)_6%,transparent)]">
                  <button type="button" className={cn(ROW, "grid grid-cols-[minmax(0,1fr)_auto] gap-y-1.5 @min-[36rem]:grid-cols-[76px_minmax(0,1fr)_auto_88px]")} onClick={() => onOpenOrder(o.id)} aria-label={`Order #${o.number}, ${c.name}, ${usd(totalOf(o))}, ${o.payment}, ${o.fulfillment}`}>
                    <span className="flex flex-col @max-[36rem]:hidden">
                      <span className="text-[13px] font-medium tabular-nums">#{o.number}</span>
                      <span className="text-[12px] text-muted-foreground">{formatAgo(o.placed)}</span>
                    </span>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Avatar label={c.name} size="sm" shape="circle" decorative />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[13.5px]">{c.name}</span>
                        <span className="truncate text-[12px] text-muted-foreground">
                          <span className="@min-[36rem]:hidden">#{o.number} · {formatAgo(o.placed)} · </span>
                          {unitsOf(o)} {unitsOf(o) === 1 ? "item" : "items"}
                        </span>
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center justify-end gap-1.5 @max-[36rem]:col-span-2 @max-[36rem]:row-start-2 @max-[36rem]:justify-start @max-[36rem]:pl-[42px]">
                      <PaymentBadge value={o.payment} />
                      <FulfillmentBadge value={o.fulfillment} />
                    </span>
                    <span className="text-right text-[13.5px] font-medium tabular-nums @max-[36rem]:col-start-2 @max-[36rem]:row-start-1">{usd(totalOf(o))}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel
          title="Low stock"
          description={
            <>
              {counts.ok} in stock · {counts.low} low · {counts.out} out
            </>
          }
          bodyClassName="pb-2"
        >
          {low.length === 0 ? (
            <Empty size="sm" title="Everything is stocked" description={`No active product is at ${LOW_STOCK} units or fewer.`} />
          ) : (
            <ul className="flex flex-col">
              {low.map((p) => (
                <LowRow key={p.id} product={p} onRestock={() => onOpenProduct(p.id, "stock")} />
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function LowRow({ product: p, onRestock }: { product: Product; onRestock: () => void }) {
  const out = p.stock <= 0;
  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      <ProductThumb product={p} size={32} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13.5px] font-medium">{p.name}</span>
        <span className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <span className="font-mono">{p.sku}</span>
          <Badge tone={out ? "danger" : "warning"} size="sm">
            {out ? "Out of stock" : `${p.stock} left`}
          </Badge>
        </span>
      </span>
      <Button variant="secondary" size="xs" onClick={onRestock}>
        Restock<span className="sr-only"> {p.name}</span>
      </Button>
    </li>
  );
}

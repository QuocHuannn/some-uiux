"use client";

/**
 * Overview: what needs you (an Agent Inbox of the refund, the parcel to rebook, copy to review and low stock),
 * then how the shop sells over 7, 30 or 90 days: the headline numbers, revenue by channel, the web store funnel
 * and the best sellers. Every number is worked out from the orders.
 */
import { useMemo, useState } from "react";
import { AgentInbox } from "@/components/ui/some-uiux/agent-inbox/agent-inbox";
import type { InboxItem } from "@/components/ui/some-uiux/agent-inbox/agent-inbox-utils";
import { AreaTrendCard } from "@/components/ui/some-uiux/blocks/analytics/area-trend-card";
import { FunnelChart } from "@/components/ui/some-uiux/blocks/analytics/funnel-chart";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { StatStrip, type Stat } from "@/components/ui/some-uiux/live-metrics/stat-strip";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { Ctx } from "./commerce-app-context";
import { DAY, HOUR, isLate, netOf, NOW, placedAt, SHOP, stockOf, toShip, type Channel, type Order, type Product } from "./commerce-app-data";
import { downloadCsv, glyph, ICON, money, money0, PageHead, Panel, plural, RouteLink, shortDate, Thumb } from "./commerce-app-parts";

type Period = "7" | "30" | "90";
const CHANNELS: Channel[] = ["Web store", "Market", "Wholesale"];
const KEY: Record<Channel, string> = { "Web store": "web", Market: "market", Wholesale: "wholesale" };

function inRange(orders: Order[], from: number, to: number) {
  return orders.filter((o) => {
    const t = placedAt(o);
    return t >= from && t < to && !o.archived;
  });
}

const returned = (o: Order) => o.stage === "returned" || o.refunded > 0;

function change(now: number, before: number, days: number) {
  if (!before) return { note: `None in the ${days} days before`, tone: "neutral" as const };
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return { note: `Level with the ${days} days before`, tone: "neutral" as const };
  return { note: `${pct > 0 ? "Up" : "Down"} ${Math.abs(pct)}% on the ${days} days before`, tone: pct > 0 ? ("positive" as const) : ("negative" as const) };
}

interface Seller {
  product: Product;
  units: number;
  revenue: number;
}

export function OverviewScreen({ ctx }: { ctx: Ctx }) {
  const { orders, products, productById, customerById, images } = ctx;
  const [period, setPeriod] = useState<Period>("7");
  const days = Number(period);

  const data = useMemo(() => {
    const cur = inRange(orders, NOW - days * DAY, NOW + 1);
    const prev = inRange(orders, NOW - 2 * days * DAY, NOW - days * DAY);
    const revenue = cur.reduce((s, o) => s + netOf(o), 0);
    const prevRevenue = prev.reduce((s, o) => s + netOf(o), 0);
    const bucket = days === 90 ? 7 : 1;
    const n = Math.ceil(days / bucket);
    const series = Array.from({ length: n }, (_, i) => {
      const from = NOW - (n - i) * bucket * DAY;
      const slice = inRange(orders, from, from + bucket * DAY);
      const row: Record<string, string | number> = { d: shortDate(from + (bucket - 1) * DAY) };
      for (const c of CHANNELS) row[KEY[c]] = slice.filter((o) => o.channel === c).reduce((s, o) => s + netOf(o), 0) / 100;
      return row;
    });
    const daily = Array.from({ length: Math.min(days, 30) }, (_, i) => inRange(orders, NOW - (Math.min(days, 30) - i) * DAY, NOW - (Math.min(days, 30) - i - 1) * DAY));
    const sold = new Map<string, Seller>();
    for (const o of cur)
      for (const l of o.lines) {
        const p = productById.get(l.product);
        if (!p) continue;
        const s = sold.get(p.id) ?? { product: p, units: 0, revenue: 0 };
        s.units += l.qty;
        s.revenue += l.qty * l.unit;
        sold.set(p.id, s);
      }
    const web = cur.filter((o) => o.channel === "Web store").length;
    return {
      cur,
      prev,
      revenue,
      prevRevenue,
      series,
      daily,
      sellers: [...sold.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 6),
      funnel: [
        { label: "Sessions", n: web * 61 + 140 },
        { label: "Product views", n: web * 27 + 50 },
        { label: "Added to cart", n: Math.round(web * 4.6) + 6 },
        { label: "Checkout", n: Math.round(web * 2.1) + 2 },
        { label: "Paid", n: web },
      ],
    };
  }, [orders, productById, days]);

  const aov = data.cur.length ? data.revenue / data.cur.length : 0;
  const prevAov = data.prev.length ? data.prevRevenue / data.prev.length : 0;
  const returnRate = data.cur.length ? data.cur.filter(returned).length / data.cur.length : 0;
  const prevReturnRate = data.prev.length ? data.prev.filter(returned).length / data.prev.length : 0;
  const stats: Stat[] = [
    { label: "Revenue", value: money0(data.revenue), ...change(data.revenue, data.prevRevenue, days), spark: data.daily.map((d) => d.reduce((s, o) => s + netOf(o), 0) / 100), sparkLabel: "Revenue per day", href: "#/orders" },
    { label: "Orders", value: data.cur.length.toLocaleString("en-US"), ...change(data.cur.length, data.prev.length, days), spark: data.daily.map((d) => d.length), sparkLabel: "Orders per day", href: "#/orders" },
    { label: "Average order", value: money0(aov), ...change(aov, prevAov, days) },
    { label: "Returns", value: `${(returnRate * 100).toFixed(1)}%`, note: `${(prevReturnRate * 100).toFixed(1)}% the ${days} days before`, tone: returnRate > prevReturnRate ? "negative" : "neutral" },
  ];

  /* What needs you: built from the shared state, so an item leaves once its cause is gone. */
  const refund = ctx.refunds["LV-20482"];
  const refundOrder = orders.find((o) => o.no === "LV-20482");
  const back = orders.find((o) => o.no === "LV-20469");
  const drafts = products.filter((p) => p.status === "draft" && !p.description);
  const short = products.filter((p) => p.status === "active").map((p) => ({ p, s: stockOf(p) })).filter((x) => x.s.low + x.s.toOrder > 0);
  const shortCount = short.reduce((s, x) => s + x.s.low + x.s.toOrder, 0);
  const late = orders.filter(isLate);
  const onFarm = orders.filter(toShip).length;

  const items: InboxItem[] = [];
  if (refund?.state === "pending" && refundOrder)
    items.push({
      id: "refund",
      kind: "custom",
      label: "Refund",
      agent: "Support agent",
      title: `Refund ${money(refund.amount)} for a cracked Moth sconce`,
      summary: `LV-20482 · ${customerById.get(refundOrder.customer)?.name} · reply drafted`,
      createdAt: refund.requestedAt,
      urgency: "high",
      unread: true,
      actions: [
        { action: "approve", label: "Approve refund" },
        { action: "deny", label: "Deny" },
      ],
      data: { href: "#/orders/LV-20482", link: "Open the order", text: refund.reason },
    });
  if (ctx.rebook === "pending" && back)
    items.push({
      id: "rebook",
      kind: "custom",
      label: "Rebooking",
      agent: "Shipping agent",
      title: "Rebook a parcel sent back from Turin",
      summary: "LV-20469 · postcode on the label was wrong · $14.90",
      createdAt: NOW - 52 * 60_000,
      urgency: "high",
      unread: true,
      actions: [
        { action: "approve", label: "Approve rebooking" },
        { action: "deny", label: "Not now" },
      ],
      data: { href: "#/shipping", link: "See the plan in Shipping", text: "Parcelway sent Luca's Ripple lamp back: the postcode on the label did not match the street. The agent checked the address against his record, will buy a new label for $14.90 and put it on today's 16:00 pickup." },
    });
  if (drafts.length && !ctx.dismissed.includes("drafts"))
    items.push({
      id: "drafts",
      kind: "custom",
      label: "Review",
      agent: "Catalogue agent",
      title: `Descriptions for ${plural(drafts.length, "draft product")}`,
      summary: drafts.map((p) => p.name).join(", "),
      createdAt: NOW - HOUR,
      actions: [{ action: "done", label: "Mark seen" }],
      data: { href: "#/products", link: "Keep or skip them in Products", text: `The catalogue agent can write the descriptions for ${drafts.map((p) => p.name).join(" and ")} from their facts. Keep or skip each one on the swipe deck.` },
    });
  if (shortCount && !ctx.dismissed.includes("stock"))
    items.push({
      id: "stock",
      kind: "custom",
      label: "Stock",
      agent: "Farm agent",
      title: `${plural(shortCount, "variant")} are low or printing to order`,
      summary: short.slice(0, 3).map((x) => x.p.name).join(", "),
      createdAt: NOW - 3 * HOUR,
      urgency: "low",
      actions: [{ action: "done", label: "Mark seen" }],
      data: { href: "#/products", link: "Open products", text: short.map((x) => `${x.p.name}: ${x.s.low} low, ${x.s.toOrder} to order`).join(". ") + "." },
    });

  const sellerColumns: DataColumn<Seller>[] = [
    {
      id: "product",
      header: "Product",
      accessor: (r) => r.product.name,
      cell: (r) => (
        <span className="flex items-center gap-2.5">
          <Thumb product={r.product} images={images} size={28} />
          <RouteLink href={`#/products/${r.product.id}`}>{r.product.name}</RouteLink>
        </span>
      ),
    },
    { id: "units", header: "Sold", accessor: (r) => r.units, align: "end", sortable: true },
    { id: "revenue", header: "Revenue", accessor: (r) => r.revenue, cell: (r) => money0(r.revenue), align: "end", sortable: true },
    {
      id: "stock",
      header: "On the shelf",
      accessor: (r) => stockOf(r.product).total,
      cell: (r) => {
        const s = stockOf(r.product);
        return (
          <span className="tabular-nums">
            {s.total}
            {s.low > 0 && <span className="text-amber-700 dark:text-amber-400"> · {s.low} low</span>}
          </span>
        );
      },
      align: "end",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <PageHead
        title="Good morning, Ines"
        description={`${plural(items.length, "thing")} ${items.length === 1 ? "needs" : "need"} you. The farm has ${plural(onFarm, "order")} on the printers${late.length ? `, ${late.length} waiting two days or more` : ""}.`}
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={glyph(ICON.download)}
            onClick={() => downloadCsv(`${SHOP.name.toLowerCase()}-last-${days}-days.csv`, [["Order", "Placed", "Channel", "Total"], ...data.cur.map((o) => [o.no, o.placedAt, o.channel, (netOf(o) / 100).toFixed(2)])])}
          >
            Export
          </Button>
        }
      />

      <div className="grid gap-x-5 gap-y-8 xl:grid-cols-2">
        <section aria-labelledby="ca-needs" className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 id="ca-needs" className="text-[14px] font-medium">
              Needs you
            </h2>
            <span className="text-[13px] text-muted-foreground">{items.length} waiting</span>
          </div>
          <AgentInbox
            items={items}
            now={NOW}
            undoMs={4000}
            className="h-[22rem]"
            empty={<p className="p-6 text-[14px] text-muted-foreground">Nothing waits on you. The agents will add what needs a decision.</p>}
            renderItem={(item) => {
              const d = (item.kind === "custom" ? item.data : undefined) as { href: string; link: string; text: string } | undefined;
              return (
                <div className="flex flex-col gap-3">
                  <p className="text-[14px] leading-relaxed">{d?.text}</p>
                  {d && <RouteLink href={d.href} className="w-fit text-[13.5px]">{d.link}</RouteLink>}
                </div>
              );
            }}
            onResolve={async (item, { action }) => {
              if (item.id === "refund") return action === "approve" ? ctx.approveRefund("LV-20482") : ctx.denyRefund("LV-20482");
              if (item.id === "rebook") return action === "approve" ? ctx.approveRebook() : ctx.declineRebook();
              ctx.dismiss(item.id);
            }}
          />
        </section>

        <section aria-labelledby="ca-sells" className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="ca-sells" className="text-[14px] font-medium">
              How the shop sells
            </h2>
            <SegmentedControl
              aria-label="Period"
              size="sm"
              value={period}
              onValueChange={(v) => setPeriod(v as Period)}
              options={[
                { value: "7", label: "7D" },
                { value: "30", label: "30D" },
                { value: "90", label: "90D" },
              ]}
            />
          </div>
          <StatStrip stats={stats} label={`The last ${days} days`} />
        </section>

        <AreaTrendCard
          title="Revenue by channel"
          icon={glyph(ICON.overview)}
          data={data.series}
          x="d"
          series={[
            { key: "web", label: "Web store" },
            { key: "market", label: "Market" },
            { key: "wholesale", label: "Wholesale" },
          ]}
          periods={[
            { id: "7", label: "Last 7 days" },
            { id: "30", label: "Last 30 days" },
            { id: "90", label: "Last 90 days" },
          ]}
          period={period}
          onPeriodChange={(id) => setPeriod(id as Period)}
          delta={data.prevRevenue ? (data.revenue - data.prevRevenue) / data.prevRevenue : undefined}
          unit={`· ${plural(data.cur.length, "order")}`}
          format={(n) => `$${Math.round(n).toLocaleString("en-US")}`}
          headlineFormat={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          height={190}
        />

        <Panel title="Web store funnel" id="ca-funnel" action={<span className="text-[12.5px] text-muted-foreground">Last {days} days</span>}>
          <FunnelChart steps={data.funnel} unit="visits" />
        </Panel>
      </div>

      <DataTable
        title="Best sellers"
        titleAs="h2"
        rows={data.sellers}
        columns={sellerColumns}
        getRowId={(r) => r.product.id}
        search={false}
        controls={false}
        pageSize={false}
        defaultSort={[{ id: "revenue", desc: true }]}
        noun={["product", "products"]}
        empty={<p className="py-6 text-center text-[13.5px] text-muted-foreground">Nothing sold in this period.</p>}
      />
    </div>
  );
}

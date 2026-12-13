"use client";

/**
 * Customers: segments with counts, the headline numbers, filter chips and a table of buyers with their orders and
 * spend; ask a question and the agent sets the chips for you to edit. Customer: the record header, the history of
 * orders, refunds and emails in a Record Timeline, the orders, how likely they are to order again and why, and a
 * back-in-stock note drafted for approval.
 */
import { useMemo, useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { AiEmailDraft } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";
import { LeadScore } from "@/components/ui/some-uiux/blocks/crm/lead-score/lead-score";
import type { LeadSignal } from "@/components/ui/some-uiux/blocks/crm/lead-score/lead-score-utils";
import { RecordHeader } from "@/components/ui/some-uiux/blocks/crm/record-header";
import { RecordTimeline } from "@/components/ui/some-uiux/blocks/crm/record-timeline";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { FilterChips, type FilterField, type FilterValue } from "@/components/ui/some-uiux/filter-chips";
import { Input } from "@/components/ui/some-uiux/input";
import { StatStrip } from "@/components/ui/some-uiux/live-metrics/stat-strip";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import type { Ctx } from "./commerce-app-context";
import { DAY, NOW, placedAt, segmentOf, SHOP, stockOf, TODAY, totalOf, type Customer, type Order, type Segment } from "./commerce-app-data";
import { historyOf } from "./commerce-app-orders";
import { downloadCsv, glyph, ICON, money0, PageHead, Panel, plural, reducedMotion, RouteLink, SegmentBadge, shortDate, StageBadge, Thinking, wait } from "./commerce-app-parts";

type Tab = "all" | Segment;
const SEGMENTS: Segment[] = ["Repeat", "New", "At risk", "Wholesale"];

interface Row {
  c: Customer;
  orders: number;
  spend: number;
  last: number;
  segment: Segment;
  bought: string[];
}

export function CustomersScreen({ ctx }: { ctx: Ctx }) {
  const { customers, orders, stats, products } = ctx;
  const [tab, setTab] = useState<Tab>("all");
  const [chips, setChips] = useState<FilterValue>({});
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);
  const [setBy, setSetBy] = useState<string | null>(null);

  const rows: Row[] = useMemo(
    () =>
      customers.map((c) => {
        const s = stats.get(c.id);
        return { c, orders: s?.orders ?? 0, spend: s?.spend ?? 0, last: s?.last ?? 0, segment: segmentOf(c, s), bought: [...new Set(orders.filter((o) => o.customer === c.id).flatMap((o) => o.lines.map((l) => l.product)))] };
      }),
    [customers, stats, orders],
  );

  const fields: FilterField[] = [
    { id: "country", label: "Country", icon: glyph(ICON.pin), options: [...new Set(customers.map((c) => c.country))].sort().map((v) => ({ value: v, label: v })) },
    { id: "segment", label: "Segment", icon: glyph(ICON.customers), options: SEGMENTS.map((s) => ({ value: s, label: s })) },
    { id: "bought", label: "Bought", icon: glyph(ICON.products), plural: "products", options: products.map((p) => ({ value: p.id, label: p.name })) },
    { id: "tag", label: "Tag", icon: glyph(ICON.tag), plural: "tags", options: [...new Set(customers.flatMap((c) => c.tags))].sort().map((v) => ({ value: v, label: v })) },
  ];

  const pass = (r: Row) =>
    (tab === "all" || r.segment === tab) &&
    (!chips.country?.length || chips.country.includes(r.c.country)) &&
    (!chips.segment?.length || chips.segment.includes(r.segment)) &&
    (!chips.bought?.length || chips.bought.some((b) => r.bought.includes(b))) &&
    (!chips.tag?.length || chips.tag.some((t) => r.c.tags.includes(t)));
  const shown = rows.filter(pass);

  const repeat = rows.filter((r) => r.orders >= 2).length;
  const retail = rows.filter((r) => r.segment !== "Wholesale");
  const avg = retail.length ? retail.reduce((s, r) => s + r.spend, 0) / retail.length : 0;
  const atRisk = rows.filter((r) => r.segment === "At risk").length;
  const fresh = rows.filter((r) => r.orders && NOW - (stats.get(r.c.id)?.first ?? 0) < 30 * DAY).length;

  /** The stand-in reads the question for products, countries and segments, and sets the chips it finds. */
  const ask = async (q: string) => {
    const text = q.trim().toLowerCase();
    if (!text) return;
    setThinking(true);
    await wait(reducedMotion() ? 0 : 700);
    const next: FilterValue = {};
    const parts = /shade|part|bulb/.test(text);
    const bought = products.filter((p) => (parts || p.collection !== "Parts") && text.includes(p.name.split(" ")[0].toLowerCase())).map((p) => p.id);
    if (bought.length) next.bought = bought;
    const countries = [...new Set(customers.map((c) => c.country))].filter((c) => text.includes(c.toLowerCase()));
    if (countries.length) next.country = countries;
    const seg: Segment[] = [];
    if (/never came back|only once|one order|new/.test(text)) seg.push("New");
    if (/at risk|quiet|lapsed|stopped/.test(text)) seg.push("At risk");
    if (/repeat|loyal|again and again/.test(text)) seg.push("Repeat");
    if (/wholesale|shop|stockist/.test(text)) seg.push("Wholesale");
    if (seg.length) next.segment = seg;
    setThinking(false);
    setTab("all");
    setChips(next);
    const said = Object.entries(next).map(([k, v]) => `${fields.find((f) => f.id === k)?.label} is ${v.map((x) => fields.find((f) => f.id === k)?.options?.find((o) => o.value === x)?.label ?? x).join(" or ")}`);
    setSetBy(said.length ? `The agent set ${said.join(", ")}. Change any chip to refine it.` : "The agent found nothing to filter on in that question. Try a product, a country or a segment.");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(question);
  };

  const columns: DataColumn<Row>[] = [
    {
      id: "name",
      header: "Customer",
      accessor: (r) => r.c.name,
      sortable: true,
      hideable: false,
      cell: (r) => (
        <span className="flex min-w-[11rem] items-center gap-2.5">
          <Avatar label={r.c.name} src={r.c.avatar} size="sm" shape="circle" decorative />
          <span className="flex min-w-0 flex-col">
            <RouteLink href={`#/customers/${r.c.id}`} className="truncate">
              {r.c.name}
            </RouteLink>
            <span className="truncate text-[12.5px] text-muted-foreground">{r.c.email}</span>
          </span>
        </span>
      ),
    },
    { id: "location", header: "Location", accessor: (r) => `${r.c.city}, ${r.c.country}`, cell: (r) => <span className="whitespace-nowrap">{`${r.c.city}, ${r.c.country}`}</span>, sortable: true },
    { id: "orders", header: "Orders", accessor: (r) => r.orders, align: "end", sortable: true, searchable: false },
    { id: "spend", header: "Spent", accessor: (r) => r.spend, cell: (r) => <span className="tabular-nums">{money0(r.spend)}</span>, align: "end", sortable: true, searchable: false },
    { id: "last", header: "Last order", accessor: (r) => r.last, cell: (r) => (r.last ? shortDate(r.last) : "—"), sortable: true, searchable: false },
    { id: "segment", header: "Segment", accessor: (r) => r.segment, cell: (r) => <SegmentBadge segment={r.segment} />, sortable: true },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Customers"
        description="Everyone who bought from the shop: the web store, the market stall and wholesale."
        actions={
          <Button variant="secondary" size="sm" icon={glyph(ICON.download)} onClick={() => downloadCsv(`${SHOP.name.toLowerCase()}-customers.csv`, [["Name", "Email", "City", "Country", "Orders", "Spent", "Segment"], ...shown.map((r) => [r.c.name, r.c.email, r.c.city, r.c.country, r.orders, (r.spend / 100).toFixed(2), r.segment])])}>
            Export
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList aria-label="Segments" flush className="max-w-full overflow-x-auto">
          {(["all", ...SEGMENTS] as Tab[]).map((t) => (
            <TabsTrigger key={t} value={t} badge={<Badge size="sm" shape="pill">{t === "all" ? rows.length : rows.filter((r) => r.segment === t).length}</Badge>}>
              {t === "all" ? "All" : t}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <StatStrip
        label="Customer numbers"
        stats={[
          { label: "Customers", value: rows.length, note: `${fresh} new in the last 30 days` },
          { label: "Repeat rate", value: `${Math.round((repeat / Math.max(1, rows.length)) * 100)}%`, note: `${repeat} ordered more than once`, tone: "positive" },
          { label: "Average lifetime spend", value: money0(avg), note: "Paid orders, less refunds" },
          { label: "At risk", value: atRisk, note: "Repeat buyers quiet for 60 days", tone: atRisk ? "negative" : "neutral" },
        ]}
      />

      <section aria-label="Ask about customers" className="flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-xs">
        <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">{glyph(ICON.spark, "size-4")}</span>
          <Input aria-label="Ask about customers" placeholder="Ask, and the chips are set for you" value={question} onChange={(e) => setQuestion(e.target.value)} className="min-w-0 flex-1 basis-56" />
          <Button type="submit" size="md" disabled={!question.trim()} loading={thinking}>
            Ask
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              const q = "Who bought a Ripple and never came back?";
              setQuestion(q);
              void ask(q);
            }}
          >
            Who bought a Ripple and never came back?
          </Button>
        </form>
        {thinking && <Thinking>Reading the question…</Thinking>}
        {setBy && !thinking && (
          <p role="status" className="text-[13px] text-muted-foreground">
            {setBy}
          </p>
        )}
      </section>

      <FilterChips aria-label="Customer filters" fields={fields} value={chips} onChange={(v) => (setChips(v), setSetBy(null))} collapsed={false} />

      <DataTable
        aria-label="Customers"
        rows={shown}
        columns={columns}
        getRowId={(r) => r.c.id}
        noun={["customer", "customers"]}
        defaultSort={[{ id: "spend", desc: true }]}
        pageSize={12}
        onRowClick={(r) => ctx.go({ screen: "customer", id: r.c.id })}
        empty={<p className="py-8 text-center text-[13.5px] text-muted-foreground">No customer matches these filters.</p>}
      />
    </div>
  );
}

/* ── One customer ── */

function signalsFor(c: Customer, orders: Order[], spend: number): { score: number; signals: LeadSignal[] } {
  const last = Math.max(0, ...orders.map(placedAt));
  const days = Math.round((NOW - last) / DAY);
  const refunds = orders.filter((o) => o.refunded > 0).length;
  const signals: LeadSignal[] = [
    { id: "orders", label: `${plural(orders.length, "order")} since ${shortDate(c.since)}`, weight: Math.min(40, orders.length * 8), source: "Orders" },
    { id: "recent", label: days <= 30 ? `Ordered ${days} days ago` : `Quiet for ${days} days`, weight: days <= 30 ? 22 : days <= 60 ? 6 : -24, source: "Orders" },
    { id: "spend", label: `${money0(spend)} spent`, weight: spend > 40000 ? 14 : spend > 15000 ? 8 : 2, source: "Payments" },
    { id: "email", label: "Opened the last two back-in-stock notes", weight: 10, source: "Mail" },
    ...(refunds ? [{ id: "refund", label: `${plural(refunds, "refund")}, handled quickly`, weight: -4, source: "Refunds" }] : []),
  ];
  const score = Math.max(4, Math.min(98, 22 + signals.reduce((s, x) => s + x.weight, 0)));
  return { score, signals };
}

export function CustomerScreen({ ctx, customer }: { ctx: Ctx; customer: Customer }) {
  const { orders, productById, stats } = ctx;
  const mine = orders.filter((o) => o.customer === customer.id).sort((a, b) => placedAt(b) - placedAt(a));
  const s = stats.get(customer.id);
  const segment = segmentOf(customer, s);
  const first = customer.name.split(" ")[0];
  const events = [...mine.flatMap((o) => historyOf(o, productById)), ...(ctx.customerNotes[customer.id] ?? [])];
  const { score, signals } = signalsFor(customer, mine, s?.spend ?? 0);

  // The back-in-stock note: the product they bought most that has a variant printing to order or low.
  const favourite = [...new Set(mine.flatMap((o) => o.lines.map((l) => l.product)))].map((id) => productById.get(id)).find((p) => p && p.status === "active" && p.collection !== "Parts" && stockOf(p).total > 0) ?? productById.get("ripple")!;
  const colour = mine.flatMap((o) => o.lines).find((l) => l.product === favourite.id)?.colour ?? favourite.colours[0].name;

  const columns: DataColumn<Order>[] = [
    { id: "no", header: "Order", accessor: "no", cell: (o) => <RouteLink href={`#/orders/${o.no}`}>{o.no}</RouteLink>, sortable: true },
    { id: "date", header: "Date", accessor: (o) => placedAt(o), cell: (o) => shortDate(o.placedAt), sortable: true },
    { id: "status", header: "Status", accessor: (o) => o.stage, cell: (o) => <StageBadge order={o} /> },
    { id: "total", header: "Total", accessor: (o) => totalOf(o), cell: (o) => <span className="tabular-nums">{money0(totalOf(o))}</span>, align: "end", sortable: true },
  ];

  return (
    <div className="flex flex-col gap-6">
      <RecordHeader
        kind="contact"
        name={customer.name}
        line={`${customer.city}, ${customer.country} · customer since ${new Date(customer.since).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}`}
        image={customer.avatar}
        stage={{ label: segment, tone: segment === "At risk" ? "danger" : segment === "Repeat" ? "success" : segment === "Wholesale" ? "accent" : "info" }}
        tags={customer.tags}
        email={customer.email}
        facts={[
          { label: "Orders", value: String(s?.orders ?? 0) },
          { label: "Spent", value: money0(s?.spend ?? 0) },
          { label: "Last order", value: s?.last ? shortDate(s.last) : "—", href: mine[0] ? `#/orders/${mine[0].no}` : undefined },
        ]}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <Panel title="History" id="ca-cust-history" className="self-start">
          <RecordTimeline events={events} today={TODAY} order="newest" onAddNote={(text) => ctx.addCustomerNote(customer.id, text)} />
        </Panel>
        <div className="flex min-w-0 flex-col gap-5">
          <DataTable title="Orders" titleAs="h2" rows={mine} columns={columns} getRowId={(o) => o.no} noun={["order", "orders"]} search={false} controls={false} pageSize={5} defaultSort={[{ id: "date", desc: true }]} onRowClick={(o) => ctx.go({ screen: "order", id: o.no })} />
          <LeadScore title="Likely to order again" subject={customer.name} score={score} signals={signals} history={[{ at: "2026-09-01", score: Math.max(4, score - 18) }, { at: "2026-10-01", score: Math.max(4, score - 9) }, { at: "2026-11-01", score: Math.max(4, score - 4) }, { at: TODAY, score }]} />
          <AiEmailDraft
            agentName="Catalogue agent"
            to={{ name: customer.name, email: customer.email, avatar: customer.avatar }}
            subject={`Back on the shelf: ${favourite.name} in ${colour}`}
            facts={[
              { id: "product", label: "Product", value: `${favourite.name}, ${colour}`, source: "Catalogue" },
              { id: "stock", label: "Stock", value: `${stockOf(favourite).total} on the shelf, leaves the farm the next day`, source: "Farm" },
              { id: "history", label: "Bought before", value: `${plural(s?.orders ?? 0, "order")}, last on ${s?.last ? shortDate(s.last) : "—"}`, source: "Orders" },
              { id: "shipping", label: "Shipping", value: customer.country === "Belgium" || customer.country === "Netherlands" ? "$6.90, free over $250" : "$14.90, free over $250", source: "Shipping" },
            ]}
            onDraft={async (req, signal) => {
              await wait(reducedMotion() ? 0 : 800, signal);
              const body = `Hi ${first}, the ${favourite.name} in ${colour} is back on the shelf at the farm, so it would leave the next day instead of printing to order. You have one from us already; a second one pairs well across a room. ${req.length === "short" ? "" : `Shipping to ${customer.city} is ${customer.country === "Belgium" || customer.country === "Netherlands" ? "$6.90" : "$14.90"}, free over $250. `}Reply to this note and we will put one aside.\n\nInes at ${SHOP.name}`;
              return { body, factIds: req.facts.map((f) => f.id) };
            }}
            onSend={async (email) => {
              await ctx.sendEmail({ to: email.to.email, subject: email.subject, body: email.body, order: mine[0] });
              ctx.toast({ title: `Note sent to ${customer.name}`, tone: "success" });
            }}
          />
        </div>
      </div>
    </div>
  );
}

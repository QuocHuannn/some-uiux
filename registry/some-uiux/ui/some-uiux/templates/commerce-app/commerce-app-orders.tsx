"use client";

/**
 * Orders: status tabs with counts over a table with filter chips, search and selection; bulk Mark packed, Print
 * slips and Archive with Undo; the agent drafts a status update for the orders that waited longest, sent only once
 * you approve each. Order: progress from paid to delivered, the items, the history, the agent's refund proposal with
 * its reasons and sources waiting on Approve, the customer and a reply drafted from the facts it used.
 */
import { useMemo, useState } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { OrderSummary } from "@/components/ui/some-uiux/blocks/checkout/order-summary";
import type { OrderLine } from "@/components/ui/some-uiux/blocks/checkout/checkout-utils";
import { AiEmailDraft } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";
import { RecordTimeline } from "@/components/ui/some-uiux/blocks/crm/record-timeline";
import type { TimelineEvent } from "@/components/ui/some-uiux/blocks/crm/record-timeline-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { GroundedAnswer } from "@/components/ui/some-uiux/grounded-answer/grounded-answer";
import { Stepper, type Step } from "@/components/ui/some-uiux/stepper";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import type { Actor, Approval } from "@/lib/some-uiux/types";
import { cn } from "@/lib/some-uiux/utils";
import type { Ctx } from "./commerce-app-context";
import { CITIES, DAY, isLate, netOf, NOW, placedAt, SHOP, skuOf, TODAY, toShip, totalOf, unitsOf, type Customer, type Order, type Product } from "./commerce-app-data";
import { downloadCsv, glyph, ICON, money, PageHead, Panel, PaymentBadge, paymentLabel, plural, reducedMotion, RouteLink, shortDate, stageLabel, StageBadge, stamp, Thinking, ThumbStack, wait } from "./commerce-app-parts";

const SUPPORT: Actor[] = [{ id: "support", type: "agent", label: "Support agent", color: "#7c5cff" }];

/* ── History of an order: its stages, then what was added on the page ── */

/** Every event of an order, oldest first: placed, paid, left the farm, delivered, then notes, emails and refunds. */
export function historyOf(o: Order, products: Map<string, Product>): TimelineEvent[] {
  const t = placedAt(o);
  const cap = (at: number) => new Date(Math.min(at, NOW - 30 * 60_000)).toISOString();
  const items = o.lines.map((l) => `${l.qty} x ${products.get(l.product)?.name ?? l.product}, ${l.colour}`).join("; ");
  const out: TimelineEvent[] = [{ id: `${o.no}-placed`, kind: "order", at: o.placedAt, title: `Placed ${o.no}, ${money(totalOf(o))}`, body: items, detail: o.channel }];
  if (o.payment !== "pending") out.push({ id: `${o.no}-paid`, kind: "payment", at: cap(t + 2 * 60_000), title: `Paid ${money(totalOf(o))}`, detail: `Card ending ${o.card}` });
  if (o.stage === "shipped" || o.stage === "delivered" || o.stage === "returned") out.push({ id: `${o.no}-left`, kind: "shipment", at: cap(t + 1.05 * DAY), title: `${o.no} left the farm`, detail: o.carrier, body: o.tracking ? `Tracking ${o.tracking}` : undefined });
  if (o.stage === "delivered") out.push({ id: `${o.no}-delivered`, kind: "shipment", at: cap(t + 2 * DAY), title: `${o.no} delivered`, detail: o.carrier, body: o.damaged ? "The courier scanned the parcel with a dented corner." : undefined });
  if (o.payment === "refunded" && !o.log.some((e) => e.kind === "refund")) out.push({ id: `${o.no}-refund`, kind: "refund", at: cap(t + 8 * DAY), title: `Refunded ${money(o.refunded)}`, detail: `Card ending ${o.card}` });
  return [...out, ...o.log];
}

/* ── Orders ── */

type Tab = "all" | "unpaid" | "toship" | "shipped" | "returns";
const TABS: { id: Tab; label: string; test: (o: Order) => boolean }[] = [
  { id: "all", label: "All", test: () => true },
  { id: "unpaid", label: "Unpaid", test: (o) => o.payment === "pending" },
  { id: "toship", label: "To ship", test: toShip },
  { id: "shipped", label: "Shipped", test: (o) => o.stage === "shipped" },
  { id: "returns", label: "Returns", test: (o) => o.stage === "returned" || o.refunded > 0 },
];

function whenItLeaves(o: Order) {
  return o.stage === "packed" ? "today with the 16:00 pickup" : o.stage === "printing" ? "tomorrow, once the print cools and is packed" : "in two days; it is next on the printers";
}

export function OrdersScreen({ ctx }: { ctx: Ctx }) {
  const { orders, productById, customerById, images } = ctx;
  const [tab, setTab] = useState<Tab>("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [drafting, setDrafting] = useState(false);
  const live = useMemo(() => orders.filter((o) => !o.archived), [orders]);
  const late = useMemo(() => live.filter(isLate).sort((a, b) => placedAt(a) - placedAt(b)), [live]);
  const rows = useMemo(() => live.filter(TABS.find((t) => t.id === tab)!.test).sort((a, b) => placedAt(b) - placedAt(a)), [live, tab]);
  const nameOf = (o: Order) => customerById.get(o.customer)?.name ?? o.customer;
  const pendingUpdates = ctx.updates?.filter((a) => !a.decision).length ?? 0;

  const draftUpdates = async () => {
    setDrafting(true);
    await wait(reducedMotion() ? 0 : 900);
    setDrafting(false);
    ctx.setUpdates(
      late.slice(0, 4).map((o, i) => {
        const first = nameOf(o).split(" ")[0];
        return {
          id: `upd-${o.no}`,
          actor: "support",
          title: `Email ${nameOf(o)}: ${o.no} leaves the farm ${o.stage === "packed" ? "today" : o.stage === "printing" ? "tomorrow" : "in two days"}`,
          detail: `Hi ${first}, a quick word on ${o.no}: it took longer on the printers than we promised. It leaves the farm ${whenItLeaves(o)} and you will get the tracking number by email. Sorry for the wait. Ines at ${SHOP.name}`,
          task: o.no,
          requestedAt: NOW - (i + 1) * 60_000,
        };
      }),
    );
  };

  const decideUpdate = async (a: Approval, decision: "approved" | "denied") => {
    ctx.setUpdates((all) => all?.map((x) => (x.id === a.id ? { ...x, decision, decidedAt: Date.now() } : x)) ?? null);
    if (decision !== "approved") return;
    const order = orders.find((o) => o.no === a.task);
    const c = order && customerById.get(order.customer);
    if (!order || !c) return;
    try {
      await ctx.sendEmail({ to: c.email, subject: `An update on ${order.no}`, body: a.detail ?? "", order });
      ctx.toast({ title: `Update sent to ${c.name}`, description: `${order.no} · it is in the order history.`, tone: "success" });
    } catch {
      ctx.setUpdates((all) => all?.map((x) => (x.id === a.id ? { ...x, decision: undefined, decidedAt: undefined } : x)) ?? null);
      ctx.toast({ title: "The update was not sent", description: "Try again.", tone: "danger" });
    }
  };

  const markPacked = (ids: string[], clear: () => void) => {
    const targets = new Set(live.filter((o) => ids.includes(o.no) && toShip(o) && o.stage !== "packed").map((o) => o.no));
    if (!targets.size) return ctx.toast({ title: "Nothing to pack", description: "The selected orders are packed or already left the farm." });
    const was = new Map(orders.filter((o) => targets.has(o.no)).map((o) => [o.no, o.stage]));
    ctx.updateOrders((all) => all.map((o) => (targets.has(o.no) ? { ...o, stage: "packed" } : o)));
    clear();
    ctx.toast({ title: `${plural(targets.size, "order")} marked packed`, action: { label: "Undo", onClick: () => ctx.updateOrders((all) => all.map((o) => (was.has(o.no) ? { ...o, stage: was.get(o.no)! } : o))) } });
  };

  const archive = (ids: string[], clear: () => void) => {
    const targets = new Set(ids);
    ctx.updateOrders((all) => all.map((o) => (targets.has(o.no) ? { ...o, archived: true } : o)));
    clear();
    ctx.toast({ title: `${plural(targets.size, "order")} archived`, description: "Archived orders leave the lists and the counts.", action: { label: "Undo", onClick: () => ctx.updateOrders((all) => all.map((o) => (targets.has(o.no) ? { ...o, archived: false } : o))) } });
  };

  const columns: DataColumn<Order>[] = [
    { id: "no", header: "Order", accessor: "no", cell: (o) => <RouteLink href={`#/orders/${o.no}`}>{o.no}</RouteLink>, sortable: true, hideable: false },
    { id: "placed", header: "Placed", accessor: (o) => placedAt(o), cell: (o) => <span className="whitespace-nowrap tabular-nums">{stamp(o.placedAt)}</span>, sortable: true, searchable: false },
    {
      id: "customer",
      header: "Customer",
      label: "Customer",
      accessor: (o) => nameOf(o),
      cell: (o) => (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <Avatar label={nameOf(o)} src={customerById.get(o.customer)?.avatar} size="xs" shape="circle" decorative />
          {nameOf(o)}
        </span>
      ),
      sortable: true,
      variant: "select",
    },
    { id: "country", header: "Ship to", label: "Ship to", accessor: (o) => customerById.get(o.customer)?.country ?? "", sortable: true, variant: "select" },
    { id: "channel", header: "Channel", accessor: "channel", sortable: true, variant: "select" },
    { id: "items", header: "Items", accessor: (o) => unitsOf(o), cell: (o) => <ThumbStack order={o} products={productById} images={images} />, searchable: false },
    { id: "total", header: "Total", accessor: (o) => totalOf(o) / 100, cell: (o) => <span className="tabular-nums">{money(totalOf(o))}</span>, align: "end", sortable: true, variant: "range", formatFilter: (n) => `$${n.toFixed(0)}` },
    { id: "payment", header: "Payment", accessor: (o) => paymentLabel(o.payment), cell: (o) => <PaymentBadge payment={o.payment} />, sortable: true, variant: "select" },
    { id: "fulfilment", header: "Fulfilment", label: "Fulfilment", accessor: (o) => stageLabel(o.stage), cell: (o) => <StageBadge order={o} />, sortable: true, variant: "select" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Orders"
        actions={
          <>
            <Button variant="secondary" size="sm" icon={glyph(ICON.download)} onClick={() => downloadCsv(`${SHOP.name.toLowerCase()}-orders.csv`, [["Order", "Placed", "Customer", "Channel", "Total", "Payment", "Fulfilment"], ...rows.map((o) => [o.no, o.placedAt, nameOf(o), o.channel, (totalOf(o) / 100).toFixed(2), paymentLabel(o.payment), stageLabel(o.stage)])])}>
              Export
            </Button>
          </>
        }
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList aria-label="Orders by status" flush className="max-w-full overflow-x-auto">
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id} badge={<Badge size="sm" shape="pill">{live.filter(t.test).length}</Badge>}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {late.length > 0 && (
        <section aria-label="Late orders" className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400">{glyph(ICON.clock, "size-4")}</span>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-[14px] font-medium">{late.length === 1 ? "1 order has" : `${late.length} orders have`} waited two days or more to ship</p>
                <p className="text-[13.5px] text-muted-foreground">The support agent can write each customer a short status update from the farm queue. Nothing is sent until you approve it.</p>
              </div>
            </div>
            {!ctx.updates && (
              <Button variant="secondary" size="sm" icon={glyph(ICON.spark)} loading={drafting} onClick={draftUpdates}>
                Draft updates
              </Button>
            )}
          </div>
          {drafting && <Thinking>Reading the farm queue and the {plural(Math.min(4, late.length), "order")} that waited longest…</Thinking>}
          {ctx.updates && (
            <div className="flex flex-col gap-2">
              <p className="text-[13px] text-muted-foreground">{pendingUpdates ? `${plural(pendingUpdates, "update")} waiting on you.` : "Every update is decided."}</p>
              <ApprovalPrompt approvals={ctx.updates} actors={SUPPORT} detailAs="text" history={4} labels={{ region: "Status updates to approve", approve: "Send", deny: "Skip" }} now={NOW} onDecision={decideUpdate} />
            </div>
          )}
        </section>
      )}

      <DataTable
        aria-label="Orders"
        rows={rows}
        columns={columns}
        getRowId={(o) => o.no}
        noun={["order", "orders"]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        filterBar
        defaultSort={[{ id: "placed", desc: true }]}
        pageSize={15}
        getRowLabel={(o) => `${o.no}, ${nameOf(o)}`}
        onRowClick={(o) => ctx.go({ screen: "order", id: o.no })}
        bulkActions={({ ids, clear }) => (
          <>
            <Button variant="secondary" size="sm" icon={glyph(ICON.check)} onClick={() => markPacked(ids, clear)}>
              Mark packed
            </Button>
            <Button variant="secondary" size="sm" icon={glyph(ICON.print)} onClick={() => (ctx.toast({ title: `${plural(ids.length, "packing slip")} sent to the farm printer` }), clear())}>
              Print slips
            </Button>
            <Button variant="secondary" size="sm" icon={glyph(ICON.archive)} onClick={() => archive(ids, clear)}>
              Archive
            </Button>
          </>
        )}
        empty={<p className="py-8 text-center text-[13.5px] text-muted-foreground">No orders here.</p>}
      />
    </div>
  );
}

/* ── One order ── */

function steps(o: Order): { steps: Step[]; current: number } {
  const t = placedAt(o);
  const list: Step[] = [
    { id: "paid", title: "Paid", description: o.payment === "pending" ? "Waiting" : shortDate(t) },
    { id: "printed", title: "Printed", description: o.stage === "queued" ? "Next on the farm" : o.stage === "printing" ? "On a printer" : shortDate(t + 0.6 * DAY) },
    { id: "packed", title: "Packed", description: ["packed", "shipped", "delivered", "returned"].includes(o.stage) ? shortDate(t + DAY) : undefined },
    { id: "shipped", title: "Shipped", description: o.carrier },
    { id: "delivered", title: "Delivered", description: o.stage === "delivered" ? (o.damaged ? "1 item damaged" : shortDate(Math.min(NOW, t + 2 * DAY))) : o.stage === "returned" ? "Came back" : undefined },
  ];
  if (o.payment === "pending") return { steps: list, current: 0 };
  const current = { queued: 1, printing: 1, packed: 3, shipped: 4, delivered: 4, returned: 4 }[o.stage];
  if (o.stage === "delivered") list[4] = { ...list[4], status: o.damaged ? "error" : "done" };
  if (o.stage === "returned") list[4] = { ...list[4], status: "error" };
  return { steps: list, current };
}

function CustomerCard({ customer, ctx }: { customer: Customer; ctx: Ctx }) {
  const s = ctx.stats.get(customer.id);
  return (
    <Panel title="Customer" id="ca-order-customer">
      <div className="flex items-center gap-3">
        <Avatar label={customer.name} src={customer.avatar} size="md" shape="circle" decorative />
        <div className="flex min-w-0 flex-col">
          <RouteLink href={`#/customers/${customer.id}`} className="truncate text-[14px]">
            {customer.name}
          </RouteLink>
          <span className="truncate text-[13px] text-muted-foreground">{customer.email}</span>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-[13px]">
        <div>
          <dt className="text-muted-foreground">Lives in</dt>
          <dd>{customer.city}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Orders</dt>
          <dd className="tabular-nums">{s?.orders ?? 0}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Spent</dt>
          <dd className="tabular-nums">{money(s?.spend ?? 0)}</dd>
        </div>
      </dl>
    </Panel>
  );
}

export function OrderScreen({ ctx, order }: { ctx: Ctx; order: Order }) {
  const { productById, customerById, images } = ctx;
  const customer = customerById.get(order.customer);
  const proposal = ctx.refunds[order.no];
  const progress = steps(order);
  const events = historyOf(order, productById);
  const first = customer?.name.split(" ")[0] ?? "there";
  const lines: OrderLine[] = order.lines.map((l, i) => {
    const p = productById.get(l.product);
    return { id: `${order.no}-${i}`, name: p?.name ?? l.product, detail: `${l.colour} · ${l.size} · ${l.fitting}`, sku: skuOf(l.product, l.colour, l.size, l.fitting), amount: l.unit, quantity: l.qty, image: p?.image ? images?.[p.image] : undefined, href: `#/products/${l.product}` };
  });
  if (order.shipping) lines.push({ id: `${order.no}-ship`, name: "Shipping", detail: order.carrier, amount: order.shipping });

  const approval: Approval[] = proposal
    ? [{ id: `refund-${order.no}`, actor: "support", title: proposal.title, detail: proposal.reason, task: order.no, requestedAt: proposal.requestedAt, decision: proposal.state === "pending" ? undefined : proposal.state, decidedAt: proposal.state === "pending" ? undefined : NOW }]
    : [];

  const refundDone = proposal?.state === "approved";
  const facts = [
    { id: "items", label: "Order", value: order.lines.map((l) => `${l.qty} x ${productById.get(l.product)?.name}, ${l.colour}`).join("; "), source: order.no },
    { id: "delivery", label: "Delivery", value: order.stage === "delivered" ? `Delivered by ${order.carrier}${order.damaged ? ", the parcel scanned with a dented corner" : ""}` : `${stageLabel(order.stage)} with ${order.carrier}`, source: order.carrier },
    ...(proposal ? [{ id: "refund", label: "Refund", value: refundDone ? `${money(proposal.amount)} refunded to the card ending ${order.card}, 3 to 5 working days` : proposal.state === "denied" ? "No refund; offer a reprint" : `${money(proposal.amount)} proposed, waiting on approval`, source: "Support agent" }] : []),
    ...(proposal ? [{ id: "reprint", label: "Reprint", value: "A new piece can leave the farm in 4 days", source: "Farm queue" }] : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={`Order ${order.no}`}
        badge={proposal?.state === "pending" ? <Badge size="sm" tone="warning" dot>Needs a decision</Badge> : <StageBadge order={order} />}
        meta={
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
            <div className="flex gap-1.5">
              <dt className="text-muted-foreground">Placed</dt>
              <dd className="tabular-nums">{stamp(order.placedAt)}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-muted-foreground">Customer</dt>
              <dd>{customer ? <RouteLink href={`#/customers/${customer.id}`}>{customer.name}</RouteLink> : "—"}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-muted-foreground">Total</dt>
              <dd className="tabular-nums">{money(totalOf(order))}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-muted-foreground">Payment</dt>
              <dd>
                <PaymentBadge payment={order.payment} />
              </dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-muted-foreground">Channel</dt>
              <dd>{order.channel}</dd>
            </div>
          </dl>
        }
        actions={
          <Button variant="primary" size="sm" icon={glyph(ICON.print)} onClick={() => ctx.toast({ title: "Packing slip sent to the farm printer", description: order.no })}>
            Print packing slip
          </Button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Panel title="Progress" id="ca-progress" bodyClassName="overflow-x-auto px-4 py-5">
            <Stepper steps={progress.steps} current={progress.current} aria-label={`Progress of ${order.no}`} size="sm" className="min-w-[30rem]" />
          </Panel>
          <Panel title={`Items (${unitsOf(order)})`} id="ca-items">
            <OrderSummary
              lines={lines}
              title={null}
              surface={false}
              tax={{ label: "Incl. VAT 21%", rate: 0.21, inclusive: true }}
              totalLabel="Total"
              note={order.refunded > 0 ? `Refunded ${money(order.refunded)} to the card ending ${order.card}. Kept ${money(netOf(order))}.` : undefined}
            />
          </Panel>
          <Panel title="History" id="ca-history">
            <RecordTimeline events={events} today={TODAY} order="newest" onAddNote={(text) => ctx.addOrderEvent(order.no, { kind: "note", title: "Note", body: text, author: "Ines Varga" })} />
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {proposal && (
            <ApprovalPrompt
              approvals={approval}
              actors={SUPPORT}
              detailAs="text"
              now={NOW}
              labels={{ region: `Refund for ${order.no}` }}
              onDecision={(_, d) => (d === "approved" ? void ctx.approveRefund(order.no).catch(() => {}) : ctx.denyRefund(order.no))}
            />
          )}
          {proposal && (
            <Panel title="Why the agent proposes this" id="ca-why">
              <GroundedAnswer
                size="sm"
                sentences={[
                  { id: "w1", text: `${first} reports one of two Moth sconces cracked along a wing, with a photo.`, cites: [{ source: "inbox", quote: "One sconce has a cracked wing, the other one and the bulbs are fine." }] },
                  { id: "w2", text: "The courier scanned the parcel as delivered with a dented corner on Nov 28.", cites: [{ source: "courier" }] },
                  { id: "w3", text: "Transit damage on printed pieces is refunded without a return, up to the price of the broken item.", cites: [{ source: "policy" }], paragraph: true },
                  { id: "w4", text: `This is the first damage claim on ${customer ? plural(ctx.stats.get(customer.id)?.orders ?? 0, "order") : "her orders"}.`, cites: [{ source: "customer" }] },
                ]}
                sources={[
                  { id: "inbox", title: `${first}'s email, Nov 29`, site: "Inbox", snippet: "One of the Moth sconces arrived cracked" },
                  { id: "courier", title: "Delivery scan", site: order.carrier, date: "Nov 28" },
                  { id: "policy", title: "Returns and damage", site: `${SHOP.domain}/returns` },
                  { id: "customer", title: customer?.name ?? "Customer", site: "Customers", url: customer ? `#/customers/${customer.id}` : undefined },
                ]}
                onOpenSource={(s) => s.url && ctx.go({ screen: "customer", id: order.customer })}
              />
            </Panel>
          )}
          {customer && <CustomerCard customer={customer} ctx={ctx} />}
          {customer && (
            <AiEmailDraft
              key={`${order.no}-${proposal?.state ?? "none"}`}
              agentName="Support agent"
              to={{ name: customer.name, email: customer.email, avatar: customer.avatar }}
              subject={`Re: your order ${order.no}`}
              thread={order.log.filter((e) => e.kind === "email" && e.detail === "Received").map((e) => ({ from: customer.name, at: e.at, body: e.body ?? e.title }))}
              facts={facts}
              onDraft={async (req, signal) => {
                await wait(reducedMotion() ? 0 : 800, signal);
                const use = req.facts.map((f) => f.id);
                const body = refundDone
                  ? `Hi ${first}, I am sorry the sconce arrived cracked. We refunded ${money(proposal!.amount)} to the card ending ${order.card}; it shows in 3 to 5 working days. No need to send it back. If you would rather have a new one, we can print it and it leaves the farm in 4 days.\n\nInes at ${SHOP.name}`
                  : proposal?.state === "pending"
                    ? `Hi ${first}, thank you for the photo, and sorry the sconce arrived cracked. We are sorting a refund for it today and will write again once it is through. If you would rather have a new one, we can print it in 4 days.\n\nInes at ${SHOP.name}`
                    : `Hi ${first}, thanks for your order ${order.no}. It is ${stageLabel(order.stage).toLowerCase()} with ${order.carrier}. Write back any time if something is not right.\n\nInes at ${SHOP.name}`;
                return { body: req.length === "short" ? body.split(". ").slice(0, 2).join(". ") + "." : body, factIds: use };
              }}
              onSend={(email) => ctx.sendEmail({ to: email.to.email, subject: email.subject, body: email.body, order })}
            />
          )}
        </div>
      </div>
      <p className={cn("text-[12.5px] text-muted-foreground")}>
        Ships from the farm in {SHOP.farm} to {customer ? `${customer.city}, ${CITIES[customer.city]?.country ?? customer.country}` : "the customer"}. <RouteLink href="#/orders">All orders</RouteLink>
      </p>
    </div>
  );
}

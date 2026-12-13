"use client";

/**
 * Shipping: what leaves today and what went wrong. Parcels on a Dotted Map from the print farm, the carriers'
 * load, shipments grouped by label state in a Grouped List with tracking in a Sheet, labels bought in bulk, and the
 * shipping agent's rebooking plan for a parcel that came back, waiting on approval.
 */
import { useState } from "react";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DottedMap, type DottedMapArc, type DottedMapMarker } from "@/components/ui/some-uiux/dotted-map/dotted-map";
import { GroupedList, type GroupedGroup, type GroupedItem } from "@/components/ui/some-uiux/grouped-list/grouped-list";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Stepper } from "@/components/ui/some-uiux/stepper";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import type { Ctx } from "./commerce-app-context";
import { CITIES, DAY, placedAt, SHOP, toShip, totalOf, type Carrier, type Order } from "./commerce-app-data";
import { glyph, ICON, money, PageHead, Panel, plural, RouteLink, shortDate, StageBadge } from "./commerce-app-parts";

type Tab = "toship" | "transit" | "exceptions";
const CARRIERS: { id: Carrier; note: string }[] = [
  { id: "Parcelway", note: "Parcels by 18:00, 3 days, $8.90" },
  { id: "Kestrel Express", note: "Express, 2 days, $14.00" },
  { id: "Lowland Post", note: "Tracked, 4 days, $7.20" },
];
const isException = (o: Order) => o.stage === "returned" && o.payment !== "refunded" && !o.archived;

interface ParcelRow extends GroupedItem {
  order: Order;
}

export function ShippingScreen({ ctx }: { ctx: Ctx }) {
  const { orders, customerById } = ctx;
  const live = orders.filter((o) => !o.archived);
  const lists: Record<Tab, Order[]> = {
    toship: live.filter(toShip),
    transit: live.filter((o) => o.stage === "shipped"),
    exceptions: live.filter(isException),
  };
  const [tab, setTab] = useState<Tab>(lists.exceptions.length ? "exceptions" : "toship");
  const [open, setOpen] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  const needLabel = lists.toship.filter((o) => !o.label);
  const current = lists[tab];
  const sheetOrder = orders.find((o) => o.no === open);
  const back = orders.find((o) => o.no === "LV-20469");

  const where = (o: Order) => {
    const c = customerById.get(o.customer);
    return c ? CITIES[c.city] && { city: c.city, at: CITIES[c.city].at } : undefined;
  };
  const markers: DottedMapMarker[] = [
    { id: "farm", lat: SHOP.farmAt[0], lng: SHOP.farmAt[1], label: `Print farm, ${SHOP.farm}`, color: "foreground", value: 3 },
    ...current.flatMap((o) => {
      const w = where(o);
      return w ? [{ id: o.no, lat: w.at[0], lng: w.at[1], label: `${o.no}, ${w.city}`, description: customerById.get(o.customer)?.name, live: tab === "exceptions", color: tab === "exceptions" ? "#e5484d" : undefined }] : [];
    }),
  ];
  const arcs: DottedMapArc[] = tab === "exceptions" ? [] : current.filter((o) => where(o)).map((o) => ({ from: "farm", to: o.no }));
  const offMap = current.filter((o) => {
    const w = where(o);
    return !w || w.at[1] < -12;
  }).length;

  const buyAll = async () => {
    setBuying(true);
    try {
      const tracking = await ctx.buyLabels(needLabel.map((o) => o.no));
      ctx.toast({ title: `${plural(Object.keys(tracking).length, "label")} bought`, description: "The tracking numbers are on the orders.", tone: "success" });
    } catch {
      ctx.toast({ title: "The labels were not bought", description: "Nothing was charged. Try again.", tone: "danger" });
    } finally {
      setBuying(false);
    }
  };

  const row = (o: Order): ParcelRow => {
    const c = customerById.get(o.customer);
    return {
      id: o.no,
      order: o,
      title: `${o.no} · ${c?.name ?? o.customer}`,
      trailing: <span className="text-[12.5px] whitespace-nowrap text-muted-foreground">{c?.city}</span>,
    };
  };
  const groups: GroupedGroup<ParcelRow>[] =
    tab === "toship"
      ? [
          { id: "need", label: "Needs a label", items: lists.toship.filter((o) => !o.label).map(row) },
          { id: "bought", label: "Label bought", items: lists.toship.filter((o) => o.label).map(row) },
        ]
      : tab === "transit"
        ? CARRIERS.map((c) => ({ id: c.id, label: c.id, items: lists.transit.filter((o) => o.carrier === c.id).map(row) })).filter((g) => g.items.length)
        : [{ id: "back", label: "Came back to the farm", items: lists.exceptions.map(row) }];

  const planStatus = (i: number): PlanStep["status"] => (ctx.rebook === "done" ? "done" : ctx.rebook === "running" ? (i < 2 ? "done" : i === 2 ? "active" : "pending") : ctx.rebook === "declined" ? "skipped" : "pending");
  const plan: PlanStep[] = [
    { id: "address", title: "Correct the postcode to 10126", detail: "Via Nizza 48, Turin, checked against Luca's record" },
    { id: "label", title: "Buy a new Parcelway label", detail: "$14.90, charged to the shop" },
    { id: "pickup", title: `Put the parcel on today's ${SHOP.pickup} pickup` },
    { id: "email", title: "Email Luca the new tracking number" },
  ].map((s, i) => ({ ...s, status: planStatus(i) }));

  const tracking = (o: Order) => {
    const t = placedAt(o);
    const shipped = o.stage === "shipped" || o.stage === "delivered" || o.stage === "returned";
    return {
      steps: [
        { id: "label", title: "Label bought", description: o.label ? (o.tracking ?? "") : "Not yet" },
        { id: "pickup", title: "Picked up", description: shipped ? shortDate(t + DAY) : `Today at ${SHOP.pickup}` },
        { id: "transit", title: "In transit", description: shipped ? o.carrier : undefined },
        { id: "done", title: o.stage === "returned" ? "Came back" : "Delivered", description: o.stage === "returned" ? "Wrong postcode" : o.stage === "delivered" ? shortDate(t + 2 * DAY) : undefined, status: o.stage === "returned" ? ("error" as const) : undefined },
      ],
      current: !o.label ? 0 : !shipped ? 1 : o.stage === "shipped" ? 2 : 3,
    };
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Shipping"
        description={`From the print farm in ${SHOP.farm}. Pickup today at ${SHOP.pickup}.`}
        actions={
          <Button variant="primary" size="sm" icon={glyph(ICON.tag)} disabled={!needLabel.length} loading={buying} onClick={buyAll}>
            {needLabel.length ? `Buy ${plural(needLabel.length, "label")}` : "Labels bought"}
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList aria-label="Shipments" flush className="max-w-full overflow-x-auto">
          <TabsTrigger value="toship" badge={<Badge size="sm" shape="pill">{lists.toship.length}</Badge>}>
            To ship
          </TabsTrigger>
          <TabsTrigger value="transit" badge={<Badge size="sm" shape="pill">{lists.transit.length}</Badge>}>
            In transit
          </TabsTrigger>
          <TabsTrigger value="exceptions" badge={<Badge size="sm" shape="pill" tone={lists.exceptions.length ? "danger" : "neutral"}>{lists.exceptions.length}</Badge>}>
            Exceptions
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <Panel title="Where parcels are going" id="ca-map" action={<span className="text-[12.5px] text-muted-foreground">Pick a parcel for its tracking</span>}>
          <DottedMap
            markers={markers}
            arcs={arcs}
            crop={[-12, 35, 32, 62]}
            columns={96}
            dotOpacity={0.28}
            selected={open}
            onSelect={(m) => m.id !== "farm" && setOpen(m.id)}
            label={`Parcels ${tab === "toship" ? "to ship" : tab === "transit" ? "in transit" : "that came back"}, from ${SHOP.farm}`}
            className="w-full"
          />
          {offMap > 0 && <p className="mt-2 text-[12.5px] text-muted-foreground">{plural(offMap, "parcel")} go{offMap === 1 ? "es" : ""} outside Europe and sit{offMap === 1 ? "s" : ""} off this map.</p>}
        </Panel>
        <Panel title="By carrier" id="ca-carriers">
          <ul className="flex flex-col gap-4">
            {CARRIERS.map((c) => {
              const n = current.filter((o) => o.carrier === c.id).length;
              return (
                <li key={c.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[13.5px]">
                    <span className="font-medium">{c.id}</span>
                    <span className="text-muted-foreground tabular-nums">{plural(n, "parcel")}</span>
                  </div>
                  <span aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-foreground" style={{ width: `${current.length ? (n / current.length) * 100 : 0}%` }} />
                  </span>
                  <span className="text-[12.5px] text-muted-foreground">{c.note}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <Panel title="Shipments" id="ca-shipments" bodyClassName="p-0">
          {current.length ? (
            <GroupedList<ParcelRow>
              groups={groups}
              height={Math.min(420, 34 * groups.length + 36 * current.length + 8)}
              label="Shipments"
              noun="parcel"
              selectedId={open ?? undefined}
              onSelect={(item) => setOpen(item.id)}
            />
          ) : (
            <p className="p-6 text-[13.5px] text-muted-foreground">Nothing here.</p>
          )}
        </Panel>

        {back && (
          <div className="flex min-w-0 flex-col gap-2">
            <AgentPlan
              title="Rebook the parcel for Turin"
              goal={
                <>
                  <RouteLink href="#/orders/LV-20469">LV-20469</RouteLink> came back: the postcode on the label did not match the street. The shipping agent proposes this plan.
                </>
              }
              steps={plan}
              onApprove={ctx.rebook === "pending" ? () => void ctx.approveRebook() : undefined}
              onEdit={ctx.rebook === "pending" ? ctx.declineRebook : undefined}
              labels={{ approvePlan: "Approve rebooking", editPlan: "Not now", agent: "Shipping agent" }}
              collapsible={false}
            />
            {ctx.rebook === "declined" && <p className="text-[12.5px] text-muted-foreground">Left as it is. The parcel stays at the farm until you rebook it from the order.</p>}
          </div>
        )}
      </div>

      <Sheet open={!!sheetOrder && open !== null} onOpenChange={(v) => !v && setOpen(null)} title={sheetOrder ? `Tracking ${sheetOrder.no}` : "Tracking"} description={sheetOrder ? `${customerById.get(sheetOrder.customer)?.name} · ${sheetOrder.carrier} · ${money(totalOf(sheetOrder))}` : undefined} size="sm" closeOnLink>
        {sheetOrder && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2">
              <StageBadge order={sheetOrder} />
              {sheetOrder.tracking && <span className="font-mono text-[12.5px] text-muted-foreground">{sheetOrder.tracking}</span>}
            </div>
            <Stepper {...tracking(sheetOrder)} orientation="vertical" size="sm" aria-label={`Tracking of ${sheetOrder.no}`} />
            <RouteLink href={`#/orders/${sheetOrder.no}`} className="w-fit text-[13.5px]">
              Open the order
            </RouteLink>
          </div>
        )}
      </Sheet>
    </div>
  );
}

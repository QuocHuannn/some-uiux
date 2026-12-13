"use client";

/**
 * CommerceAppTemplate: the back office of a made-up shop that sells 3D-printed lamps, on the App Shell. Eight
 * screens on one dataset: Overview, Orders, an order, Products, a product, Shipping, Customers and a customer.
 * Agents propose (a refund, status updates, product copy and facts, a rebooking) and wait for your approval.
 *
 * The route lives in the address hash (#/orders/LV-20482) so links, Back and Forward work without a router, or in
 * state with history="none". Every write and every AI call goes through `handlers`; without one a stand-in runs.
 * The shop, its products, customers and orders are in commerce-app-data.ts: fictional, in US dollars.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type MouseEvent } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Button } from "@/components/ui/some-uiux/button";
import { CommandMenu, type CommandItem } from "@/components/ui/some-uiux/command-menu/command-menu";
import { GroundedAnswer } from "@/components/ui/some-uiux/grounded-answer/grounded-answer";
import { Input } from "@/components/ui/some-uiux/input";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import type { Approval } from "@/lib/some-uiux/types";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { parseRoute, routeHref, type CommerceAnswer, type CommerceEmail, type CommerceHandlers, type Ctx, type RebookState, type RefundProposal } from "./commerce-app-context";
import { customerStats, CUSTOMERS, isLate, NOW, ORDERS, PRODUCTS, SHOP, stockOf, toShip, totalOf, type CommerceRoute, type Order, type OrderEvent, type Product, type Screen } from "./commerce-app-data";
import { CustomerScreen, CustomersScreen } from "./commerce-app-customers";
import { OrderScreen, OrdersScreen } from "./commerce-app-orders";
import { OverviewScreen } from "./commerce-app-overview";
import { glyph, ICON, money, plural, reducedMotion, Thinking, wait } from "./commerce-app-parts";
import { ProductScreen, ProductsScreen } from "./commerce-app-products";
import { ShippingScreen } from "./commerce-app-shipping";

export type { CommerceAnswer, CommerceEmail, CommerceHandlers } from "./commerce-app-context";
export type { CommerceRoute, Customer, Order, OrderLine, Product, Screen } from "./commerce-app-data";
export { CUSTOMERS, ORDERS, PRODUCTS, variantsOf } from "./commerce-app-data";

export interface CommerceAppTemplateProps {
  /** The screen to open on. A route in the address hash wins on load when history is "hash". Default { screen: "overview" }. */
  defaultRoute?: CommerceRoute;
  /** The screen shown, controlled. Pair with onRouteChange. */
  route?: CommerceRoute;
  /** A link was followed: a sidebar row, a crumb, a table row, a search result or a citation. */
  onRouteChange?: (route: CommerceRoute) => void;
  /** "hash" keeps the route in location.hash so Back and Forward work. "none" keeps it in state, for a preview on a page. Default "hash". */
  history?: "hash" | "none";
  /** The orders every screen derives from. Default: a made-up lamp shop. */
  orders?: Order[];
  /** The products every screen derives from. Variants and stock are worked out from each one. Default: a made-up lamp shop. */
  products?: Product[];
  /** Product photos by image key. Without them a thumbnail shows the first colourway as a swatch. */
  images?: Record<string, string>;
  /** Every write and every AI call. Without one a stand-in runs. */
  handlers?: CommerceHandlers;
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a preview inside another page: no second main landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

export function CommerceAppTemplate(props: CommerceAppTemplateProps) {
  return (
    <ToastProvider>
      <CommerceApp {...props} />
    </ToastProvider>
  );
}

const SECTION: Record<Screen, { nav: string; label: string; list: Screen }> = {
  overview: { nav: "overview", label: "Overview", list: "overview" },
  orders: { nav: "orders", label: "Orders", list: "orders" },
  order: { nav: "orders", label: "Orders", list: "orders" },
  products: { nav: "products", label: "Products", list: "products" },
  product: { nav: "products", label: "Products", list: "products" },
  shipping: { nav: "shipping", label: "Shipping", list: "shipping" },
  customers: { nav: "customers", label: "Customers", list: "customers" },
  customer: { nav: "customers", label: "Customers", list: "customers" },
};

const SCREENS = Object.keys(SECTION) as Screen[];

/* ── The address: the hash, and ?screen= / ?record= for a frame ── */

const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const readHash = () => window.location.hash;
const readSearch = () => window.location.search;
const noop = () => () => {};
const empty = () => "";

function fromQuery(search: string): CommerceRoute | null {
  const q = new URLSearchParams(search);
  const screen = q.get("screen") as Screen | null;
  if (!screen || !SCREENS.includes(screen)) return null;
  return { screen, id: q.get("record") ?? undefined };
}

/* ── Stand-ins for the AI calls, so the template works as installed ── */

const COPY: Record<string, string> = {
  halo: "A flat ring that floats a finger's width off the wall. The light sits behind the rim, so the wall glows and the room stays soft. Printed in graphite PLA on our farm in Ghent, in two sizes.",
  tide: "A ribbed bell with a swell running round it like a wave. Harbour blue by day, warm through every rib at night. Printed in PETG, one size, on a 2 m textile cord.",
  ripple: "One continuous spiral, printed in a single line on our farm in Ghent. Switch it on and soft bands of light run across the table.",
};

function standInCopy(p: Product) {
  const fact = Object.entries(p.facts)[0];
  return COPY[p.id] ?? `${p.name}, printed in ${p.material} on our farm in ${SHOP.farm}. ${p.description || "Made to order in a few days."}${fact ? ` ${fact[0]}: ${fact[1].toLowerCase()}.` : ""}`;
}

/* ── The app ── */

function CommerceApp({ defaultRoute = { screen: "overview" }, route: routeProp, onRouteChange, history = "hash", orders: ordersProp, products: productsProp, images, handlers, layout = "page", embedded, labelPrefix, className }: CommerceAppTemplateProps) {
  const toast = useToast();
  const [orders, setOrders] = useState<Order[]>(() => ordersProp ?? ORDERS);
  const [products, setProducts] = useState<Product[]>(() => productsProp ?? PRODUCTS);
  const [refunds, setRefunds] = useState<Record<string, RefundProposal>>(() => ({
    "LV-20482": {
      amount: 14900,
      title: "Refund 1 x Moth wall sconce, Glacier, $149.00 to the card ending 4417",
      reason:
        "One sconce arrived with a cracked wing; the other one, the bulbs and the Pebble lamp are fine. Transit damage on resin pieces is refunded without a return, and a reprint would take 4 days on the farm, so a refund is faster for Marta. She can still ask for a reprint instead.",
      requestedAt: NOW - 14 * 60_000,
      state: "pending",
    },
  }));
  const [updates, setUpdates] = useState<Approval[] | null>(null);
  const [rebook, setRebook] = useState<RebookState>("pending");
  const [customerNotes, setCustomerNotes] = useState<Record<string, OrderEvent[]>>({});
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [own, setOwn] = useState<CommerceRoute | null>(null);
  const [searching, setSearching] = useState(false);
  const [asking, setAsking] = useState(false);
  const clock = useRef(NOW);
  const seq = useRef(0);
  const top = useRef<HTMLDivElement>(null);

  /* Route: controlled, else the hash (history "hash") or state (history "none"), else ?screen=, else the default. */
  const hash = useSyncExternalStore(history === "hash" ? subscribeHash : noop, history === "hash" ? readHash : empty, empty);
  const search = useSyncExternalStore(noop, readSearch, empty);
  const route: CommerceRoute = routeProp ?? (history === "hash" ? parseRoute(hash) : own) ?? fromQuery(search) ?? defaultRoute;
  const routeKey = routeHref(route);

  const go = useCallback(
    (next: CommerceRoute) => {
      if (routeHref(next) === routeKey) return;
      onRouteChange?.(next);
      if (history === "hash") window.location.hash = routeHref(next).slice(1);
      else setOwn(next);
    },
    [history, onRouteChange, routeKey],
  );

  // A new screen starts at the top of its scroller.
  const firstRoute = useRef(true);
  useEffect(() => {
    if (firstRoute.current) {
      firstRoute.current = false;
      return;
    }
    let el = top.current?.parentElement ?? null;
    while (el && !(el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    if (el) el.scrollTop = 0;
    else window.scrollTo({ top: 0 });
  }, [routeKey]);

  /** Links to screens are followed in place; a modified click is left to the browser. */
  const followLinks = (e: MouseEvent) => {
    const a = (e.target as Element).closest?.("a[href^='#']");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const next = parseRoute(a.getAttribute("href") ?? "");
    if (next) go(next);
  };

  /* ── Derived ── */

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const customerById = useMemo(() => new Map(CUSTOMERS.map((c) => [c.id, c])), []);
  const stats = useMemo(() => customerStats(orders), [orders]);

  /* ── Writes ── */

  const tick = useCallback(() => {
    clock.current += 60_000;
    return new Date(clock.current).toISOString();
  }, []);

  const addOrderEvent = useCallback(
    (no: string, e: Omit<OrderEvent, "id" | "at">) => {
      const at = tick();
      setOrders((all) => all.map((o) => (o.no === no ? { ...o, log: [...o.log, { ...e, id: `ev-${++seq.current}`, at }] } : o)));
    },
    [tick],
  );

  const sendEmail = useCallback(
    async (email: CommerceEmail) => {
      if (handlers?.onSendEmail) await handlers.onSendEmail(email);
      else await wait(reducedMotion() ? 0 : 500);
      if (email.order) addOrderEvent(email.order.no, { kind: "email", title: email.subject, body: email.body, author: "Ines Varga", detail: "Sent" });
    },
    [handlers, addOrderEvent],
  );

  const buyLabels = useCallback(
    async (nos: string[]) => {
      const list = orders.filter((o) => nos.includes(o.no));
      const tracking = handlers?.onBuyLabels
        ? await handlers.onBuyLabels(list)
        : await wait(reducedMotion() ? 0 : 700).then(() => Object.fromEntries(list.map((o, i) => [o.no, `PW${(Date.now() % 1e8) + i * 7919}`.slice(0, 11)])));
      const at = tick();
      setOrders((all) => all.map((o) => (tracking[o.no] ? { ...o, label: true, tracking: tracking[o.no], log: [...o.log, { id: `ev-${++seq.current}`, kind: "shipment", at, title: "Label bought", detail: o.carrier, body: `Tracking ${tracking[o.no]}` }] } : o)));
      return tracking;
    },
    [orders, handlers, tick],
  );

  const approveRefund = useCallback(
    async (no: string) => {
      const p = refunds[no];
      const order = orders.find((o) => o.no === no);
      if (!p || !order || p.state !== "pending") return;
      try {
        await handlers?.onRefund?.(order, p.amount, p.reason);
      } catch (err) {
        toast({ title: "The refund did not go through", description: err instanceof Error ? err.message : "Try again in a moment.", tone: "danger" });
        throw err;
      }
      const at = tick();
      setRefunds((all) => ({ ...all, [no]: { ...all[no], state: "approved" } }));
      setOrders((all) =>
        all.map((o) => {
          if (o.no !== no) return o;
          const refunded = o.refunded + p.amount;
          return { ...o, refunded, payment: refunded >= totalOf(o) ? "refunded" : "partial", log: [...o.log, { id: `ev-${++seq.current}`, kind: "refund", at, title: `Refunded ${money(p.amount)}`, body: p.title.replace(/^Refund /, ""), author: "Ines Varga", detail: `Card ending ${o.card}` }] };
        }),
      );
      toast({ title: `Refunded ${money(p.amount)}`, description: `${order.no} for ${customerById.get(order.customer)?.name ?? "the customer"}. The reply is ready to send.`, tone: "success" });
    },
    [refunds, orders, handlers, tick, toast, customerById],
  );

  const denyRefund = useCallback(
    (no: string) => {
      setRefunds((all) => (all[no] ? { ...all, [no]: { ...all[no], state: "denied" } } : all));
      addOrderEvent(no, { kind: "note", title: "Refund proposal declined", author: "Ines Varga" });
    },
    [addOrderEvent],
  );

  const saveProduct = useCallback(
    async (product: Product) => {
      await handlers?.onSaveProduct?.(product);
      setProducts((all) => all.map((p) => (p.id === product.id ? product : p)));
    },
    [handlers],
  );

  const draftCopy = useCallback(
    async (product: Product, signal: AbortSignal) => {
      if (handlers?.onDraftCopy) return handlers.onDraftCopy(product, signal);
      await wait(reducedMotion() ? 0 : 900, signal);
      return standInCopy(product);
    },
    [handlers],
  );

  const approveRebook = useCallback(async () => {
    const order = orders.find((o) => o.no === "LV-20469");
    if (!order || rebook !== "pending") return;
    setRebook("running");
    try {
      const tracking = await buyLabels([order.no]);
      const at = tick();
      setOrders((all) => all.map((o) => (o.no === order.no ? { ...o, stage: "packed", log: [...o.log, { id: `ev-${++seq.current}`, kind: "shipment", at, title: "Rebooked for today's pickup", body: "Postcode corrected to 10126, new label, on the 16:00 pickup.", author: "Shipping agent", detail: order.carrier }] } : o)));
      const customer = customerById.get(order.customer);
      if (customer)
        await sendEmail({
          to: customer.email,
          subject: "Your Ripple lamp is on its way again",
          body: `Hi ${customer.name.split(" ")[0]}, the courier had the wrong postcode for Via Nizza 48, so your lamp came back to us. We fixed it to 10126 and it leaves today with Parcelway, tracking ${tracking[order.no]}. Sorry for the wait.`,
          order,
        });
      setRebook("done");
    } catch {
      setRebook("pending");
      toast({ title: "The rebooking stopped", description: "No label was bought. Try again.", tone: "danger" });
    }
  }, [orders, rebook, buyLabels, tick, customerById, sendEmail, toast]);

  const addCustomerNote = useCallback(
    (id: string, text: string) => {
      const at = tick();
      setCustomerNotes((all) => ({ ...all, [id]: [...(all[id] ?? []), { id: `ev-${++seq.current}`, kind: "note", at, title: "Note", body: text, author: "Ines Varga" }] }));
    },
    [tick],
  );

  const ctx: Ctx = {
    orders,
    products,
    customers: CUSTOMERS,
    productById,
    customerById,
    stats,
    images,
    go,
    toast,
    updateOrders: setOrders,
    updateProducts: setProducts,
    tick,
    addOrderEvent,
    refunds,
    approveRefund,
    denyRefund,
    sendEmail,
    buyLabels,
    saveProduct,
    draftCopy,
    updates,
    setUpdates,
    rebook,
    approveRebook,
    declineRebook: () => setRebook("declined"),
    dismissed,
    dismiss: (id) => setDismissed((all) => [...all, id]),
    customerNotes,
    addCustomerNote,
  };

  /* ── Shell ── */

  const waiting = orders.filter(toShip).length;
  const exceptions = orders.filter((o) => o.stage === "returned" && o.payment !== "refunded" && !o.archived).length;
  const nav: SidebarNode[] = [
    { id: "overview", label: "Overview", href: "#/overview", icon: glyph(ICON.overview) },
    { id: "orders", label: "Orders", href: "#/orders", icon: glyph(ICON.orders), count: waiting || undefined },
    { id: "products", label: "Products", href: "#/products", icon: glyph(ICON.products) },
    { id: "shipping", label: "Shipping", href: "#/shipping", icon: glyph(ICON.shipping), count: exceptions || undefined },
    { id: "customers", label: "Customers", href: "#/customers", icon: glyph(ICON.customers) },
  ];

  const section = SECTION[route.screen];
  const recordLabel =
    route.screen === "order" ? `Order ${route.id}` : route.screen === "product" ? (productById.get(route.id ?? "")?.name ?? "Product") : route.screen === "customer" ? (customerById.get(route.id ?? "")?.name ?? "Customer") : null;
  const breadcrumb = [{ label: SHOP.name, href: "#/overview" }, ...(recordLabel ? [{ label: section.label, href: routeHref({ screen: section.list }) }, { label: recordLabel }] : [{ label: section.label }])];

  const commands: CommandItem[] = [
    ...(["overview", "orders", "products", "shipping", "customers"] as Screen[]).map((s) => ({ id: `go-${s}`, label: SECTION[s].label, group: "Go to", icon: glyph(ICON[s as keyof typeof ICON]), onSelect: () => go({ screen: s }) })),
    ...products.map((p) => ({ id: `p-${p.id}`, label: p.name, group: "Products", meta: p.collection, icon: glyph(ICON.products), keywords: [p.id, p.material], onSelect: () => go({ screen: "product", id: p.id }) })),
    ...CUSTOMERS.map((c) => ({ id: `c-${c.id}`, label: c.name, group: "Customers", meta: c.city, icon: glyph(ICON.customers), keywords: [c.email, c.country], onSelect: () => go({ screen: "customer", id: c.id }) })),
  ];
  const findOrders = async (query: string): Promise<CommandItem[]> => {
    const digits = query.replace(/\D/g, "");
    if (digits.length < 2) return [];
    return orders
      .filter((o) => o.no.includes(digits))
      .slice(-6)
      .reverse()
      .map((o) => ({ id: `o-${o.no}`, label: o.no, meta: `${customerById.get(o.customer)?.name ?? ""} · ${money(totalOf(o))}`, icon: glyph(ICON.orders), onSelect: () => go({ screen: "order", id: o.no }) }));
  };

  const screen = route.screen;
  const order = screen === "order" ? orders.find((o) => o.no === route.id) : undefined;
  const product = screen === "product" ? productById.get(route.id ?? "") : undefined;
  const customer = screen === "customer" ? customerById.get(route.id ?? "") : undefined;
  const missing = (screen === "order" && !order) || (screen === "product" && !product) || (screen === "customer" && !customer);

  return (
    <div onClickCapture={followLinks} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={224}
        workspaces={[{ id: "lumvale", name: SHOP.name, description: "Shop · 3 members" }]}
        workspace="lumvale"
        nav={nav}
        active={section.nav}
        onSelect={(n) => n.href && go(parseRoute(n.href) ?? { screen: "overview" })}
        onHome={() => go({ screen: "overview" })}
        breadcrumb={breadcrumb}
        search={{ onOpen: () => setSearching(true), label: "Search orders, products, customers" }}
        actions={
          <Button variant="ghost" size="sm" icon={glyph(ICON.spark)} onClick={() => setAsking(true)} aria-haspopup="dialog">
            Ask
          </Button>
        }
        sidebarFooter={
          <div className="flex flex-col gap-1.5 rounded-lg bg-muted/60 px-3 py-3">
            <p className="flex items-center gap-2 text-[13.5px] font-medium">
              {glyph(ICON.clock, "size-4 text-muted-foreground")}
              Pickup at {SHOP.pickup}
            </p>
            <p className="text-[12.5px] text-muted-foreground">{waiting ? `${plural(waiting, "order")} on the farm, ${orders.filter(isLate).length} waiting two days or more.` : "Nothing waits on the farm."}</p>
            <a href="#/shipping" className={cn("w-fit rounded-[4px] text-[13px] font-medium underline-offset-4 hover:underline", focusRing)}>
              Open shipping
            </a>
          </div>
        }
        user={<UserMenu user={{ name: "Ines Varga", email: "ines@lumvale.example" }} items={[{ id: "search", label: "Search", shortcut: "⌘K" }, { id: "ask", label: "Ask the shop" }]} onSelect={(i) => (i.id === "search" ? setSearching(true) : setAsking(true))} sheet="never" compact />}
      >
        <div ref={top} className="flex w-full min-w-0 flex-col px-4 pt-6 pb-12 sm:px-5">
          {missing ? (
            <div className="flex flex-col items-start gap-3 py-16">
              <h1 className="text-[19px] font-semibold">Not found</h1>
              <p className="text-[14px] text-muted-foreground">Nothing in the shop has the id “{route.id}”.</p>
              <Button variant="secondary" size="sm" onClick={() => go({ screen: section.list })}>
                Back to {section.label}
              </Button>
            </div>
          ) : screen === "overview" ? (
            <OverviewScreen ctx={ctx} />
          ) : screen === "orders" ? (
            <OrdersScreen ctx={ctx} />
          ) : screen === "order" && order ? (
            <OrderScreen key={order.no} ctx={ctx} order={order} />
          ) : screen === "products" ? (
            <ProductsScreen ctx={ctx} />
          ) : screen === "product" && product ? (
            <ProductScreen key={product.id} ctx={ctx} product={product} />
          ) : screen === "shipping" ? (
            <ShippingScreen ctx={ctx} />
          ) : screen === "customers" ? (
            <CustomersScreen ctx={ctx} />
          ) : customer ? (
            <CustomerScreen key={customer.id} ctx={ctx} customer={customer} />
          ) : null}
        </div>
      </AppShell>

      <CommandMenu
        open={searching}
        onOpenChange={setSearching}
        hotkey="mod+k"
        items={commands}
        groups={["Go to", "Orders", "Products", "Customers"]}
        load={findOrders}
        loadGroup="Orders"
        debounce={0}
        placeholder="Search orders by number, products, customers…"
        aria-label="Search the shop"
      />
      <AskSheet open={asking} onOpenChange={setAsking} screen={screen} orders={orders} products={products} refunds={refunds} onAsk={handlers?.onAsk} go={go} />
    </div>
  );
}

/* ── Ask: a question about the shop, answered with citations ── */

const SUGGEST: Partial<Record<Screen, string[]>> = {
  overview: ["What needs me today?", "Which variants are running low?"],
  orders: ["Which orders are late?", "Why is LV-20482 waiting?"],
  order: ["Why does the agent want to refund this?", "Which orders are late?"],
  products: ["Which variants are running low?", "What needs me today?"],
  shipping: ["Which orders are late?", "What needs me today?"],
};

function standInAnswer(q: string, orders: Order[], products: Product[], refunds: Record<string, RefundProposal>): CommerceAnswer {
  const text = q.toLowerCase();
  const late = orders.filter(isLate);
  const pending = Object.entries(refunds).filter(([, r]) => r.state === "pending");
  if (/refund|marta|20482|crack/.test(text)) {
    const r = refunds["LV-20482"];
    return {
      sentences: [
        { id: "a1", text: "Marta Kowal's order LV-20482 arrived with one Moth sconce cracked, and the courier scanned the parcel with a dented corner.", cites: [{ source: "order" }] },
        { id: "a2", text: r?.state === "approved" ? "The refund of $149.00 is done and the order shows it." : "The support agent proposes refunding $149.00 to her card, which waits on your approval.", cites: [{ source: "order" }] },
        { id: "a3", text: "She has ordered five times since March 2025, so a quick answer keeps a repeat buyer.", cites: [{ source: "customer" }] },
      ],
      sources: [
        { id: "order", title: "Order LV-20482", url: "#/orders/LV-20482" },
        { id: "customer", title: "Marta Kowal", url: "#/customers/marta" },
      ],
    };
  }
  if (/stock|low|variant|print to order/.test(text)) {
    const low = products
      .filter((p) => p.status === "active")
      .map((p) => ({ p, s: stockOf(p) }))
      .filter((x) => x.s.low + x.s.toOrder > 0)
      .sort((a, b) => b.s.low + b.s.toOrder - (a.s.low + a.s.toOrder));
    const total = low.reduce((s, x) => s + x.s.low + x.s.toOrder, 0);
    const first = low[0];
    return {
      sentences: [
        { id: "a1", text: `${plural(total, "variant")} across ${plural(low.length, "product")} are low or print to order.`, cites: [{ source: "products" }] },
        ...(first ? [{ id: "a2", text: `${first.p.name} has the most: ${first.s.low} low and ${first.s.toOrder} printing to order, about ${first.p.printDays} days each.`, cites: [{ source: "first" }] }] : []),
      ],
      sources: [{ id: "products", title: "Products", url: "#/products" }, ...(first ? [{ id: "first", title: first.p.name, url: `#/products/${first.p.id}` }] : [])],
    };
  }
  if (/late|ship|parcel|label|wait/.test(text)) {
    return {
      sentences: [
        { id: "a1", text: late.length ? `${plural(late.length, "order")} paid two days ago or more still wait on the farm: ${late.slice(0, 3).map((o) => o.no).join(", ")}.` : "No paid order has waited two days on the farm.", cites: [{ source: "orders" }] },
        { id: "a2", text: "One parcel to Turin came back with the wrong postcode and has a rebooking plan waiting.", cites: [{ source: "shipping" }] },
      ],
      sources: [
        { id: "orders", title: "Orders to ship", url: "#/orders" },
        { id: "shipping", title: "Shipping exceptions", url: "#/shipping" },
      ],
    };
  }
  const week = orders.filter((o) => NOW - Date.parse(o.placedAt) < 7 * 86_400_000);
  return {
    sentences: [
      { id: "a1", text: `The shop took ${plural(week.length, "order")} in the last 7 days, worth ${money(week.reduce((s, o) => s + totalOf(o) - o.refunded, 0))}.`, cites: [{ source: "overview" }] },
      { id: "a2", text: `${plural(pending.length, "refund")} and ${plural(late.length, "late order")} need you today.`, cites: [{ source: "orders" }] },
      { id: "a3", text: `${products.filter((p) => p.status === "draft").length} draft products still have no description.`, cites: [{ source: "products" }] },
    ],
    sources: [
      { id: "overview", title: "Overview", url: "#/overview" },
      { id: "orders", title: "Orders", url: "#/orders" },
      { id: "products", title: "Products", url: "#/products" },
    ],
  };
}

function AskSheet({
  open,
  onOpenChange,
  screen,
  orders,
  products,
  refunds,
  onAsk,
  go,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  screen: Screen;
  orders: Order[];
  products: Product[];
  refunds: Record<string, RefundProposal>;
  onAsk?: CommerceHandlers["onAsk"];
  go: (r: CommerceRoute) => void;
}) {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [answer, setAnswer] = useState<CommerceAnswer | null>(null);
  const [status, setStatus] = useState<"idle" | "thinking" | "error">("idle");
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => () => ctrl.current?.abort(), []);

  const ask = async (q: string) => {
    const text = q.trim();
    if (!text) return;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setAsked(text);
    setAnswer(null);
    setStatus("thinking");
    try {
      const a = onAsk ? await onAsk(text, screen, c.signal) : await wait(reducedMotion() ? 0 : 700, c.signal).then(() => standInAnswer(text, orders, products, refunds));
      if (c.signal.aborted) return;
      setAnswer(a);
      setStatus("idle");
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") setStatus("error");
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(question);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Ask about the shop" description="Answers come with the records they read. A source opens its screen." size="md">
      <div className="flex flex-col gap-4">
        <form onSubmit={submit} className="flex gap-2">
          <Input aria-label="Your question" placeholder="Ask about orders, stock or customers" value={question} onChange={(e) => setQuestion(e.target.value)} className="min-w-0 flex-1" />
          <Button type="submit" size="md" disabled={!question.trim()}>
            Ask
          </Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {(SUGGEST[screen] ?? SUGGEST.overview!).map((s) => (
            <Button
              key={s}
              variant="secondary"
              size="xs"
              onClick={() => {
                setQuestion(s);
                void ask(s);
              }}
            >
              {s}
            </Button>
          ))}
        </div>
        {status === "thinking" && <Thinking>Reading orders, products and customers…</Thinking>}
        {status === "error" && (
          <p role="alert" className="text-[13.5px] text-red-600 dark:text-red-400">
            The answer did not come back. Ask again.
          </p>
        )}
        {answer && (
          <GroundedAnswer
            size="sm"
            question={asked}
            sentences={answer.sentences}
            sources={answer.sources}
            onOpenSource={(s) => {
              if (!s.url?.startsWith("#/")) return;
              const r = parseRoute(s.url);
              if (!r) return;
              onOpenChange(false);
              go(r);
            }}
          />
        )}
      </div>
    </Sheet>
  );
}

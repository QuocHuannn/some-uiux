"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/ecommerce/page.tsx and src/app/(main)/dashboard/products/page.tsx @5758ace.
 *
 * EcommerceAdminTemplate: a store admin on the App Shell. Four views from the sidebar: Overview (KPIs, revenue
 * and orders over a period, top products, low stock, recent orders), Orders (filters, bulk actions, an order
 * sheet with refund and fulfilment), Products (status tabs, a validated add and edit sheet, archive) and
 * Customers (lifetime value, a customer sheet with their orders). Search opens a command menu over all of it.
 *
 * The store, its products, customers and six months of orders are in ecommerce-admin-data.tsx: fictional, in US
 * dollars. Replace them with yours. Changes live in React state, so a refund or a new product shows everywhere.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { CommandMenu, type CommandItem } from "@/components/ui/some-uiux/command-menu/command-menu";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn } from "@/lib/some-uiux/utils";
import { CATEGORY_CODE, CATEGORY_KIND, CATEGORY_TINT, CUSTOMERS, NOW, ORDERS, PRODUCTS, totalOf, trackingOf, unitsOf, type Category, type Order, type Product, type ProductStatus } from "./ecommerce-admin-data";
import { CustomerSheet, CustomersView, customerStats } from "./ecommerce-admin-customers";
import { canFulfil, exportOrders, OrderSheet, OrdersView, type OrderTab } from "./ecommerce-admin-orders";
import { OverviewView, type Metric } from "./ecommerce-admin-overview";
import { glyph, ICON, periodStats, useCompact, usd, type Period } from "./ecommerce-admin-parts";
import { ProductSheet, ProductsView, type ProductDraft, type ProductTab } from "./ecommerce-admin-products";

export type EcommerceView = "overview" | "orders" | "products" | "customers";

const LABEL: Record<EcommerceView, string> = { overview: "Overview", orders: "Orders", products: "Products", customers: "Customers" };
const CUSTOMER_BY_ID = new Map(CUSTOMERS.map((c) => [c.id, c]));

export interface EcommerceAdminTemplateProps {
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": the page fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  /** The view it opens on. Default "overview". */
  defaultView?: EcommerceView;
  className?: string;
}

export function EcommerceAdminTemplate(props: EcommerceAdminTemplateProps) {
  return (
    <ToastProvider>
      <EcommerceAdmin {...props} />
    </ToastProvider>
  );
}

type SheetState = { id: string; open: boolean } | null;
type ProductSheetState = { id: string | null; focus?: "stock"; open: boolean; key: number } | null;

function EcommerceAdmin({ layout = "page", embedded, labelPrefix, defaultView = "overview", className }: EcommerceAdminTemplateProps) {
  const toast = useToast();
  const compact = useCompact();
  const [view, setView] = useState<EcommerceView>(defaultView);
  const [orders, setOrders] = useState<Order[]>(ORDERS);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [period, setPeriod] = useState<Period>(30);
  const [metric, setMetric] = useState<Metric>("revenue");
  const [orderTab, setOrderTab] = useState<OrderTab>("all");
  const [productTab, setProductTab] = useState<ProductTab>("all");
  const [orderSheet, setOrderSheet] = useState<SheetState>(null);
  const [customerSheet, setCustomerSheet] = useState<SheetState>(null);
  const [productSheet, setProductSheet] = useState<ProductSheetState>(null);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const [searching, setSearching] = useState(false);
  /** The demo clock: each change is stamped a minute after the last, starting at NOW. */
  const clock = useRef(NOW);
  const top = useRef<HTMLDivElement>(null);
  const firstView = useRef(true);
  /** Ids for products added on the page; only ever counts up, so an Undo never frees an id for the next product. */
  const newSeq = useRef(0);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const stats = useMemo(() => customerStats(CUSTOMERS, orders), [orders]);
  const sold = useMemo(() => new Map([...periodStats(orders, 30).byProduct].map(([id, s]) => [id, s.units])), [orders]);
  const toShip = orders.filter(canFulfil);

  // A new view starts at the top of the page.
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    let el = top.current?.parentElement ?? null;
    while (el && !(el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    if (el) el.scrollTop = 0;
    else window.scrollTo({ top: 0 });
  }, [view]);

  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  /* ── Opening things ── */

  const openOrder = useCallback((id: string) => {
    setCustomerSheet((s) => s && { ...s, open: false });
    setOrderSheet({ id, open: true });
  }, []);
  const openCustomer = useCallback((id: string) => {
    setOrderSheet((s) => s && { ...s, open: false });
    setCustomerSheet({ id, open: true });
  }, []);
  const openProduct = useCallback((id: string | null, focus?: "stock") => setProductSheet((s) => ({ id, focus, open: true, key: (s?.key ?? 0) + 1 })), []);
  const editProduct = useCallback((id: string, focus?: "stock") => openProduct(id, focus), [openProduct]);
  const addProduct = useCallback(() => openProduct(null), [openProduct]);
  const go = (v: EcommerceView) => setView(v);

  /* ── Order changes. Each returns or offers an undo that reverses only its own change. ── */

  const dropEvent = (o: Order, at: number) => o.timeline.filter((e) => e.at !== at);

  const fulfil = (ids: string[]) => {
    const targets = new Set(orders.filter((o) => ids.includes(o.id) && canFulfil(o)).map((o) => o.id));
    const at = (clock.current += 60_000);
    setOrders((all) => all.map((o) => (targets.has(o.id) ? { ...o, fulfillment: "Fulfilled", timeline: [...o.timeline, { at, text: `Fulfilled · tracking ${trackingOf(o.number)}` }] } : o)));
    return {
      count: targets.size,
      undo: () => setOrders((all) => all.map((o) => (targets.has(o.id) ? { ...o, fulfillment: "Unfulfilled", timeline: dropEvent(o, at) } : o))),
    };
  };

  const markPaid = (id: string) => {
    const at = (clock.current += 60_000);
    setOrders((all) => all.map((o) => (o.id === id ? { ...o, payment: "Paid", timeline: [...o.timeline, { at, text: `Payment of ${usd(totalOf(o))} recorded by Mara Lindqvist` }] } : o)));
    return () => setOrders((all) => all.map((o) => (o.id === id ? { ...o, payment: "Pending", timeline: dropEvent(o, at) } : o)));
  };

  const refund = (id: string, { restock, reason }: { restock: boolean; reason: string }) => {
    const order = orders.find((o) => o.id === id);
    if (!order || order.payment !== "Paid") return;
    const at = (clock.current += 60_000);
    const total = totalOf(order);
    const qty = new Map(order.items.map((i) => [i.productId, i.qty]));
    const bump = (sign: 1 | -1) => setProducts((all) => all.map((p) => (qty.has(p.id) ? { ...p, stock: Math.max(0, p.stock + sign * qty.get(p.id)!) } : p)));
    setOrders((all) => all.map((o) => (o.id === id ? { ...o, payment: "Refunded", timeline: [...o.timeline, { at, text: `Refunded ${usd(total)} · ${reason.toLowerCase()}${restock ? " · items back in stock" : ""}` }] } : o)));
    if (restock) bump(1);
    // Close the sheet so the toast and its Undo are not behind the sheet's backdrop.
    setOrderSheet((s) => s && { ...s, open: false });
    toast({
      title: `Order #${order.number} refunded`,
      description: `${usd(total)} back to ${CUSTOMER_BY_ID.get(order.customerId)?.name ?? "the customer"}${restock ? `, ${unitsOf(order)} ${unitsOf(order) === 1 ? "item" : "items"} restocked` : ""}.`,
      action: {
        label: "Undo",
        onClick: () => {
          setOrders((all) => all.map((o) => (o.id === id ? { ...o, payment: "Paid", timeline: dropEvent(o, at) } : o)));
          if (restock) bump(-1);
        },
      },
    });
  };

  /* ── Product changes ── */

  const nextSku = (c: Category) => `${CATEGORY_CODE[c]}-${Math.max(100, ...products.map((p) => Number(p.sku.split("-")[1]) || 0)) + 1}`;

  const createProduct = (d: ProductDraft) => {
    const id = `p-new-${++newSeq.current}`;
    const product: Product = { id, sku: nextSku(d.category), kind: CATEGORY_KIND[d.category], tint: CATEGORY_TINT[d.category], ...d };
    setProducts((all) => [product, ...all]);
    setFresh((f) => new Set(f).add(id));
    setProductSheet((s) => s && { ...s, open: false });
    // Show the new row: switch to a tab it belongs to.
    if (!(productTab === "all" || productTab === d.status.toLowerCase())) setProductTab("all");
    toast({ title: `${d.name} added`, description: `${product.sku} · ${usd(d.price)} · ${d.stock} in stock`, tone: "success", action: { label: "Undo", onClick: () => setProducts((all) => all.filter((p) => p.id !== id)) } });
  };

  const saveProduct = (id: string, d: ProductDraft) => {
    const before = productById.get(id);
    if (!before) return;
    setProducts((all) => all.map((p) => (p.id === id ? { ...p, ...d } : p)));
    setProductSheet((s) => s && { ...s, open: false });
    const same = before.name === d.name && before.category === d.category && before.price === d.price && before.stock === d.stock && before.status === d.status;
    if (same) return;
    toast({ title: "Changes saved", description: d.name, tone: "success", action: { label: "Undo", onClick: () => setProducts((all) => all.map((p) => (p.id === id ? before : p))) } });
  };

  const setStatus = (ids: Set<string>, status: (p: Product) => ProductStatus) => setProducts((all) => all.map((p) => (ids.has(p.id) ? { ...p, status: status(p) } : p)));

  const archiveProducts = (ids: string[]) => {
    const list = products.filter((p) => ids.includes(p.id) && p.status !== "Archived");
    if (!list.length) return;
    const was = new Map(list.map((p) => [p.id, p.status]));
    const targets = new Set(was.keys());
    setStatus(targets, () => "Archived");
    setProductSheet((s) => s && { ...s, open: false });
    toast({
      title: list.length === 1 ? `${list[0].name} archived` : `${list.length} products archived`,
      description: "Archived products are hidden from the store.",
      action: { label: "Undo", onClick: () => setStatus(targets, (p) => was.get(p.id) ?? p.status) },
    });
  };

  const restoreProduct = (id: string) => {
    const p = products.find((x) => x.id === id);
    if (!p || p.status !== "Archived") return;
    const targets = new Set([id]);
    setStatus(targets, () => "Draft");
    setProductSheet((s) => s && { ...s, open: false });
    toast({ title: `${p.name} restored as a draft`, description: "Set it to Active when it is ready to sell.", tone: "success", action: { label: "Undo", onClick: () => setStatus(targets, () => "Archived") } });
  };

  /* ── Shell ── */

  const nav: SidebarNode[] = [
    { id: "overview", label: "Overview", href: "#/overview", icon: glyph(ICON.overview) },
    { id: "orders", label: "Orders", href: "#/orders", icon: glyph(ICON.orders), count: toShip.length || undefined },
    { id: "products", label: "Products", href: "#/products", icon: glyph(ICON.products) },
    { id: "customers", label: "Customers", href: "#/customers", icon: glyph(ICON.customers) },
  ];

  const commands: CommandItem[] = [
    ...(Object.keys(LABEL) as EcommerceView[]).map((v) => ({ id: `go-${v}`, label: LABEL[v], group: "Go to", icon: glyph(ICON[v]), keywords: ["view", "open"], onSelect: () => setView(v) })),
    { id: "add-product", label: "Add product", group: "Actions", icon: glyph(ICON.plus), keywords: ["new", "create"], onSelect: addProduct },
    {
      id: "to-ship",
      label: "Orders to ship",
      group: "Actions",
      icon: glyph(ICON.truck),
      meta: `${toShip.length}`,
      keywords: ["unfulfilled", "fulfil"],
      onSelect: () => {
        setOrderTab("unfulfilled");
        setView("orders");
      },
    },
    { id: "export-orders", label: "Export all orders as CSV", group: "Actions", icon: glyph(ICON.download), keywords: ["download", "csv"], onSelect: () => exportOrders("halden-orders.csv", orders, CUSTOMER_BY_ID) },
    ...products.map((p) => ({ id: `product-${p.id}`, label: p.name, group: "Products", meta: p.sku, icon: glyph(ICON.products), keywords: [p.sku, p.category], onSelect: () => editProduct(p.id) })),
    ...CUSTOMERS.map((c) => ({ id: `customer-${c.id}`, label: c.name, group: "Customers", meta: c.city, icon: glyph(ICON.customers), keywords: [c.email], onSelect: () => openCustomer(c.id) })),
  ];

  // Orders are matched by number as you type ("1048" or "#1048"), newest first.
  const findOrders = async (query: string): Promise<CommandItem[]> => {
    const digits = query.replace(/\D/g, "");
    if (digits.length < 2) return [];
    return orders
      .filter((o) => String(o.number).includes(digits))
      .slice(0, 6)
      .map((o) => ({ id: `order-${o.id}`, label: `Order #${o.number}`, meta: `${CUSTOMER_BY_ID.get(o.customerId)?.name ?? ""} · ${usd(totalOf(o))}`, icon: glyph(ICON.orders), onSelect: () => openOrder(o.id) }));
  };

  const order = orderSheet ? (orders.find((o) => o.id === orderSheet.id) ?? null) : null;
  const customer = customerSheet ? (CUSTOMER_BY_ID.get(customerSheet.id) ?? null) : null;
  const editing = productSheet?.id ? (productById.get(productSheet.id) ?? null) : null;

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "halden", name: "Halden", description: "Business · 24 members" }]}
        workspace="halden"
        nav={nav}
        active={view}
        onSelect={(n) => n.id in LABEL && setView(n.id as EcommerceView)}
        onHome={() => setView("overview")}
        breadcrumb={[{ label: "Halden", href: "#/overview" }, { label: LABEL[view] }]}
        search={{ onOpen: () => setSearching(true), label: "Search orders, products, customers" }}
        sidebarFooter={
          <div className="flex flex-col gap-1.5 rounded-lg bg-muted/60 px-3 py-3">
            <p className="flex items-center gap-2 text-[13.5px] font-medium">
              {glyph(ICON.truck, "size-4 text-muted-foreground")}
              Ready to ship
            </p>
            <p className="text-[12.5px] text-muted-foreground tabular-nums">
              {toShip.length ? `${toShip.length} ${toShip.length === 1 ? "order" : "orders"}, ${toShip.reduce((s, o) => s + unitsOf(o), 0)} items` : "All caught up."}
            </p>
            {toShip.length > 0 && (
              <a
                href="#/orders"
                onClick={() => {
                  setOrderTab("unfulfilled");
                  setView("orders");
                }}
                className="w-fit rounded-[4px] text-[13px] font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                Open the list
              </a>
            )}
          </div>
        }
        user={
          <UserMenu
            user={{ name: "Mara Lindqvist", email: "mara@halden.example" }}
            items={[
              { id: "search", label: "Search", shortcut: "⌘K" },
              { id: "export", label: "Export all orders" },
            ]}
            onSelect={(item) => (item.id === "search" ? setSearching(true) : exportOrders("halden-orders.csv", orders, CUSTOMER_BY_ID))}
            sheet="never"
          />
        }
      >
        <div ref={top} className="flex w-full min-w-0 flex-col px-4 pt-6 pb-10 sm:px-5">
          {view === "overview" && (
            <OverviewView
              orders={orders}
              products={products}
              customers={CUSTOMER_BY_ID}
              period={period}
              onPeriodChange={setPeriod}
              metric={metric}
              onMetricChange={setMetric}
              onOpenOrder={openOrder}
              onOpenProduct={editProduct}
              onGo={(v) => {
                if (v === "orders") setOrderTab("all");
                go(v);
              }}
            />
          )}
          {view === "orders" && <OrdersView orders={orders} customers={CUSTOMER_BY_ID} tab={orderTab} onTabChange={setOrderTab} onOpenOrder={openOrder} onFulfil={fulfil} />}
          {view === "products" && <ProductsView products={products} sold={sold} tab={productTab} onTabChange={setProductTab} onAdd={addProduct} onEdit={editProduct} onArchive={archiveProducts} onRestore={restoreProduct} fresh={fresh} />}
          {view === "customers" && <CustomersView customers={CUSTOMERS} stats={stats} onOpenCustomer={openCustomer} />}
        </div>
      </AppShell>

      <OrderSheet
        order={order}
        open={!!orderSheet?.open && !!order}
        onOpenChange={(open) => setOrderSheet((s) => s && { ...s, open })}
        customers={CUSTOMER_BY_ID}
        products={productById}
        customerStats={stats}
        compact={compact}
        onFulfil={fulfil}
        onMarkPaid={markPaid}
        onRefund={refund}
        onOpenCustomer={openCustomer}
      />
      <CustomerSheet
        customer={customer}
        open={!!customerSheet?.open && !!customer}
        onOpenChange={(open) => setCustomerSheet((s) => s && { ...s, open })}
        orders={orders}
        stats={customer ? stats.get(customer.id) : undefined}
        compact={compact}
        onOpenOrder={openOrder}
      />
      {productSheet && (
        <ProductSheet
          key={productSheet.key}
          open={productSheet.open}
          onOpenChange={(open) => setProductSheet((s) => s && { ...s, open })}
          product={editing}
          focus={productSheet.focus}
          products={products}
          nextSku={nextSku}
          compact={compact}
          onCreate={createProduct}
          onSave={saveProduct}
          onArchive={(id) => archiveProducts([id])}
          onRestore={restoreProduct}
        />
      )}
      <CommandMenu
        open={searching}
        onOpenChange={setSearching}
        hotkey="mod+k"
        items={commands}
        groups={["Go to", "Actions", "Orders", "Products", "Customers"]}
        load={findOrders}
        loadGroup="Orders"
        debounce={0}
        placeholder="Search orders by number, products, customers…"
        aria-label="Search the store"
      />
    </div>
  );
}

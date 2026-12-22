"use client";

/**
 * Adapted from vercel/shop (MIT, © 2025 Vercel, Inc.) app/layout.tsx, components/nav and the collection, product,
 * cart and account routes @ed8afb2, with the cart drawer of vercel/commerce (MIT, © 2025 Vercel, Inc.)
 * components/cart/modal.tsx @f7521d5.
 *
 * StorefrontTemplate: the customer side of a shop in one component. A collection grid with filters and sort, a
 * product page with a gallery and a variant picker, a cart drawer with quantities, a discount code and totals, and
 * the order history with an order page. Checkout places an order that shows up at the top of the history.
 *
 * The products and past orders are in storefront-data.ts: a fictional shop in US dollars, with drawn product
 * pictures from storefront-art.tsx. Replace them with yours; pass `onCheckout` to send the order to your backend.
 */
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { CartDrawer } from "./storefront-cart";
import { CollectionView, NO_FILTERS, type Filters, type Sort } from "./storefront-collection";
import { CATEGORIES, cartTotals, CUSTOMER, FREE_SHIPPING, inStock, lineKey, MAX_QTY, ORDERS, PRODUCT_BY_ID, PRODUCTS, TODAY, usd, type CartLine, type Category, type Order } from "./storefront-data";
import { OrderDetail, OrdersView } from "./storefront-orders";
import { glyph, ICON } from "./storefront-parts";
import { ProductView } from "./storefront-product";

export type StorefrontView = { name: "collection" } | { name: "product"; id: string; color?: string } | { name: "orders" } | { name: "order"; id: string };

export interface StorefrontTemplateProps {
  /** "page": the window scrolls and the header sticks. "fill": the store fills its parent and scrolls inside it. Default "page". */
  layout?: "page" | "fill";
  /** For a store shown inside another page: no second main landmark. */
  embedded?: boolean;
  /** Prefixes the landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  /** The page it opens on. Default the collection. */
  defaultView?: StorefrontView;
  /** Lines already in the cart when it opens. */
  defaultCart?: CartLine[];
  /**
   * Places the order. It gets the order as it will be shown in the history; resolve to keep it, reject with an
   * Error to keep the cart and show the message. Default: a short stand-in delay.
   */
  onCheckout?: (order: Order) => Promise<void>;
  className?: string;
}

const STORE = "Larkspur";

export function StorefrontTemplate({ layout = "page", embedded, labelPrefix, defaultView = { name: "collection" }, defaultCart = [], onCheckout, className }: StorefrontTemplateProps) {
  const [view, setView] = useState<StorefrontView>(defaultView);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort>("featured");
  const [cart, setCart] = useState<CartLine[]>(defaultCart);
  const [code, setCode] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [orders, setOrders] = useState<Order[]>(ORDERS);
  const [fresh, setFresh] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  const label = (s: string) => (labelPrefix ? `${labelPrefix} ${s}` : s);
  const count = cartTotals(cart, null).count;

  // A new page starts at the top, and focus moves to it so a screen reader starts reading there.
  const viewKey = view.name === "product" || view.name === "order" ? `${view.name}-${view.id}` : view.name;
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (layout === "fill") root.current?.scrollTo({ top: 0 });
    else window.scrollTo({ top: 0 });
    main.current?.focus({ preventScroll: true });
  }, [viewKey, layout]);

  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  const go = useCallback((v: StorefrontView) => {
    setView(v);
    setMenuOpen(false);
    if (v.name !== "orders") setFresh(null);
  }, []);
  const openProduct = useCallback((id: string, color?: string) => go({ name: "product", id, color }), [go]);
  const shop = (category: Category | null) => {
    setFilters((f) => ({ ...f, categories: category ? [category] : [] }));
    go({ name: "collection" });
  };

  /* ── Cart ── */

  const add = (productId: string, color: string, size: string | undefined, qty: number) => {
    const key = lineKey(productId, color, size);
    setCart((all) => {
      const at = all.find((l) => l.key === key);
      return at ? all.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l)) : [...all, { key, productId, color, size, qty: Math.min(MAX_QTY, qty) }];
    });
    setCartOpen(true);
  };

  const buyAgain = (order: Order) => {
    for (const l of order.lines) {
      const p = PRODUCT_BY_ID.get(l.productId);
      if (p && inStock(p, l.color, l.size)) add(l.productId, l.color, l.size, l.qty);
    }
    setCartOpen(true);
  };

  const checkout = async () => {
    const t = cartTotals(cart, code);
    const number = Math.max(...orders.map((o) => o.number)) + 1;
    const order: Order = {
      id: `o-${number}`,
      number,
      placedAt: TODAY,
      status: "Processing",
      lines: cart.map((l) => ({ productId: l.productId, color: l.color, size: l.size, qty: l.qty, price: PRODUCT_BY_ID.get(l.productId)?.price ?? 0 })),
      discount: t.discount,
      shipping: t.shipping,
      steps: { placed: TODAY },
      address: [CUSTOMER.name, "48 Alder Street, Apt 3", "Portland, OR 97214", "United States"],
    };
    if (onCheckout) await onCheckout(order);
    else await new Promise<void>((resolve) => setTimeout(resolve, 900));
    setOrders((all) => [order, ...all]);
    setCart([]);
    setCode(null);
    setCartOpen(false);
    setView({ name: "orders" });
    setFresh(order.id);
  };

  /* ── Pages ── */

  const product = view.name === "product" ? PRODUCT_BY_ID.get(view.id) : undefined;
  const order = view.name === "order" ? orders.find((o) => o.id === view.id) : undefined;
  const related = product ? [...PRODUCTS.filter((p) => p.id !== product.id && p.category === product.category), ...PRODUCTS.filter((p) => p.category !== product.category)].slice(0, 4) : [];
  const activeCategory = view.name === "collection" && filters.categories.length === 1 ? filters.categories[0] : view.name === "product" ? product?.category : undefined;
  const shopAll = view.name === "collection" && filters.categories.length === 0;

  const navLink = (text: string, current: boolean, onClick: () => void, className?: string) => (
    <a
      key={text}
      href="#/"
      aria-current={current ? "page" : undefined}
      onClick={onClick}
      className={cn("rounded-md text-[13.5px] transition-colors duration-(--su-dur-fast) hover:text-foreground", current ? "font-medium text-foreground" : "text-muted-foreground", focusRing, className)}
    >
      {text}
    </a>
  );

  const Main = embedded ? "div" : "main";

  return (
    <div ref={root} onClickCapture={keepHere} className={cn("bg-background text-foreground", layout === "fill" ? "h-full overflow-y-auto overscroll-contain" : "min-h-dvh", className)}>
      <p className="bg-foreground px-4 py-2 text-center text-[12.5px] text-background dark:border-b dark:bg-muted dark:text-foreground">
        Free shipping over {usd(FREE_SHIPPING)} · Free returns within 30 days
      </p>

      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Button variant="ghost" size="md" aria-label="Menu" icon={glyph(ICON.menu, "size-[18px]")} onClick={() => setMenuOpen(true)} className="-ml-2 lg:hidden" aria-haspopup="dialog" />
          <a href="#/" onClick={() => shop(null)} className={cn("flex items-center gap-2 rounded-lg", focusRing)}>
            <span aria-hidden="true" className="grid size-8 place-items-center rounded-[9px] bg-foreground text-[15px] font-semibold text-background">
              L
            </span>
            <span className="text-[16px] font-semibold tracking-tight">
              {STORE}
              <span className="sr-only">, shop all</span>
            </span>
          </a>
          <nav aria-label={label("Shop")} className="ml-8 hidden items-center gap-6 lg:flex">
            {navLink("Shop all", shopAll, () => shop(null))}
            {CATEGORIES.map((c) => navLink(c, activeCategory === c, () => shop(c)))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="md" icon={glyph(ICON.user)} aria-current={view.name === "orders" || view.name === "order" ? "page" : undefined} onClick={() => go({ name: "orders" })} className="max-lg:w-8 max-lg:px-0">
              <span className="max-lg:sr-only">Orders</span>
            </Button>
            <Button variant="ghost" size="md" icon={glyph(ICON.bag, "size-[18px]")} onClick={() => setCartOpen(true)} aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`} aria-haspopup="dialog" className="-mr-2 gap-1.5 px-2.5">
              <span aria-hidden="true" className={cn("inline-grid h-5 min-w-5 place-items-center rounded-full px-1 align-middle text-[11px] leading-none font-medium tabular-nums", count ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}>
                {count}
              </span>
            </Button>
          </div>
        </div>
      </header>

      <Main ref={main as never} tabIndex={-1} aria-label={embedded ? label("Store") : undefined} className="mx-auto w-full max-w-6xl px-4 pt-8 pb-16 outline-none sm:px-6">
        {view.name === "collection" && <CollectionView products={PRODUCTS} filters={filters} onFiltersChange={setFilters} sort={sort} onSortChange={setSort} onOpenProduct={openProduct} />}
        {view.name === "product" &&
          (product ? (
            <ProductView key={`${product.id}-${view.color ?? ""}`} product={product} related={related} onAdd={add} onOpenProduct={openProduct} onBack={() => shop(product.category)} initialColor={view.color} />
          ) : (
            <p className="text-muted-foreground">This product is no longer available.</p>
          ))}
        {view.name === "orders" && <OrdersView orders={orders} fresh={fresh} onOpenOrder={(id) => go({ name: "order", id })} onBuyAgain={buyAgain} onShop={() => shop(null)} />}
        {view.name === "order" && order && <OrderDetail order={order} onBack={() => go({ name: "orders" })} onBuyAgain={buyAgain} onOpenProduct={openProduct} />}
      </Main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div className="flex max-w-xs flex-col gap-2">
            <span className="text-[15px] font-semibold tracking-tight">{STORE}</span>
            <p className="text-[13px] text-pretty text-muted-foreground">Everyday goods made in small batches. A demo store: nothing here is for sale.</p>
          </div>
          <nav aria-label={label("Footer")} className="grid grid-cols-2 gap-x-10 gap-y-2 sm:grid-cols-3">
            {navLink("Shop all", false, () => shop(null))}
            {CATEGORIES.map((c) => navLink(c, false, () => shop(c)))}
          </nav>
        </div>
      </footer>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen} side="left" size="sm" title={STORE}>
          <nav aria-label={label("Menu")} className="flex flex-col gap-1 pb-4">
            {[{ id: null, text: "Shop all", current: shopAll }, ...CATEGORIES.map((c) => ({ id: c, text: c, current: activeCategory === c }))].map((item) => (
              <a
                key={item.text}
                href="#/"
                aria-current={item.current ? "page" : undefined}
                onClick={() => shop(item.id)}
                className={cn("flex h-11 items-center rounded-lg px-3 text-[15px] transition-colors hover:bg-muted", item.current && "bg-muted font-medium", focusRing)}
              >
                {item.text}
              </a>
            ))}
            <div className="my-2 border-t" />
            <a
              href="#/orders"
              aria-current={view.name === "orders" || view.name === "order" ? "page" : undefined}
              onClick={() => go({ name: "orders" })}
              className={cn("flex h-11 items-center gap-2.5 rounded-lg px-3 text-[15px] transition-colors hover:bg-muted", (view.name === "orders" || view.name === "order") && "bg-muted font-medium", focusRing)}
            >
              {glyph(ICON.user)}
              Orders
            </a>
          </nav>
      </Sheet>

      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        lines={cart}
        onQuantity={(key, qty) => setCart((all) => all.map((l) => (l.key === key ? { ...l, qty } : l)))}
        onRemove={(key) => setCart((all) => all.filter((l) => l.key !== key))}
        onRestore={(line, index) =>
          setCart((all) => {
            if (all.some((l) => l.key === line.key)) return all;
            const next = [...all];
            next.splice(Math.min(index, next.length), 0, line);
            return next;
          })
        }
        code={code}
        onCodeChange={setCode}
        onCheckout={checkout}
        onOpenProduct={openProduct}
        onContinue={() => shop(null)}
      />
    </div>
  );
}

export default StorefrontTemplate;

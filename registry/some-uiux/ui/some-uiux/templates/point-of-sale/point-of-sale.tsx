"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/pos/page.tsx and _components/{register,register-header,use-register,checkout-drawer}.tsx @fe2ab2e.
 *
 * PointOfSaleTemplate: a café counter's register. The catalog on the left (search, scan a SKU, categories, grid or
 * list, shelf stock), the current order on the right (stepper per line, member discount, totals, card, cash with
 * change or a split bill, Charge). Put an order on hold and resume it from Held orders; switch the register. Below
 * about 900px of width the order moves into a bottom sheet behind a "View order" bar.
 *
 * Stock is honest: what is on the shelf, minus what was sold, what is in this order and what held orders keep aside.
 * The menu and the two held tickets are in point-of-sale-data.ts, fictional; replace them with yours.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { cn } from "@/lib/some-uiux/utils";
import { Catalog, glyph, ICON, type CatalogView } from "./point-of-sale-catalog";
import { INITIAL_HELD, INITIAL_ORDER, REGISTERS, money, summaryOf, totalsOf, unitsBySku, type PaymentMethod, type PosHeldOrder, type PosOrder, type PosProduct } from "./point-of-sale-data";
import { OrderPanel, type ChargeDetails } from "./point-of-sale-order";

const EMPTY: PosOrder = { lines: [], discount: 0 };
/** Container width (px) from which the order sits beside the catalog instead of in a sheet. */
const WIDE = 896;

export interface PosSale extends ChargeDetails {
  register: string;
  order: PosOrder;
  total: number;
}

export interface PointOfSaleTemplateProps {
  /** "page": the window scrolls and the order column sticks. "fill": fills its parent; catalog and order scroll on their own. Default "page". */
  layout?: "page" | "fill";
  /** The catalog layout it opens with. Default "grid". */
  defaultView?: CatalogView;
  /** Shop name above the register controls. Default "Larkspur Café". */
  storeName?: string;
  /** Called after Charge with the order, total and payment details; wire your payment terminal here. */
  onCharge?: (sale: PosSale) => void;
  className?: string;
}

export function PointOfSaleTemplate(props: PointOfSaleTemplateProps) {
  return (
    <ToastProvider>
      <PointOfSale {...props} />
    </ToastProvider>
  );
}

function PointOfSale({ layout = "page", defaultView, storeName = "Larkspur Café", onCharge, className }: PointOfSaleTemplateProps) {
  const toast = useToast();
  const [register, setRegister] = useState<string>(REGISTERS[0]);
  const [order, setOrder] = useState<PosOrder>(INITIAL_ORDER);
  const [held, setHeld] = useState<PosHeldOrder[]>(INITIAL_HELD);
  const [sold, setSold] = useState<Record<string, number>>({});
  const [method, setMethod] = useState<PaymentMethod>("Card");
  const [flash, setFlash] = useState<{ key: string; turn: number } | null>(null);
  const [wide, setWide] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [message, setMessage] = useState("");
  const nextId = useRef(Math.max(...INITIAL_HELD.map((h) => h.id)) + 1);
  const root = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fill = layout === "fill";

  // Beside the catalog or in a sheet, by the template's own width (it may sit in a narrow column of a wide page).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= WIDE));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the sheet has nothing to show once the order sits beside the catalog
  useEffect(() => void (wide && setSheetOpen(false)), [wide]);

  // The same words twice still get read: alternate a zero-width space.
  const announce = useCallback((text: string) => setMessage((m) => (m.replace(/\u200b$/, "") === text ? (m.endsWith("\u200b") ? text : `${text}\u200b`) : text)), []);

  const reserved = unitsBySku(held);
  const committed = unitsBySku([order], sold);
  const available = (p: PosProduct) => (p.stock === null ? Infinity : p.stock - (committed[p.sku] ?? 0) - (reserved[p.sku] ?? 0));
  const { total, units } = totalsOf(order);

  const add = (product: PosProduct, option: string) => {
    if (available(product) <= 0) return;
    const key = `${product.sku}|${option}`;
    const found = order.lines.some((l) => l.sku === product.sku && l.option === option);
    const lines = found ? order.lines.map((l) => (l.sku === product.sku && l.option === option ? { ...l, quantity: l.quantity + 1 } : l)) : [...order.lines, { sku: product.sku, option, quantity: 1 }];
    setOrder({ ...order, lines });
    setFlash((f) => ({ key, turn: (f?.turn ?? 0) + 1 }));
    const next = totalsOf({ ...order, lines });
    announce(`Added ${product.name}${product.options.length > 1 ? `, ${option}` : ""}. ${next.units} items, ${money(next.total)}.`);
  };

  // Put the current order aside (if it has lines) and open `resume`, or a fresh order.
  const switchOrder = (resume?: PosHeldOrder) => {
    const rest = held.filter((h) => h.id !== resume?.id);
    let heldAs: PosHeldOrder | null = null;
    if (order.lines.length) {
      heldAs = { ...order, id: nextId.current++, name: "Walk-in" };
      rest.push(heldAs);
    }
    setHeld(rest);
    setOrder(resume ? { lines: resume.lines, discount: resume.discount } : EMPTY);
    if (resume) toast({ title: `Resumed #${resume.id}, ${resume.name}`, description: heldAs ? `The order you had open is held as #${heldAs.id}.` : undefined, tone: "success" });
    else if (heldAs) toast({ title: `Held as #${heldAs.id}`, description: summaryOf(heldAs), tone: "neutral" });
    // Hold turns disabled, and Held orders does once the list is empty: move on to something that stays.
    requestAnimationFrame(() => {
      const heldButton = root.current?.querySelector<HTMLButtonElement>("[data-pos-held]:not(:disabled)");
      (resume ? (rest.length ? heldButton : searchRef.current) : heldButton ?? searchRef.current)?.focus();
    });
  };

  // The order as it is now, for a toast's Undo that runs long after the render that made it.
  const orderNow = useRef(order);
  useLayoutEffect(() => {
    orderNow.current = order;
  }, [order]);

  const reset = () => {
    const before = order;
    setOrder(EMPTY);
    toast({
      title: "Order cleared",
      tone: "neutral",
      action: {
        label: "Undo",
        // A new order started since then keeps its place (bringing the old one back too could sell stock twice).
        onClick: () => {
          if (!orderNow.current.lines.length) return setOrder(before);
          toast({ title: "Nothing to undo", description: "A new order was started after Clear.", tone: "neutral" });
        },
      },
    });
  };

  const charge = (details: ChargeDetails) => {
    const paid = totalsOf(order).total;
    setSold(committed);
    setOrder(EMPTY);
    setSheetOpen(false);
    onCharge?.({ ...details, register, order, total: paid });
    const how = details.method === "Cash" && details.tendered ? `Cash, change ${money(details.tendered - paid)}` : details.method === "Split" ? `Split ${details.ways} ways` : details.method;
    toast({ title: `Paid ${money(paid)}`, description: `${how} · ${register}`, tone: "success" });
  };

  const panel = (
    <OrderPanel
      order={order}
      onChange={setOrder}
      available={available}
      method={method}
      onMethodChange={setMethod}
      onCharge={charge}
      onReset={reset}
      flash={flash}
      headingRef={headingRef}
      className={cn(wide && (fill ? "h-full" : "sticky top-4 max-h-[calc(100dvh-2rem)]"), !wide && "border-0 bg-transparent p-0")}
    />
  );

  return (
    <div ref={root} className={cn("relative flex min-w-0 flex-col gap-4 bg-background p-4 text-foreground sm:p-5", fill ? "h-full min-h-0" : "min-h-dvh", className)}>
      <header className="flex flex-none flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{storeName}</p>
          <h1 className="text-xl font-semibold tracking-tight">Point of Sale</h1>
        </div>
        <div className="flex items-center gap-2 max-sm:w-full">
          <Select size="sm" aria-label="Register" icon={glyph(ICON.register)} options={[...REGISTERS]} value={register} onChange={(e) => setRegister(e.target.value)} className="w-40 max-sm:w-auto max-sm:min-w-0 max-sm:flex-1" />
          <Button variant="secondary" size="sm" icon={glyph(ICON.pause)} disabled={!order.lines.length} onClick={() => switchOrder()}>
            Hold
          </Button>
          <Menu
            aria-label="Held orders"
            align="end"
            width={300}
            items={[
              {
                id: "held",
                label: "Resume an order",
                items: held.map((h) => ({
                  id: String(h.id),
                  label: `#${h.id} · ${h.name}`,
                  description: summaryOf(h),
                  trailing: <span className="tabular-nums">{money(totalsOf(h).total)}</span>,
                })),
              },
            ]}
            onSelect={(item) => switchOrder(held.find((h) => String(h.id) === item.id))}
            trigger={
              <Button data-pos-held variant="secondary" size="sm" icon={glyph(ICON.held)} disabled={!held.length}>
                Held orders
                <Badge size="sm" className="-mr-1">
                  <span className="tabular-nums">{held.length}</span>
                </Badge>
              </Button>
            }
          />
        </div>
      </header>

      <div className={cn("grid min-w-0 gap-5", fill && "min-h-0 flex-1", wide ? "grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)]" : "grid-cols-1")}>
        <div className={cn("min-w-0", fill && "min-h-0 overflow-y-auto")}>
          <Catalog available={available} onAdd={add} announce={announce} searchRef={searchRef} defaultView={defaultView} />
          {!wide && <div className="h-16" aria-hidden="true" />}
        </div>
        {wide && <div className={cn("min-w-0", fill && "min-h-0")}>{panel}</div>}
      </div>

      {!wide && (
        <>
          <div className={cn("pointer-events-none z-10 flex justify-center", fill ? "absolute inset-x-4 bottom-4" : "sticky bottom-4 -mt-16")}>
            <Button size="lg" className="pointer-events-auto h-11 w-full max-w-sm shadow-lg" icon={glyph(ICON.bag)} onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
              {units ? `View order · ${units} ${units === 1 ? "item" : "items"} · ${money(total)}` : "View order"}
            </Button>
          </div>
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen} side="bottom" label="Current order" bodyClassName="px-4 pb-4 pt-1">
            {panel}
          </Sheet>
        </>
      )}

      <p aria-live="polite" className="sr-only">
        {message}
      </p>
    </div>
  );
}

export default PointOfSaleTemplate;

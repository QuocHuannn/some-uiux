"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/pos/_components/catalog.tsx @fe2ab2e.
 *
 * The product side of the Point of Sale: search that also takes a scanned or typed SKU (Enter adds it), category
 * filters with counts, a picture grid or a compact list, what is left on the shelf, and a picker for products with
 * sizes, grinds or colours.
 */
import { useId, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import { PosPicture } from "./point-of-sale-art";
import { CATEGORIES, PRODUCTS, money, type PosCategory, type PosOption, type PosProduct } from "./point-of-sale-data";

export const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const ICON = {
  search: "M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM14 14l-3-3",
  close: "M4 4l8 8M12 4l-8 8",
  plus: "M8 3v10M3 8h10",
  minus: "M3.5 8h9",
  trash: "M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5",
  grid: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z",
  list: "M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01",
  pause: "M5.5 3.5v9M10.5 3.5v9",
  held: "M3 8a5 5 0 1 0 1.5-3.5M3 2.5v2.5h2.5M8 5.5V8l2 1.5",
  register: "M2.5 3h11v7.5h-11zM6 13.5h4M8 10.5v3",
  tag: "M2.5 2.5h5l6 6-5 5-6-6zM5.5 5.5h.01",
  card: "M2.5 4.5h11v7h-11zM2.5 7h11",
  cash: "M1.5 4.5h13v7h-13zM8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM4 8h.01M12 8h.01",
  split: "M8 14V9L3.5 4.5M8 9l4.5-4.5M3.5 8V4.5H7M12.5 8V4.5H9",
  reset: "M3 8a5 5 0 1 0 1.5-3.5M3 2.5v2.5h2.5",
  bag: "M3 5.5h10l-.8 8h-8.4zM5.5 5.5a2.5 2.5 0 0 1 5 0",
  arrowRight: "M3.5 8h9M9 4.5 12.5 8 9 11.5",
  scan: "M2.5 5V2.5H5M11 2.5h2.5V5M13.5 11v2.5H11M5 13.5H2.5V11M5.5 5.5v5M8 5.5v5M10.5 5.5v5",
} as const;

type CategoryFilter = PosCategory | "all";
export type CatalogView = "grid" | "list";

const VIEW_OPTIONS = [
  { value: "grid", label: glyph(ICON.grid, "size-3.5"), ariaLabel: "Grid", title: "Grid" },
  { value: "list", label: glyph(ICON.list, "size-3.5"), ariaLabel: "List", title: "List" },
];

/** "$4.50", or "from $3.80" when the options cost different amounts. */
function priceLabel(options: PosOption[]) {
  const prices = options.map((o) => o.price);
  const low = Math.min(...prices);
  return low === Math.max(...prices) ? money(low) : `from ${money(low)}`;
}

/** Shelf state in words, with its tone. Drinks made to order have none. */
function stockLabel(left: number): { text: string; tone: "neutral" | "warning" | "danger" } | null {
  if (!Number.isFinite(left)) return null;
  if (left <= 0) return { text: "Sold out", tone: "danger" };
  if (left <= 3) return { text: `${left} left`, tone: "warning" };
  return { text: `${left} in stock`, tone: "neutral" };
}

export interface CatalogProps {
  /** Units that can still be sold (Infinity for drinks made to order). */
  available: (product: PosProduct) => number;
  onAdd: (product: PosProduct, option: string) => void;
  /** Says something to screen readers through the template's live region. */
  announce: (message: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  defaultView?: CatalogView;
}

export function Catalog({ available, onAdd, announce, searchRef, defaultView = "grid" }: CatalogProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [view, setView] = useState<CatalogView>(defaultView);
  const [picking, setPicking] = useState<PosProduct | null>(null);
  const [miss, setMiss] = useState<string | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const missId = useId();

  const search = query.trim().toLowerCase();
  const matches = search ? PRODUCTS.filter((p) => [p.name, p.sku, p.note, p.category].join(" ").toLowerCase().includes(search)) : PRODUCTS;
  const counts = new Map<CategoryFilter, number>([["all", matches.length]]);
  for (const p of matches) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const visible = category === "all" ? matches : matches.filter((p) => p.category === category);

  // Back to the Add button that opened the picker, or to search when that button went away or is now sold out.
  const refocus = () =>
    requestAnimationFrame(() => {
      const b = opener.current;
      if (b?.isConnected && !b.disabled) b.focus();
      else searchRef.current?.focus();
    });

  const choose = (product: PosProduct, button: HTMLButtonElement | null) => {
    opener.current = button;
    if (product.options.length > 1) return setPicking(product);
    // The last unit: this Add button turns into a disabled "Sold out" under the focus.
    if (button && available(product) <= 1) refocus();
    onAdd(product, product.options[0].label);
  };

  // A barcode scanner types the SKU and presses Enter; so can a person.
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && query) {
      e.stopPropagation();
      setQuery("");
      setMiss(null);
      return;
    }
    if (e.key !== "Enter" || !search) return;
    e.preventDefault();
    const hit = PRODUCTS.find((p) => p.sku === search);
    // The field keeps the focus, so a miss is said through the live region as well as written under the field.
    const fail = (text: string | null) => {
      setMiss(text);
      if (text) announce(text);
    };
    if (!hit) return fail(/^\d+$/.test(search) ? `No product has SKU ${search}.` : visible.length ? "Press Enter on a SKU to add it, or pick a product below." : null);
    if (available(hit) <= 0) return fail(`${hit.name} is sold out.`);
    setQuery("");
    setMiss(null);
    choose(hit, null);
  };

  const clear = () => {
    setQuery("");
    setMiss(null);
    setCategory("all");
    searchRef.current?.focus();
  };

  const chips: { id: CategoryFilter; label: string }[] = [{ id: "all", label: "All" }, ...CATEGORIES.map((c) => ({ id: c, label: c }))];

  return (
    <section aria-label="Products" className="@container flex min-h-0 min-w-0 flex-col gap-3">
      <div>
        <Input
          ref={searchRef}
          type="search"
          role="searchbox"
          enterKeyHint="search"
          spellCheck={false}
          autoComplete="off"
          aria-label="Search products, or scan a SKU"
          aria-describedby={miss ? missId : undefined}
          placeholder="Search, or scan a SKU"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setMiss(null);
          }}
          onKeyDown={onSearchKey}
          icon={glyph(ICON.search)}
          className="[&_input::-webkit-search-cancel-button]:hidden"
          trailing={
            query ? (
              <Button
                variant="ghost"
                size="xs"
                aria-label="Clear search"
                icon={glyph(ICON.close)}
                onClick={() => {
                  setQuery("");
                  setMiss(null);
                  searchRef.current?.focus();
                }}
              />
            ) : (
              <span className="pointer-events-none mr-1.5 flex items-center gap-1 text-[11.5px] max-[420px]:hidden">
                {glyph(ICON.scan, "size-3.5")}
                Enter adds a SKU
              </span>
            )
          }
        />
        {miss && (
          <p id={missId} className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
            {miss}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div role="group" aria-label="Category" className="-m-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto p-1 pr-5 [mask-image:linear-gradient(to_right,#000_calc(100%-20px),transparent)] [scrollbar-width:none]">
          {chips.map((c) => {
            const on = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setCategory(c.id)}
                className={cn(
                  "inline-flex h-7 flex-none cursor-pointer items-center gap-1.5 rounded-[8px] border px-2.5 text-[12.5px] font-medium transition-colors duration-(--su-dur-fast) pointer-coarse:h-9",
                  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                  on ? "border-foreground bg-foreground text-background" : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {c.label}
                <span className={cn("rounded-[5px] px-1 text-[11px] tabular-nums", on ? "bg-background/20" : "bg-muted")}>{counts.get(c.id) ?? 0}</span>
              </button>
            );
          })}
        </div>
        <SegmentedControl aria-label="Layout" size="sm" options={VIEW_OPTIONS} value={view} onValueChange={(v) => setView(v as CatalogView)} className="flex-none" />
      </div>

      {visible.length === 0 ? (
        <Empty
          bordered
          size="sm"
          icon={glyph(ICON.search)}
          title="Nothing matches"
          description={search ? `No product matches “${query.trim()}”${category === "all" ? "" : ` in ${category}`}.` : `No products in ${category}.`}
          actions={
            <Button variant="secondary" size="sm" onClick={clear}>
              Clear search and filters
            </Button>
          }
        />
      ) : (
        <ul className={cn("grid content-start gap-2.5", view === "grid" ? "grid-cols-2 @lg:grid-cols-3 @3xl:grid-cols-4" : "grid-cols-1 gap-2")}>
          {visible.map((p) => (
            <ProductTile key={p.sku} product={p} view={view} left={available(p)} onChoose={choose} />
          ))}
        </ul>
      )}

      <Dialog
        open={picking !== null}
        onOpenChange={(open) => {
          if (open) return;
          setPicking(null);
          refocus();
        }}
        size="sm"
        sheet
        title={picking?.name ?? ""}
        description={picking ? `${picking.note}. Choose one to add it.` : undefined}
      >
        {picking && (
          <div role="group" aria-label={`${picking.name} options`} className="grid grid-cols-2 gap-2 pb-4 pt-1">
            {picking.options.map((o, i) => (
              <button
                key={o.label}
                type="button"
                data-autofocus={i === 0 || undefined}
                onClick={() => {
                  onAdd(picking, o.label);
                  setPicking(null);
                  refocus();
                }}
                className="flex cursor-pointer flex-col items-start gap-0.5 rounded-xl border bg-card px-3 py-2.5 text-left outline-none transition-colors duration-(--su-dur-fast) hover:border-foreground/30 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
              >
                <span className="text-[13.5px] font-medium">{o.label}</span>
                <span className="text-xs tabular-nums text-muted-foreground">{money(o.price)}</span>
              </button>
            ))}
          </div>
        )}
      </Dialog>
    </section>
  );
}

function ProductTile({ product: p, view, left, onChoose }: { product: PosProduct; view: CatalogView; left: number; onChoose: (p: PosProduct, button: HTMLButtonElement) => void }) {
  const stock = stockLabel(left);
  const out = left <= 0;
  const add = (
    <Button
      variant="secondary"
      size="sm"
      disabled={out}
      icon={out ? undefined : glyph(ICON.plus)}
      aria-label={out ? `${p.name}, sold out` : `Add ${p.name}`}
      onClick={(e) => onChoose(p, e.currentTarget)}
      className="flex-none"
    >
      {out ? "Sold out" : "Add"}
    </Button>
  );
  const picture = <PosPicture art={p.art} tint={p.tint} className={cn(out && "opacity-50 grayscale")} />;
  if (view === "list")
    return (
      <li className="flex items-center gap-3 rounded-xl border bg-card p-2 pr-2.5">
        <div className="w-14 flex-none overflow-hidden rounded-lg">{picture}</div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[13.5px] font-medium">{p.name}</h3>
          <p className="truncate text-xs text-muted-foreground">
            <span className="tabular-nums">{p.sku}</span> · {stock?.text ?? "Made to order"}
          </p>
        </div>
        <span className="flex-none text-[13.5px] font-medium tabular-nums max-[380px]:hidden">{priceLabel(p.options)}</span>
        {add}
      </li>
    );
  return (
    <li className="flex min-w-0 flex-col rounded-xl border bg-card p-2">
      <div className="relative overflow-hidden rounded-lg">
        {picture}
        {stock && (
          <Badge variant="overlay" tone={stock.tone} size="sm" className="absolute left-1.5 top-1.5">
            {stock.text}
          </Badge>
        )}
      </div>
      <div className="mt-2 min-w-0 px-0.5">
        <h3 className="text-[13.5px] font-medium leading-snug text-pretty">{p.name}</h3>
        <p className="truncate text-xs text-muted-foreground" title={p.note}>
          {p.note}
        </p>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-0.5 pt-2.5">
        <span className="text-[13.5px] font-medium tabular-nums">{priceLabel(p.options)}</span>
        {add}
      </div>
    </li>
  );
}

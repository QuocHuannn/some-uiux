"use client";

/**
 * Adapted from vercel/shop (MIT, © 2025 Vercel, Inc.) components/collections/filters-client.tsx,
 * components/collections/toolbar.tsx and components/collections/sort-select.tsx @ed8afb2.
 *
 * The collection page: a filter column (category with counts, colour family, price band, in stock only) that
 * becomes a sheet on narrow screens, a search field, the sort, removable chips for every active filter and the grid.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { CATEGORIES, FAMILIES, productInStock, type Category, type ColorFamily, type Product } from "./storefront-data";
import { glyph, ICON, ProductCard } from "./storefront-parts";

export type PriceBand = "under-25" | "25-50" | "50-100" | "100-up";
export type Sort = "featured" | "newest" | "price-asc" | "price-desc" | "rating";

export interface Filters {
  categories: Category[];
  families: ColorFamily[];
  price: PriceBand | null;
  inStock: boolean;
  query: string;
}
export const NO_FILTERS: Filters = { categories: [], families: [], price: null, inStock: false, query: "" };

const BANDS: { id: PriceBand; label: string; test: (n: number) => boolean }[] = [
  { id: "under-25", label: "Under $25", test: (n) => n < 25 },
  { id: "25-50", label: "$25 to $50", test: (n) => n >= 25 && n < 50 },
  { id: "50-100", label: "$50 to $100", test: (n) => n >= 50 && n < 100 },
  { id: "100-up", label: "$100 and up", test: (n) => n >= 100 },
];
const SORTS: { value: Sort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "rating", label: "Top rated" },
];

/** Products that pass every filter, ignoring the one named in `skip` (so a facet counts what choosing it would add). */
function matches(p: Product, f: Filters, skip?: keyof Filters) {
  const q = f.query.trim().toLowerCase();
  if (q && !`${p.name} ${p.category} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase().includes(q)) return false;
  if (skip !== "categories" && f.categories.length && !f.categories.includes(p.category)) return false;
  if (skip !== "families" && f.families.length && !p.colors.some((c) => f.families.includes(c.family))) return false;
  if (skip !== "price" && f.price && !BANDS.find((b) => b.id === f.price)!.test(p.price)) return false;
  if (skip !== "inStock" && f.inStock && !productInStock(p)) return false;
  return true;
}

function sortProducts(list: Product[], sort: Sort) {
  const by: Record<Sort, (a: Product, b: Product) => number> = {
    featured: (a, b) => a.rank - b.rank,
    newest: (a, b) => a.addedDaysAgo - b.addedDaysAgo,
    "price-asc": (a, b) => a.price - b.price || a.rank - b.rank,
    "price-desc": (a, b) => b.price - a.price || a.rank - b.rank,
    rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
  };
  return [...list].sort(by[sort]);
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** Every active filter as a removable chip. */
function activeChips(f: Filters, set: (f: Filters) => void) {
  return [
    ...f.categories.map((c) => ({ key: `c-${c}`, label: c, remove: () => set({ ...f, categories: f.categories.filter((x) => x !== c) }) })),
    ...f.families.map((c) => ({ key: `f-${c}`, label: c, remove: () => set({ ...f, families: f.families.filter((x) => x !== c) }) })),
    ...(f.price ? [{ key: "price", label: BANDS.find((b) => b.id === f.price)!.label, remove: () => set({ ...f, price: null }) }] : []),
    ...(f.inStock ? [{ key: "stock", label: "In stock", remove: () => set({ ...f, inStock: false }) }] : []),
  ];
}

function FilterPanel({ products, filters, onChange }: { products: Product[]; filters: Filters; onChange: (f: Filters) => void }) {
  const uid = useId();
  const count = (skip: keyof Filters, test: (p: Product) => boolean) => products.filter((p) => matches(p, filters, skip) && test(p)).length;
  return (
    <div className="flex flex-col gap-7">
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-[13px] font-medium">Category</legend>
        {CATEGORIES.map((c) => {
          const n = count("categories", (p) => p.category === c);
          return (
            <div key={c} className="flex items-center justify-between gap-3">
              <Checkbox label={<span className="font-normal">{c}</span>} checked={filters.categories.includes(c)} onChange={() => onChange({ ...filters, categories: toggle(filters.categories, c) })} />
              <span className="text-[12.5px] text-muted-foreground tabular-nums" aria-hidden="true">
                {n}
              </span>
            </div>
          );
        })}
      </fieldset>

      <fieldset>
        <legend className="mb-2.5 text-[13px] font-medium">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {FAMILIES.map((fam) => {
            const on = filters.families.includes(fam.id);
            const n = count("families", (p) => p.colors.some((c) => c.family === fam.id));
            return (
              <button
                key={fam.id}
                type="button"
                aria-pressed={on}
                aria-label={`${fam.id}, ${n} ${n === 1 ? "product" : "products"}`}
                onClick={() => onChange({ ...filters, families: toggle(filters.families, fam.id) })}
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-full border pr-3 pl-1.5 text-[13px] transition-colors duration-(--su-dur-fast) pointer-coarse:h-10",
                  on ? "border-foreground bg-foreground/[0.04] font-medium" : "border-border text-foreground/80 hover:border-foreground/40 hover:text-foreground",
                  focusRing,
                )}
              >
                <span className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent)]" style={{ background: fam.hex }} />
                {fam.id}
              </button>
            );
          })}
        </div>
      </fieldset>

      <RadioGroup
        legend="Price"
        name={`${uid}-price`}
        value={filters.price ?? "any"}
        onValueChange={(v) => onChange({ ...filters, price: v === "any" ? null : (v as PriceBand) })}
        options={[
          { value: "any", label: <span className="font-normal">Any price</span> },
          ...BANDS.map((b) => ({
            value: b.id,
            label: (
              <span className="font-normal">
                {b.label} <span className="text-muted-foreground tabular-nums">({count("price", (p) => b.test(p.price))})</span>
              </span>
            ),
          })),
        ]}
      />

      <fieldset>
        <legend className="mb-2.5 text-[13px] font-medium">Availability</legend>
        <Checkbox label={<span className="font-normal">In stock only</span>} checked={filters.inStock} onChange={(e) => onChange({ ...filters, inStock: e.currentTarget.checked })} />
      </fieldset>
    </div>
  );
}

export interface CollectionViewProps {
  products: Product[];
  filters: Filters;
  onFiltersChange: (f: Filters) => void;
  sort: Sort;
  onSortChange: (s: Sort) => void;
  onOpenProduct: (id: string, color?: string) => void;
}

export function CollectionView({ products, filters, onFiltersChange, sort, onSortChange, onOpenProduct }: CollectionViewProps) {
  const [sheet, setSheet] = useState(false);
  const shown = useMemo(() => sortProducts(products.filter((p) => matches(p, filters)), sort), [products, filters, sort]);
  const chips = activeChips(filters, onFiltersChange);
  const only = filters.categories.length === 1 ? filters.categories[0] : null;
  const title = only ?? "Shop all";
  const resultText = `${shown.length} ${shown.length === 1 ? "product" : "products"}`;
  const search = useRef<HTMLInputElement>(null);
  const chipRow = useRef<HTMLDivElement>(null);
  // Where focus goes once a removed chip (or the whole row) is gone: the chip now at that place, else the search.
  const refocus = useRef<number | null>(null);
  useEffect(() => {
    const at = refocus.current;
    if (at === null) return;
    refocus.current = null;
    const removes = chipRow.current?.querySelectorAll<HTMLElement>("[data-chip] button") ?? [];
    (removes[Math.min(at, removes.length - 1)] ?? search.current)?.focus();
  }, [chips.length]);
  const clear = () => {
    refocus.current = -1;
    onFiltersChange({ ...NO_FILTERS, query: filters.query });
  };
  const clearEverything = () => {
    onFiltersChange(NO_FILTERS);
    search.current?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="font-heading text-[26px] font-semibold tracking-tight sm:text-[30px]">{title}</h1>
        <p className="max-w-xl text-[14px] text-pretty text-muted-foreground">
          {only ? `Everything in ${only.toLowerCase()}, made to be used every day and to last.` : "Everyday goods for the kitchen, the desk and the road, made in small batches by people we know."}
        </p>
      </header>

      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[208px_minmax(0,1fr)]">
        <aside aria-label="Filters" className="hidden flex-col gap-4 lg:flex">
          <FilterPanel products={products} filters={filters} onChange={onFiltersChange} />
        </aside>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="md" icon={glyph(ICON.filter)} onClick={() => setSheet(true)} aria-haspopup="dialog" className="lg:hidden">
              Filters
              {chips.length > 0 && <span className="ml-1.5 inline-grid h-4.5 min-w-4.5 place-items-center rounded-full bg-foreground px-1 align-[1px] text-[11px] leading-none font-medium text-background tabular-nums">{chips.length}</span>}
            </Button>
            <Input
              ref={search}
              type="search"
              aria-label="Search products"
              placeholder="Search products"
              icon={glyph(ICON.search)}
              value={filters.query}
              onChange={(e) => onFiltersChange({ ...filters, query: e.currentTarget.value })}
              className="order-first min-w-0 basis-full sm:order-none sm:max-w-64 sm:flex-1 sm:basis-40"
            />
            <p className="ml-auto text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
              {resultText}
            </p>
            <Select aria-label="Sort by" value={sort} onChange={(e) => onSortChange(e.currentTarget.value as Sort)} options={SORTS} className="w-auto" />
          </div>

          {chips.length > 0 && (
            <div ref={chipRow} className="flex flex-wrap items-center gap-2" aria-label="Active filters" role="group">
              {chips.map((c, i) => (
                <span key={c.key} data-chip className="contents">
                  <Badge
                    size="lg"
                    shape="pill"
                    onRemove={() => {
                      refocus.current = chips.length > 1 ? i : -1;
                      c.remove();
                    }}
                    removeLabel={`Remove ${c.label}`}
                  >
                    {c.label}
                  </Badge>
                </span>
              ))}
              <Button variant="quiet" size="sm" onClick={clear} className="ml-1">
                Clear all
              </Button>
            </div>
          )}

          {shown.length ? (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 xl:grid-cols-4" aria-label={title}>
              {shown.map((p) => (
                <li key={p.id} className="min-w-0">
                  <ProductCard product={p} onOpen={onOpenProduct} families={filters.families} />
                </li>
              ))}
            </ul>
          ) : (
            <div role="status">
              <Empty
                bordered
                icon={glyph(ICON.search)}
                title="Nothing matches"
                description={filters.query ? `No products match “${filters.query.trim()}” with these filters.` : "No products match these filters. Remove one or start over."}
                actions={
                  <Button variant="secondary" onClick={clearEverything}>
                    Clear search and filters
                  </Button>
                }
              />
            </div>
          )}
        </div>
      </div>

      <Sheet
        open={sheet}
        onOpenChange={setSheet}
        side="left"
        size="md"
        title="Filters"
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            {/* Stays enabled so it keeps focus after clearing; with nothing set it does nothing. */}
            <Button variant="ghost" onClick={() => onFiltersChange({ ...NO_FILTERS, query: filters.query })}>
              Clear all
            </Button>
            <Button onClick={() => setSheet(false)}>{shown.length ? `Show ${resultText}` : "No products"}</Button>
          </div>
        }
      >
        <div className="pb-4">
          <FilterPanel products={products} filters={filters} onChange={onFiltersChange} />
        </div>
      </Sheet>
    </div>
  );
}

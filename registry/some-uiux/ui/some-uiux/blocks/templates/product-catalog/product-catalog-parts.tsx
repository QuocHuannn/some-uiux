"use client";
/** @registry part-of="template-product-catalog" */
/**
 * Pieces of the Product Catalog template: glyphs, the stock label, a stock stepper, the details panel of the products
 * screen, and the product page with its tabs, variant panel and sales chart. The state lives in product-catalog.tsx.
 */
import { useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { Badge } from "../../../badge";
import { Button } from "../../../button";
import { SegmentedControl } from "../../../segmented-control";
import { Select } from "../../../select";
import { Switch } from "../../../switch";
import { TickNumber } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ProductPicture } from "./product-catalog-art";
import { formatPrice, levelOf, stockOf, variantStock, type CatalogPlace, type CatalogProduct, type CatalogVariant, type ProductStatus, type StockLevel } from "./product-catalog-data";

export const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("shrink-0", className)}>
    <path d={d} />
  </svg>
);

export const GLYPH = {
  box: "M2.5 5 8 2.5 13.5 5v6L8 13.5 2.5 11zM2.5 5 8 7.5 13.5 5M8 7.5v6",
  grid: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z",
  list: "M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01",
  search: "M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5",
  sort: "M5 3v10M2.5 10.5 5 13l2.5-2.5M11 13V3M8.5 5.5 11 3l2.5 2.5",
  plus: "M8 3v10M3 8h10",
  minus: "M3 8h10",
  grip: "M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01",
  check: "M8 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM5.75 8.5l1.5 1.5 3-3.5",
  low: "M8 2.5l6 10.5H2zM8 6.5v3M8 11.5h.01",
  out: "M8 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM4.2 4.2l7.6 7.6",
  back: "M10 3.5 5.5 8l4.5 4.5",
  panel: "M2.5 3h11v10h-11zM10 3v10",
  close: "M4 4l8 8M12 4l-8 8",
  tag: "M2.5 2.5h5.5l6 6-5.5 5.5-6-6zM5.5 5.5h.01",
  shop: "M2.5 6.5 3.5 2.5h9l1 4M2.5 6.5h11M3.5 6.5v7h9v-7M6.5 13.5v-4h3v4",
  open: "M9 2.5h4.5V7M13.5 2.5 7.5 8.5M12 9.5v4H2.5V4h4",
};

export const STATUS_LABEL: Record<ProductStatus, string> = { active: "Active", draft: "Draft", archived: "Archived" };
export const STATUS_TONE: Record<ProductStatus, "success" | "neutral" | "warning"> = { active: "success", draft: "neutral", archived: "warning" };

/** Stock in words with its own glyph, so colour never carries it alone. */
export function StockLabel({ product, className }: { product: CatalogProduct; className?: string }) {
  const n = stockOf(product);
  const level: StockLevel = levelOf(product);
  return (
    <span className={cn("inline-flex items-center gap-1 text-[12px] tabular-nums", level === "out" ? "text-red-600 dark:text-red-400" : level === "low" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground", className)}>
      {glyph(level === "out" ? GLYPH.out : level === "low" ? GLYPH.low : GLYPH.check, "size-3.5")}
      {level === "out" ? "Sold out" : level === "low" ? `Low, ${n} left` : `${n} in stock`}
    </span>
  );
}

/** − field + for a whole number of units. Up and Down in the field step by one. */
export function Stepper({ value, onChange, label, max = 9999 }: { value: number; onChange: (n: number) => void; label: string; max?: number }) {
  const [raw, setRaw] = useState<string | null>(null);
  const set = (n: number) => onChange(Math.max(0, Math.min(max, Math.round(n))));
  return (
    <div role="group" aria-label={label} className="inline-flex h-8 items-center rounded-[9px] border border-border bg-background">
      {/* aria-disabled, not disabled: stepping down to 0 must not drop the focus. */}
      <button type="button" aria-label={`One fewer, ${label}`} onClick={() => value > 0 && set(value - 1)} aria-disabled={value <= 0 || undefined} className={cn("grid h-full w-7 place-items-center rounded-l-[9px] text-muted-foreground hover:bg-muted hover:text-foreground aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent", focusRing)}>
        {glyph(GLYPH.minus, "size-3.5")}
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={`Units, ${label}`}
        value={raw ?? String(value)}
        onChange={(e) => {
          setRaw(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() && Number.isFinite(n)) set(n);
        }}
        onBlur={() => setRaw(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            setRaw(null);
            set(value + (e.key === "ArrowUp" ? 1 : -1));
          }
        }}
        className="h-full w-11 min-w-0 bg-transparent text-center text-[13px] tabular-nums outline-none focus-visible:bg-muted/60"
      />
      <button type="button" aria-label={`One more, ${label}`} onClick={() => set(value + 1)} className={cn("grid h-full w-7 place-items-center rounded-r-[9px] text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
        {glyph(GLYPH.plus, "size-3.5")}
      </button>
    </div>
  );
}

const field = "h-8 w-full min-w-0 rounded-[9px] border border-border bg-background px-2.5 text-[13px] outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";

function MoneyInput({ value, onChange, label, className }: { value: number; onChange: (n: number) => void; label: string; className?: string }) {
  const [raw, setRaw] = useState<string | null>(null);
  return (
    <span className={cn("relative block", className)}>
      <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[13px] text-muted-foreground" aria-hidden="true">
        £
      </span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={raw ?? value.toFixed(2)}
        onChange={(e) => {
          setRaw(e.target.value);
          const n = Number(e.target.value.replace(",", "."));
          if (e.target.value.trim() && Number.isFinite(n) && n >= 0) onChange(Math.round(n * 100) / 100);
        }}
        onBlur={() => setRaw(null)}
        className={cn(field, "pl-6 text-right tabular-nums")}
      />
    </span>
  );
}

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="border-t border-border/70 px-4 py-3.5 first:border-t-0">
      <div className="mb-2 flex min-h-6 items-center justify-between gap-2">
        <h3 className="text-[12px] font-medium text-muted-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/* ── Details panel on the products screen ── */

export interface QuickPanelProps {
  product: CatalogProduct;
  channels: CatalogPlace[];
  shelf: CatalogPlace;
  onChange: (patch: Partial<CatalogProduct>, say?: string) => void;
  onOpenPage: () => void;
  nameRef?: Ref<HTMLInputElement>;
}

export function QuickPanel({ product: p, channels, shelf, onChange, onOpenPage, nameRef }: QuickPanelProps) {
  const id = useId();
  const setVariant = (vid: string, patch: Partial<CatalogVariant>) => onChange({ variants: p.variants.map((x) => (x.id === vid ? { ...x, ...patch } : x)) });
  return (
    <div className="text-[13px]">
      <div className="p-4 pb-3">
        <div className="overflow-hidden rounded-[12px] border border-border">
          <ProductPicture art={p.art} tint={p.tint} />
        </div>
        <label htmlFor={`${id}-name`} className="mt-3 block text-[12px] text-muted-foreground">
          Name
        </label>
        <input id={`${id}-name`} ref={nameRef} value={p.name} onChange={(e) => onChange({ name: e.target.value })} className={cn(field, "mt-1 font-medium")} />
        <div className="mt-2 flex items-center justify-between gap-2">
          <StockLabel product={p} />
          <span className="text-[12px] text-muted-foreground tabular-nums">{p.daily.reduce((a, b) => a + b, 0)} sold in 14 days</span>
        </div>
      </div>
      <Section title="Status">
        <SegmentedControl size="sm" aria-label="Status" value={p.status} onValueChange={(v) => onChange({ status: v as ProductStatus }, `${p.name} is now ${STATUS_LABEL[v as ProductStatus].toLowerCase()}.`)} className="w-full" options={(["active", "draft", "archived"] as const).map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
      </Section>
      <Section title={`Price and ${shelf.name.toLowerCase()} stock`}>
        <ul className="space-y-2.5">
          {p.variants.map((x) => (
            <li key={x.id} className="grid grid-cols-[1fr_6rem] items-center gap-x-2 gap-y-1.5">
              <span className="min-w-0 truncate text-[12.5px] font-medium">{x.name}</span>
              <MoneyInput value={x.price} onChange={(n) => setVariant(x.id, { price: n })} label={`${x.name} price`} />
              <span className="text-[11.5px] text-muted-foreground tabular-nums">{variantStock(x)} in all</span>
              <span className="justify-self-end">
                <Stepper value={x.stock[shelf.id] ?? 0} onChange={(n) => setVariant(x.id, { stock: { ...x.stock, [shelf.id]: n } })} label={`${x.name}, ${shelf.name}`} />
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Sold through">
        <ul className="space-y-2">
          {channels.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3">
              <span className="text-[12.5px]">{c.name}</span>
              <Switch checked={p.channels.includes(c.id)} aria-label={`Sold through ${c.name}`} onCheckedChange={(on) => onChange({ channels: on ? [...p.channels, c.id] : p.channels.filter((x) => x !== c.id) }, `${on ? "Listed on" : "Taken off"} ${c.name}.`)} />
            </li>
          ))}
        </ul>
      </Section>
      <div className="border-t border-border/70 p-4">
        <Button variant="secondary" size="sm" icon={glyph(GLYPH.open)} onClick={onOpenPage} className="w-full">
          Edit the whole product
        </Button>
      </div>
    </div>
  );
}

/* ── Sales chart ── */

export function SalesChart({ product, days }: { product: CatalogProduct; days: string[] }) {
  const [at, setAt] = useState<number | null>(null);
  const price = product.variants[0]?.price ?? 0;
  const max = Math.max(4, ...product.daily);
  const total = product.daily.reduce((a, b) => a + b, 0);
  const best = product.daily.indexOf(Math.max(...product.daily));
  const read = at === null ? null : `${days[at]}: ${product.daily[at]} sold`;
  return (
    <div>
      <dl className="grid grid-cols-3 gap-3">
        {[
          ["Units, 14 days", <TickNumber key="u" value={total} />],
          ["Takings", <TickNumber key="t" value={total * price} format={formatPrice} />],
          ["Busiest day", total ? `${days[best]}` : "None yet"],
        ].map(([k, val]) => (
          <div key={String(k)} className="rounded-[12px] border border-border bg-card px-3 py-2.5">
            <dt className="text-[11.5px] text-muted-foreground">{k}</dt>
            <dd className="mt-0.5 text-[16px] font-semibold tracking-tight">{val}</dd>
          </div>
        ))}
      </dl>
      <div
        tabIndex={0}
        role="group"
        aria-label={`Units sold per day, last 14 days, ${total} in all. Left and right arrows read each day.`}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
          e.preventDefault();
          const last = product.daily.length - 1;
          setAt((i) => (e.key === "Home" ? 0 : e.key === "End" ? last : Math.max(0, Math.min(last, (i ?? (e.key === "ArrowLeft" ? last + 1 : -1)) + (e.key === "ArrowLeft" ? -1 : 1)))));
        }}
        onBlur={() => setAt(null)}
        onPointerLeave={() => setAt(null)}
        className={cn("relative mt-4 rounded-[12px] border border-border bg-card p-3", focusRing)}
      >
        <div className="flex h-36 items-end gap-1.5">
          {product.daily.map((n, i) => (
            <div key={i} className="flex h-full min-w-0 flex-1 flex-col justify-end" onPointerEnter={() => setAt(i)}>
              <div className={cn("w-full origin-bottom rounded-t-[4px] transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", at === i ? "bg-primary" : "bg-primary/35")} style={{ height: "100%", transform: `scaleY(${Math.max(0.02, n / max)})` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground" aria-hidden="true">
          <span>{days[0]}</span>
          <span>{days[days.length - 1]}</span>
        </div>
        <p className="pointer-events-none absolute top-2 right-3 text-[12px] font-medium tabular-nums" aria-live="polite">
          {read}
        </p>
      </div>
    </div>
  );
}

/* ── Variant panel on the product page ── */

export function VariantPanel({ variant: x, locations, onChange, headingRef }: { variant: CatalogVariant; locations: CatalogPlace[]; onChange: (patch: Partial<CatalogVariant>) => void; headingRef?: Ref<HTMLHeadingElement> }) {
  const id = useId();
  const margin = x.price > 0 ? Math.round(((x.price - x.cost) / x.price) * 100) : 0;
  return (
    <div className="text-[13px]">
      <div className="px-4 pt-4 pb-2">
        <h2 ref={headingRef} tabIndex={-1} className="text-[14px] font-semibold outline-none">
          {x.name}
        </h2>
        <p className="text-[12px] text-muted-foreground tabular-nums">{variantStock(x)} units in all</p>
      </div>
      <Section title="Price">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[12px] text-muted-foreground">
            Sells for
            <MoneyInput value={x.price} onChange={(n) => onChange({ price: n })} label={`${x.name} price`} className="mt-1" />
          </label>
          <label className="text-[12px] text-muted-foreground">
            Costs you
            <MoneyInput value={x.cost} onChange={(n) => onChange({ cost: n })} label={`${x.name} cost`} className="mt-1" />
          </label>
        </div>
        <p className="mt-2 text-[12px] text-muted-foreground">
          Keeps{" "}
          <span className={cn("font-medium tabular-nums", margin < 30 ? "text-amber-700 dark:text-amber-400" : "text-foreground")}>
            <TickNumber value={x.price - x.cost} format={formatPrice} /> ({margin}%)
          </span>{" "}
          a sale
        </p>
      </Section>
      <Section title="Stock by place">
        <ul className="space-y-2">
          {locations.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3">
              <span className="text-[12.5px]">{l.name}</span>
              <Stepper value={x.stock[l.id] ?? 0} onChange={(n) => onChange({ stock: { ...x.stock, [l.id]: n } })} label={`${x.name}, ${l.name}`} />
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Stock code">
        <label htmlFor={`${id}-sku`} className="sr-only">
          Stock code for {x.name}
        </label>
        <input id={`${id}-sku`} value={x.sku} onChange={(e) => onChange({ sku: e.target.value.toUpperCase() })} className={cn(field, "font-mono text-[12.5px] uppercase")} />
      </Section>
    </div>
  );
}

/* ── Product page: overview ── */

export function OverviewTab({ product: p, collections, onChange, variant, onVariant, onVariantKey }: { product: CatalogProduct; collections: CatalogPlace[]; onChange: (patch: Partial<CatalogProduct>) => void; variant: string | null; onVariant: (id: string) => void; onVariantKey: (e: ReactKeyboardEvent<HTMLButtonElement>, id: string) => void }) {
  const id = useId();
  const [tag, setTag] = useState("");
  const tagInput = useRef<HTMLInputElement>(null);
  const addTag = () => {
    const t = tag.trim().toLowerCase();
    if (t && !p.tags.includes(t)) onChange({ tags: [...p.tags, t] });
    setTag("");
  };
  return (
    <div className="grid gap-5 @min-[640px]:grid-cols-[minmax(0,15rem)_1fr]">
      <div className="mx-auto w-full max-w-[14rem] @min-[640px]:max-w-none">
        <div className="overflow-hidden rounded-[14px] border border-border">
          <ProductPicture art={p.art} tint={p.tint} label={`Picture of ${p.name}`} />
        </div>
        <p className="mt-2 text-[11.5px] text-muted-foreground">A drawn stand-in. Use your own photos here.</p>
      </div>
      <div className="min-w-0 space-y-4">
        <div>
          <label htmlFor={`${id}-title`} className="text-[12px] text-muted-foreground">
            Title
          </label>
          <input id={`${id}-title`} value={p.name} onChange={(e) => onChange({ name: e.target.value })} className={cn(field, "mt-1 text-[14px] font-medium")} />
        </div>
        <div className="grid gap-3 @min-[480px]:grid-cols-2">
          <div>
            <p id={`${id}-status`} className="text-[12px] text-muted-foreground">
              Status
            </p>
            <SegmentedControl size="sm" aria-label="Status" value={p.status} onValueChange={(v) => onChange({ status: v as ProductStatus })} className="mt-1 w-full" options={(["active", "draft", "archived"] as const).map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
          </div>
          <div>
            <label htmlFor={`${id}-coll`} className="text-[12px] text-muted-foreground">
              Collection
            </label>
            <Select id={`${id}-coll`} size="sm" value={p.collection} onChange={(e) => onChange({ collection: e.target.value })} options={collections.map((c) => ({ value: c.id, label: c.name }))} className="mt-1" />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-desc`} className="text-[12px] text-muted-foreground">
            Description
          </label>
          <textarea id={`${id}-desc`} value={p.description} onChange={(e) => onChange({ description: e.target.value })} rows={4} maxLength={600} aria-describedby={`${id}-count`} className={cn(field, "mt-1 h-auto resize-none py-2 leading-relaxed")} />
          <p id={`${id}-count`} className="mt-1 text-right text-[11.5px] text-muted-foreground tabular-nums">
            {p.description.length} of 600 characters
          </p>
        </div>
        <div>
          <label htmlFor={`${id}-tag`} className="text-[12px] text-muted-foreground">
            Tags
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 rounded-[9px] border border-border bg-background p-1.5 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring">
            {p.tags.map((t) => (
              <Badge
                key={t}
                size="sm"
                onRemove={() => {
                  // The removed tag's button goes away: the tag field keeps the focus.
                  tagInput.current?.focus();
                  onChange({ tags: p.tags.filter((x) => x !== t) });
                }}
                removeLabel={`Remove tag ${t}`}
              >
                {t}
              </Badge>
            ))}
            <input
              ref={tagInput}
              id={`${id}-tag`}
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag();
                } else if (e.key === "Backspace" && !tag && p.tags.length) onChange({ tags: p.tags.slice(0, -1) });
              }}
              placeholder={p.tags.length ? "" : "Type a tag, then Enter"}
              className="min-w-24 flex-1 bg-transparent px-1 text-[13px] outline-none"
            />
          </div>
        </div>
        <div>
          <p className="text-[12px] text-muted-foreground">Variants</p>
          <ul aria-label="Variants" className="mt-1 divide-y divide-border/70 overflow-hidden rounded-[12px] border border-border">
            {p.variants.map((x) => {
              const n = variantStock(x);
              const current = variant === x.id;
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    data-variant={x.id}
                    aria-current={current || undefined}
                    tabIndex={current || (!variant && x === p.variants[0]) ? 0 : -1}
                    onClick={() => onVariant(x.id)}
                    onKeyDown={(e) => onVariantKey(e, x.id)}
                    className={cn("grid w-full grid-cols-[1fr_auto_auto] items-center gap-x-4 px-3 py-2.5 text-left text-[13px] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", current ? "bg-muted" : "hover:bg-muted/60")}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{x.name}</span>
                      <span className="block truncate font-mono text-[11px] text-muted-foreground">{x.sku}</span>
                    </span>
                    <span className="tabular-nums">{formatPrice(x.price)}</span>
                    <span className={cn("w-20 text-right text-[12px] tabular-nums", n === 0 ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>{n === 0 ? "Sold out" : `${n} units`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ── Product page: stock ── */

export function StockTab({ product: p, locations, onVariant }: { product: CatalogProduct; locations: CatalogPlace[]; onVariant: (vid: string, patch: Partial<CatalogVariant>) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px]">
        <StockLabel product={p} />
        <span className="text-muted-foreground">Counts as low at {p.lowAt} units or fewer</span>
      </div>
      <ul className="space-y-3">
        {p.variants.map((x) => (
          <li key={x.id} className="rounded-[12px] border border-border bg-card p-3">
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-medium">{x.name}</span>
              <span className="text-[12px] text-muted-foreground tabular-nums">{variantStock(x)} in all</span>
            </p>
            <div className="mt-2 grid gap-2 @min-[480px]:grid-cols-2">
              {locations.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-3 rounded-[9px] bg-muted/50 px-2.5 py-1.5">
                  <span className="text-[12.5px]">{l.name}</span>
                  <Stepper value={x.stock[l.id] ?? 0} onChange={(n) => onVariant(x.id, { stock: { ...x.stock, [l.id]: n } })} label={`${x.name}, ${l.name}`} />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

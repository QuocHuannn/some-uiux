"use client";

/**
 * Adapted from vercel/shop (MIT, © 2025 Vercel, Inc.) components/product-card/components.tsx,
 * components/product-detail/option-picker.tsx and components/product-detail/color-picker.tsx @ed8afb2.
 *
 * Shared pieces of the Storefront: glyphs, the price line, the product card and the two option pickers (colour
 * swatches and labelled pills), both radio groups with arrow keys.
 */
import { useId, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ProductArt } from "./storefront-art";
import { colorInStock, productInStock, usd, type ColorFamily, type Product } from "./storefront-data";

export const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("flex-none", className)}>
    <path d={d} />
  </svg>
);

export const ICON = {
  bag: "M3 5h10l-.8 8.5H3.8zM5.5 5V4a2.5 2.5 0 0 1 5 0v1",
  search: "M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5",
  menu: "M2.5 4.5h11M2.5 8h11M2.5 11.5h11",
  user: "M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.5-2.5 2.5-4 5-4s4.5 1.5 5 4",
  filter: "M2.5 4.5h11M4.5 8h7M6.5 11.5h3",
  close: "M4 4l8 8M12 4l-8 8",
  chevronLeft: "M10 3.5 5.5 8l4.5 4.5",
  chevronRight: "M6 3.5 10.5 8 6 12.5",
  chevronDown: "M4 6l4 4 4-4",
  check: "M3.5 8.5l3 3 6-7",
  truck: "M1.5 4h8v6.5h-8zM9.5 6.5h3l2 2v2h-5M4 12.5a1.25 1.25 0 1 0 0-.01M11.5 12.5a1.25 1.25 0 1 0 0-.01",
  returns: "M5 3.5 2.5 6 5 8.5M2.5 6H10a3.5 3.5 0 0 1 0 7H6",
  tag: "M2.5 2.5h5.5l5.5 5.5-5.5 5.5-5.5-5.5zM5.5 5.5h.01",
  trash: "M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 9h6l.5-9",
  box: "M8 2 13.5 5v6L8 14 2.5 11V5zM2.5 5 8 8l5.5-3M8 8v6",
  arrowRight: "M3.5 8h9M9 4.5 12.5 8 9 11.5",
  repeat: "M3 8a5 5 0 0 1 8.5-3.5L13 6M13 2.5V6H9.5M13 8a5 5 0 0 1-8.5 3.5L3 10M3 13.5V10h3.5",
  pin: "M8 14s4.5-4 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 10 8 14 8 14zM8 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  card: "M2.5 4.5h11v7h-11zM2.5 7h11",
  sparkle: "M8 2.5 9.2 6.8 13.5 8 9.2 9.2 8 13.5 6.8 9.2 2.5 8 6.8 6.8z",
} as const;

/** The price, with the old price struck through and the saving when on sale. */
export function Price({ price, compareAt, className, size = "md" }: { price: number; compareAt?: number; className?: string; size?: "md" | "lg" }) {
  const sale = compareAt !== undefined && compareAt > price;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 tabular-nums", className)}>
      <span className={cn(size === "lg" ? "text-[22px] font-semibold tracking-tight" : "text-[14px] font-medium")}>
        {sale && <span className="sr-only">Sale price </span>}
        {usd(price)}
      </span>
      {sale && (
        <>
          <span className={cn("text-muted-foreground line-through", size === "lg" ? "text-[15px]" : "text-[13px]")}>
            <span className="sr-only">Was </span>
            {usd(compareAt)}
          </span>
          {size === "lg" && <span className="text-[13px] font-medium text-emerald-700 dark:text-emerald-400">Save {usd(compareAt - price)}</span>}
        </>
      )}
    </span>
  );
}

/**
 * A card of the grid: the picture, the name, the price and the colours. The whole card opens the product. With
 * colour families filtered, the picture shows the first matching colour and the product opens in it.
 */
export function ProductCard({ product, onOpen, families = [], className }: { product: Product; onOpen: (id: string, color: string) => void; families?: ColorFamily[]; className?: string }) {
  const available = productInStock(product);
  const inFamily = families.length ? product.colors.filter((c) => families.includes(c.family)) : product.colors;
  const first = inFamily.find((c) => colorInStock(product, c.name)) ?? inFamily[0] ?? product.colors[0];
  const tag = !available ? "Sold out" : product.compareAt ? `Save ${Math.round((1 - product.price / product.compareAt) * 100)}%` : product.badge;
  const open = (e: MouseEvent) => {
    e.preventDefault();
    onOpen(product.id, first.name);
  };
  return (
    <article className={cn("group relative flex min-w-0 flex-col gap-3", className)}>
      <div className="relative overflow-hidden rounded-xl">
        <ProductArt kind={product.kind} color={first.hex} className={cn("aspect-[4/5] transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) group-hover:scale-[1.03] motion-reduce:transition-none", !available && "opacity-60")} />
        {tag && (
          <span className={cn("absolute top-2.5 left-2.5 inline-flex h-6 items-center rounded-full px-2.5 text-[11.5px] font-medium shadow-xs", !available ? "bg-background/90 text-muted-foreground" : product.compareAt ? "bg-foreground text-background" : "bg-background/90 text-foreground")}>
            {tag}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1 px-0.5">
        <h3 className="font-heading text-[14px] leading-snug font-medium">
          <a href={`#/product/${product.id}`} onClick={open} className={cn("rounded-[4px] outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']", "focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring")}>
            {product.name}
          </a>
        </h3>
        <div className="flex items-center justify-between gap-3">
          <Price price={product.price} compareAt={product.compareAt} />
          <span className="flex items-center gap-1" aria-label={`${product.colors.length} ${product.colors.length === 1 ? "colour" : "colours"}`} role="img">
            {product.colors.slice(0, 4).map((c) => (
              <span key={c.name} className="size-3 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_18%,transparent)]" style={{ background: c.hex }} />
            ))}
            {product.colors.length > 4 && <span className="text-[11.5px] text-muted-foreground">+{product.colors.length - 4}</span>}
          </span>
        </div>
      </div>
    </article>
  );
}

/* ── Option pickers ── */

/** Arrow keys move and select inside a radio group, like native radios; Home and End jump to the ends. */
function useRadioKeys(count: number, index: number, onMove: (i: number) => void) {
  const group = useRef<HTMLDivElement>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const radios = [...(group.current?.querySelectorAll<HTMLElement>("[role=radio]") ?? [])];
    const at = radios.indexOf(e.target as HTMLElement);
    const from = at >= 0 ? at : Math.max(0, index);
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    let next = -1;
    if (step) next = (from + step + count) % count;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = count - 1;
    else return;
    e.preventDefault();
    onMove(next);
    radios[next]?.focus();
  };
  return { group, onKeyDown };
}

export interface SwatchOption {
  name: string;
  hex: string;
  available: boolean;
}

/** Colour swatches as a radio group. A colour with nothing in stock is crossed out but can still be looked at. */
export function SwatchPicker({ label, options, value, onChange }: { label: string; options: SwatchOption[]; value: string; onChange: (name: string) => void }) {
  const index = options.findIndex((o) => o.name === value);
  const { group, onKeyDown } = useRadioKeys(options.length, index, (i) => onChange(options[i].name));
  const id = useId();
  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[13px] text-muted-foreground" id={id}>
        {label}: <span className="font-medium text-foreground">{value}</span>
        {options[index] && !options[index].available && <span> · sold out</span>}
      </p>
      <div ref={group} role="radiogroup" aria-labelledby={id} onKeyDown={onKeyDown} className="flex flex-wrap gap-2.5">
        {options.map((o) => {
          const on = o.name === value;
          return (
            <button
              key={o.name}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${o.name}${o.available ? "" : ", sold out"}`}
              tabIndex={on || (index < 0 && o === options[0]) ? 0 : -1}
              onClick={() => onChange(o.name)}
              className={cn(
                "relative grid size-9 place-items-center rounded-full transition-shadow duration-(--su-dur-fast) pointer-coarse:size-11",
                on ? "shadow-[0_0_0_2px_var(--background),0_0_0_3.5px_var(--foreground)]" : "hover:shadow-[0_0_0_2px_var(--background),0_0_0_3.5px_color-mix(in_srgb,var(--foreground)_30%,transparent)]",
                focusRing,
              )}
            >
              <span className="size-full rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent)]" style={{ background: o.hex }} />
              {!o.available && (
                <svg viewBox="0 0 36 36" aria-hidden="true" className="absolute inset-0 size-full text-foreground/70">
                  <path d="M9 27 27 9" stroke="var(--background)" strokeWidth="4" strokeLinecap="round" />
                  <path d="M9 27 27 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface PillOption {
  value: string;
  available: boolean;
}

/** Labelled options (sizes, capacities) as a radio group of pills. Sold-out ones are dashed and struck through. */
export function PillPicker({ label, options, value, onChange, aside }: { label: string; options: PillOption[]; value: string; onChange: (v: string) => void; aside?: ReactNode }) {
  const index = options.findIndex((o) => o.value === value);
  const { group, onKeyDown } = useRadioKeys(options.length, index, (i) => onChange(options[i].value));
  const id = useId();
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] text-muted-foreground" id={id}>
          {label}: <span className="font-medium text-foreground">{value}</span>
        </p>
        {aside}
      </div>
      <div ref={group} role="radiogroup" aria-labelledby={id} onKeyDown={onKeyDown} className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${o.value}${o.available ? "" : ", sold out"}`}
              tabIndex={on || (index < 0 && o === options[0]) ? 0 : -1}
              onClick={() => onChange(o.value)}
              className={cn(
                "grid h-10 min-w-12 place-items-center rounded-[10px] border px-3.5 text-[13.5px] transition-colors duration-(--su-dur-fast) pointer-coarse:h-11",
                on ? "border-foreground bg-foreground/[0.03] font-medium text-foreground" : "border-border text-foreground/80 hover:border-foreground/40 hover:text-foreground",
                !o.available && "border-dashed text-muted-foreground line-through decoration-1",
                focusRing,
              )}
            >
              {/* An invisible bold twin keeps the pill the same width when it turns bold. */}
              <span className="col-start-1 row-start-1">{o.value}</span>
              <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-medium">
                {o.value}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

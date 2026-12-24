"use client";

/**
 * Adapted from vercel/shop (MIT, © 2025 Vercel, Inc.) components/product-detail/product-media.tsx,
 * components/product-detail/product-info.tsx and components/product-detail/buy-buttons.tsx @ed8afb2.
 *
 * The product page: a gallery with thumbnails, arrows and arrow keys, then the name, rating and price, the colour
 * and size pickers with sold-out variants, quantity, Add to cart, the details in an accordion and related products.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/some-uiux/accordion";
import { Button } from "@/components/ui/some-uiux/button";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { Rating } from "@/components/ui/some-uiux/rating/rating";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ART_VIEWS, ProductArt, VIEW_LABEL, type ArtView } from "./storefront-art";
import { colorInStock, colorOf, FREE_SHIPPING, inStock, MAX_QTY, usd, type Product } from "./storefront-data";
import { glyph, ICON, PillPicker, Price, ProductCard, SwatchPicker } from "./storefront-parts";

function Gallery({ product, color }: { product: Product; color: string }) {
  const [index, setIndex] = useState(0);
  const hex = colorOf(product, color).hex;
  const view: ArtView = ART_VIEWS[index];
  const go = (i: number) => setIndex((i + ART_VIEWS.length) % ART_VIEWS.length);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else return;
    e.preventDefault();
  };
  const arrow = cn(
    "absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-sm transition-[opacity,background-color] duration-(--su-dur-fast) hover:bg-background pointer-coarse:size-11",
    focusRing,
  );
  return (
    <section aria-label={`Images of ${product.name}`} onKeyDown={onKeyDown} className="flex min-w-0 flex-col gap-3">
      <div className="relative overflow-hidden rounded-2xl">
        <ProductArt
          key={`${view}-${hex}`}
          kind={product.kind}
          color={hex}
          view={view}
          label={`${product.name} in ${color}, ${VIEW_LABEL[view].toLowerCase()} (image ${index + 1} of ${ART_VIEWS.length})`}
          className="aspect-square motion-safe:animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]"
        />
        <button type="button" aria-label="Previous image" onClick={() => go(index - 1)} className={cn(arrow, "left-3")}>
          {glyph(ICON.chevronLeft)}
        </button>
        <button type="button" aria-label="Next image" onClick={() => go(index + 1)} className={cn(arrow, "right-3")}>
          {glyph(ICON.chevronRight)}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-3" role="group" aria-label="Choose an image">
        {ART_VIEWS.map((v, i) => (
          <button
            key={v}
            type="button"
            aria-pressed={i === index}
            aria-label={VIEW_LABEL[v]}
            onClick={() => setIndex(i)}
            className={cn(
              "overflow-hidden rounded-xl transition-shadow duration-(--su-dur-fast)",
              i === index ? "shadow-[0_0_0_2px_var(--background),0_0_0_3.5px_var(--foreground)]" : "opacity-80 hover:opacity-100",
              focusRing,
            )}
          >
            <ProductArt kind={product.kind} color={hex} view={v} className="aspect-[4/3]" />
          </button>
        ))}
      </div>
    </section>
  );
}

export interface ProductViewProps {
  product: Product;
  related: Product[];
  onAdd: (productId: string, color: string, size: string | undefined, qty: number) => void;
  onOpenProduct: (id: string, color?: string) => void;
  onBack: () => void;
  /** The colour it opens on, e.g. the one shown on the card. Default the first colour in stock. */
  initialColor?: string;
}

export function ProductView({ product, related, onAdd, onOpenProduct, onBack, initialColor }: ProductViewProps) {
  const relatedId = useId();
  // The page opens on the colour asked for (if the product has it), else the first in stock, and the first size in stock in it.
  const [color, setColor] = useState(() => (initialColor && product.colors.some((c) => c.name === initialColor) ? initialColor : (product.colors.find((c) => colorInStock(product, c.name))?.name ?? product.colors[0].name)));
  const [size, setSize] = useState<string | undefined>(() => product.sizes?.find((s) => inStock(product, color, s)) ?? product.sizes?.[0]);
  const [qty, setQty] = useState(1);
  const available = inStock(product, color, size);
  const sizeLabel = product.sizeLabel ?? "Size";

  // A new colour keeps the size when it is in stock in that colour, else moves to the first size that is.
  const pickColor = (name: string) => {
    setColor(name);
    if (product.sizes && size && !inStock(product, name, size)) setSize(product.sizes.find((s) => inStock(product, name, s)) ?? size);
  };

  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-col gap-4">
        <nav aria-label="Breadcrumb" className="text-[13px] text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <a href="#/" onClick={(e) => (e.preventDefault(), onBack())} className={cn("rounded-[4px] underline-offset-4 hover:text-foreground hover:underline", focusRing)}>
                {product.category}
              </a>
            </li>
            <li aria-hidden="true">{glyph(ICON.chevronRight, "size-3")}</li>
            <li aria-current="page" className="min-w-0 truncate text-foreground">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
          <Gallery product={product} color={color} />

          <div className="flex min-w-0 flex-col gap-6 lg:pt-2">
            <div className="flex flex-col gap-3">
              <h1 className="font-heading text-[26px] leading-tight font-semibold tracking-tight sm:text-[30px]">{product.name}</h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <Price price={product.price} compareAt={product.compareAt} size="lg" />
                <span className="h-4 w-px bg-border" aria-hidden="true" />
                <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                  <Rating value={product.rating} readOnly step={0.5} size="sm" aria-label={`Rated ${product.rating} out of 5`} />
                  <span className="tabular-nums" aria-hidden="true">
                    {product.rating.toFixed(1)} · {product.reviews} reviews
                  </span>
                  <span className="sr-only">from {product.reviews} reviews</span>
                </span>
              </div>
              <p className="text-[14.5px] leading-relaxed text-pretty text-foreground/80">{product.summary}</p>
            </div>

            <div className="flex flex-col gap-5">
              <SwatchPicker label="Colour" value={color} onChange={pickColor} options={product.colors.map((c) => ({ name: c.name, hex: c.hex, available: colorInStock(product, c.name) }))} />
              {product.sizes && size && <PillPicker label={sizeLabel} value={size} onChange={setSize} options={product.sizes.map((s) => ({ value: s, available: inStock(product, color, s) }))} />}
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-stretch gap-3">
                <NumberField
                  aria-label="Quantity"
                  value={qty}
                  onValueChange={(v) => setQty(v ?? 1)}
                  min={1}
                  max={MAX_QTY}
                  size="lg"
                  stepper="split"
                  incrementLabel="Increase quantity"
                  decrementLabel="Decrease quantity"
                  className="w-32 flex-none"
                />
                <Button size="lg" className="flex-1" disabled={!available} icon={available ? glyph(ICON.bag) : undefined} onClick={() => onAdd(product.id, color, size, qty)}>
                  {available ? `Add to cart · ${usd(product.price * qty)}` : "Sold out"}
                </Button>
              </div>
              <p className="text-[13px] text-muted-foreground" aria-live="polite">
                {available ? "In stock, ships in 1 to 2 working days." : `${size ? `${size} in ` : ""}${color} is sold out. Pick another ${size ? `${sizeLabel.toLowerCase()} or colour` : "colour"}.`}
              </p>
            </div>

            <ul className="grid gap-2.5 rounded-xl bg-muted/50 p-4 text-[13px]">
              <li className="flex items-center gap-2.5">
                {glyph(ICON.truck, "size-4 text-muted-foreground")}
                Free shipping on orders over {usd(FREE_SHIPPING)}
              </li>
              <li className="flex items-center gap-2.5">
                {glyph(ICON.returns, "size-4 text-muted-foreground")}
                Free returns within 30 days
              </li>
            </ul>

            <Accordion type="multiple" defaultValue={["details"]}>
              <AccordionItem value="details">
                <AccordionTrigger>Details</AccordionTrigger>
                <AccordionContent>
                  <ul className="grid list-disc gap-1 pl-5 text-[13.5px] text-foreground/80 marker:text-muted-foreground">
                    {product.details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="care">
                <AccordionTrigger>Care</AccordionTrigger>
                <AccordionContent>
                  <p className="text-[13.5px] text-foreground/80">{product.care}</p>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="shipping">
                <AccordionTrigger>Shipping and returns</AccordionTrigger>
                <AccordionContent>
                  <p className="text-[13.5px] text-pretty text-foreground/80">
                    Orders ship from our workshop within two working days. Shipping is free over {usd(FREE_SHIPPING)}, otherwise a flat $6. Return anything unused within 30 days for a full refund.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby={relatedId} className="flex flex-col gap-5 border-t pt-10">
          <h2 id={relatedId} className="font-heading text-[18px] font-semibold tracking-tight">
            You may also like
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-5">
            {related.map((p) => (
              <li key={p.id} className="min-w-0">
                <ProductCard product={p} onOpen={onOpenProduct} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

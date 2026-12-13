/**
 * A neutral card-brand glyph: the brand's short name set in text on a small chip, never a brand mark. Shared by the
 * card field (it changes as the number is typed), the payment form and the receipt (the card that paid).
 */
import { cn } from "@/lib/some-uiux/utils";
import { brandSpec, type CardBrand } from "./card-input-utils";

export function CardBrandGlyph({ brand, className }: { brand: CardBrand | string; className?: string }) {
  // "unknown" (no brand yet) draws a plain card; an id it does not know ("paypal") keeps its own letters.
  const spec = brandSpec(brand);
  const known = brand !== "unknown" && (spec.brand !== "unknown" || !!spec.short);
  return (
    // The letters are drawn as generated content: the chip is decoration (the brand is in the field's description),
    // so it stays out of the text tree and a disabled field's dimming does not count against text contrast.
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid h-5 min-w-8 place-items-center rounded-[4px] border border-border bg-muted px-1 font-mono text-[9.5px] font-semibold leading-none tracking-wide text-foreground",
        className,
      )}
    >
      {known ? (
        <span className="before:content-[attr(data-brand)]" data-brand={spec.short} />
      ) : (
        <svg viewBox="0 0 16 16" className="size-3.5 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.4">
          <rect x="1.75" y="3.5" width="12.5" height="9" rx="1.6" />
          <path d="M1.75 6.5h12.5" />
        </svg>
      )}
    </span>
  );
}

"use client";

import { CatalogPlaceholder, type CatalogPlaceholderShape } from "@/components/ui/some-uiux/blocks/catalog/catalog-grid";

export const title = "Placeholders";
export const flush = true;

const SHAPES: CatalogPlaceholderShape[] = ["sample", "block", "page"];

export default function CatalogPlaceholderExample() {
  return (
    <div className="grid grid-cols-3 gap-4 px-8 pb-10 pt-[39px]">
      {SHAPES.map((s) => (
        <div key={s} className="flex flex-col gap-2">
          <div className="relative grid aspect-[16/10] place-items-center overflow-hidden rounded-xl border bg-[color-mix(in_srgb,var(--foreground)_3%,var(--card))] p-3">
            <CatalogPlaceholder shape={s} />
          </div>
          <span className="text-[13px] text-muted-foreground">{s}</span>
        </div>
      ))}
    </div>
  );
}

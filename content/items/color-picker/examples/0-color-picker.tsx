"use client";

import { useState } from "react";
import { ColorPicker, ColorPickerPanel, readableInk } from "@/components/ui/some-uiux/color-picker/color-picker";

export const title = "Color Picker";

const SWATCHES = ["#0f172a", "#64748b", "#dc2626", "#e11d48", "#ea580c", "#ca8a04", "#65a30d", "#16a34a", "#0d9488", "#0891b2", "#0284c7", "#2563eb", "#4f46e5", "#9333ea", "#c026d3", "#db2777"];

export default function ColorPickerExample() {
  const [brand, setBrand] = useState("#4f46e5");
  const [label, setLabel] = useState("#0d9488cc");

  return (
    <div className="grid gap-x-10 gap-y-7 px-[18px] pt-[17px] pb-5 sm:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col items-start gap-1.5">
          <span className="text-[13px] font-medium">Brand colour</span>
          <ColorPicker aria-label="Brand colour" value={brand} onValueChange={setBrand} swatches={SWATCHES} />
          <p className="text-xs text-muted-foreground">Opens a popover. Escape or a press outside closes it.</p>
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <span className="text-[13px] font-medium">Status colours</span>
          <span className="flex items-center gap-2">
            <ColorPicker aria-label="Success" defaultValue="#16a34a" swatchOnly size="sm" />
            <ColorPicker aria-label="Warning" defaultValue="#d97706" swatchOnly size="sm" />
            <ColorPicker aria-label="Danger" defaultValue="#dc2626" swatchOnly size="sm" />
            <ColorPicker aria-label="Muted" defaultValue="#71717a" swatchOnly size="sm" disabled />
          </span>
        </div>
        <div className="flex flex-col items-start gap-2 rounded-xl border p-3">
          <span className="text-[12px] text-muted-foreground">Preview</span>
          <span className="flex flex-wrap items-center gap-2">
            {/* The button picks black or white text, whichever reads on the brand colour. */}
            <span className="inline-flex h-8 items-center rounded-[9px] px-3.5 text-[13px] font-medium" style={{ background: brand, color: readableInk(brand) }}>
              Run agent
            </span>
            {/* The label keeps its text in the foreground ink and wears the colour on its dot and ring. */}
            <span className="inline-flex h-6 items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground" style={{ boxShadow: `0 0 0 1px ${label}` }}>
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: label }} />
              Label
            </span>
          </span>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[13px] font-medium">Label colour (inline, with opacity)</span>
        <div className="rounded-xl border bg-popover p-3">
          <ColorPickerPanel value={label} onValueChange={setLabel} alpha swatches={SWATCHES.slice(2, 10)} />
        </div>
      </div>
    </div>
  );
}

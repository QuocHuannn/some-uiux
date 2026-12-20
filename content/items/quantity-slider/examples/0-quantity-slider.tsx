"use client";

import { useState } from "react";
import { QuantitySlider } from "@/components/ui/some-uiux/quantity-slider/quantity-slider";

export const title = "Quantity slider";

// Loose-leaf tea sold by weight: the base unit is the gram.
const UNITS = [
  { id: "g", label: "g", factor: 1, step: 25 },
  { id: "kg", label: "kg", factor: 1000, step: 0.25 },
];

export default function QuantitySliderExample() {
  const [grams, setGrams] = useState(250);
  return (
    <div className="grid place-items-center px-4 py-10">
      <section aria-labelledby="qs-tea" className="grid w-full max-w-md gap-5 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div>
          <h3 id="qs-tea" className="text-[15px] font-semibold">
            Hojicha, roasted green tea
          </h3>
          <p className="text-[12.5px] text-muted-foreground">$0.09 per gram · 25 g to 2 kg</p>
        </div>
        <QuantitySlider value={grams} onValueChange={setGrams} min={25} max={2000} step={25} unitPrice={0.09} units={UNITS} name="grams" />
        <p className="text-[12px] text-muted-foreground tabular-nums">Saved to the order as {grams} g.</p>
      </section>
    </div>
  );
}

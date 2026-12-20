"use client";

import { QuantitySlider } from "@/components/ui/some-uiux/quantity-slider/quantity-slider";

export const title = "Cases and singles";

// Paint by the tin; a case holds six tins. Without units the field and slider count tins.
export default function CasesAndSinglesExample() {
  return (
    <div className="grid gap-8 px-4 py-10 sm:grid-cols-2 sm:px-8">
      <section aria-labelledby="qs-paint" className="grid content-start gap-4">
        <h3 id="qs-paint" className="text-[14px] font-semibold">
          Chalk white, 2.5 L tins
        </h3>
        <QuantitySlider defaultValue={12} min={6} max={120} step={1} unitPrice={34.5} units={[{ id: "tin", label: "tins", factor: 1 }, { id: "case", label: "cases", factor: 6, step: 1 }]} defaultUnit="case" />
      </section>
      <section aria-labelledby="qs-seats" className="grid content-start gap-4">
        <h3 id="qs-seats" className="text-[14px] font-semibold">
          Workshop seats (sold out)
        </h3>
        <QuantitySlider defaultValue={2} min={1} max={8} unitPrice={45} ticks={8} disabled label="Seats" />
      </section>
    </div>
  );
}

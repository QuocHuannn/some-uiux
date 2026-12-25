"use client";

import { PriceEstimate } from "@/components/ui/some-uiux/price-estimate/price-estimate";

export const title = "Price Estimate";
export const flush = true;

export default function PriceEstimateExample() {
  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-6 sm:py-10">
      <PriceEstimate />
    </div>
  );
}

"use client";

import { SmallMultiples } from "@/components/ui/some-uiux/small-multiples/small-multiples";
import { PERIODS, SERIES, formatTick, formatValue } from "./demo-data";

export const title = "Small Multiples";

export default function SmallMultiplesExample() {
  return (
    <div className="mx-auto w-full max-w-[920px] p-4 sm:p-6">
      <SmallMultiples
        title="Cloud platform, product by product"
        description="What each product billed per month over the last two years (invented figures)"
        seriesLabel="Product line"
        series={SERIES}
        periods={PERIODS}
        formatValue={formatValue}
        formatTick={formatTick}
      />
    </div>
  );
}

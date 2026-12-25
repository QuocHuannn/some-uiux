"use client";

import { useState } from "react";
import { PriceHistory, type PriceShop } from "@/components/ui/some-uiux/price-history/price-history";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "From no price to the first ones";
export const flush = true;

const POINTS = {
  none: [],
  one: [{ at: "2026-12-18", price: 12900 }],
  gap: [
    { at: "2026-11-02", price: 12900 },
    { at: "2026-11-20", price: null },
    { at: "2026-12-05", price: 13900 },
    { at: "2026-12-16", price: null },
  ],
} satisfies Record<string, PriceShop["points"]>;

export default function FirstPricesExample() {
  const [stage, setStage] = useState<keyof typeof POINTS>("none");
  return (
    <div className="mx-auto w-full max-w-2xl p-3 sm:p-6">
      <SegmentedControl
        size="sm"
        aria-label="What is known"
        className="mb-4"
        value={stage}
        onValueChange={(v) => setStage(v as keyof typeof POINTS)}
        options={[
          { value: "none", label: "Nothing yet" },
          { value: "one", label: "One price" },
          { value: "gap", label: "Sold out" },
        ]}
      />
      <PriceHistory title="Folding canoe seat" label="Price of the canoe seat" shops={[{ id: "reed", name: "Reed Outdoor", points: POINTS[stage] }]} now="2026-12-20" onWatch={() => {}} height={200} />
    </div>
  );
}

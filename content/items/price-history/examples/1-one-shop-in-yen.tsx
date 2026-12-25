"use client";

import { PriceHistory, type PriceShop } from "@/components/ui/some-uiux/price-history/price-history";

export const title = "One shop, in yen";
export const flush = true;

const PEN: PriceShop[] = [
  {
    id: "ink",
    name: "Ink Street",
    points: [
      { at: "2026-08-03", price: 26400 },
      { at: "2026-09-14", price: 24800 },
      { at: "2026-10-01", price: 26400 },
      { at: "2026-11-12", price: 28600 },
    ],
  },
];

export default function YenPriceExample() {
  return (
    <div className="mx-auto w-full max-w-2xl p-3 sm:p-6">
      <PriceHistory title="Fountain pen, medium nib" label="Price of the fountain pen" shops={PEN} now="2026-12-20" currency="JPY" locale="en-JP" height={200} />
    </div>
  );
}

"use client";

import { useState } from "react";
import { PriceHistory, type PricePoint, type PriceShop } from "@/components/ui/some-uiux/price-history/price-history";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Price History";
export const flush = true;

const KETTLE: PriceShop[] = [
  {
    id: "larder",
    name: "The Larder",
    href: "https://example.com/larder",
    points: [
      { at: "2025-10-02", price: 8900 },
      { at: "2025-11-24", price: 7400 },
      { at: "2025-12-02", price: 8900 },
      { at: "2026-02-10", price: 9400 },
      { at: "2026-06-15", price: 8500 },
      { at: "2026-07-06", price: 9400 },
      { at: "2026-10-19", price: 8900 },
      { at: "2026-11-23", price: 7900 },
      { at: "2026-12-01", price: 8900 },
    ],
  },
  {
    id: "pan",
    name: "Pan & Paper",
    href: "https://example.com/pan-and-paper",
    points: [
      { at: "2025-12-12", price: 9250 },
      { at: "2026-03-20", price: 8650 },
      { at: "2026-05-02", price: null },
      { at: "2026-06-28", price: 8950 },
      { at: "2026-09-08", price: 8250 },
      { at: "2026-12-14", price: 8450 },
    ],
  },
  {
    id: "attic",
    name: "Attic Kitchen Supply",
    points: [
      { at: "2026-04-14", price: 9900 },
      { at: "2026-08-22", price: 9600 },
      { at: "2026-11-27", price: null },
    ],
  },
];
const TODAY = Date.UTC(2026, 11, 20);
const DAY = 86_400_000;

export default function PriceHistoryExample() {
  const [sale, setSale] = useState(false);
  const shops = sale ? KETTLE.map((s) => (s.id === "pan" ? { ...s, points: [...s.points, { at: TODAY + 6 * DAY, price: 6900 } satisfies PricePoint] } : s)) : KETTLE;
  return (
    <div className="mx-auto w-full max-w-3xl p-3 sm:p-6">
      <PriceHistory title="Enamel kettle, 1.5 litres" label="Price of the enamel kettle" shops={shops} now={sale ? TODAY + 7 * DAY : TODAY} locale="en-IE" defaultRange="1y" onWatch={() => new Promise((r) => setTimeout(r, 600))} />
      <Button variant="secondary" className="mt-4" onClick={() => setSale((s) => !s)}>
        {sale ? "Back to today" : "Look again in a week"}
      </Button>
    </div>
  );
}

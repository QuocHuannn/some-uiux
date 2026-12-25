"use client";

import { SplitBill, type BillValue } from "@/components/ui/some-uiux/split-bill/split-bill";

export const title = "Yen, and two who paid";
export const flush = true;

const all = { aiko: 1, sam: 1, noor: 1 };
const RAMEN: BillValue = {
  people: [
    { id: "aiko", name: "Aiko" },
    { id: "sam", name: "Sam" },
    { id: "noor", name: "Noor" },
  ],
  items: [
    { id: "gyoza", name: "Gyoza, ten of them", amount: 850, shares: all },
    { id: "edamame", name: "Edamame", amount: 400, shares: all },
    { id: "ramen", name: "Shio ramen", quantity: 3, amount: 3290, shares: all },
    { id: "beer", name: "Draught beer", quantity: 3, amount: 1950, shares: { aiko: 2, sam: 1 } },
    { id: "coupon", name: "Coupon", amount: -500, shares: all },
  ],
  tax: 599,
  tip: { percent: 0 },
  paid: { aiko: 5000, noor: 1589 },
};

export default function YenExample() {
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <SplitBill label="Ramen in Kyoto" title="Ramen in Kyoto" defaultValue={RAMEN} currency="JPY" locale="en-JP" editable={false} />
    </div>
  );
}

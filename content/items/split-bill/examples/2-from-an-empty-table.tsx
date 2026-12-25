"use client";

import { useState } from "react";
import { SplitBill, type BillValue } from "@/components/ui/some-uiux/split-bill/split-bill";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "From an empty table";
export const flush = true;

const READ: BillValue = {
  people: [
    { id: "you", name: "You" },
    { id: "tess", name: "Tess" },
  ],
  items: [
    { id: "a", name: "Pancakes with lemon", amount: 895, shares: {} },
    { id: "b", name: "Scrambled eggs", amount: 1050, shares: {} },
    { id: "c", name: "Flat white", quantity: 3, amount: 1185, shares: {} },
  ],
  tax: 251,
  tip: { percent: 15 },
  paid: null,
};

export default function EmptyTableExample() {
  const [read, setRead] = useState<BillValue>();
  const [reading, setReading] = useState(false);
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <Button
        variant="secondary"
        className="mb-4"
        loading={reading}
        disabled={!!read}
        onClick={() => {
          // Stands in for your receipt reader, which answers a moment later.
          setReading(true);
          setTimeout(() => {
            setRead(READ);
            setReading(false);
          }, 900);
        }}
      >
        {read ? "Receipt read" : "Read a receipt"}
      </Button>
      <SplitBill label="Brunch" title="Brunch" defaultValue={read} currency="USD" />
    </div>
  );
}

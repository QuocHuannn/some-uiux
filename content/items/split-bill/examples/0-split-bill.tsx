"use client";

import { SplitBill, type BillValue } from "@/components/ui/some-uiux/split-bill/split-bill";

export const title = "Split Bill";
export const flush = true;

const DINNER: BillValue = {
  people: [
    { id: "mara", name: "Mara", avatar: "/demo/avatars/mara-lindqvist.svg" },
    { id: "leo", name: "Leo", avatar: "/demo/avatars/leo-duarte.svg" },
    { id: "priya", name: "Priya", avatar: "/demo/avatars/priya-raman.svg" },
    { id: "wen", name: "Wen" },
  ],
  items: [
    { id: "bread", name: "Bread, olives and butter", amount: 780, shares: { mara: 1, leo: 1, priya: 1, wen: 1 } },
    { id: "bream", name: "Grilled sea bream", quantity: 2, amount: 3700, shares: { mara: 1, wen: 1 } },
    { id: "rice", name: "Octopus rice", amount: 1950, shares: { leo: 1 } },
    { id: "wine", name: "House white, a bottle", amount: 1600, shares: { mara: 2, leo: 1, wen: 1 } },
    { id: "beans", name: "Butter beans with tomato", amount: 1290, shares: { priya: 1 } },
    { id: "tart", name: "Almond tart", quantity: 2, amount: 1100, shares: {} },
  ],
  tax: 0,
  tip: { percent: 10 },
  paid: "mara",
};

export default function SplitBillExample() {
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <SplitBill label="Dinner at the harbour" title="Dinner at the harbour" defaultValue={DINNER} currency="EUR" locale="en-IE" taxLabel="Service charge" />
    </div>
  );
}

"use client";

import { StretchNumber } from "@/components/ui/some-uiux/stretch-number/stretch-number";

export const title = "Units, decimals and below zero";
export const flush = true;

export default function UnitsDecimalsBelowZero() {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-x-10 gap-y-9 px-4 py-8 sm:grid-cols-2 sm:px-6">
      <StretchNumber label="Walk today" defaultValue={6.4} min={0.5} max={20} step={0.1} format={{ style: "unit", unit: "kilometer" }} />
      <StretchNumber label="Freezer" defaultValue={-18} min={-30} max={10} locale="de-DE" format={{ style: "unit", unit: "celsius" }} glow="var(--chart-1)" />
      <StretchNumber label="Share of rye in the dough" defaultValue={0.35} min={0} max={1} step={0.01} format={{ style: "percent" }} glow="var(--chart-4)" />
      <StretchNumber label="Rent, with a different grouping" defaultValue={1450} min={400} max={3000} step={50} locale="de-DE" format={{ style: "currency", currency: "EUR" }} />
    </div>
  );
}

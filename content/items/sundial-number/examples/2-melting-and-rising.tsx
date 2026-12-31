"use client";

import { SundialNumber } from "@/components/ui/some-uiux/sundial-number/sundial-number";

export const title = "Side by side, in other light";
export const flush = true;

const SNOW = [38, 36, 31, 24, 15, 7, 0].map((value, i) => ({ label: i ? `Week ${i}` : "This week", value }));
const RIVER = [2.4, 2.6, 3.1, 3.7, 3.9, 3.4, 2.8].map((value, i) => ({ label: i ? `Week ${i}` : "This week", value, spread: i * 0.12 || undefined }));
const CENTIMETRES = { style: "unit", unit: "centimeter" } as const;
const METRES = { style: "unit", unit: "meter", minimumFractionDigits: 1 } as const;

export default function MeltingAndRisingExample() {
  return (
    <div className="mx-auto grid max-w-4xl gap-4 p-4 sm:grid-cols-2 sm:p-8">
      <SundialNumber label="Snow at the hut" points={SNOW} format={CENTIMETRES} emptyAt={0} defaultIndex={6} color="chart-4" />
      <SundialNumber label="River below it" points={RIVER} format={METRES} domain={[2, 4]} color="var(--muted-foreground)" />
    </div>
  );
}

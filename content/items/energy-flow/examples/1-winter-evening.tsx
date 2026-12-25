"use client";

import { EnergyFlow } from "@/components/ui/some-uiux/energy-flow/energy-flow";
import { dayOf } from "./demo-day";

export const title = "Winter evening on night-rate power";
export const flush = true;

/** Short grey day, heat pump running. The battery fills between 1 and 5 while power is cheap and gives it back at supper. */
const READINGS = dayOf(
  {
    panels: 2.6,
    sun: [8.3, 16.2],
    cloud: 0.35,
    use: [0.9, 0.9, 0.9, 0.9, 1, 1.4, 2.2, 2.8, 2.1, 1.5, 1.2, 1.2, 1.5, 1.3, 1.2, 1.4, 2, 3.2, 3.8, 3.4, 2.6, 2, 1.4, 1],
    battery: { size: 20, power: 4.6, start: 24 },
    cheap: [1, 5],
  },
  18.5,
);

export default function WinterEveningExample() {
  return (
    <div className="mx-auto w-full max-w-4xl p-3 sm:py-8">
      <EnergyFlow className="max-w-none" title="At home" meta="Tuesday 12 January, 1° and overcast" readings={READINGS} defaultSelected="home" hourCycle={12} />
    </div>
  );
}

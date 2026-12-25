"use client";

import { EnergyFlow } from "@/components/ui/some-uiux/energy-flow/energy-flow";
import { dayOf } from "./demo-day";

export const title = "Two panels on a balcony";

/** A flat without a battery: whatever the panels make beyond the fridge goes out to the street. */
const READINGS = dayOf({ panels: 0.8, sun: [6.8, 19.6], cloud: 0.12, use: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.4, 0.9, 0.5, 0.2, 0.2, 0.2, 0.6, 0.3, 0.2, 0.2, 0.3, 0.5, 1.6, 0.9, 0.6, 0.5, 0.4, 0.2] }, 11);

export default function BalconyExample() {
  return <EnergyFlow className="mx-auto" title="Balcony, third floor" meta="Saturday 5 September" readings={READINGS} locale="en-GB" />;
}

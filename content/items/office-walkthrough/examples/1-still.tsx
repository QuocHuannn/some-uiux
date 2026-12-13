"use client";

import { OfficeWalkthrough } from "@/components/ui/some-uiux/office-walkthrough/office-walkthrough";
import { AGENTS, ROOMS, STOPS } from "../data";

export const title = "Still";

export default function StillExample() {
  // What phones, short screens and reduced motion get: the whole floor in its final state and the stops as a list.
  return <OfficeWalkthrough layout="still" as="h3" rooms={ROOMS} agents={AGENTS} stops={STOPS} className="py-4" />;
}

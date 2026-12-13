"use client";

import { ParticleHero } from "@/components/ui/some-uiux/illustrations/particle-hero/particle-hero";

export const title = "Network on a light stage";
export const flush = true;

export default function NetworkLightExample() {
  return (
    <div className="w-full p-4 sm:p-8">
      <ParticleHero scene="network" stage="light" accent="#4f56d3" />
    </div>
  );
}

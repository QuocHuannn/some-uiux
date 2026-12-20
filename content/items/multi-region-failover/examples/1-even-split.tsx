"use client";

import type { CSSProperties } from "react";
import { MultiRegionFailover } from "@/components/ui/some-uiux/multi-region-failover/multi-region-failover";

export const title = "Even split, small fleet";

export default function EvenSplitExample() {
  return (
    <MultiRegionFailover
      className="mx-auto"
      title="Checkout API, two data centres"
      hostname="pay.marlowe-tickets.com"
      rps={920}
      primaryShare={0.5}
      instances={4}
      failing={3}
      latency={[58, 61]}
      nodes={{ clients: { label: "Box office", meta: "Kiosks and app" }, primary: { label: "Lisbon", meta: "dc-1" }, secondary: { label: "Dublin", meta: "dc-2" } }}
      style={{ "--su-failover-accent": "var(--color-violet-600)", "--su-failover-second": "var(--color-cyan-500)" } as CSSProperties}
    />
  );
}

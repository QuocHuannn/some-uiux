"use client";

import { DecisionMatrix, type DecisionCriterion } from "@/components/ui/some-uiux/decision-matrix/decision-matrix";

export const title = "Decision Matrix";

/** Made-up laptops a small team is choosing between. */
interface Laptop {
  id: string;
  name: string;
  line: string;
  price: number;
  warranty: number;
  battery: number;
  weight: number;
  score: number;
  screen: number;
  nits: number;
  refresh: number;
  usbc: number;
  hdmi: boolean;
  ethernet: boolean;
  keyboard: string;
}

const LAPTOPS: Laptop[] = [
  { id: "kestrel", name: "Kestrel 14", line: "Light all-rounder", price: 1290, warranty: 2, battery: 14, weight: 1.32, score: 7810, screen: 14, nits: 500, refresh: 120, usbc: 2, hdmi: true, ethernet: false, keyboard: "Backlit, 1.3 mm travel" },
  { id: "ridge", name: "Ridge 16 Pro", line: "For heavy builds", price: 2140, warranty: 3, battery: 11, weight: 2.05, score: 11420, screen: 16, nits: 600, refresh: 165, usbc: 3, hdmi: true, ethernet: true, keyboard: "Backlit, numeric pad" },
  { id: "pebble", name: "Pebble Air 13", line: "Smallest bag", price: 990, warranty: 1, battery: 17, weight: 1.08, score: 6240, screen: 13.3, nits: 400, refresh: 60, usbc: 2, hdmi: false, ethernet: false, keyboard: "Backlit, 1.0 mm travel" },
  { id: "tern", name: "Tern Book 15", line: "Value pick", price: 1090, warranty: 2, battery: 12, weight: 1.71, score: 7380, screen: 15.6, nits: 350, refresh: 120, usbc: 1, hdmi: true, ethernet: true, keyboard: "Backlit, numeric pad" },
  { id: "atlas", name: "Atlas Studio 16", line: "Colour work", price: 2390, warranty: 3, battery: 13, weight: 1.89, score: 10960, screen: 16, nits: 1000, refresh: 120, usbc: 3, hdmi: true, ethernet: false, keyboard: "Backlit, 1.5 mm travel" },
];

const usd = (v: unknown) => (typeof v === "number" ? `$${v.toLocaleString("en-US")}` : null);

const CRITERIA: DecisionCriterion<Laptop>[] = [
  { id: "price", group: "Cost", label: "Price", hint: "16 GB, 512 GB", value: (l) => l.price, format: usd, better: "lower" },
  { id: "warranty", group: "Cost", label: "Warranty", value: (l) => l.warranty, format: (v) => `${v} ${v === 1 ? "year" : "years"}`, better: "higher" },
  { id: "score", group: "Performance", label: "Build benchmark", hint: "Higher is faster", value: (l) => l.score, better: "higher" },
  { id: "battery", group: "Performance", label: "Battery", hint: "Video playback", value: (l) => l.battery, format: (v) => `${v} h`, better: "higher" },
  { id: "weight", group: "Performance", label: "Weight", value: (l) => l.weight, format: (v) => `${v} kg`, better: "lower" },
  { id: "screen", group: "Display", label: "Size", value: (l) => l.screen, format: (v) => `${v}″` },
  { id: "nits", group: "Display", label: "Brightness", value: (l) => l.nits, format: (v) => `${v} nits`, better: "higher" },
  { id: "refresh", group: "Display", label: "Refresh rate", value: (l) => l.refresh, format: (v) => `${v} Hz`, better: "higher" },
  { id: "usbc", group: "Ports and input", label: "USB-C ports", value: (l) => l.usbc, better: "higher" },
  { id: "hdmi", group: "Ports and input", label: "HDMI", value: (l) => l.hdmi },
  { id: "ethernet", group: "Ports and input", label: "Ethernet", value: (l) => l.ethernet },
  { id: "keyboard", group: "Ports and input", label: "Keyboard", value: (l) => l.keyboard },
];

export default function DecisionMatrixExample() {
  return (
    <DecisionMatrix
      label="Team laptop comparison"
      options={LAPTOPS}
      getId={(l) => l.id}
      getName={(l) => l.name}
      renderHeader={(l) => l.line}
      criteria={CRITERIA}
      defaultColumns={["kestrel", "ridge", "pebble"]}
    />
  );
}

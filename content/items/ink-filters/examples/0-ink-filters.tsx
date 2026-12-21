"use client";

import { useState } from "react";
import { InkFilters } from "@/components/ui/some-uiux/ink-filters/ink-filters";

export const title = "Ink Filters";
export const flush = true;

const TRAITS = [
  { value: "heirloom", label: "Heirloom" },
  { value: "shade", label: "Takes shade" },
  { value: "fast", label: "Under 60 days" },
  { value: "bees", label: "Bee friendly" },
  { value: "pots", label: "Grows in pots" },
];

/** A seed swap's 38 packets with the traits each one has. Generated the same way on every load. */
const PACKETS = Array.from({ length: 38 }, (_, i) => {
  const t = new Set<string>();
  if (i % 3 !== 0) t.add("heirloom");
  if (i % 4 === 1 || i % 7 === 0) t.add("shade");
  if (i < 15 || i % 5 === 2) t.add("fast");
  if (i % 2 === 0 || i > 30) t.add("bees");
  if (i % 6 < 2) t.add("pots");
  return t;
});

export default function InkFiltersExample() {
  const [picked, setPicked] = useState<string[]>([]);
  const count = PACKETS.filter((p) => picked.every((t) => p.has(t))).length;
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-4 px-4 py-12">
      <div>
        <h3 className="text-[15px] font-semibold tracking-tight">Spring seed swap</h3>
        <p className="mt-0.5 text-[13px] text-muted-foreground">Narrow the table to packets you can take home today.</p>
      </div>
      <InkFilters aria-label="Seed traits" options={TRAITS} value={picked} onValueChange={setPicked} count={count} resultsLabel={count === 1 ? "packet" : "packets"} />
    </div>
  );
}

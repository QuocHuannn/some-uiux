"use client";

import { AlignSearch } from "@/components/ui/some-uiux/align-search/align-search";

export const title = "Align Search";
export const flush = true;

const STOPS = [
  ["Harbour Gate", "Ferry"],
  ["Old Harbour", "Line 1"],
  ["Market Hall", "Line 1, 4"],
  ["Harvest Road", "Line 2"],
  ["University North", "Line 2"],
  ["Charlotte Quay", "Line 3"],
  ["North Harbour", "Line 3"],
  ["Botanical Garden", "Line 4"],
  ["Orchard Hill", "Line 4"],
  ["Richard’s Bridge", "Line 5"],
  ["Upper Harlow", "Line 5"],
  ["Central Station", "All lines"],
].map(([label, detail]) => ({ id: label!, label: label!, detail }));

export default function AlignSearchExample() {
  return (
    <div className="mx-auto flex min-h-[380px] w-full max-w-lg items-start px-3 py-8">
      <AlignSearch label="Find a stop" placeholder="Type a few letters" options={STOPS} defaultQuery="har" />
    </div>
  );
}

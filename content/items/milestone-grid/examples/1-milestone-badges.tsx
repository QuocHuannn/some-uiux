"use client";

import { MilestoneBadge, type MilestoneItem } from "@/components/ui/some-uiux/milestone-grid/milestone-grid";

export const title = "Milestone badges";

const PEAK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="m3 19 6.5-11 3.5 6 2-3 6 8Z" />
  </svg>
);

const BADGES: MilestoneItem[] = [
  { id: "a", name: "First summit", icon: PEAK, tier: "gold", earnedAt: "2026-08-30" },
  { id: "b", name: "Ten hikes", icon: PEAK, tier: "silver", progress: { value: 6, goal: 10, unit: "hikes" } },
  { id: "c", name: "Dawn start", icon: PEAK, tier: "bronze", progress: { value: 0, goal: 1, unit: "hike" } },
  { id: "d", name: "Above the clouds", icon: PEAK, secret: true },
];

export default function MilestoneBadgesExample() {
  return (
    <ul className="mx-auto grid w-full max-w-[640px] grid-cols-2 gap-2.5 p-6 sm:grid-cols-4">
      {BADGES.map((m) => (
        <li key={m.id} className="min-w-0">
          <MilestoneBadge milestone={m} />
        </li>
      ))}
    </ul>
  );
}

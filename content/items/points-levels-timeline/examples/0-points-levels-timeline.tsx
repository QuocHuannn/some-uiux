"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { PointsLevelsTimeline, type PointsLevel } from "@/components/ui/some-uiux/points-levels-timeline/points-levels-timeline";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Points Levels Timeline";
export const flush = true;

const g = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

/** Levels for people who improve a project's docs, made up. */
const LEVELS: PointsLevel[] = [
  { id: "seed", name: "Seedling", points: 0, icon: g("M12 20v-7m0 0c0-4 3-6 7-6 0 4-3 6-7 6Zm0 0c0-3-2-5-6-5 0 3 2 5 6 5Z"), description: "Fix a typo or a broken link." },
  { id: "sprout", name: "Sprout", points: 150, icon: g("M12 21V9m0 0c0-4 3-6 7-6 0 4-3 6-7 6Zm0 4c0-3-2.5-5-6.5-5 0 3 2.5 5 6.5 5Z"), description: "Your edits skip the first review.", subLevels: [{ name: "Sprout I", points: 150 }, { name: "Sprout II", points: 350 }] },
  { id: "sapling", name: "Sapling", points: 600, icon: g("M12 21v-5m-6-1h12L12 3Z"), description: "Review other people's edits.", subLevels: [{ name: "Sapling I", points: 600 }, { name: "Sapling II", points: 900 }, { name: "Sapling III", points: 1200 }] },
  { id: "grove", name: "Grove", points: 1600, icon: g("M8 21v-4m8 4v-4M3 17h10L8 6Zm8 0h10L16 6Z"), description: "Plan a section with the maintainers." },
  { id: "old", name: "Old growth", points: 4000, icon: g("M12 21v-6M5 15h14l-3-4h2l-3-4h1.5L12 3 8.5 7H10l-3 4h2Z"), description: "Help decide what the docs cover." },
];

export default function PointsLevelsTimelineExample() {
  const [points, setPoints] = useState(520);
  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-3 px-4 py-8">
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <p className="mb-4 text-[13px] font-medium">Docs contributor levels</p>
        <PointsLevelsTimeline label="Docs contributor levels" levels={LEVELS} points={points} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Earn">
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => setPoints((p) => p + 40)}>
                Review an edit +40
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setPoints((p) => p + 180)}>
                Write a guide +180
              </Button>
            </div>
          </PanelRow>
          <PanelRow label="Start at">
            <div className="flex flex-wrap gap-1.5">
              {[0, 520, 1450, 4200].map((n) => (
                <Button key={n} size="sm" variant="ghost" aria-pressed={points === n} onClick={() => setPoints(n)}>
                  {n.toLocaleString("en-US")} XP
                </Button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

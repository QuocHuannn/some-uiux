"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { LeaderboardPodium, type PodiumEntry } from "@/components/ui/some-uiux/leaderboard-podium/leaderboard-podium";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Leaderboard Podium";
export const flush = true;

/** Pages read in the winter reading challenge, by day of the week. Made up. */
const STANDINGS: Record<string, PodiumEntry[]> = {
  mon: [
    { id: "hana", name: "Hana Okafor", value: 412 },
    { id: "ruben", name: "Rubén Castell", value: 389 },
    { id: "mira", name: "Mira Lindqvist", value: 371 },
    { id: "tomas", name: "Tomás Reyes", value: 340 },
  ],
  wed: [
    { id: "hana", name: "Hana Okafor", value: 498 },
    { id: "ruben", name: "Rubén Castell", value: 534 },
    { id: "mira", name: "Mira Lindqvist", value: 455 },
    { id: "tomas", name: "Tomás Reyes", value: 467 },
  ],
  fri: [
    { id: "hana", name: "Hana Okafor", value: 611 },
    { id: "ruben", name: "Rubén Castell", value: 611 },
    { id: "mira", name: "Mira Lindqvist", value: 640 },
    { id: "tomas", name: "Tomás Reyes", value: 552 },
  ],
};

const DAYS = [
  { value: "mon", label: "Monday" },
  { value: "wed", label: "Wednesday" },
  { value: "fri", label: "Friday" },
];
const YOU = [
  { value: "below", label: "Below" },
  { value: "podium", label: "On it" },
  { value: "off", label: "Off" },
];
const SIZES = [
  { value: "md", label: "Page" },
  { value: "sm", label: "Card" },
];

export default function LeaderboardPodiumExample() {
  const [day, setDay] = useState("mon");
  const [you, setYou] = useState("below");
  const [size, setSize] = useState("md");
  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-3 px-4 py-8">
      <div className={size === "sm" ? "mx-auto w-full max-w-[300px] rounded-xl border border-border bg-card p-4" : "rounded-xl border border-border bg-card p-5"}>
        <p className="text-[13px] font-medium">Winter reading challenge</p>
        <p className="mb-5 text-[12px] text-muted-foreground">Pages read so far, updated each evening</p>
        <LeaderboardPodium
          label="Top readers"
          entries={STANDINGS[day]!}
          unit="pages"
          size={size as "sm" | "md"}
          highlight={you === "podium" ? "mira" : undefined}
          you={you === "below" ? { rank: 9, value: 268, total: 64, name: "Ines Park", note: "Your best week yet." } : undefined}
        />
      </div>
      <p className="text-[12.5px] text-muted-foreground">Step through the week: readers glide to their new plinth, and a tie on Friday shares second place.</p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Standings">
            <SegmentedControl aria-label="Standings" size="sm" options={DAYS} value={day} onValueChange={setDay} />
          </PanelRow>
          <PanelRow label="Your place">
            <SegmentedControl aria-label="Your place" size="sm" options={YOU} value={you} onValueChange={setYou} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" options={SIZES} value={size} onValueChange={setSize} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

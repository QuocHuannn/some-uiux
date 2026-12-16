"use client";

import { useState } from "react";
import { RaceBarChart, type RaceFrame } from "@/components/ui/some-uiux/race-bar-chart/race-bar-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Controlled, by quarter";

const REGIONS = [
  { id: "north", label: "Northern hub" },
  { id: "coast", label: "Coastal hub" },
  { id: "valley", label: "Valley hub" },
  { id: "metro", label: "Metro hub" },
  { id: "harbor", label: "Harbor hub" },
];
/** Seats sold per quarter (not cumulative), so the leader can lose its place. */
const QUARTERS: RaceFrame[] = [
  { period: "Q1 2025", values: { north: 420, coast: 380, valley: 210, metro: 515, harbor: 160 } },
  { period: "Q2 2025", values: { north: 460, coast: 455, valley: 260, metro: 490, harbor: 240 } },
  { period: "Q3 2025", values: { north: 445, coast: 530, valley: 335, metro: 470, harbor: 310 } },
  { period: "Q4 2025", values: { north: 510, coast: 560, valley: 405, metro: 480, harbor: 380 } },
  { period: "Q1 2026", values: { north: 495, coast: 545, valley: 470, metro: 455, harbor: 470 } },
  { period: "Q2 2026", values: { north: 520, coast: 590, valley: 560, metro: 470, harbor: 610 } },
];

export default function ControlledQuarters() {
  const [frame, setFrame] = useState(0);
  return (
    <div className="w-full max-w-[560px]">
      <Card>
        <CardHeader>
          <CardTitle>Seats sold by hub</CardTitle>
          <CardDescription>Each quarter on its own. The quarter picker and the timeline drive the same frame.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <SegmentedControl
            aria-label="Quarter"
            size="sm"
            value={String(frame)}
            onValueChange={(v) => setFrame(Number(v))}
            options={QUARTERS.map((q, i) => ({ value: String(i), label: q.period.replace(" 20", " ’") }))}
            className="w-full"
          />
          <RaceBarChart label="Seats sold per quarter by hub" items={REGIONS} frames={QUARTERS} frame={frame} onFrameChange={setFrame} autoPlay={false} frameDuration={1000} loop totalLabel="Seats" />
        </CardContent>
      </Card>
    </div>
  );
}

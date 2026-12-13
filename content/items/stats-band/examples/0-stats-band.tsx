"use client";

import { useState } from "react";
import { StatsBand, type Stat } from "@/components/ui/some-uiux/blocks/marketing/stats-band";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Stats Band";
export const flush = true;

type Tone = "plain" | "card" | "divided";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const UPTIME = Array.from({ length: 30 }, (_, i) => (i === 3 || i === 13 ? 99.2 : i === 9 ? 99.7 : 100));

const STATS: Stat[] = [
  { value: 12_400_000, label: "agent runs this month", format: { notation: "compact", maximumFractionDigits: 1 }, visual: { kind: "trend", values: [3, 4, 4, 6, 5, 7, 8, 8, 9, 11, 10, 12] }, context: "Up 38% on last month, across 2,100 teams." },
  { value: 99.98, label: "uptime, last 30 days", suffix: "%", format: { minimumFractionDigits: 2, maximumFractionDigits: 2 }, visual: { kind: "bars", values: UPTIME }, context: "Two short degradations, both under 20 minutes." },
  { value: 142, label: "p50 time to first token", suffix: " ms", visual: { kind: "distribution", bins: [1, 4, 10, 17, 11, 6, 3, 1, 1], marker: 3 / 8 }, context: "Measured at the edge; p95 is 410 ms." },
  { value: 14, label: "regions", visual: { kind: "trend", values: [6, 6, 7, 8, 8.5, 9.5, 10, 10.5, 11.5, 12, 13, 14] }, context: "Runs stay in the region you pick." },
];

export default function StatsBandExample() {
  const [tone, setTone] = useState<Tone>("divided");
  const [count, setCount] = useState<"3" | "4">("4");
  const [visuals, setVisuals] = useState(true);
  const stats = STATS.slice(0, Number(count)).map((s) => (visuals ? s : { ...s, visual: undefined }));
  return (
    <>
      <StatsBand tone={tone} stats={stats} footnote="Demo numbers for a fictional product. Hover or focus a number for its context." />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tone">
            <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={(v) => setTone(v as Tone)} options={[{ value: "plain", label: "Plain" }, { value: "card", label: "Card" }, { value: "divided", label: "Divided" }]} />
          </PanelRow>
          <PanelRow label="Count">
            <SegmentedControl aria-label="Count" size="sm" value={count} onValueChange={(v) => setCount(v as "3" | "4")} options={[{ value: "3", label: "3 stats" }, { value: "4", label: "4 stats" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={visuals} icon={visuals ? <Check /> : undefined} className={visuals ? PRESSED : UNPRESSED} onClick={() => setVisuals((v) => !v)}>
            Visuals
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

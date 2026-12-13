"use client";

import { useMemo, useState } from "react";
import { ActivityTerrain, type ActivityDay } from "@/components/ui/some-uiux/activity-terrain/activity-terrain";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Activity Terrain";

/** Agent runs per day, seeded so server and client draw the same board: busy weekdays, quiet weekends, a few launch weeks. */
function runsPerDay(weeks: number): number[] {
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const weekend = i % 7 >= 5;
    const season = 0.55 + 0.45 * Math.sin(i / 23);
    const launch = rnd() > 0.84 ? 2.3 : 1;
    if (rnd() < (weekend ? 0.5 : 0.1)) return 0;
    return Math.round((weekend ? 14 : 42) * season * launch * rnd());
  });
}

const RANGES = [
  { value: "13", label: "13 weeks" },
  { value: "26", label: "26 weeks" },
  { value: "52", label: "52 weeks" },
];
const COLOURS = [
  { value: "chart-1", label: "Chart 1" },
  { value: "chart-3", label: "Chart 3" },
  { value: "chart-4", label: "Chart 4" },
];
const dayText = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

export default function ActivityTerrainExample() {
  const [range, setRange] = useState("26");
  const [colour, setColour] = useState("chart-1");
  const [picked, setPicked] = useState<ActivityDay | null>(null);
  const data = useMemo(() => runsPerDay(Number(range)), [range]);

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-3">
      <ActivityTerrain title="Agent runs" unit={["run", "runs"]} data={data} endDate="2026-12-06" color={colour} onDaySelect={setPicked} />
      <p className="min-h-5 text-[13px] text-muted-foreground" aria-live="polite">
        {picked ? `Opened ${dayText.format(new Date(`${picked.date}T00:00:00Z`))}: ${picked.value} ${picked.value === 1 ? "run" : "runs"}` : "Click a day, or focus the chart and press Enter, to open it."}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Range">
            <SegmentedControl aria-label="Range" size="sm" value={range} onValueChange={setRange} options={RANGES} />
          </PanelRow>
          <PanelRow label="Colour">
            <SegmentedControl aria-label="Colour" size="sm" value={colour} onValueChange={setColour} options={COLOURS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

"use client";

import { useState } from "react";
import { LineReplay, type ReplayMoment, type ReplayPoint } from "@/components/ui/some-uiux/line-replay/line-replay";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

/** Uneven points (a gap over lunch), moments that sit between points, one at the very start and one at the very end. */
const UNEVEN: ReplayPoint[] = [
  { time: 480, value: 12, baseline: 10 },
  { time: 495, value: 30, baseline: 14 },
  { time: 540, value: 44, baseline: 22 },
  { time: 600, value: 41, baseline: 30 },
  { time: 780, value: 18, baseline: 26 },
  { time: 800, value: 58, baseline: 24 },
  { time: 960, value: 36, baseline: 20 },
];
const MOMENTS: ReplayMoment[] = [
  { id: "open", time: 480, title: "Doors open", kind: "milestone" },
  { id: "talk", time: 512, title: "A keynote with a deliberately long title that has to wrap inside the moments list", detail: "And a detail line that is also on the long side", kind: "launch" },
  { id: "close", time: 960, title: "Doors close", kind: "milestone" },
];

export default function LineReplayEdgeCases() {
  const [data, setData] = useState("uneven");
  return (
    <>
      <div className="mx-auto w-full max-w-[1120px] p-4 sm:p-6">
        <LineReplay key={data} title="Visitors at the booth" data={data === "uneven" ? UNEVEN : []} moments={data === "uneven" ? MOMENTS : []} seriesLabel="Today" baselineLabel="Yesterday" valueLabel="Visitors" duration={8} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={data}
              onValueChange={setData}
              options={[
                { value: "uneven", label: "Uneven points" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

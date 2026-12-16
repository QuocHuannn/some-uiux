"use client";

import { useState } from "react";
import { RetentionExplorer, type RetentionSegment, type RetentionView } from "@/components/ui/some-uiux/retention-explorer/retention-explorer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Weekly cohorts, view kept by the page";

// Eight weekly cohorts of a mobile app, eight weeks deep; one segment, so there is no segment switch.
const WEEKS: RetentionSegment[] = [
  {
    id: "all",
    label: "All installs",
    cohorts: ["Oct 5", "Oct 12", "Oct 19", "Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23"].map((label, i) => {
      const size = 2_400 + ((i * 397) % 900);
      return { label, size, retained: Array.from({ length: 8 - i }, (_, w) => Math.round(size * (0.18 + 0.34 * Math.exp(-w / 1.6) + i * 0.006))) };
    }),
  },
];

export default function RetentionExplorerWeekly() {
  const [view, setView] = useState<RetentionView>("curves");
  return (
    <>
      <div className="mx-auto w-full max-w-[760px] p-4 sm:p-6">
        <RetentionExplorer segments={WEEKS} view={view} onViewChange={setView} periodLabel="Week" highlights={[1, 4]} unit="installs" title="Install retention" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="View">
            <SegmentedControl
              aria-label="View from outside"
              size="sm"
              value={view}
              onValueChange={(v) => setView(v as RetentionView)}
              options={[
                { value: "heatmap", label: "Heatmap" },
                { value: "curves", label: "Curves" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

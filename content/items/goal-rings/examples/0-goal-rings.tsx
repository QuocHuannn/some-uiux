"use client";

import { useState } from "react";
import { GoalRings, type GoalRing } from "@/components/ui/some-uiux/blocks/analytics/goal-rings";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Goal Rings";

const DAYS: Record<"today" | "yesterday", { date: string; goals: GoalRing[] }> = {
  today: {
    date: "Tuesday, Nov 17",
    goals: [
      { label: "Reviews", value: 420, goal: 600, unit: "runs" },
      { label: "Evals", value: 45, goal: 30, unit: "min" },
      { label: "Deploys", value: 11, goal: 12, unit: "deploys" },
    ],
  },
  yesterday: {
    date: "Monday, Nov 16",
    goals: [
      { label: "Reviews", value: 534, goal: 600, unit: "runs" },
      { label: "Evals", value: 22, goal: 30, unit: "min" },
      { label: "Deploys", value: 7, goal: 12, unit: "deploys" },
    ],
  },
};

export default function Example() {
  const [day, setDay] = useState<"today" | "yesterday">("today");
  return (
    <>
      <div className="max-w-[560px] p-3 sm:p-4">
        <GoalRings title="Team goals" description={DAYS[day].date} goals={DAYS[day].goals} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Day">
            <SegmentedControl
              aria-label="Day"
              size="sm"
              value={day}
              onValueChange={(v) => setDay(v as "today" | "yesterday")}
              options={[
                { value: "today", label: "Today" },
                { value: "yesterday", label: "Yesterday" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

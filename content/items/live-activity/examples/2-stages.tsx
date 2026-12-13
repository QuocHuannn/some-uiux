"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ActivityProgress, type ActivityStage } from "@/components/ui/some-uiux/live-activity/live-activity";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Stages";

const icon = (path: React.ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
);
const STAGES: ActivityStage[] = [
  { id: "plan", label: "Plan", icon: icon(<path d="M3 4.5h10M3 8h10M3 11.5h6" />) },
  { id: "tools", label: "Tools", icon: icon(<path d="M10.5 2.5a3.2 3.2 0 0 0-3 4.3L2.7 11.6a1.4 1.4 0 0 0 2 2l4.8-4.8a3.2 3.2 0 0 0 4.3-3l-2 2-1.7-.3-.3-1.7z" />) },
  { id: "answer", label: "Answer", icon: icon(<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" />) },
];
const BOLT = icon(<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />);

export default function StagesExample() {
  const [stage, setStage] = useState("1");
  const n = Number(stage);
  return (
    <>
      <div className="flex min-h-56 items-start justify-center py-6">
        <ActivityProgress title="Support answer" leading={BOLT} stages={STAGES} current={Math.min(n, 2)} finished={n === 3} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Stage">
            <SegmentedControl aria-label="Stage" size="sm" value={stage} onValueChange={setStage} options={["0", "1", "2", "3"].map((v) => ({ value: v, label: v }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

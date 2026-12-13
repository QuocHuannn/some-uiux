"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { RunProgressActivity, type RunStage } from "@/components/ui/some-uiux/agent-activities/agent-activities";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Agent Activities";

const STEP: Record<RunStage, string> = { plan: "Reading the ticket", tools: "Searching the help centre", answer: "Writing the reply" };

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function AgentActivitiesExample() {
  const [stage, setStage] = useState<RunStage>("tools");
  const [needs, setNeeds] = useState(true);
  return (
    <>
      <div className="flex min-h-60 items-center justify-center py-8 sm:[zoom:1.3]">
        <div className="w-full max-w-sm">
          <RunProgressActivity agent="triage-bot" icon={toolIcon("Huddle")} stage={stage} step={STEP[stage]} approval={needs ? "Refund order #4821 (EUR 39)?" : undefined} onApprove={() => setNeeds(false)} onChat={() => {}} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Stage">
            <SegmentedControl aria-label="Stage" size="sm" value={stage} onValueChange={(v) => setStage(v as RunStage)} options={[{ value: "plan", label: "Plan" }, { value: "tools", label: "Tools" }, { value: "answer", label: "Answer" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={needs ? <Check /> : undefined} className={needs ? PRESSED : UNPRESSED} aria-pressed={needs} onClick={() => setNeeds(!needs)}>
            Needs approval
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

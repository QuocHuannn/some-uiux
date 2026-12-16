"use client";

import { useState } from "react";
import { JourneyFlow, type JourneyLink, type JourneyNode, type JourneyStage } from "@/components/ui/some-uiux/journey-flow/journey-flow";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

// Three stages, one segment (no switch), a step nobody reaches, a tiny flow next to a huge one, and long labels.
const STAGES: JourneyStage[] = [
  { id: "a", label: "Opened the onboarding email sequence" },
  { id: "b", label: "Second step" },
  { id: "c", label: "Result" },
];
const NODES: JourneyNode[] = [
  { id: "open", label: "Opened the welcome email on a phone", stage: "a" },
  { id: "click", label: "Clicked through", stage: "b" },
  { id: "ignore", label: "Ignored", stage: "b", kind: "drop" },
  { id: "never", label: "Replied by post", stage: "b" },
  { id: "booked", label: "Booked a call with the onboarding team", stage: "c", kind: "goal" },
  { id: "none", label: "No call", stage: "c", kind: "drop" },
];
const LINKS: JourneyLink[] = [
  { source: "open", target: "click", values: { all: 412 } },
  { source: "open", target: "ignore", values: { all: 98_200 } },
  { source: "open", target: "never", values: { all: 0 } },
  { source: "click", target: "booked", values: { all: 3 } },
  { source: "click", target: "none", values: { all: 409 } },
];

export default function JourneyFlowEdgeCases() {
  const [data, setData] = useState("odd");
  return (
    <>
      <div className="mx-auto w-full max-w-[1000px] p-4 sm:p-6">
        <JourneyFlow key={data} stages={STAGES} nodes={data === "odd" ? NODES : []} links={data === "odd" ? LINKS : []} segments={[{ id: "all", label: "Everyone" }]} unit="recipients" />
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
                { value: "odd", label: "Lopsided, long labels" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

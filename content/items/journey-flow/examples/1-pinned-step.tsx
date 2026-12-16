"use client";

import { useState } from "react";
import { JourneyFlow } from "@/components/ui/some-uiux/journey-flow/journey-flow";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { LINKS, NODES, SEGMENTS, STAGES } from "./demo-data";

export const title = "Pinned step kept by the page";

export default function JourneyFlowPinned() {
  const [step, setStep] = useState<string | null>("built");
  const [segment, setSegment] = useState("partners");
  return (
    <>
      <div className="mx-auto w-full max-w-[1000px] p-4 sm:p-6">
        <JourneyFlow stages={STAGES} nodes={NODES} links={LINKS} segments={SEGMENTS} segment={segment} onSegmentChange={setSegment} selected={step} onSelectedChange={setStep} unit="visitors" title="Trial paths by source" />
        <p className="mt-3 text-[13px] text-muted-foreground">
          Pinned: <span className="font-medium text-foreground">{step ?? "nothing"}</span>
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Step">
            <SegmentedControl
              aria-label="Step from outside"
              size="sm"
              value={step ?? "none"}
              onValueChange={(v) => setStep(v === "none" ? null : v)}
              options={[
                { value: "none", label: "None" },
                { value: "trial", label: "Trial" },
                { value: "built", label: "Published" },
                { value: "solo", label: "Alone" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

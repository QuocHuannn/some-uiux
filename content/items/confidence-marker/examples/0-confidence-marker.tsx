"use client";

import { useState } from "react";
import { ConfidenceMarker, type ConfidenceClaim } from "@/components/ui/some-uiux/confidence-marker/confidence-marker";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Confidence Marker";

const CLAIMS: ConfidenceClaim[] = [
  { id: "c1", text: "Moving the webhook workers to the Frankfurt region cut median delivery time from 410 ms to 160 ms for European customers. ", confidence: "grounded", basis: "Delivery dashboard, last 14 days, EU endpoints only." },
  { id: "c2", text: "Customers in the US should see no change, ", confidence: "inferred", basis: "Their traffic still goes to the Virginia workers; nothing on that path moved." },
  { id: "c3", text: "since the retry queue stays where it is." },
  { id: "c4", text: "The move also keeps EU payloads inside the EU, which the data processing agreement asks for. ", confidence: "grounded", basis: "Data processing agreement, section 4.2: storage and processing location.", paragraph: true },
  { id: "c5", text: "Costs should rise by about 6% a month ", confidence: "inferred", basis: "Estimated from the Frankfurt price list and last month's volume; no invoice yet." },
  { id: "c6", text: "and the failover drill could take twice as long, ", confidence: "uncertain", basis: "No drill has been run since the move. This is a guess from the extra region." },
  { id: "c7", text: "so it is worth booking one before the next release." },
];

export default function Example() {
  const [legend, setLegend] = useState("shown");
  return (
    <>
      <div className="mx-auto w-full max-w-2xl px-1 py-8 sm:px-4">
        <p className="mb-3 text-[15px] font-semibold">What changed after the webhook move?</p>
        <ConfidenceMarker claims={CLAIMS} legend={legend === "shown"} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Legend">
            <SegmentedControl
              size="sm"
              aria-label="Legend"
              value={legend}
              onValueChange={setLegend}
              options={[
                { value: "shown", label: "Shown" },
                { value: "hidden", label: "Hidden" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

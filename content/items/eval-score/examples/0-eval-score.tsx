"use client";

import { useState } from "react";
import { EvalScore, type EvalRun } from "@/components/ui/some-uiux/blocks/analytics/eval-score";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Eval Score";

const crit = (accuracy: number, grounded: number, latency: number) => [
  { label: "Accuracy", note: "Matches the reference answer", score: accuracy, max: 50 },
  { label: "Groundedness", note: "Claims are backed by the sources", score: grounded, max: 30 },
  { label: "Latency", note: "Median answer under 2 seconds", score: latency, max: 20 },
];

const RUNS: EvalRun[] = [
  { label: "Run 11", date: "Nov 4", criteria: crit(38, 21, 14) },
  { label: "Run 12", date: "Nov 8", criteria: crit(43, 24, 17) },
  { label: "Run 13", date: "Nov 11", criteria: crit(46, 27, 18) },
  { label: "Run 14", date: "Nov 14", criteria: crit(49, 29, 20) },
];

export default function Example() {
  const [shape, setShape] = useState<"arc" | "ring">("arc");
  return (
    <>
      <div className="max-w-[520px] p-3 sm:p-4">
        <EvalScore title="Support agent eval" description="Held-out set, 240 questions" runs={RUNS} shape={shape} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={shape}
              onValueChange={(v) => setShape(v as "arc" | "ring")}
              options={[
                { value: "arc", label: "Arc" },
                { value: "ring", label: "Ring" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

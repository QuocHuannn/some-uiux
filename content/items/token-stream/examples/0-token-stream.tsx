"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TokenStream } from "@/components/ui/some-uiux/text-animation/token-stream";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Token Stream";
export const flush = true;

const REPLY =
  "I checked the three failing tests. Two come from a stale fixture, so I regenerated it. The third is a real bug: the retry loop never resets its counter. I opened a fix in #482.";
const SPEEDS = { standard: 32, fast: 90 } as const;
type Model = keyof typeof SPEEDS;

export default function TokenStreamExample() {
  const [model, setModel] = useState<Model>("standard");
  const [run, setRun] = useState(0);

  return (
    <div className="mx-auto max-w-[624px] px-6 py-10 text-[15px] leading-relaxed">
      <TokenStream key={`${model}-${run}`} text={REPLY} speed={SPEEDS[model]} startComplete={run === 0} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Model">
            <SegmentedControl
              size="sm"
              aria-label="Model"
              value={model}
              onValueChange={(v) => {
                setModel(v as Model);
                setRun((r) => r + 1);
              }}
              options={[
                { value: "standard", label: "Standard" },
                { value: "fast", label: "Fast" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

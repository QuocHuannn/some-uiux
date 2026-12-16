"use client";

import { useState } from "react";
import { PromptCache } from "@/components/ui/some-uiux/prompt-cache/prompt-cache";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Prompt Cache";

export default function PromptCacheExample() {
  const [speed, setSpeed] = useState("1");
  const [ttl, setTtl] = useState("300");
  return (
    <>
      <PromptCache key={ttl} className="mx-auto" speed={Number(speed)} ttl={Number(ttl)} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Cache lifetime">
            <SegmentedControl
              aria-label="Cache lifetime"
              size="sm"
              value={ttl}
              onValueChange={setTtl}
              options={[
                { value: "300", label: "5 minutes" },
                { value: "40", label: "40 seconds" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={setSpeed}
              options={[
                { value: "0.5", label: "0.5×" },
                { value: "1", label: "1×" },
                { value: "2", label: "2×" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

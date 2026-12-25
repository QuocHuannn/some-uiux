"use client";

import { useState } from "react";
import { defaultFirstToken, PromptCache, SAMPLE_MODEL, SAMPLE_SEGMENTS } from "@/components/ui/some-uiux/prompt-cache/prompt-cache";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function PromptCacheEdgeCases() {
  const [kind, setKind] = useState("expire");
  return (
    <>
      {kind === "expire" && (
        <PromptCache
          key="expire"
          className="mx-auto"
          segments={SAMPLE_SEGMENTS}
          model={SAMPLE_MODEL}
          firstToken={defaultFirstToken}
          ttl={60}
          loop={false}
          requests={[
            { message: "Where is the refund form?", tokens: 120 },
            { message: "Can I change the delivery address?", tokens: 160, gap: 25 },
            { message: "Is the store open on public holidays?", tokens: 140, gap: 90 },
          ]}
        />
      )}
      {kind === "single" && <PromptCache key="single" className="mx-auto" segments={SAMPLE_SEGMENTS} model={SAMPLE_MODEL} firstToken={defaultFirstToken} changeSegment={null} requests={[{ message: "Summarize the handbook", tokens: 400 }]} />}
      {kind === "paused" && <PromptCache key="paused" className="mx-auto" autoPlay={false} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "expire", label: "Expires between requests" },
                { value: "single", label: "One request, no edit" },
                { value: "paused", label: "Waits for play" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

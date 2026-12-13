"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { VectorSearch, type VectorStage } from "@/components/ui/some-uiux/illustrations/vector-search/vector-search";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const title = "Vector Search";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="-ml-0.5" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function VectorSearchExample() {
  const [stage, setStage] = useState<VectorStage>("rank");
  const [autoplay, setAutoplay] = useState(true);

  return (
    <>
      <div className="flex w-full flex-col items-center py-2">
        <VectorSearch stage={stage} onStage={setStage} autoplay={autoplay} tabs={false} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Stage">
            <SegmentedControl
              aria-label="Stage"
              size="sm"
              value={stage}
              onValueChange={(v) => setStage(v as VectorStage)}
              options={[
                { value: "embed", label: "Embed" },
                { value: "index", label: "Index" },
                { value: "query", label: "Query" },
                { value: "rank", label: "Rank" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={autoplay} icon={autoplay ? <Check /> : undefined} className={autoplay ? PRESSED : "px-2.5 bg-transparent text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]"} onClick={() => setAutoplay((a) => !a)}>
            Autoplay
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

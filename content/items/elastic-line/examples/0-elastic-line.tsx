"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ElasticLine, type ElasticLineHandle } from "@/components/ui/some-uiux/elastic-line/elastic-line";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Elastic Line";

const TENSIONS = {
  loose: { stiffness: 320, damping: 7, rest: 0.05 },
  taut: { stiffness: 900, damping: 22, rest: 0.05 },
};

export default function ElasticLineExample() {
  const [tension, setTension] = useState<keyof typeof TENSIONS>("loose");
  const line = useRef<ElasticLineHandle>(null);

  return (
    <>
      <div className="flex flex-col px-6 pt-12 pb-10 sm:px-10">
        <p className="text-[13px] font-medium tracking-[0.08em] text-muted-foreground uppercase">Issue 07 · Spring</p>
        <h3 className="mt-2 max-w-[18ch] text-[30px] leading-[1.1] font-semibold tracking-tight sm:text-[40px]">Small tools for slow afternoons</h3>
        <ElasticLine ref={line} spring={TENSIONS[tension]} className="my-2 h-28 text-foreground/40" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-[44ch] text-[15px] text-muted-foreground">Bring the pointer to the line and pull it. Let go, or pull too far, and it twangs back. A quick swipe plucks it; on a phone, tap near it.</p>
          <Button variant="secondary" size="sm" onClick={() => line.current?.pluck(0.35, 30)}>
            Pluck
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tension">
            <SegmentedControl
              aria-label="Tension"
              size="sm"
              value={tension}
              onValueChange={(v) => setTension(v as keyof typeof TENSIONS)}
              options={[
                { value: "loose", label: "Loose" },
                { value: "taut", label: "Taut" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { FunnelChart, conversion, type FunnelStep } from "@/components/ui/some-uiux/blocks/analytics/funnel-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Funnel Chart";

const STEPS: FunnelStep[] = [
  { label: "Created a workspace", n: 6240 },
  { label: "Invited a teammate", n: 4980 },
  { label: "Connected a data source", n: 2710 },
  { label: "Shared a first report", n: 2050 },
];

export default function Example() {
  const [note, setNote] = useState<"share" | "step">("share");
  return (
    <>
      <div className="mx-auto w-full max-w-[460px] p-3 sm:p-4">
        <div className="rounded-2xl border border-border bg-card px-5 py-4 shadow-xs">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[14px] font-semibold tracking-tight">Activation, last 30 days</h3>
            <span className="text-[12.5px] text-muted-foreground tabular-nums">{conversion(STEPS)}% end to end</span>
          </div>
          <FunnelChart steps={STEPS} note={note} className="mt-1" />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Note">
            <SegmentedControl
              aria-label="Note"
              size="sm"
              value={note}
              onValueChange={(v) => setNote(v as "share" | "step")}
              options={[
                { value: "share", label: "Share of first" },
                { value: "step", label: "Step before" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

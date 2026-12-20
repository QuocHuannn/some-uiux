"use client";

import { useState } from "react";
import { DotMorphStatus, type DotMorphPhase } from "@/components/ui/some-uiux/dot-morph-status/dot-morph-status";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Three heights, a toolbar and a narrow column";
export const flush = true;

const LONG: Partial<Record<DotMorphPhase, string>> = {
  thinking: "Comparing three supplier quotes for the cold-room compressor",
  working: "Drafting the purchase order for the cold-room compressor",
  waiting: "Approve a spend above the monthly limit of €2,000",
  failed: "The supplier portal refused the purchase order",
  done: "Purchase order sent to the supplier for signature",
};

export default function SizesAndSurfacesExample() {
  const [phase, setPhase] = useState<DotMorphPhase>("working");
  return (
    <>
      <div className="grid gap-8 px-5 py-10 sm:px-10">
        <div className="flex flex-wrap items-center gap-3">
          {/* Five pills show the same status here, so only one of them reads it out. */}
          <DotMorphStatus status={phase} size="sm" announce={false} />
          <DotMorphStatus status={phase} size="md" />
          <DotMorphStatus status={phase} size="lg" announce={false} />
        </div>
        <div className="flex items-center gap-2 rounded-xl border bg-muted/40 p-1.5">
          <span className="px-2 text-[13px] font-medium">Weekly stock check</span>
          <span aria-hidden="true" className="h-4 w-px bg-border" />
          <DotMorphStatus status={phase} variant="flat" size="sm" side="end" detail={phase === "working" ? "14 of 52" : undefined} announce={false} />
        </div>
        <div className="grid max-w-[300px] gap-2">
          <p className="text-[12.5px] text-muted-foreground">In a 300px column, a long label ends in an ellipsis and the pill never outgrows it:</p>
          <DotMorphStatus status={phase} labels={LONG} announce={false} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Phase">
            <SegmentedControl
              aria-label="Phase"
              size="sm"
              value={phase}
              onValueChange={(v) => setPhase(v as DotMorphPhase)}
              options={(["idle", "thinking", "working", "waiting", "failed", "done"] as const).map((v) => ({ value: v, label: v[0]?.toUpperCase() + v.slice(1) }))}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

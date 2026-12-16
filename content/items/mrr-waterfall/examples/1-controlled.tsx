"use client";

import { useState } from "react";
import { MrrWaterfall, type MrrBarKey, type MrrUnit } from "@/components/ui/some-uiux/mrr-waterfall/mrr-waterfall";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { PERIODS } from "./demo-data";

export const title = "Controlled, indexed to the opening";

export default function MrrWaterfallControlled() {
  const [unit, setUnit] = useState<MrrUnit>("percent");
  const [bar, setBar] = useState<MrrBarKey>("churn");
  return (
    <>
      <div className="mx-auto w-full max-w-[920px] p-4 sm:p-6">
        <MrrWaterfall periods={PERIODS} defaultPeriod="q4" unit={unit} onUnitChange={setUnit} selected={bar} onSelectedChange={setBar} accountLimit={3} title="Quarterly MRR bridge" />
        <p className="mt-3 text-[13px] text-muted-foreground" aria-live="polite">
          Selected bar: <span className="font-medium text-foreground">{bar}</span>
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Unit">
            <SegmentedControl
              aria-label="Unit from outside"
              size="sm"
              value={unit}
              onValueChange={(v) => setUnit(v as MrrUnit)}
              options={[
                { value: "currency", label: "Amount" },
                { value: "percent", label: "Indexed" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Bar">
            <SegmentedControl
              aria-label="Bar from outside"
              size="sm"
              value={bar}
              onValueChange={(v) => setBar(v as MrrBarKey)}
              options={[
                { value: "start", label: "Open" },
                { value: "new", label: "New" },
                { value: "churn", label: "Lost" },
                { value: "end", label: "Close" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

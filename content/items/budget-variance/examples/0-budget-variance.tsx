"use client";

import { useState } from "react";
import { BudgetVariance } from "@/components/ui/some-uiux/budget-variance/budget-variance";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { DEPARTMENTS, WINDOWS } from "./demo-data";

export const title = "Budget Variance";

const BANDS: Record<string, [number, number]> = { wide: [0.9, 1.1], tight: [0.95, 1.05] };

export default function BudgetVarianceExample() {
  const [band, setBand] = useState("wide");
  return (
    <>
      <div className="mx-auto w-full max-w-[880px] p-4 sm:p-6">
        <BudgetVariance departments={DEPARTMENTS} windows={WINDOWS} defaultExpanded="rnd" tolerance={BANDS[band]} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tolerance">
            <SegmentedControl
              aria-label="Tolerance"
              size="sm"
              value={band}
              onValueChange={setBand}
              options={[
                { value: "wide", label: "90 to 110%" },
                { value: "tight", label: "95 to 105%" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

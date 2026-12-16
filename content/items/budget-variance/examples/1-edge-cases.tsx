"use client";

import { useState } from "react";
import { BudgetVariance, type BudgetDepartment } from "@/components/ui/some-uiux/budget-variance/budget-variance";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const ONE_WINDOW = [{ id: "fy", label: "Fiscal year", caption: "Fiscal year 2026, closed" }];

const LONG: BudgetDepartment[] = [
  {
    id: "infra",
    name: "Infrastructure, reliability and internal developer platform engineering",
    owner: { name: "Marguerite Okonkwo-Lindqvist" },
    lines: [
      { id: "cloud", name: "Reserved and on-demand cloud capacity across three regions, including egress", budget: { fy: 2_400_000 }, actual: { fy: 3_190_000 } },
      { id: "new", name: "Unplanned vendor (no budget set)", budget: { fy: 0 }, actual: { fy: 41_000 } },
      { id: "idle", name: "Cancelled contract", budget: { fy: 120_000 }, actual: { fy: 0 } },
    ],
  },
  {
    id: "exact",
    name: "Facilities",
    lines: [{ id: "rent", name: "Rent", budget: { fy: 960_000 }, actual: { fy: 961_200 } }],
  },
];

export default function BudgetVarianceEdgeCases() {
  const [data, setData] = useState("long");
  return (
    <>
      <div className="mx-auto w-full max-w-[880px] p-4 sm:p-6">
        <BudgetVariance key={data} departments={data === "empty" ? [] : LONG} windows={ONE_WINDOW} defaultExpanded={data === "long" ? "infra" : null} currency="€" title="Annual spend review" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={data}
              onValueChange={setData}
              options={[
                { value: "long", label: "Long and odd" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

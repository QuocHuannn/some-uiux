"use client";

import { useState } from "react";
import { MrrWaterfall, type MrrPeriod } from "@/components/ui/some-uiux/mrr-waterfall/mrr-waterfall";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

// A shrinking quarter in euros: no account count at the start (no logo churn), no reactivation, a movement with no
// listed accounts, and very long names.
const DECLINE: MrrPeriod[] = [
  {
    id: "h1",
    label: "H1",
    caption: "Hardware add-ons, January to June 2026, a period with a long name to check how the caption wraps",
    startLabel: "Jan 1",
    endLabel: "Jun 30",
    startMrr: 84_200,
    movements: [
      { kind: "new", amount: 3_100, count: 9 },
      { kind: "expansion", amount: 1_250, count: 4, accounts: [{ id: "a", name: "Société Coopérative des Transports Régionaux de la Vallée du Rhône et des Alpes", detail: "Added a second depot with its own terminals and service contract", amount: 1_250 }] },
      { kind: "contraction", amount: 6_800, count: 21, accounts: [{ id: "b", name: "Westerhaven Municipal Utilities", detail: "Retired 40 meters", amount: 2_900 }] },
      { kind: "churn", amount: 14_600, count: 12, accounts: [{ id: "c", name: "Brennholt Sägewerk", amount: 9_400 }, { id: "d", name: "Larkspur Hostels", detail: "Sold the chain", amount: 5_200 }] },
    ],
  },
];

// Two months with nothing lost: the quick ratio has nothing to divide by.
const NO_LOSSES: MrrPeriod[] = [
  { id: "a", label: "Launch", caption: "First month after launch", startLabel: "Mar 1", endLabel: "Mar 31", startMrr: 1_200, startAccounts: 14, movements: [{ kind: "new", amount: 2_340, count: 31 }, { kind: "churn", amount: 0, count: 0 }] },
  { id: "b", label: "Month 2", caption: "Second month after launch", startLabel: "Apr 1", endLabel: "Apr 30", startMrr: 3_540, startAccounts: 45, movements: [{ kind: "new", amount: 1_960, count: 22 }, { kind: "churn", amount: 120, count: 2, accounts: [{ id: "x", name: "Tamsin Okafor", detail: "Personal plan", amount: 60 }] }] },
];

export default function MrrWaterfallEdgeCases() {
  const [data, setData] = useState("decline");
  return (
    <>
      <div className="mx-auto w-full max-w-[920px] p-4 sm:p-6">
        <MrrWaterfall key={data} periods={data === "decline" ? DECLINE : data === "growth" ? NO_LOSSES : []} currency={data === "decline" ? "€" : "$"} defaultSelected={data === "decline" ? "new" : undefined} />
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
                { value: "decline", label: "Shrinking, long names" },
                { value: "growth", label: "No losses" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

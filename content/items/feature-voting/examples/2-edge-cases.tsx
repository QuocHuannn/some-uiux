"use client";

import { useState } from "react";
import { FeatureVoting, type FeatureRequest } from "@/components/ui/some-uiux/feature-voting/feature-voting";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { MANY_IDEAS } from "./demo-data";

export const title = "Edge cases";

type Case = "many" | "long" | "empty";

const LONG: FeatureRequest[] = [
  { id: "l1", title: "Let me plan breakfasts, lunches, dinners and snacks separately for every member of a household with different diets, and merge them into one shopping list grouped by aisle", details: "We are five people: one vegetarian, one with a nut allergy, two teenagers who eat everything and a toddler. Right now I keep three separate plans and copy items across by hand every Sunday, which takes most of an hour.", votes: 1204, status: "progress", area: "Planner and shopping list", comments: 386, createdAt: "2026-06-01", trend: 140 },
  { id: "l2", title: "Keep the full product name when importing “Organic stone-ground wholemeal spelt flour (type 1050), 2.5 kg resealable bag”", votes: 1, status: "review", area: "Recipes", comments: 0, createdAt: "2026-12-14", trend: 1 },
];

export default function EdgeCasesExample() {
  const [kase, setKase] = useState<Case>("many");
  return (
    <>
      <div className="mx-auto w-full max-w-[680px] p-4 sm:p-6">
        <div tabIndex={0} role="region" aria-label="Edge case" className="max-h-[560px] overflow-y-auto rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        <FeatureVoting key={kase} defaultRequests={kase === "many" ? MANY_IDEAS : kase === "long" ? LONG : []} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl aria-label="Case" value={kase} onValueChange={(v) => setKase(v as Case)} options={[{ value: "many", label: "Many" }, { value: "long", label: "Long" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

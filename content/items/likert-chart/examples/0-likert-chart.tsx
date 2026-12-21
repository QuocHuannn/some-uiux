"use client";

import { useState } from "react";
import { LikertChart, type LikertQuestion } from "@/components/ui/some-uiux/likert-chart/likert-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Likert Chart";

const AGREE = ["Strongly disagree", "Disagree", "Neither", "Agree", "Strongly agree"];
const COHORTS: Record<string, LikertQuestion[]> = {
  newer: [
    { key: "holds", label: "Placing a hold on a book is quick", counts: [6, 14, 22, 61, 47] },
    { key: "search", label: "Search finds the edition I want", counts: [19, 38, 31, 42, 20] },
    { key: "reminders", label: "Due-date reminders arrive in time", counts: [4, 9, 18, 55, 64] },
    { key: "events", label: "I hear about events early enough to go", counts: [27, 44, 36, 29, 14] },
    { key: "ebooks", label: "Borrowing an e-book works on my reader", counts: [12, 21, 40, 48, 29] },
  ],
  longer: [
    { key: "holds", label: "Placing a hold on a book is quick", counts: [3, 8, 15, 72, 52] },
    { key: "search", label: "Search finds the edition I want", counts: [10, 29, 26, 58, 27] },
    { key: "reminders", label: "Due-date reminders arrive in time", counts: [9, 17, 21, 60, 43] },
    { key: "events", label: "I hear about events early enough to go", counts: [15, 31, 30, 47, 27] },
    { key: "ebooks", label: "Borrowing an e-book works on my reader", counts: [22, 35, 33, 39, 21] },
  ],
};

export default function LikertChartExample() {
  const [cohort, setCohort] = useState("newer");
  const [sort, setSort] = useState<"none" | "positive">("none");
  return (
    <>
      <LikertChart scale={AGREE} data={COHORTS[cohort]!} label="Library app survey" sort={sort} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Members">
            <SegmentedControl
              aria-label="Members"
              size="sm"
              value={cohort}
              onValueChange={setCohort}
              options={[
                { value: "newer", label: "Joined this year" },
                { value: "longer", label: "Longer" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Order">
            <SegmentedControl
              aria-label="Order"
              size="sm"
              value={sort}
              onValueChange={(v) => setSort(v as "none" | "positive")}
              options={[
                { value: "none", label: "As asked" },
                { value: "positive", label: "Most positive" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

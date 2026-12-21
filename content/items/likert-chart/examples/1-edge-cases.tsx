"use client";

import { useState } from "react";
import { LikertChart, type LikertQuestion } from "@/components/ui/some-uiux/likert-chart/likert-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const FOUR = ["Never", "Rarely", "Often", "Always"];
const AR = ["لا أوافق بشدة", "لا أوافق", "محايد", "أوافق", "أوافق بشدة"];
const CASES: Record<string, { scale: string[]; data: LikertQuestion[]; label: string; dir?: "rtl" }> = {
  even: {
    scale: FOUR,
    label: "How often do you cycle to work?",
    data: [
      { key: "a", label: "In spring", counts: [12, 20, 41, 27] },
      { key: "b", label: "In summer", counts: [6, 11, 38, 45] },
      { key: "c", label: "In winter", counts: [44, 31, 18, 7] },
    ],
  },
  rtl: {
    scale: AR,
    label: "استطلاع رضا المستخدمين",
    dir: "rtl",
    data: [
      { key: "a", label: "التطبيق سهل الاستخدام", counts: [5, 12, 20, 48, 35] },
      { key: "b", label: "الإشعارات مفيدة", counts: [18, 30, 25, 20, 7] },
    ],
  },
  one: { scale: ["No", "Unsure", "Yes"], label: "Would you come again?", data: [{ key: "a", label: "Would you come to the next workshop?", counts: [3, 9, 41] }] },
  long: {
    scale: ["Strongly disagree", "Disagree", "Neither", "Agree", "Strongly agree"],
    label: "Volunteer survey",
    data: [
      { key: "a", label: "The shift rota is published far enough in advance that I can plan childcare and travel around it without last-minute changes", counts: [8, 17, 22, 30, 11] },
      { key: "b", label: "Everyone gets a fair turn at the jobs people prefer", counts: [0, 0, 0, 0, 25] },
    ],
  },
  empty: { scale: ["No", "Yes"], label: "No responses", data: [{ key: "a", label: "Nothing in yet", counts: [0, 0] }] },
};
const OPTIONS = [
  { value: "even", label: "Four points" },
  { value: "rtl", label: "Right to left" },
  { value: "one", label: "One question" },
  { value: "long", label: "Long text" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("even");
  const c = CASES[kind]!;
  return (
    <>
      <div dir={c.dir} lang={c.dir ? "ar" : undefined}>
        <LikertChart scale={c.scale} data={c.data} label={c.label} empty="No responses have come in yet" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={kind} onValueChange={setKind} options={OPTIONS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

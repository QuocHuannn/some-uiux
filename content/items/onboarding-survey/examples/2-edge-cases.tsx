"use client";

import { useState } from "react";
import { OnboardingSurvey, type SurveyQuestion } from "@/components/ui/some-uiux/onboarding-survey/onboarding-survey";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const LONG: SurveyQuestion[] = [
  {
    id: "region",
    title: "Which region should your data stay in? This question is long on purpose to show how the title wraps",
    note: "A description that is also longer than usual, to check that it wraps under the title without pushing the options off the card.",
    options: [
      { value: "north", label: "Northern hemisphere data centres with a very long option label", detail: "And an option description that keeps going until it has to truncate" },
      { value: "south", label: "Southern", detail: "Short" },
      { value: "east", label: "East" },
      { value: "west", label: "West", detail: "No icon on any of these" },
      { value: "polar", label: "Polar" },
      { value: "orbit", label: "Low orbit" },
    ],
  },
  { id: "two", title: "Two choices only", options: [{ value: "a", label: "First" }, { value: "b", label: "Second" }] },
];

export default function OnboardingSurveyEdgeCases() {
  const [kind, setKind] = useState("long");
  return (
    <>
      {kind === "long" && <OnboardingSurvey key="long" className="mx-auto" questions={LONG} />}
      {kind === "answered" && <OnboardingSurvey key="answered" className="mx-auto" demo={false} initialAnswers={{ sell: "projects", paid: "card", tax: "no" }} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "long", label: "Long text, six options" },
                { value: "answered", label: "Answers given, no demo" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

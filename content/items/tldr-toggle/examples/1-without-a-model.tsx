"use client";

import { useState } from "react";
import { TldrToggle, type TldrArticle } from "@/components/ui/some-uiux/tldr-toggle/tldr-toggle";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Without a model";

const MEMO: TldrArticle = {
  title: "Greenhouse 3 moves to drip watering in March",
  source: { name: "Allotment committee" },
  date: "Jan 19",
  paragraphs: [
    { id: "why", text: "Hand watering in greenhouse 3 takes two volunteers about 90 minutes every evening from May to September. Last summer three evenings were missed during the heatwave and we lost most of the tomatoes on the east bench." },
    { id: "what", text: "The committee has approved a drip line on a timer for all 14 beds. It costs 410 in parts, paid from the plant sale fund, and runs from the existing tap by the shed." },
    { id: "when", text: "Fitting is planned for the weekend of March 8. We need four people on the Saturday to lay the lines and two on the Sunday to test the timer and check each emitter." },
    { id: "you", text: "Bed holders keep their own hand watering for seedlings. Sign up for the fitting weekend on the board in the shed, or reply to this note." },
  ],
};

export default function WithoutAModelExample() {
  const [text, setText] = useState("memo");
  return (
    <>
      <TldrToggle className="mx-auto" article={text === "memo" ? MEMO : { title: "Draft: spring seed swap", paragraphs: [] }} defaultMode="takeaways" defaultLevel={3} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Text">
            <SegmentedControl
              aria-label="Text to show"
              size="sm"
              value={text}
              onValueChange={setText}
              options={[
                { value: "memo", label: "Committee note" },
                { value: "empty", label: "Nothing written yet" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

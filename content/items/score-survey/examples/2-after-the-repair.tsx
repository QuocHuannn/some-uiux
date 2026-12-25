"use client";

import { useRef, useState } from "react";
import { ScoreSurvey } from "@/components/ui/some-uiux/score-survey/score-survey";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "After the repair";

export default function AfterTheRepairExample() {
  const [link, setLink] = useState("works");
  const works = useRef(true);
  return (
    <>
      <div className="mx-auto min-h-[330px] w-full max-w-md">
        <ScoreSurvey
          question="How does the bike ride now?"
          description="New chain and brake pads, picked up on Tuesday."
          min={1}
          max={5}
          defaultValue={2}
          low="Worse than before"
          high="Like new"
          followUps={[
            { upTo: 3, question: "What is still not right?", placeholder: "It squeaks when I brake" },
            { upTo: 5, question: "Anything you want us to know?" },
          ]}
          thanks={({ score }) => (score <= 3 ? "Thank you. Bring it in any day before six and we will look at it while you wait." : "Good to hear. See you at the spring check.")}
          onSubmit={async () => {
            await new Promise((r) => setTimeout(r, 800));
            if (!works.current) throw new Error("offline");
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Connection">
            <SegmentedControl
              size="sm"
              aria-label="Connection"
              value={link}
              onValueChange={(v) => {
                setLink(v);
                works.current = v === "works";
              }}
              options={[
                { value: "works", label: "Works" },
                { value: "down", label: "Down" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

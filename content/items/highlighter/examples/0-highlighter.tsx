"use client";

import { useState } from "react";
import { Highlighter, type HighlighterAction } from "@/components/ui/some-uiux/highlighter/highlighter";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Highlighter";

const ACTIONS: { value: HighlighterAction; label: string }[] = [
  { value: "highlight", label: "Highlight" },
  { value: "underline", label: "Underline" },
  { value: "circle", label: "Circle" },
  { value: "box", label: "Box" },
  { value: "strike", label: "Strike" },
  { value: "cross", label: "Cross" },
  { value: "bracket", label: "Bracket" },
];

export default function HighlighterExample() {
  const [action, setAction] = useState<HighlighterAction>("highlight");

  return (
    <div className="flex flex-col gap-6 py-8">
      <h3 className="max-w-[24ch] text-[30px] leading-[1.3] font-semibold tracking-tight">
        Review the plan,{" "}
        <Highlighter key={action} action={action} color={action === "highlight" ? undefined : "var(--chart-5)"}>
          not the diff
        </Highlighter>
        .
      </h3>
      <p className="max-w-[60ch] text-[15px] leading-[1.9] text-muted-foreground">
        The agent reads the ticket, writes a <Highlighter action="highlight">short plan you can approve</Highlighter>, and only then touches code. Every change{" "}
        <Highlighter action="underline" delay={300}>
          runs the tests first
        </Highlighter>
        , and anything it is unsure about is{" "}
        <Highlighter action="circle" delay={600} color="var(--chart-5)">
          flagged
        </Highlighter>{" "}
        for you. Gone are the <Highlighter action="strike" delay={900} color="var(--muted-foreground)">late-night rollbacks</Highlighter>.
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Action">
            <SegmentedControl aria-label="Action" size="sm" value={action} onValueChange={(v) => setAction(v as HighlighterAction)} options={ACTIONS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

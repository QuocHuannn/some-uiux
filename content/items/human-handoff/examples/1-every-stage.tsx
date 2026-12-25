"use client";

import { useState } from "react";
import { HumanHandoff, type HandoffEntry, type HandoffStage } from "@/components/ui/some-uiux/human-handoff/human-handoff";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { AGENT, AGENT_CLOSE, AGENT_LINES, BRIEF, OPENING } from "./demo-data";

export const title = "Every stage";

const WITH_CARD: HandoffEntry[] = [...OPENING, { id: "handoff", kind: "handoff" }];
const JOINED: HandoffEntry[] = [...WITH_CARD, ...AGENT_LINES.map((text, i) => ({ id: `g${i}`, author: "human" as const, text, sentAt: "21:45" }))];
const SOLVED: HandoffEntry[] = [...JOINED, { id: "c9", author: "customer", text: "It opened, thank you!", sentAt: "21:47" }, { id: "g9", author: "human", text: AGENT_CLOSE, sentAt: "21:47" }];

const ENTRIES: Record<HandoffStage, HandoffEntry[]> = { ai: OPENING, queued: WITH_CARD, unstaffed: WITH_CARD, joined: JOINED, solved: SOLVED };

export default function EveryStageExample() {
  const [stage, setStage] = useState<HandoffStage>("queued");
  return (
    <>
      <HumanHandoff className="mx-auto" height={520} title="Harbour Stays" subtitle="Guest help, open all night" stage={stage} assistant={{ name: "Lumen Swift 2" }} entries={ENTRIES[stage]} brief={BRIEF} agent={AGENT} queuePosition={2} wait="about 3 min" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Stage">
            <SegmentedControl
              aria-label="Stage"
              size="sm"
              value={stage}
              onValueChange={(v) => setStage(v as HandoffStage)}
              options={[
                { value: "ai", label: "AI" },
                { value: "queued", label: "Queued" },
                { value: "joined", label: "Joined" },
                { value: "solved", label: "Solved" },
                { value: "unstaffed", label: "Nobody free" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

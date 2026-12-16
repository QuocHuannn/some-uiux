"use client";

import { useState } from "react";
import { SankeyChart, type SankeyLink, type SankeyNode } from "@/components/ui/some-uiux/sankey-chart/sankey-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Share trace and particles";

const NODES: SankeyNode[] = [
  { id: "chat", label: "In-app chat" },
  { id: "email", label: "Email" },
  { id: "voice", label: "Phone" },
  { id: "bot", label: "Assistant" },
  { id: "human", label: "Agent" },
  { id: "solved", label: "Solved" },
  { id: "followup", label: "Follow-up" },
];
/** Support conversations in a month: channel, who answered first, outcome. Two months to switch between. */
const MONTHS: Record<string, SankeyLink[]> = {
  oct: [
    { source: "chat", target: "bot", value: 4120 },
    { source: "chat", target: "human", value: 1310 },
    { source: "email", target: "bot", value: 1450 },
    { source: "email", target: "human", value: 1980 },
    { source: "voice", target: "human", value: 940 },
    { source: "bot", target: "solved", value: 3880 },
    { source: "bot", target: "followup", value: 1690 },
    { source: "human", target: "solved", value: 3360 },
    { source: "human", target: "followup", value: 870 },
  ],
  nov: [
    { source: "chat", target: "bot", value: 5260 },
    { source: "chat", target: "human", value: 980 },
    { source: "email", target: "bot", value: 2140 },
    { source: "email", target: "human", value: 1420 },
    { source: "voice", target: "human", value: 860 },
    { source: "bot", target: "solved", value: 5490 },
    { source: "bot", target: "followup", value: 1910 },
    { source: "human", target: "solved", value: 2750 },
    { source: "human", target: "followup", value: 510 },
  ],
};

export default function SankeyShareExample() {
  const [month, setMonth] = useState("nov");
  const [trace, setTrace] = useState<"share" | "paths">("share");
  return (
    <>
      <div className="w-full max-w-[680px]">
        <Card>
          <CardHeader>
            <CardTitle>Support conversations</CardTitle>
            <CardDescription>{month === "nov" ? "November" : "October"} 2026. Point at a node or ribbon to fill in how much of each later step it accounts for.</CardDescription>
          </CardHeader>
          <CardContent>
            <SankeyChart nodes={NODES} links={MONTHS[month]!} label={`Support conversations by channel, first responder and outcome, ${month === "nov" ? "November" : "October"} 2026`} columns={["Channel", "First reply", "Outcome"]} trace={trace} particles height={300} />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Month">
            <SegmentedControl aria-label="Month" size="sm" value={month} onValueChange={setMonth} options={[{ value: "oct", label: "October" }, { value: "nov", label: "November" }]} />
          </PanelRow>
          <PanelRow label="Trace">
            <SegmentedControl aria-label="Trace" size="sm" value={trace} onValueChange={(v) => setTrace(v as "share" | "paths")} options={[{ value: "share", label: "Share" }, { value: "paths", label: "Paths" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { EtaActivity, type GraphNode } from "@/components/ui/some-uiux/agent-activities/agent-activities";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "ETA with a graph";

const GRAPH: GraphNode[] = [
  { id: "triage", label: "Triage", state: "done" },
  { id: "search", label: "Search", state: "done", after: ["triage"] },
  { id: "draft", label: "Draft", state: "running", after: ["search"] },
  { id: "policy", label: "Policy check", state: "queued", after: ["search"] },
  { id: "send", label: "Send", state: "queued", after: ["draft", "policy"] },
];
const MINUTES = ["0", "1", "4", "12", "75"];

export default function EtaExample() {
  const [min, setMin] = useState("4");
  return (
    <>
      <div className="flex min-h-60 items-center justify-center py-8 sm:[zoom:1.3]">
        <div className="w-full max-w-sm">
          <EtaActivity agent="release-notes" icon={toolIcon("Pagebook")} etaMinutes={Number(min)} graph={GRAPH} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Minutes">
            <SegmentedControl aria-label="Minutes" size="sm" value={min} onValueChange={setMin} options={MINUTES.map((m) => ({ value: m, label: m }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

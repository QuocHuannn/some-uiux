"use client";

import { useState } from "react";
import { WorkflowBuilder, type Workflow } from "@/components/ui/some-uiux/workflow-builder/workflow-builder";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Workflow Builder";

const INITIAL: Workflow = {
  nodes: [
    { id: "t-1", kind: "trigger", title: "New ticket", x: 0, y: 0, config: { type: "webhook" } },
    { id: "a-1", kind: "agent", title: "Classify", x: 180, y: 0, config: { model: "atlas-mini-5", prompt: "Read the ticket and label it: billing, bug, how-to or outage. Rate urgency from 0 to 1." } },
    { id: "c-1", kind: "condition", title: "Urgent?", x: 360, y: 0, config: { expression: "urgency > 0.8" } },
    { id: "x-1", kind: "tool", title: "Page on-call", x: 540, y: -100, config: { tool: "huddle.post", args: '{ "channel": "#oncall" }' } },
    { id: "a-2", kind: "agent", title: "Draft reply", x: 540, y: 100, config: { model: "atlas-5", prompt: "" } },
  ],
  edges: [
    { id: "e1", from: "t-1", port: "out", to: "a-1" },
    { id: "e2", from: "a-1", port: "out", to: "c-1" },
    { id: "e3", from: "c-1", port: "yes", to: "x-1" },
    { id: "e4", from: "c-1", port: "no", to: "a-2" },
  ],
};

const HINT = "Pick a step, press 2 to add an agent, C to link, or drag from a step's right-hand dot. Ctrl + scroll or pinch zooms.";

export default function WorkflowBuilderExample() {
  const [ran, setRan] = useState<string | null>(null);
  return (
    <>
      <div className="h-[520px]">
        <WorkflowBuilder defaultValue={INITIAL} label="Support workflow" storageKey="su-demo-workflow-builder" onRun={(w) => setRan(`Run started: ${w.nodes.length} steps, ${w.edges.length} links.`)} />
      </div>
      <ExamplePanel>
        <code className="block min-w-0 truncate font-mono text-[13px] text-muted-foreground">{ran ?? HINT}</code>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { AgentOffice, DEMO_AGENTS, DEMO_ROOMS, type OfficeAgent } from "@/components/ui/some-uiux/agent-office/agent-office";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Agent Office";

const patch = (agents: OfficeAgent[], id: string, change: Partial<OfficeAgent>) => agents.map((a) => (a.id === id ? { ...a, ...change } : a));

/** What happens next on the floor, one press at a time. */
const STEPS: { label: string; run: (a: OfficeAgent[]) => OfficeAgent[] }[] = [
  {
    label: "Wren hands the brief to Smith",
    run: (a) => patch(patch(a, "wren", { state: "working", tool: "draft_doc", say: "Starting the pricing page brief", handoffTo: undefined }), "smith", { say: "Reading Wren's brief, 2 open questions" }),
  },
  { label: "Scout settles the numbers", run: (a) => patch(a, "scout", { state: "working", tool: "write_note", say: "Q3 churn is 4.1%, the old export was stale" }) },
  { label: "Smith hands the tests to Juno", run: (a) => patch(a, "smith", { state: "done", tool: undefined, say: "42 of 42 green, over to Juno", handoffTo: "juno" }) },
];

const HEADLINE = (
  <>
    Five agents.
    <br />
    <span className="text-muted-foreground">One floor you can watch.</span>
  </>
);

export default function AgentOfficeExample() {
  const [variant, setVariant] = useState<"floor" | "hero">("floor");
  const [bubbles, setBubbles] = useState(true);
  const [agents, setAgents] = useState(DEMO_AGENTS);
  const [step, setStep] = useState(0);
  const next = STEPS[step];
  return (
    <>
      <AgentOffice
        variant={variant}
        bubbles={bubbles}
        rooms={DEMO_ROOMS}
        headline={HEADLINE}
        agents={agents}
        onApprove={(a) => setAgents((list) => patch(list, a.id, { state: "working", tool: "issue_refund", say: "Refunded $240.00 to order 4471" }))}
        onDecline={(a) => setAgents((list) => patch(list, a.id, { state: "idle", tool: undefined, say: "Declined, writing to the customer" }))}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as "floor" | "hero")}
              options={[
                { value: "floor", label: "Floor" },
                { value: "hero", label: "Hero" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={bubbles ? <Check /> : undefined} aria-pressed={bubbles} className={bubbles ? PRESSED : UNPRESSED} onClick={() => setBubbles((b) => !b)}>
            Bubbles
          </Button>
          <span className="flex-1" />
          <Button
            variant="secondary"
            size="sm"
            disabled={!next}
            onClick={() => {
              if (!next) return;
              setAgents(next.run);
              setStep((s) => s + 1);
            }}
          >
            {next?.label ?? "Nothing left to do"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setAgents(DEMO_AGENTS);
              setStep(0);
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

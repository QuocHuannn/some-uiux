"use client";

import { useEffect, useRef, useState } from "react";
import { AgentCard, type AgentCardData, type AgentConnection } from "@/components/ui/some-uiux/agent-card/agent-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agent Card";

const AGENT: AgentCardData = {
  name: "Billing reconciler",
  provider: "Finance tools team",
  version: "2.3.0",
  description: "Matches payouts to invoices, explains every difference and drafts the journal entries for review.",
  url: "https://agents.example.com/billing-reconciler/a2a",
  model: "reasoning-large",
  skills: [
    { name: "Match payouts", description: "Pairs each payout line with its invoices and fees.", tags: ["ledger"], examples: ["Match last week's payouts against open invoices"] },
    { name: "Explain a difference", description: "Says why a payout and its invoices do not add up.", examples: ["Why is the 3 March payout 41.20 short?"] },
    { name: "Draft journal entries", description: "Writes entries for a person to approve.", tags: ["needs approval"] },
    { name: "Export a report", description: "CSV or PDF of the matched period." },
  ],
  capabilities: { streaming: true, pushNotifications: true, stateHistory: false },
  auth: ["OAuth 2.0"],
  inputModes: ["text", "file"],
  outputModes: ["text", "data"],
};

export default function AgentCardExample() {
  const [status, setStatus] = useState<AgentConnection>("disconnected");
  const [outcome, setOutcome] = useState("ok");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="mx-auto w-full max-w-[420px] py-4">
      <AgentCard
        agent={AGENT}
        status={status}
        error="The agent refused the token: it was issued for a different workspace."
        onConnect={() => {
          setStatus("connecting");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setStatus(outcome === "ok" ? "connected" : "error"), 1200);
        }}
        onDisconnect={() => setStatus("disconnected")}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Connect">
            <SegmentedControl aria-label="Connect outcome" size="sm" value={outcome} onValueChange={setOutcome} options={[{ value: "ok", label: "Succeeds" }, { value: "fail", label: "Fails" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

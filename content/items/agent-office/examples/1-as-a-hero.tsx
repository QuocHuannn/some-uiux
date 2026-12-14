"use client";

import { useEffect, useState } from "react";
import { AgentOffice, DEMO_AGENTS, type OfficeAgent } from "@/components/ui/some-uiux/agent-office/agent-office";

export const title = "As a hero";

export default function AsAHeroExample() {
  const [agents, setAgents] = useState(DEMO_AGENTS);
  // The request has waited two minutes.
  useEffect(() => {
    const requestedAt = Date.now() - 2 * 60_000;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setAgents((list) => list.map((a) => (a.approval ? { ...a, approval: { ...a.approval, requestedAt } } : a)));
  }, []);
  const set = (id: string, change: Partial<OfficeAgent>) => setAgents((list) => list.map((a) => (a.id === id ? { ...a, ...change } : a)));
  return (
    <AgentOffice
      variant="hero"
      agents={agents}
      onApprove={(a) => set(a.id, { state: "working", tool: "issue_refund", say: "Refunded $240.00 to order 4471" })}
      onDecline={(a) => set(a.id, { state: "idle", tool: undefined, say: "Declined, writing to the customer" })}
    />
  );
}

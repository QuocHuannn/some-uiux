"use client";

import { useState } from "react";
import { AgentOffice, DEMO_AGENTS, DEMO_ROOMS, type OfficeAgent } from "@/components/ui/some-uiux/agent-office/agent-office";

export const title = "On a phone";
export const flush = true;

export default function OnAPhoneExample() {
  const [agents, setAgents] = useState(DEMO_AGENTS);
  const set = (id: string, change: Partial<OfficeAgent>) => setAgents((list) => list.map((a) => (a.id === id ? { ...a, ...change } : a)));
  return (
    // Under 640px of width the bubbles move into a list under the floor.
    <div className="mx-auto w-full max-w-[390px] px-3 py-6">
      <AgentOffice
        rooms={DEMO_ROOMS}
        agents={agents}
        onApprove={(a) => set(a.id, { state: "working", tool: "issue_refund", say: "Refunded $240.00 to order 4471" })}
        onDecline={(a) => set(a.id, { state: "idle", tool: undefined, say: "Declined, writing to the customer" })}
      />
    </div>
  );
}

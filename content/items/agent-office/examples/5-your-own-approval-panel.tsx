"use client";

import { useState } from "react";
import { AgentOffice, DEMO_AGENTS, DEMO_ROOMS, type OfficeAgent } from "@/components/ui/some-uiux/agent-office/agent-office";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Your own approval panel";

const LIMIT = 200;

export default function YourOwnApprovalPanelExample() {
  const [agents, setAgents] = useState(DEMO_AGENTS);
  const set = (id: string, change: Partial<OfficeAgent>) => setAgents((list) => list.map((a) => (a.id === id ? { ...a, ...change } : a)));
  return (
    <AgentOffice
      rooms={DEMO_ROOMS}
      agents={agents}
      onApprove={(a) => set(a.id, { state: "working", tool: "issue_refund", say: "Refunded $240.00 to order 4471" })}
      onDecline={(a) => set(a.id, { state: "working", tool: "offer_credit", say: "Offering store credit instead" })}
      renderApproval={(agent, { approve, decline }) => (
        <div className="rounded-2xl border bg-card p-4 text-card-foreground">
          <p className="text-[13px] text-muted-foreground">
            <span className="font-semibold text-foreground">{agent.name}</span> needs a yes over the refund limit
          </p>
          <p className="mt-2 text-[28px] leading-none font-semibold tracking-tight tabular-nums">$240.00</p>
          <p className="mt-1 text-[13px] text-muted-foreground">Order 4471, damaged in transit</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`$240 against a $${LIMIT} limit`}>
            <div className="h-full w-full rounded-full bg-amber-500" />
          </div>
          <p className="mt-1.5 flex justify-between text-[12px] text-muted-foreground tabular-nums">
            <span>Auto-approve up to ${LIMIT}</span>
            <span>+$40 over</span>
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="secondary" onClick={decline}>
              Offer credit
            </Button>
            <Button onClick={approve}>Refund $240</Button>
          </div>
        </div>
      )}
    />
  );
}

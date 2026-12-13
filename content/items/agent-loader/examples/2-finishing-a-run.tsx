"use client";

import { useState } from "react";
import { AgentLoader, type AgentPhase } from "@/components/ui/some-uiux/agent-loader/agent-loader";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Finishing a run";
export const flush = true;

const LABEL: Partial<Record<AgentPhase, string>> = { tool: "Running create_invoice", done: "Invoice created", error: "Could not create the invoice" };

export default function FinishingARunExample() {
  const [startedAt] = useState(() => Date.now() - 12_000);
  const [phase, setPhase] = useState<AgentPhase>("tool");
  return (
    <div className="flex flex-wrap items-center gap-x-28 gap-y-4 px-9 py-12">
      <AgentLoader phase={phase} label={LABEL[phase]} startedAt={startedAt} className="min-w-[200px]" />
      <div className="flex items-center gap-2.5">
        <Button variant="secondary" size="sm" onClick={() => setPhase("done")}>Finish</Button>
        <Button variant="secondary" size="sm" onClick={() => setPhase("error")}>Fail</Button>
        <Button variant="ghost" size="sm" onClick={() => setPhase("tool")}>Restart</Button>
      </div>
    </div>
  );
}

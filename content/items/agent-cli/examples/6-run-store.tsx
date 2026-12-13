"use client";

import { useMemo } from "react";
import { AgentCli } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { AgentPlan } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { createAgentRun } from "@/lib/some-uiux/run";
import { PAGE_COUNT_PLAN, pageCountScript } from "../data";

export const title = "Mirrored into a run";

export default function RunStoreExample() {
  const run = useMemo(() => createAgentRun(), []);
  const steps = useMemo(() => pageCountScript({ agent: "Agent", model: "Atlas 5" }), []);
  return (
    <div className="@container w-full min-w-0">
      <div className="grid min-w-0 items-start gap-4 @[46rem]:grid-cols-[minmax(0,1fr)_18rem]">
        <AgentCli steps={steps} run={run} preset="neutral" autoPlay="in-view" height={380} />
        <AgentPlan run={run} actor="agent" steps={PAGE_COUNT_PLAN} title="Plan" goal="Fix the order list's page count" />
      </div>
    </div>
  );
}

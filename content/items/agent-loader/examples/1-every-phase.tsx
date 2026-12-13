"use client";

import { AgentLoader } from "@/components/ui/some-uiux/agent-loader/agent-loader";
import { AGENT_PHASES } from "@/components/ui/some-uiux/agent-loader/agent-loader-utils";

export const title = "Every phase";
export const flush = true;

export default function EveryPhaseExample() {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-4 px-9 py-10 sm:grid-cols-4">
      {AGENT_PHASES.map((phase) => (
        <AgentLoader key={phase} phase={phase} />
      ))}
    </div>
  );
}

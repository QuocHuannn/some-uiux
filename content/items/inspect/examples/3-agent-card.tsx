"use client";

import { InspectAgentCard } from "@/components/ui/some-uiux/illustrations/inspect/inspect";

export const title = "Agent card";

export default function AgentCardExample() {
  return (
    <div className="w-full px-4 py-10 sm:px-8 sm:py-14">
      <InspectAgentCard link={{ href: "/docs/agent-graph", label: "Open component" }} />
    </div>
  );
}

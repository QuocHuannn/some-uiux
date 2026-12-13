"use client";

import { useState } from "react";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";

export const title = "Collapsed";
export const flush = true;

function steps(now: number): PlanStep[] {
  const t0 = now - 21_000;
  return [
    { id: "collect", title: "Collect last week's failed runs", status: "done", startedAt: t0, endedAt: t0 + 4_000 },
    { id: "group", title: "Group them by error", status: "done", startedAt: t0 + 4_000, endedAt: t0 + 9_000 },
    { id: "write", title: "Write the summary for #ops", status: "active", startedAt: t0 + 9_000 },
    { id: "post", title: "Post it and tag the owners" },
  ];
}

export default function CollapsedExample() {
  const [plan] = useState(() => steps(Date.now()));
  return (
    <div className="px-4 py-10 sm:px-17">
      <AgentPlan title="Weekly ops summary" steps={plan} defaultCollapsed />
    </div>
  );
}

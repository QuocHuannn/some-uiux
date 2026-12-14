"use client";

import { useEffect, useMemo, useState } from "react";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";

export const title = "Collapsed";
export const flush = true;

/** The run began 21 seconds before `now`; without a clock yet, the steps have no times. */
function steps(now?: number): PlanStep[] {
  const at = (ms: number) => (now === undefined ? undefined : now - 21_000 + ms);
  return [
    { id: "collect", title: "Collect last week's failed runs", status: "done", startedAt: at(0), endedAt: at(4_000) },
    { id: "group", title: "Group them by error", status: "done", startedAt: at(4_000), endedAt: at(9_000) },
    { id: "write", title: "Write the summary for #ops", status: "active", startedAt: at(9_000) },
    { id: "post", title: "Post it and tag the owners" },
  ];
}

export default function CollapsedExample() {
  const [now, setNow] = useState<number>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setNow(Date.now()), []);
  const plan = useMemo(() => steps(now), [now]);
  return (
    <div className="px-4 py-10 sm:px-17">
      <AgentPlan title="Weekly ops summary" steps={plan} defaultCollapsed />
    </div>
  );
}

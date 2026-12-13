"use client";

import { useEffect, useState } from "react";
import { TemplateAgentOps } from "@/components/ui/some-uiux/template-agent-ops/template-agent-ops";
import { useAgentRun } from "@/lib/some-uiux/run";
import { triageEvents } from "../triage-run";

export const title = "Agent Ops Template";

export default function AgentOpsTemplateExample() {
  const run = useAgentRun();
  const [paused, setPaused] = useState(false);
  useEffect(() => run.emit(triageEvents(Date.now())), [run]);
  return (
    <TemplateAgentOps
      run={run}
      title="Triage inbound tickets"
      breadcrumbs={[{ label: "Runs" }, { label: "Support" }]}
      budget={1}
      lazy={false}
      paused={paused}
      onPause={() => {
        setPaused(true);
        return "Run paused";
      }}
      onResume={() => {
        setPaused(false);
        return "Run resumed";
      }}
      onStop={() => {
        const snap = run.getSnapshot();
        run.emit(snap.actors.filter((a) => a.type === "agent" && a.state === "busy").map((a) => ({ type: "actor", actor: { ...a, state: "idle", activity: "Stopped" } })));
        return "Run stopped";
      }}
      onShare={() => "Link copied"}
    />
  );
}

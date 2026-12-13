"use client";

import { useEffect, useMemo, useState } from "react";
import { RunOverview } from "@/components/ui/some-uiux/run-overview/run-overview";
import { createAgentRun } from "@/lib/some-uiux/run";
import { overviewEvents, recentCalls } from "./../data";

export const title = "Run Overview";

export default function RunOverviewExample() {
  const run = useMemo(() => createAgentRun(), []);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    run.emit(overviewEvents(Date.now()));
    // Keep the call rates alive: the same calls, a little later each time.
    const id = setInterval(() => run.emit(recentCalls(Date.now())), 6000);
    return () => clearInterval(id);
  }, [run]);

  return (
    <RunOverview
      run={run}
      title="Triage inbound tickets"
      breadcrumbs={[{ label: "Runs" }, { label: "Support" }]}
      paused={paused}
      onPause={() => {
        setPaused(true);
        return "Run paused";
      }}
      onResume={() => {
        setPaused(false);
        return "Run resumed";
      }}
      onStop={() => "Stop requested"}
      onShare={() => "Link copied"}
    />
  );
}

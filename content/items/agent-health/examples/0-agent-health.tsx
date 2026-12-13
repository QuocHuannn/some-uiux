"use client";

import { useState } from "react";
import { AgentHealth } from "@/components/ui/some-uiux/agent-health/agent-health";
import { AGENT, AS_OF, PERIODS, demoAction, demoSummary } from "../data";

export const title = "Agent Health";
export const flush = true;

export default function AgentHealthExample() {
  const [note, setNote] = useState("Switch the period: the gauge and the lines move to the new values. Press Write summary, then Roll back.");
  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto max-w-[880px]">
        <AgentHealth
          agent={AGENT}
          periods={PERIODS}
          defaultPeriod="7d"
          asOf={AS_OF}
          model="demo-model"
          onPeriodChange={(k) => setNote(`onPeriodChange: ${k}`)}
          summarize={(input, signal) => demoSummary(input, signal)}
          onAction={(a, _input, signal) => {
            setNote("onAction: rollback");
            return demoAction(signal);
          }}
          onSecondary={() => setNote("onSecondary: open failing runs")}
        />
        <p className="mt-3 text-[13px] text-muted-foreground" role="status">
          {note}
        </p>
      </div>
    </div>
  );
}

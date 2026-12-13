"use client";

import { useRef, useState } from "react";
import { AgentHealth } from "@/components/ui/some-uiux/agent-health/agent-health";
import { AGENT, AS_OF, PERIODS, demoAction, demoSummary } from "../data";

export const title = "Error states";
export const flush = true;

export default function ErrorStatesExample() {
  const [run, setRun] = useState(0);
  const summaries = useRef(0);
  const actions = useRef(0);
  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto max-w-[880px]">
        <AgentHealth
          key={run}
          agent={AGENT}
          periods={PERIODS}
          defaultPeriod="24h"
          asOf={AS_OF}
          model="demo-model"
          summarize={(input, signal) => demoSummary(input, signal, summaries.current++ === 0 ? 11 : undefined)}
          onAction={(_a, _input, signal) => demoAction(signal, actions.current++ === 0)}
        />
        <button
          type="button"
          onClick={() => {
            summaries.current = 0;
            actions.current = 0;
            setRun((n) => n + 1);
          }}
          className="mt-3 rounded-md border px-2.5 py-1 text-[13px] text-muted-foreground outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Start over
        </button>
        <p className="mt-2 text-[13px] text-muted-foreground">The first summary stops half way and the first rollback fails. Each says why and offers Try again.</p>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { AgentHealth } from "@/components/ui/some-uiux/agent-health/agent-health";
import { AGENT, AS_OF, PERIODS } from "../data";

export const title = "Controlled period";
export const flush = true;

export default function ControlledPeriodExample() {
  const [period, setPeriod] = useState("24h");
  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto max-w-[880px]">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
          <span>Your own period, from your page:</span>
          {Object.keys(PERIODS).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={period === k}
              onClick={() => setPeriod(k)}
              className="rounded-md border px-2 py-1 outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {k}
            </button>
          ))}
        </div>
        <AgentHealth agent={AGENT} periods={PERIODS} period={period} onPeriodChange={setPeriod} asOf={AS_OF} />
      </div>
    </div>
  );
}

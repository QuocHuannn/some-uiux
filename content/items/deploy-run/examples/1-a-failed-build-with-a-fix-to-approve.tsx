"use client";

import { useState } from "react";
import { DeployRun, type DeployFix } from "@/components/ui/some-uiux/deploy-run/deploy-run";
import type { Actor } from "@/lib/some-uiux/types";
import { DEMO_FIX, FAIL_END, useDemoRun } from "../demo-run";

export const title = "A failed build with a fix to approve";

const AGENT: Actor = { id: "release-agent", type: "agent", label: "Release agent" };

export default function FailedFixExample() {
  const run = useDemoRun({ t: FAIL_END, failing: true });
  const [decision, setDecision] = useState<DeployFix["decision"]>();
  const fix: DeployFix | undefined = run.failing && run.status === "failed" ? { ...DEMO_FIX, requestedAt: run.now, decision, decidedAt: decision ? run.now : undefined } : undefined;
  return (
    <div className="mx-auto w-full max-w-[544px] py-6">
      <DeployRun
        title="relaybox-api to production"
        meta="main · 4f2c9e1 · started by Mara"
        steps={run.steps}
        logs={run.logs}
        status={run.status}
        now={run.now}
        agent={AGENT}
        fix={fix}
        result="api.relaybox.example · v2.14.3"
        onApproveFix={() => {
          setDecision("approved");
          window.setTimeout(() => {
            setDecision(undefined);
            run.start(false);
          }, 700);
        }}
        onDeclineFix={() => setDecision("denied")}
        onRedeploy={() => {
          setDecision(undefined);
          run.start(true);
        }}
      />
    </div>
  );
}

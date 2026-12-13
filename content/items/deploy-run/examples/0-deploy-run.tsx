"use client";

import { useState } from "react";
import { DeployRun } from "@/components/ui/some-uiux/deploy-run/deploy-run";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";
import { RUN_END, useDemoRun } from "../demo-run";

export const title = "Deploy Run";

export default function DeployRunExample() {
  const run = useDemoRun({ t: RUN_END, failing: false });
  const [cancelled, setCancelled] = useState(false);
  const status = cancelled && run.status === "running" ? "cancelled" : run.status;
  const go = (failing: boolean) => {
    setCancelled(false);
    run.start(failing);
  };
  return (
    <div className="mx-auto w-full max-w-[544px] py-6">
      <DeployRun
        title="relaybox-api to production"
        meta="main · 4f2c9e1 · started by Mara"
        steps={cancelled ? run.steps.map((s) => (s.status === "running" ? { ...s, status: "skipped" as const, endedAt: run.now } : s)) : run.steps}
        logs={run.logs}
        status={status}
        now={run.now}
        result="api.relaybox.example · v2.14.3"
        onCancel={() => {
          run.cancel();
          setCancelled(true);
        }}
        onRedeploy={() => go(false)}
      />
      <ExamplePanel>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => go(false)}>
            Deploy
          </Button>
          <Button variant="secondary" size="sm" onClick={() => go(true)}>
            Deploy with a failing build
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

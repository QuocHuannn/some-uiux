"use client";

import { useState } from "react";
import { CallInsights, type CallMoment, type CallRisk } from "@/components/ui/some-uiux/call-insights/call-insights";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Clips and risk";

/** Loads a clip after a pause; objections fail on their first try to show Retry. */
const failed = new Set<string>();
function loadClip(moment: CallMoment, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timer = setTimeout(() => {
    if (moment.kind === "objection" && !failed.has(moment.id)) {
      failed.add(moment.id);
      reject(new Error("The recording is still processing."));
    } else resolve();
  }, 600);
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    reject(signal.reason);
  });
  return promise;
}

export default function ClipsAndRiskExample() {
  const [risk, setRisk] = useState("derived");
  const [log, setLog] = useState("Nothing checked yet");
  return (
    <div className="mx-auto w-full max-w-[680px] space-y-3">
      <CallInsights autoPlay={false} defaultMomentId="m3" loadClip={loadClip} risk={risk === "derived" ? undefined : (risk as CallRisk)} onNextStepChange={(step, done) => setLog(`${done ? "Checked" : "Unchecked"} “${step.text}”`)} />
      <p className="text-center text-[12.5px] text-muted-foreground" aria-live="polite">
        {log}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Risk">
            <SegmentedControl
              aria-label="Risk"
              size="sm"
              value={risk}
              onValueChange={setRisk}
              options={[
                { value: "derived", label: "From next steps" },
                { value: "low", label: "Fixed low" },
                { value: "high", label: "Fixed high" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

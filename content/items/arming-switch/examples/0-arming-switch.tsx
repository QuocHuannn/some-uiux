"use client";

import { useState } from "react";
import { ArmingSwitch, type ArmingPhase } from "@/components/ui/some-uiux/arming-switch/arming-switch";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Arming Switch";
export const flush = true;

export default function ArmingSwitchExample() {
  const [outcome, setOutcome] = useState<"ok" | "fail">("ok");
  const [phase, setPhase] = useState<ArmingPhase>("guarded");
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <ArmingSwitch
          title="Wipe the staging database"
          description="Drops 41 tables and 2.3 GB of test data on stage-db-2"
          holdMs={1600}
          labels={{
            hold: "Hold to wipe",
            phase: { running: "Wiping", done: "Wiped" },
            next: {
              running: "Dropping tables. The controls are locked until it finishes.",
              done: "Staging is empty. Raise the cover to wipe it again.",
              failed: "The database refused the wipe. Hold the lamp to try again.",
            },
          }}
          onPhaseChange={setPhase}
          onRun={() =>
            new Promise<boolean>((resolve) => {
              window.setTimeout(() => resolve(outcome === "ok"), 1400);
            })
          }
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Wipe">
            <SegmentedControl
              aria-label="Wipe"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as "ok" | "fail")}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Phase">
            <span className="text-sm text-muted-foreground">{phase}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

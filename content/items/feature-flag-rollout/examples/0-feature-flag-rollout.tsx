"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FeatureFlagRollout, type RolloutEnvironment, type RolloutSegment, type RolloutValue } from "@/components/ui/some-uiux/feature-flag-rollout/feature-flag-rollout";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Feature Flag Rollout";
export const flush = true;

/** A new checkout for a made-up grocery app: QA has it everywhere, the pilot city is ramping, production is cautious. */
const ENVIRONMENTS: RolloutEnvironment[] = [
  { id: "qa", name: "QA", users: 64 },
  { id: "pilot", name: "Pilot city", users: 3_900 },
  { id: "prod", name: "Production", users: 182_000, production: true },
];
const SEGMENTS: RolloutSegment[] = [
  { id: "staff", label: "Staff", users: { qa: 64, pilot: 120, prod: 310 } },
  { id: "early", label: "Early access", users: { qa: 0, pilot: 640, prod: 5_200 } },
];
const SAVED: RolloutValue = {
  qa: { percent: 100, segments: [] },
  pilot: { percent: 25, segments: ["staff"] },
  prod: { percent: 5, segments: ["staff"] },
};
const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];

export default function FeatureFlagRolloutExample() {
  const [saved, setSaved] = useState(SAVED);
  const [outcome, setOutcome] = useState("ok");
  return (
    <div className="mx-auto grid w-full max-w-[600px] justify-items-center px-4 py-10">
      <FeatureFlagRollout
        environments={ENVIRONMENTS}
        segments={SEGMENTS}
        value={saved}
        onSave={(next) => {
          const { promise, resolve, reject } = Promise.withResolvers<void>();
          window.setTimeout(() => {
            if (outcome === "fail") return reject(new Error("conflict"));
            setSaved(next);
            resolve();
          }, 900);
          return promise;
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Save">
            <SegmentedControl aria-label="Save result" size="sm" options={OUTCOMES} value={outcome} onValueChange={setOutcome} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

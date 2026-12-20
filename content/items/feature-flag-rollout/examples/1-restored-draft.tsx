"use client";

import { FeatureFlagRollout, type RolloutEnvironment, type RolloutSegment } from "@/components/ui/some-uiux/feature-flag-rollout/feature-flag-rollout";

export const title = "Restored draft";

/** Someone's unsaved edit, reopened from a link: production jumps ahead of staging and drops a segment. */
const ENVIRONMENTS: RolloutEnvironment[] = [
  { id: "staging", name: "Staging", users: 420 },
  { id: "prod", name: "Production", users: 26_500, production: true },
];
const SEGMENTS: RolloutSegment[] = [{ id: "beta", label: "Beta circle", users: { staging: 60, prod: 1_400 } }];

export default function RestoredDraftExample() {
  return (
    <div className="mx-auto grid w-full max-w-[600px] justify-items-center px-4 py-10">
      <FeatureFlagRollout
        environments={ENVIRONMENTS}
        segments={SEGMENTS}
        defaultValue={{ staging: { percent: 20, segments: ["beta"] }, prod: { percent: 10, segments: ["beta"] } }}
        defaultDraft={{ staging: { percent: 20, segments: ["beta"] }, prod: { percent: 40, segments: [] } }}
        onSave={() => undefined}
      />
    </div>
  );
}

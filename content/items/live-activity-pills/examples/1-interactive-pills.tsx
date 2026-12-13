"use client";

import {
  ContextStripPill,
  DotMatrixBudgetPill,
  HealthRingPill,
  QuotaTrackPill,
  RegionMatrixPill,
  RunTimerPill,
  ThroughputWavePill,
} from "@/components/ui/some-uiux/live-activity-pills/live-activity-pills";

export const title = "Interactive pills";

export default function InteractivePills() {
  return (
    <div className="grid gap-4 py-4 sm:grid-cols-2">
      <DotMatrixBudgetPill />
      <ThroughputWavePill />
      <RunTimerPill />
      <ContextStripPill />
      <RegionMatrixPill />
      <QuotaTrackPill />
      <HealthRingPill className="sm:col-span-2 sm:mx-auto sm:max-w-[calc(50%-8px)]" />
    </div>
  );
}

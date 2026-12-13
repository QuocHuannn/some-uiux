"use client";

import { TimeRangeCard } from "@/components/ui/some-uiux/blocks/schedule/time-range-card";

export const title = "End before start";

export default function TimeRangeCardInvalidExample() {
  return (
    <div className="mx-auto w-full max-w-[420px]">
      <TimeRangeCard title="Focus block" description="Thursday, December 3" defaultValue={{ start: 840, end: 780 }} min={420} max={1260} onApply={() => {}} onCancel={() => {}} />
    </div>
  );
}

"use client";

import { EffortControl } from "@/components/ui/some-uiux/effort-control/effort-control";

export const title = "At Max";

export default function EffortControlMaxExample() {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <EffortControl label="Thinking budget" defaultValue="max" baseCredits={240} hint="One Max run costs as much as eight Fast ones." />
    </div>
  );
}

"use client";

import { EffortControl } from "@/components/ui/some-uiux/effort-control/effort-control";

export const title = "Disabled";

export default function EffortControlDisabledExample() {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <EffortControl label="Thinking budget" defaultValue="deep" baseCredits={240} disabled />
    </div>
  );
}

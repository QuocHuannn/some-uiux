"use client";

import { MicSelector } from "@/components/ui/some-uiux/mic-selector/mic-selector";

export const title = "Empty and disabled";
export const flush = true;

export default function EmptyAndDisabledExample() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-6 px-4 pb-24 pt-10">
      <div className="flex flex-col items-center gap-2">
        <MicSelector devices={[]} />
        <span className="text-[12px] text-muted-foreground">No microphone</span>
      </div>
      <div className="flex flex-col items-center gap-2">
        <MicSelector devices={[{ id: "built-in", label: "Built-in microphone" }]} defaultMuted disabled />
        <span className="text-[12px] text-muted-foreground">Disabled, muted</span>
      </div>
    </div>
  );
}

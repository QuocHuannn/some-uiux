"use client";

import { useState } from "react";
import { NamedTimers } from "@/components/ui/some-uiux/named-timers/named-timers";

export const title = "Stretches after a run";
export const flush = true;

export default function StretchesAfterARunExample() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <div className="mx-auto grid min-h-[480px] w-full max-w-lg content-start gap-3 px-3 py-6 sm:py-10">
      <NamedTimers
        title="Stretches"
        storageKey={null}
        sound={false}
        presets={[
          { label: "Calf, left", minutes: 0.1 },
          { label: "Calf, right", minutes: 0.1 },
          { label: "Hips", minutes: 0.75 },
        ]}
        empty="Pick one and hold it until it says so."
        onDone={(t) => setDone((d) => [...d, t.label])}
      />
      <p role="status" className="px-1 text-[13px] text-muted-foreground">
        {done.length ? `Held so far: ${done.join(", ")}` : "Nothing held yet."}
      </p>
    </div>
  );
}

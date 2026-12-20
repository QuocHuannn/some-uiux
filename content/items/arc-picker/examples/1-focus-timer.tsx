"use client";

import { useState } from "react";
import { ArcPicker } from "@/components/ui/some-uiux/arc-picker/arc-picker";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Focus timer";

const LENGTHS = [
  { value: "10", label: "10 min" },
  { value: "15", label: "15 min" },
  { value: "25", label: "25 min" },
  { value: "40", label: "40 min" },
  { value: "50", label: "50 min" },
  { value: "75", label: "75 min" },
  { value: "120", label: "2 h", disabled: true },
];

export default function FocusTimerExample() {
  const [minutes, setMinutes] = useState("25");
  const [started, setStarted] = useState<string | null>(null);
  return (
    <div className="grid place-items-center px-4 py-8 sm:py-10">
      <section aria-labelledby="ap-timer" className="grid w-full max-w-sm gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="text-center">
          <h3 id="ap-timer" className="text-[14px] font-medium">
            Focus session length
          </h3>
          <p className="text-[12.5px] text-muted-foreground">Two-hour sessions unlock after a week of streaks.</p>
        </div>
        <ArcPicker aria-labelledby="ap-timer" options={LENGTHS} value={minutes} onValueChange={setMinutes} side="bottom" radius={220} disabled={started !== null} />
        <div className="grid justify-items-center gap-2">
          <Button size="sm" variant={started ? "secondary" : "primary"} onClick={() => setStarted(started ? null : minutes)}>
            {started ? "End session" : `Start ${LENGTHS.find((l) => l.value === minutes)?.label}`}
          </Button>
          <p aria-live="polite" className="min-h-5 text-[12.5px] text-muted-foreground">
            {started ? `Focusing for ${started} minutes. Notifications are held until then.` : ""}
          </p>
        </div>
      </section>
    </div>
  );
}

"use client";

import { ScheduleCard } from "@/components/ui/some-uiux/schedule-card/schedule-card";

export const title = "Running, with history";

export default function RunningExample() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 py-4">
      <ScheduleCard
        name="Back up the customer database"
        cadences={[{ id: "nightly", label: "Nightly", summary: "Every night at 2:00", next: ["Tonight, 2:00"] }]}
        timezone="UTC"
        submitted
        history={[
          { id: "3", at: "Today, 2:00", ok: true, note: "4.2 GB" },
          { id: "2", at: "Yesterday, 2:00", ok: false, note: "Timed out" },
          { id: "1", at: "Tue 2 Dec, 2:00", ok: true, note: "4.1 GB" },
        ]}
        onRunNow={() => new Promise((r) => setTimeout(r, 1000))}
      />
      <ScheduleCard name="Send the weekly digest" cadences={[{ id: "weekly", label: "Weekly", summary: "Every Friday at 16:00", next: ["Fri 12 Dec, 16:00"] }]} submitted defaultEnabled={false} />
    </div>
  );
}

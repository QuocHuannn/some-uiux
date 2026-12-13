"use client";

import { SlideToRun, type SlideToRunStatus } from "@/components/ui/some-uiux/slide-to-run/slide-to-run";

export const title = "States";

const ROWS: { status: SlideToRunStatus; title: string }[] = [
  { status: "idle", title: "Idle" },
  { status: "working", title: "Working" },
  { status: "done", title: "Done" },
  { status: "error", title: "Error" },
];

export default function StatesExample() {
  return (
    <div className="w-full py-2">
      <div className="mx-auto flex w-full max-w-[440px] flex-col gap-3 rounded-2xl border bg-card p-5 shadow-xs">
        {ROWS.map((row) => (
          <div key={row.status} className="flex flex-col gap-2">
            <span className="text-[12px] text-muted-foreground">{row.title}</span>
            <SlideToRun
              className="max-w-none"
              status={row.status}
              hint={false}
              labels={{ working: "Processing payment...", done: "Paid · Receipt #4821", error: "Card declined · Try again" }}
              aria-label="Slide to pay $480.00"
            >
              Slide to pay $480.00
            </SlideToRun>
          </div>
        ))}
      </div>
    </div>
  );
}

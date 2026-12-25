"use client";

import { useState } from "react";
import { BlockedButton } from "@/components/ui/some-uiux/blocked-button/blocked-button";
import { Switch } from "@/components/ui/some-uiux/switch";

export const title = "Closing the shop";
export const flush = true;

const JOBS = [
  { id: "till", name: "Till counted", note: "Float back to £120", reason: "Count the till first" },
  { id: "fridge", name: "Fridge covers down", note: "All three, and the milk one", reason: "Pull the fridge covers down" },
  { id: "back", name: "Back door bolted", note: "Top and bottom", reason: "Bolt the back door" },
];

export default function ClosingTheShopExample() {
  const [done, setDone] = useState<string[]>(["till"]);
  const [locked, setLocked] = useState(false);
  return (
    <div className="mx-auto w-full max-w-sm px-3 py-6 sm:py-10">
      <div className="rounded-2xl border bg-card p-4 shadow-xs">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Closing up, Thursday</h3>
        <ul className="mt-2 divide-y">
          {JOBS.map((job) => (
            <li key={job.id} className="flex items-center justify-between gap-4 py-3">
              <span className="min-w-0">
                <span className="block text-[13.5px] font-medium">{job.name}</span>
                <span id={`close-${job.id}-note`} className="block text-[12.5px] text-muted-foreground">
                  {job.note}
                </span>
              </span>
              <Switch
                id={`close-${job.id}`}
                aria-label={job.name}
                aria-describedby={`close-${job.id}-note`}
                checked={done.includes(job.id)}
                onCheckedChange={(on) => {
                  setLocked(false);
                  setDone((d) => (on ? [...d, job.id] : d.filter((v) => v !== job.id)));
                }}
              />
            </li>
          ))}
        </ul>
        <BlockedButton size="lg" className="mt-2 w-full" readyText="You can set the alarm now" blockers={JOBS.map((job) => !done.includes(job.id) && { reason: job.reason, target: `close-${job.id}` })} onClick={() => setLocked(true)}>
          Set the alarm and go
        </BlockedButton>
        <p role="status" className="mt-2.5 min-h-5 text-center text-[12.5px] text-muted-foreground">
          {locked ? "Alarm on. You have 40 seconds to leave." : ""}
        </p>
      </div>
    </div>
  );
}

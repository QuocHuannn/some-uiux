"use client";

import { useState } from "react";
import { PullCord } from "@/components/ui/some-uiux/pull-cord/pull-cord";

export const title = "Room lights";

const ROOMS = [
  { id: "kitchen", name: "Kitchen", warmth: 3000 },
  { id: "desk", name: "Desk", warmth: 2700 },
  { id: "hall", name: "Hall", warmth: 2200 },
];

export default function RoomLightsExample() {
  const [on, setOn] = useState<Record<string, boolean>>({ kitchen: false, desk: true, hall: false });
  const count = Object.values(on).filter(Boolean).length;
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section aria-labelledby="rl-title" className="w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="rl-title" className="text-[14px] font-medium">
            Flat 4B
          </h3>
          <span className="text-[12.5px] text-muted-foreground tabular-nums">{count === 0 ? "All lights off" : `${count} of ${ROOMS.length} on`}</span>
        </div>
        <ul className="mt-2 grid grid-cols-3 gap-2">
          {ROOMS.map((r) => (
            <li key={r.id} className="flex flex-col items-center gap-1">
              <PullCord label={`${r.name} light`} warmth={r.warmth} checked={on[r.id]} onCheckedChange={(v) => setOn((o) => ({ ...o, [r.id]: v }))} />
              <span className="text-[13px] font-medium">{r.name}</span>
              <span className="text-[11.5px] text-muted-foreground tabular-nums">
                {on[r.id] ? "On" : "Off"} · {r.warmth} K
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

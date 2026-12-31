"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { DayLoop, timeDay, type DayStop, type Travel } from "@/components/ui/some-uiux/day-loop/day-loop";

export const title = "A repair round, sorted by the office";

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const TAP = glyph("M2.5 6.5h6a3 3 0 0 1 3 3v1.25M2.5 4.5v4M7 6.5v-3M5 3.5h4M11.5 13v.5");
const LOCK = glyph("M4 7.25h8v5.5H4zM5.75 7.25V5.5a2.25 2.25 0 0 1 4.5 0v1.75M8 9.5v1");
const HEAT = glyph("M8 13.5c-2.3 0-3.75-1.5-3.75-3.5C4.25 7.25 7 6.25 7 2.5c2.5 1.25 4.75 4 4.75 7.25 0 2.25-1.45 3.75-3.75 3.75Z");
const DEPOT = { name: "Depot", x: 78, y: 206, icon: glyph("M1.75 4.25h7.5v7h-7.5zM9.25 6.75h2.9l2.1 2.4v2.1h-5M4.5 11.25a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2ZM11.5 11.25a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z") };

const JOBS: DayStop[] = [
  { id: "a", name: "14 Mill Lane", x: 190, y: 92, stay: 45, icon: TAP },
  { id: "b", name: "Station flats", x: 344, y: 66, stay: 90, icon: HEAT },
  { id: "c", name: "3 Quay Street", x: 480, y: 132, stay: 30, icon: LOCK },
  { id: "d", name: "Old dairy", x: 438, y: 268, stay: 75, icon: HEAT },
  { id: "e", name: "27 Fern Close", x: 282, y: 206, stay: 45, icon: TAP },
  { id: "f", name: "School hall", x: 226, y: 304, stay: 60, icon: HEAT },
];

/** By van: along the streets, and five minutes to park. */
const byVan: Travel = (a, b) => 5 + (Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) * 0.055;

/** Every order tried, the one that is home first wins. */
function shortest(plan: string[]): string[] {
  let best = plan;
  let back = Infinity;
  const go = (done: string[], rest: string[]) => {
    if (!rest.length) {
      const t = timeDay(DEPOT, JOBS, done, 480, 960, byVan).back;
      if (t < back) [best, back] = [done, t];
    }
    rest.forEach((id, i) => go([...done, id], rest.filter((_, j) => j !== i)));
  };
  go([], plan);
  return best;
}

export default function Example() {
  const [plan, setPlan] = useState(["c", "a", "f", "b"]);
  const best = shortest(plan);
  const saves = timeDay(DEPOT, JOBS, plan, 480, 960, byVan).back - timeDay(DEPOT, JOBS, best, 480, 960, byVan).back;
  return (
    <div className="mx-auto w-full max-w-5xl">
      <DayLoop home={DEPOT} stops={JOBS} value={plan} onChange={setPlan} start="08:00" end="16:00" travel={byVan} board={{ width: 560, height: 390 }} messages={{ plan: "Van 2, Tuesday", back: "At the depot by {time}", home: "Back at the depot", rest: "Waiting jobs" }} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-muted-foreground tabular-nums">{saves > 0 ? `Another order saves ${saves} min of driving.` : "This is the shortest way round."}</p>
        {/* Not switched off: a button that is would drop the focus of whoever pressed it. */}
        <Button variant="secondary" aria-disabled={saves <= 0} onClick={() => saves > 0 && setPlan(best)} className="aria-disabled:cursor-default aria-disabled:opacity-50">
          Use the shortest order
        </Button>
      </div>
    </div>
  );
}

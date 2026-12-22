"use client";

import { useState, type CSSProperties } from "react";
import { WeekRail } from "@/components/ui/some-uiux/week-rail/week-rail";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";

export const title = "Week Rail";

const TODAY = "2026-12-10";
/** What each weekday asks for, Monday first. */
const PLAN = [
  ["Easy run, 6 km", "Stretch, 10 min"],
  ["Hill repeats, 8 × 60 s", "Core, 15 min", "Stretch, 10 min"],
  ["Rest, or a walk"],
  ["Tempo run, 9 km", "Strides, 4 × 100 m", "Core, 15 min"],
  ["Swim, 30 min", "Stretch, 10 min"],
  ["Long run, 18 km", "Stretch, 20 min"],
  ["Easy ride, 60 min"],
];
const weekday = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
const daysFrom = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
/** Weeks before this one are mostly done; the same ones are missed every time. */
const START: Record<string, number[]> = Object.fromEntries(
  Array.from({ length: 45 }, (_, i) => {
    const day = new Date(Date.parse(TODAY) - (i + 1) * 86_400_000).toISOString().slice(0, 10);
    const tasks = PLAN[weekday(day)]!;
    return [day, tasks.map((_, k) => k).filter((k) => (i * 7 + k * 5) % 11 > 2)];
  }),
);
START[TODAY] = [0];

export default function WeekRailExample() {
  const [day, setDay] = useState(TODAY);
  const [done, setDone] = useState(START);
  const tasks = PLAN[weekday(day)]!;
  const ticked = done[day] ?? [];
  const progress = Object.fromEntries(Object.entries(done).map(([d, list]) => [d, list.length / PLAN[weekday(d)]!.length]));
  const ago = daysFrom(day, TODAY);
  return (
    <div className="mx-auto w-full max-w-[440px] py-4" style={{ "--su-accent": "var(--chart-3)" } as CSSProperties}>
      <div className="rounded-xl border border-border bg-card p-3 text-card-foreground sm:p-4">
        <WeekRail label="Training day" progress={progress} value={day} onValueChange={setDay} today={TODAY} min="2026-10-26" describe={(s) => (s >= 1 ? "all done" : s > 0 ? `${Math.round(s * 100)}% done` : "nothing done")} />
        <div className="mt-3 border-t border-border px-2 pt-4 pb-1">
          <h3 className="flex items-baseline justify-between gap-3 text-[14px] font-medium">
            {new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })}
            <span className="text-[12.5px] font-normal text-muted-foreground">{ago === 0 ? "Today" : ago === 1 ? "Yesterday" : `${ago} days ago`}</span>
          </h3>
          <ul className="mt-3 grid min-h-[92px] content-start gap-3">
            {tasks.map((t, i) => (
              <li key={`${day}-${t}`}>
                <Checkbox label={t} checked={ticked.includes(i)} onChange={(e) => setDone({ ...done, [day]: e.target.checked ? [...ticked, i] : ticked.filter((k) => k !== i) })} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

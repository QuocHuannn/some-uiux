"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StreakCalendar, useLocalToday } from "@/components/ui/some-uiux/streak-calendar/streak-calendar";
import { addDays } from "@/components/ui/some-uiux/streak-calendar/streak-utils";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Streak Calendar";
export const flush = true;

const VIEWS = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];
const HISTORY = [
  { value: "steady", label: "Steady" },
  { value: "restart", label: "Starting over" },
];

/** A year of practice, made up and the same on every visit: a gap here and there, rest days that kept runs going. */
function history(today: string, kind: string) {
  const active: string[] = [];
  const rest: string[] = [];
  for (let i = 370; i >= 1; i--) {
    const day = addDays(today, -i);
    if (kind === "restart" && i <= 2) continue;
    if (i <= 9) (i === 4 ? rest : active).push(day);
    else if ((i * 37) % 11 < 7) active.push(day);
    else if ((i * 13) % 17 === 0) rest.push(day);
  }
  return { active, rest };
}

export default function StreakCalendarExample() {
  // Read after mount (so the server render matches) and again at the reader's midnight.
  const today = useLocalToday();
  const [view, setView] = useState("week");
  const [kind, setKind] = useState("steady");
  // The day that was logged, so a page left open past midnight shows a fresh, open today.
  const [loggedDay, setLoggedDay] = useState<string | null>(null);
  const logged = loggedDay !== null && loggedDay === today;

  const data = useMemo(() => (today ? history(today, kind) : { active: [], rest: [] }), [today, kind]);
  const active = useMemo(() => (loggedDay && today && loggedDay <= today ? [...data.active, loggedDay] : data.active), [data, loggedDay, today]);

  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-3 px-4 py-8">
      <div className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-[13px] font-medium">Spanish practice</p>
          <Button size="sm" variant={logged ? "secondary" : "primary"} aria-pressed={logged} onClick={() => setLoggedDay(logged ? null : today)}>
            {logged ? "Logged today" : "Log today"}
          </Button>
        </div>
        {today && (
          <StreakCalendar view={view as "week" | "month" | "year"} today={today} active={active} rest={data.rest} labels={{ active: "practised" }} label="Practice days">
            {kind === "restart" ? "Breaks happen. Your longest run is still yours, and the next one starts whenever you do." : logged ? "Today counts. See you tomorrow, or take a rest day." : "Today is still open; the streak waits for you."}
          </StreakCalendar>
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="View">
            <SegmentedControl aria-label="View" size="sm" options={VIEWS} value={view} onValueChange={setView} />
          </PanelRow>
          <PanelRow label="History">
            <SegmentedControl aria-label="History" size="sm" options={HISTORY} value={kind} onValueChange={setKind} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

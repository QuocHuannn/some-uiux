"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import type { Actor, Span } from "@/lib/some-uiux/types";
import type { PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { ScheduleAssistant, instantClock, shortDay, type AgendaEvent, type SlotConflict, type SlotProposal } from "@/components/ui/some-uiux/blocks/schedule/schedule-assistant";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Schedule Assistant";

const TZ = "Asia/Ho_Chi_Minh";
const at = (day: number, h: number, m = 0, month = 12) => zonedInstant(TZ, 2026, month, day, h, m);
const local = [
  { name: "Mara", timeZone: "Europe/Lisbon" },
  { name: "Theo", timeZone: "Asia/Singapore" },
];
const slot = (id: number, start: Date, reason: string): SlotProposal => ({ id: `slot-${start.getTime()}`, start, end: new Date(start.getTime() + 45 * 60000), reason, local });

const plan: PlanStep[] = [
  { id: "read", title: "Read 3 calendars", detail: "Yours, Mara's and Theo's, Nov 30 to Dec 4", status: "done" },
  { id: "hours", title: "Checked working hours", detail: "Mara in Lisbon 9 to 6, Theo in Singapore 10 to 7", status: "done" },
  { id: "zones", title: "Matched time zones", detail: "Two shared hours a day: 4 to 6 PM your time", status: "done" },
  { id: "rank", title: "Ranked 3 slots", detail: "2 days ruled out", status: "done" },
];
const actors: Actor[] = [
  { id: "assistant", type: "agent", label: "Assistant", root: true },
  { id: "freebusy", type: "tool", label: "calendar.free_busy" },
  { id: "hours", type: "tool", label: "people.working_hours" },
];
const tools: Span[] = [
  { id: "t1", from: "assistant", to: "freebusy", startedAt: 0, endedAt: 640, outcome: "success", summary: "Free and busy for 3 people, Nov 30 to Dec 4" },
  { id: "t2", from: "assistant", to: "hours", startedAt: 700, endedAt: 910, outcome: "success", summary: "Working hours and time zones" },
];
const proposals = [
  slot(1, at(1, 16), "Everyone is free, inside everyone's working hours"),
  slot(2, at(2, 16, 30), "Free, but Theo has a 1:1 with Ana right after"),
  slot(3, at(3, 16), "Free, but Mara has Design review right after"),
];
const conflicts: SlotConflict[] = [
  { start: at(30, 16, 0, 11), end: at(30, 16, 45, 11), reason: "Theo is out of office" },
  { start: at(4, 16), end: at(4, 16, 45), reason: "You have Quarterly planning" },
];
const agenda: AgendaEvent[] = [
  { id: "roadmap", title: "Roadmap review", start: at(1, 10), end: at(1, 11) },
  { id: "gym", title: "Gym", start: at(1, 17, 30), end: at(1, 18, 30) },
];
const people = [
  { name: "Mara Ilic", hue: "#0ea5e9" },
  { name: "Theo Park", hue: "#f97316" },
];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const invite = (s: SlotProposal) => ({
  title: "Send invites to Mara and Theo",
  detail: `Design sync, ${shortDay(s.start, TZ)}, ${instantClock(s.start, TZ, "12")} (GMT+7), 45 min\nTo: mara@inkbook.example, theo@inkbook.example\nVideo call link attached`,
  sent: "Invites sent to Mara and Theo",
});

export default function ScheduleAssistantExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[1040px]">
        <ScheduleAssistant
          key={run}
          prompt="Find 45 minutes with Mara and Theo next week"
          plan={plan}
          planTitle="Find 45 minutes next week"
          tools={tools}
          actors={actors}
          proposals={proposals}
          conflicts={conflicts}
          invite={invite}
          onApprove={() => sleep(700)}
          agenda={agenda}
          eventTitle="Design sync"
          people={people}
          timeZone={TZ}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
              Start over
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

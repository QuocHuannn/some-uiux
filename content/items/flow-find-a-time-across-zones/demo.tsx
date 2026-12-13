"use client";

import { useState } from "react";
import { FindATimeAcrossZonesFlow, type FindATimeAcrossZonesStage } from "@/components/ui/some-uiux/flows/find-a-time-across-zones";
import type { PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { instantClock, shortDay, type AgendaEvent, type AgendaPerson, type SlotConflict, type SlotProposal } from "@/components/ui/some-uiux/blocks/schedule/schedule-assistant";
import { Button } from "@/components/ui/some-uiux/button";
import type { Actor, Span } from "@/lib/some-uiux/types";
import { ExamplePanel } from "@/components/docs/example-kit";

const TZ = "Asia/Ho_Chi_Minh";
const at = (day: number, h: number, m = 0, month = 12) => zonedInstant(TZ, 2026, month, day, h, m);

const P = {
  lena: { name: "Lena Ortiz", hue: "#6366f1" },
  theo: { name: "Theo Park", hue: "#f97316" },
  mara: { name: "Mara Ilic", hue: "#0ea5e9" },
  yuki: { name: "Yuki Ono", hue: "#10b981" },
} satisfies Record<string, AgendaPerson>;

const LOCAL = [
  { name: "Mara", timeZone: "Europe/Lisbon" },
  { name: "Theo", timeZone: "Asia/Singapore" },
];
const slot = (start: Date, reason: string): SlotProposal => ({ id: `slot-${start.getTime()}`, start, end: new Date(start.getTime() + 45 * 60000), reason, local: LOCAL });

const PLAN: PlanStep[] = [
  { id: "read", title: "Read 3 calendars", detail: "Yours, Mara's and Theo's, Nov 30 to Dec 4", status: "done" },
  { id: "hours", title: "Checked working hours", detail: "Mara in Lisbon 9 to 6, Theo in Singapore 10 to 7", status: "done" },
  { id: "zones", title: "Matched time zones", detail: "Two shared hours a day: 4 to 6 PM your time", status: "done" },
  { id: "rank", title: "Ranked 3 slots", detail: "2 days ruled out", status: "done" },
];
const ACTORS: Actor[] = [
  { id: "assistant", type: "agent", label: "Assistant", root: true },
  { id: "freebusy", type: "tool", label: "calendar.free_busy" },
  { id: "hours", type: "tool", label: "people.working_hours" },
];
const TOOLS: Span[] = [
  { id: "t1", from: "assistant", to: "freebusy", startedAt: 0, endedAt: 640, outcome: "success", summary: "Free and busy for 3 people, Nov 30 to Dec 4" },
  { id: "t2", from: "assistant", to: "hours", startedAt: 700, endedAt: 910, outcome: "success", summary: "Working hours and time zones" },
];
const PROPOSALS = [
  slot(at(1, 16), "Everyone is free, inside everyone's working hours"),
  slot(at(2, 16, 30), "Free, but Theo has a 1:1 with Ana right after"),
  slot(at(3, 16), "Free, but Mara has Design review right after"),
];
const CONFLICTS: SlotConflict[] = [
  { start: at(30, 16, 0, 11), end: at(30, 16, 45, 11), reason: "Theo is out of office" },
  { start: at(4, 16), end: at(4, 16, 45), reason: "You have Quarterly planning" },
];

const standups: AgendaEvent[] = [1, 2, 3, 4, 8, 9, 10, 11, 15, 16, 17, 18].map((d) => ({
  id: `standup-${d}`,
  title: "Design standup",
  start: at(d, 9),
  end: at(d, 9, 15),
  place: "Room 4B",
  people: [P.lena, P.theo, P.mara],
  mine: true,
}));
const AGENDA: AgendaEvent[] = [
  ...standups,
  { id: "roadmap", title: "Roadmap review", start: at(1, 10), end: at(1, 11), place: "Room 4B", mine: true },
  { id: "gym", title: "Gym", start: at(1, 17, 30), end: at(1, 18, 30), place: "Riverside club", mine: true },
  { id: "crit", title: "Design crit", start: at(2, 15), end: at(2, 16), status: "tentative", place: "Room 4B", people: [P.mara, P.yuki] },
  { id: "review", title: "Design review", start: at(3, 17), end: at(3, 18), people: [P.mara, P.lena], link: { label: "call.inkbook.example/review" } },
  { id: "planning", title: "Quarterly planning", start: at(4, 16), end: at(4, 18), place: "Main hall", people: [P.lena, P.theo, P.mara, P.yuki] },
];
const PEOPLE = [P.mara, P.theo];

const invite = (s: SlotProposal) => ({
  title: "Send invites to Mara and Theo",
  detail: `Design sync, ${shortDay(s.start, TZ)}, ${instantClock(s.start, TZ, "12")} (GMT+7), 45 min\nTo: mara@inkbook.example, theo@inkbook.example\nVideo call link attached`,
  sent: "Invites sent to Mara and Theo",
});

const STAGES: FindATimeAcrossZonesStage[] = ["ask", "approve", "sent", "agenda"];

/** The journey opened at `start` (0 ask, 1 approve invites, 2 sent, 3 agenda), then live from there. */
export function FindATimeAcrossZonesDemo({ start }: { start: number }) {
  const [run, setRun] = useState(0);
  const stage = STAGES[Math.min(3, Math.max(0, start))]!;
  return (
    <>
      <div className="mx-auto w-full max-w-[960px] px-4 py-8 sm:py-10">
        <FindATimeAcrossZonesFlow
          key={run}
          defaultStage={stage}
          prompt="Find 45 minutes with Mara and Theo next week"
          plan={PLAN}
          planTitle="Find 45 minutes next week"
          tools={TOOLS}
          actors={ACTORS}
          proposals={PROPOSALS}
          conflicts={CONFLICTS}
          invite={invite}
          onApprove={() => {
            // The invites take a moment to go out.
            const { promise, resolve } = Promise.withResolvers<void>();
            setTimeout(resolve, 800);
            return promise;
          }}
          onDeny={() => {}}
          onUndo={() => {}}
          agenda={AGENDA}
          eventTitle="Design sync"
          people={PEOPLE}
          onEventClick={() => {}}
          timeZone={TZ}
          hourCycle="12"
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

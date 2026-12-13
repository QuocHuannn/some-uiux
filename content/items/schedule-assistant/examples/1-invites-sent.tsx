"use client";

import type { PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { ScheduleAssistant, instantClock, shortDay, type AgendaEvent, type SlotConflict, type SlotProposal } from "@/components/ui/some-uiux/blocks/schedule/schedule-assistant";

export const title = "Invites sent";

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

const invite = (s: SlotProposal) => ({
  title: "Send invites to Mara and Theo",
  detail: `Design sync, ${shortDay(s.start, TZ)}, ${instantClock(s.start, TZ, "12")} (GMT+7), 45 min\nTo: mara@inkbook.example, theo@inkbook.example\nVideo call link attached`,
  sent: "Invites sent to Mara and Theo",
});

export default function ScheduleAssistantSentExample() {
  return (
    <div className="mx-auto w-full max-w-[1040px]">
      <ScheduleAssistant
        prompt="Find 45 minutes with Mara and Theo next week"
        plan={plan}
        planTitle="Find 45 minutes next week"
        planCollapsed
        proposals={proposals}
        conflicts={conflicts}
        invite={invite}
        status="sent"
        onUndo={() => {}}
        agenda={agenda}
        eventTitle="Design sync"
        people={people}
        timeZone={TZ}
      />
    </div>
  );
}

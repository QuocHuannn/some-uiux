"use client";

import { useState } from "react";
import { BookAMeetingFlow } from "@/components/ui/some-uiux/flows/book-a-meeting";
import { buildSlots } from "@/components/ui/some-uiux/time-slots/slots";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import type { AgendaEvent, AgendaPerson } from "@/components/ui/some-uiux/blocks/schedule/day-agenda";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const TZ = "Asia/Ho_Chi_Minh";
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const at = (day: number, h: number, m = 0) => zonedInstant(TZ, 2026, 12, day, h, m);

/** The host's week: 9 to 4, a standing call at 9:45 and a busy block after lunch; Wednesday afternoon is full. */
const getSlots = (day: Date, duration: number) => {
  const on = (h: number, m: number) => zonedInstant(TZ, day.getFullYear(), day.getMonth() + 1, day.getDate(), h, m);
  return buildSlots({
    day,
    timeZone: TZ,
    from: "09:00",
    to: "16:00",
    step: 30,
    duration,
    busy: [{ start: on(9, 45), end: on(10, 30) }, { start: on(13, 0), end: on(14, 30) }, ...(day.getDay() === 3 ? [{ start: on(14, 30), end: on(16, 0) }] : [])],
  });
};

const P = {
  lena: { name: "Lena Ortiz", hue: "#6366f1" },
  theo: { name: "Theo Park", hue: "#f97316" },
  mara: { name: "Mara Ilic", hue: "#0ea5e9" },
  you: { name: "You", hue: "#10b981" },
} satisfies Record<string, AgendaPerson>;

const EVENTS: AgendaEvent[] = [
  ...[14, 15, 16, 17, 18].map((d) => ({ id: `standup-${d}`, title: "Design standup", start: at(d, 9), end: at(d, 9, 15), place: "Room 4B", people: [P.lena, P.theo, P.mara], mine: true })),
  { id: "crit", title: "Design crit", start: at(17, 15), end: at(17, 16), status: "tentative", place: "Room 4B", people: [P.mara, P.theo] },
  { id: "lunch", title: "Team lunch", start: at(17, 12), end: at(17, 13), place: "Copperleaf Kitchen", people: [P.lena, P.theo, P.mara] },
];

const DAY = new Date(2026, 11, 17);
const TIME = at(17, 11);
const BOOKED: AgendaEvent = { id: "booked-demo", title: "Intro call with Lena", start: TIME, end: at(17, 11, 30), people: [P.lena, P.you], mine: true, link: { label: "Video call" } };

/** The journey opened at `start` (0 pick a day, 1 pick a time, 2 confirm, 3 agenda), then live from there. */
export function BookAMeetingDemo({ start }: { start: number }) {
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[720px] px-4 py-8 sm:py-10">
        <BookAMeetingFlow
          key={run}
          getSlots={getSlots}
          title="Intro call"
          description="30 minutes with Lena Ortiz, Inkbook"
          durations={[15, 30, 45]}
          defaultDuration={30}
          defaultDay={DAY}
          defaultTime={start >= 1 && start < 3 ? TIME : undefined}
          defaultConfirm={start === 2}
          min={new Date(2026, 11, 14)}
          max={new Date(2027, 0, 29)}
          isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
          timeZone={TZ}
          host={{ name: "Lena Ortiz", timeZone: "Europe/Lisbon" }}
          where={{ label: "Video call", detail: "The link is in the invite" }}
          onConfirm={() => sleep(800)}
          onRequestTime={() => sleep(700)}
          events={start === 3 ? [...EVENTS, BOOKED] : EVENTS}
          eventTitle="Intro call with Lena"
          people={[P.lena, P.you]}
          onEventClick={() => {}}
          hourCycle="12"
          defaultStage={start === 3 ? "agenda" : "book"}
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

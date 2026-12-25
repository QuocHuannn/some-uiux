"use client";

import { AddToCalendar, type CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";

export const title = "A course with six dates";

/** Tuesdays at 18:30 in Copenhagen. The clocks go forward on 28 March, so the last three are an hour earlier in UTC. */
const EVENINGS = [
  ["2027-03-09", "Wedging and pinch pots"],
  ["2027-03-16", "Coils and slabs"],
  ["2027-03-23", "First hour on the wheel"],
  ["2027-03-30", "Pulling a handle"],
  ["2027-04-06", "Slip, sgraffito and glaze"],
  ["2027-04-13", "Opening the kiln"],
] as const;

const COURSE: CalendarEvent[] = EVENINGS.map(([day, topic], i) => ({
  id: `pottery-spring-27-${i + 1}`,
  title: `Pottery, evening ${i + 1}: ${topic}`,
  start: `${day}T18:30`,
  end: `${day}T21:00`,
  timeZone: "Europe/Copenhagen",
  location: "Lerhuset, Blågårdsgade 14, Copenhagen",
  description: "Bring an apron and short nails.",
}));

const dayOf = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

export default function CourseExample() {
  return (
    <div className="grid place-items-center px-4 py-10">
      <section aria-labelledby="course" className="w-full max-w-md">
        <h3 id="course" className="text-[17px] font-semibold tracking-[-0.01em]">
          You’re in: pottery for beginners
        </h3>
        <p className="mt-1 text-[13.5px] text-muted-foreground">Six Tuesdays, 18:30 to 21:00, at Lerhuset</p>
        <ol className="mt-5 divide-y divide-border border-y border-border text-[13.5px]">
          {EVENINGS.map(([day, topic]) => (
            <li key={day} className="flex gap-4 py-2.5">
              <span className="w-14 flex-none text-muted-foreground tabular-nums">{dayOf(day)}</span>
              <span>{topic}</span>
            </li>
          ))}
        </ol>
        <div className="mt-5">
          <AddToCalendar event={COURSE} fileName="pottery-spring.ics" locale="en-GB" variant="primary" messages={{ label: "Add all six evenings" }} />
        </div>
      </section>
    </div>
  );
}

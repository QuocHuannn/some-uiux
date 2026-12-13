"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { DayAgenda, type AgendaEvent, type AgendaPerson } from "@/components/ui/some-uiux/blocks/schedule/day-agenda";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Day Agenda";

const TZ = "Asia/Ho_Chi_Minh";
const P = {
  lena: { name: "Lena Ortiz", hue: "#6366f1" },
  theo: { name: "Theo Park", hue: "#f97316" },
  mara: { name: "Mara Ilic", hue: "#0ea5e9" },
  ana: { name: "Ana Silva", hue: "#e11d48" },
  sam: { name: "Sam Reed", hue: "#64748b" },
  yuki: { name: "Yuki Ono", hue: "#10b981" },
  ravi: { name: "Ravi Kumar", hue: "#a855f7" },
} satisfies Record<string, AgendaPerson>;

const at = (day: number, h: number, m = 0) => zonedInstant(TZ, 2026, 12, day, h, m);

const standups: AgendaEvent[] = [1, 2, 3, 4, 8, 9, 10, 11, 15, 16, 17, 18].map((d) => ({
  id: `standup-${d}`,
  title: "Design standup",
  start: at(d, 9),
  end: at(d, 9, 15),
  place: "Room 4B",
  people: d === 3 ? [P.lena, P.theo, P.mara, P.ana, P.sam] : [P.lena, P.theo, P.mara],
  mine: true,
}));

const events: AgendaEvent[] = [
  ...standups,
  { id: "review", title: "Product review with Lena", start: at(3, 10, 30), end: at(3, 11, 15), link: { label: "call.inkbook.example/lena", href: "https://call.inkbook.example/lena" }, people: [P.lena, P.yuki], mine: true },
  { id: "hiring", title: "Hiring loop: Theo Park", start: at(3, 13, 30), end: at(3, 14, 30), status: "tentative", place: "Room 2A", people: [P.theo, P.yuki, P.ravi] },
  { id: "vendor", title: "Vendor sync", start: at(3, 16), end: at(3, 16, 30), status: "canceled", link: { label: "Canceled by Ardent Supply" } },
  { id: "crit", title: "Design crit", start: at(2, 15), end: at(2, 16), status: "tentative", place: "Room 4B", people: [P.mara, P.ana, P.ravi] },
  { id: "planning", title: "Quarterly planning", start: at(4, 16), end: at(4, 18), place: "Main hall", people: [P.lena, P.theo, P.mara, P.yuki, P.ravi, P.ana] },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function DayAgendaExample() {
  const [day, setDay] = useState(new Date(2026, 11, 3));
  const [filters, setFilters] = useState(true);
  return (
    <>
      <div className="mx-auto w-full max-w-[760px]">
        <DayAgenda events={events} value={day} onValueChange={setDay} filters={filters} onAdd={() => {}} onEventClick={() => {}} timeZone={TZ} hourCycle="12" />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" aria-pressed={filters} icon={filters ? <Check /> : undefined} className={filters ? PRESSED : UNPRESSED} onClick={() => setFilters((f) => !f)}>
              Filter
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setDay(new Date(2026, 11, 3))}>
              Back to Thursday
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

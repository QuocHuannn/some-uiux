"use client";

import { OpeningHours, allDay } from "@/components/ui/some-uiux/opening-hours/opening-hours";
import { WEEKDAYS, type WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";

export const title = "Two shops in a footer";

const week = (days: readonly WeeklyHoursRange["day"][], start: string, end: string): WeeklyHoursRange[] => days.map((day) => ({ day, start, end }));

const SHOPS = [
  { id: "wellington", name: "Wellington", address: "88 Cuba Street", phone: "+64 4 555 0117", timeZone: "Pacific/Auckland", hours: [...week(["mon", "tue", "wed", "thu", "fri"], "09:00", "17:30"), ...week(["sat"], "10:00", "16:00")] },
  { id: "bristol", name: "Bristol", address: "31 Gloucester Road", phone: "+44 117 496 0182", timeZone: "Europe/London", hours: [...week(["tue", "wed", "thu", "fri"], "10:00", "18:00"), ...week(["sat", "sun"], "10:00", "17:00")] },
  { id: "lockers", name: "Pick-up lockers", address: "Temple Meads, platform 3", phone: "+44 117 496 0190", timeZone: "Europe/London", hours: WEEKDAYS.flatMap(allDay) },
];

export default function FooterExample() {
  return (
    <div className="grid place-items-center px-4 py-10">
      <footer className="w-full max-w-4xl border-t border-border pt-8">
        <h3 className="text-[15px] font-semibold">Halyard Bicycles</h3>
        <div className="mt-5 grid items-start gap-8 md:grid-cols-3">
          {SHOPS.map((s) => (
            <address key={s.id} className="grid gap-2 text-[13.5px] not-italic">
              <span className="font-medium">{s.name}</span>
              <span className="text-muted-foreground">
                {s.address}
                <br />
                <a href={`tel:${s.phone.replaceAll(" ", "")}`} className="rounded-sm underline decoration-border underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  {s.phone}
                </a>
              </span>
              <OpeningHours collapsible hours={s.hours} timeZone={s.timeZone} locale="en-GB" />
            </address>
          ))}
        </div>
      </footer>
    </div>
  );
}

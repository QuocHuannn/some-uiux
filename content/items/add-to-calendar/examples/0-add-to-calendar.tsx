"use client";

import { AddToCalendar, type CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";

export const title = "Add to Calendar";

const CONCERT: CalendarEvent = {
  id: "spring-concert-2027",
  title: "Spring concert: Fauré Requiem",
  start: "2027-04-24T19:30",
  end: "2027-04-24T21:00",
  timeZone: "Europe/Lisbon",
  location: "Igreja da Graça, Largo da Graça, Lisbon",
  description: "Doors open at 19:00.\nPrint this or show it on your phone; seats are not numbered.",
  remind: 120,
};

export default function AddToCalendarExample() {
  return (
    <div className="grid place-items-center px-4 py-10">
      <article className="grid w-full max-w-md gap-5 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-start gap-4">
          <div aria-hidden="true" className="w-14 flex-none overflow-hidden rounded-[10px] border border-border text-center">
            <div className="bg-muted py-0.5 text-[11.5px] font-medium text-muted-foreground">Apr</div>
            <div className="py-1.5 text-[22px] leading-none font-semibold tabular-nums">24</div>
          </div>
          <div className="min-w-0">
            <h3 className="text-[16px] leading-snug font-semibold tracking-[-0.01em]">Spring concert: Fauré Requiem</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              Saturday 24 April, 19:30 to 21:00
              <br />
              Igreja da Graça, Lisbon
            </p>
          </div>
        </div>
        <p className="text-[13.5px] leading-relaxed">Sixty singers and a borrowed organ. Doors open at 19:00, seats are not numbered, and there is soup in the cloister afterwards.</p>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-[13px] text-muted-foreground">Two seats held under Okafor</p>
          <AddToCalendar event={CONCERT} locale="en-GB" align="end" />
        </div>
      </article>
    </div>
  );
}

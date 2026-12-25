"use client";

import { useState } from "react";
import { AddToCalendar, eventWhen, type CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Moved and cancelled";

const VISIT: CalendarEvent = {
  id: "visit-HB-2093",
  title: "Dentist: Harbour Dental",
  start: "2027-02-02T08:40",
  end: "2027-02-02T09:10",
  timeZone: "America/Halifax",
  location: "Harbour Dental, 1188 Lower Water Street, Halifax",
  description: "Reference HB-2093. Call 902 555 0148 to change it.",
  remind: 60,
};
/* One id through all three, and a higher sequence each time: the calendar changes the entry it already has. */
const VERSIONS: Record<string, { event: CalendarEvent; heading: string; label: string }> = {
  booked: { event: VISIT, heading: "Your check-up is booked", label: "Add to calendar" },
  moved: { event: { ...VISIT, start: "2027-02-05T15:20", end: "2027-02-05T15:50", sequence: 1 }, heading: "Your check-up has moved", label: "Update my calendar" },
  cancelled: { event: { ...VISIT, sequence: 2, cancelled: true }, heading: "Your check-up is cancelled", label: "Update my calendar" },
};

export default function MovedExample() {
  const [version, setVersion] = useState("booked");
  const { event, heading, label } = VERSIONS[version] ?? VERSIONS.booked!;
  return (
    <div className="grid justify-items-center gap-6 px-4 py-10">
      <SegmentedControl
        aria-label="Appointment"
        value={version}
        onValueChange={setVersion}
        options={[
          { value: "booked", label: "Booked" },
          { value: "moved", label: "Moved" },
          { value: "cancelled", label: "Cancelled" },
        ]}
      />
      <section aria-labelledby="visit" className="grid w-full max-w-sm gap-4 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div>
          <h3 id="visit" className="text-[16px] font-semibold tracking-[-0.01em]">
            {heading}
          </h3>
          <p className={event.cancelled ? "mt-1.5 text-[13.5px] text-muted-foreground line-through" : "mt-1.5 text-[13.5px]"}>{eventWhen(event)}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">Harbour Dental, 1188 Lower Water Street</p>
        </div>
        <AddToCalendar key={version} event={event} calendars={event.sequence ? [] : ["google", "outlook"]} messages={{ label, menu: label, fileHint: event.cancelled ? "Marks the entry you saved as cancelled" : event.sequence ? "Replaces the entry you saved before" : "Apple Calendar, Thunderbird and most apps" }} className="justify-self-start" />
      </section>
    </div>
  );
}

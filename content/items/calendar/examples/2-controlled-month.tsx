"use client";

import { useState, useSyncExternalStore } from "react";
import { Calendar } from "@/components/ui/some-uiux/calendar/calendar";

export const title = "Controlled month";

const thisMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
};

const noopSubscribe = () => () => {};
const monthKey = () => {
  const d = new Date();
  return d.getFullYear() * 12 + d.getMonth();
};

export default function ControlledMonthExample() {
  // "This month" is the visitor's, unknown on the server: until hydration the calendar gets no month and waits.
  const current = useSyncExternalStore(noopSubscribe, monthKey, () => null);
  const [picked, setMonth] = useState<Date | null>(null);
  const month = picked ?? (current === null ? undefined : new Date(Math.floor(current / 12), current % 12, 1));
  return (
    <div className="grid justify-items-center gap-[13px] pt-4 pb-4">
      <Calendar mode="single" month={month} onMonthChange={setMonth} />
      <button type="button" onClick={() => setMonth(thisMonth())} className="rounded-md px-2 py-1 text-[13.25px] text-muted-foreground transition-colors hover:text-foreground">
        Back to this month
      </button>
    </div>
  );
}

"use client";

import { useId, useState, type ReactNode } from "react";
import { DatePicker } from "@/components/ui/some-uiux/date-picker";

export const title = "Sanity checks";

function Row({ label, hint, children }: { label: string; hint: string; children: (ids: { id: string; hint: string }) => ReactNode }) {
  const id = useId();
  const hintId = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      <p id={hintId} className="text-[12px] text-muted-foreground">
        {hint}
      </p>
      {children({ id, hint: hintId })}
    </div>
  );
}

export default function SanityChecksExample() {
  const [stay, setStay] = useState<Date | null>(null);
  const [pickup, setPickup] = useState<Date | null>(null);
  const [born, setBorn] = useState<Date | null>(null);
  return (
    <div className="mx-auto grid w-full max-w-[340px] gap-5 p-4 sm:p-5">
      <Row label="Kayak hire from" hint="Try a year typo like “jul 9 2062”, or a day earlier this year.">
        {({ id, hint }) => <DatePicker id={id} aria-describedby={hint} value={stay} onValueChange={setStay} sanity={{ expect: "future" }} placeholder="e.g. next sat" />}
      </Row>
      <Row label="Bike pickup" hint="The repair shop is closed at weekends.">
        {({ id, hint }) => <DatePicker id={id} aria-describedby={hint} variant="button" time value={pickup} onValueChange={setPickup} sanity={{ expect: "future", weekends: true }} />}
      </Row>
      <Row label="Date of birth" hint="Past dates only, any year in the last 120.">
        {({ id, hint }) => <DatePicker id={id} aria-describedby={hint} value={born} onValueChange={setBorn} quickPicks={false} sanity={{ expect: "past", maxYearsAway: 120 }} placeholder="e.g. 1994-05-17" />}
      </Row>
    </div>
  );
}

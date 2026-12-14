"use client";

import { useEffect, useId, useState } from "react";
import { DatePicker, formatDate } from "@/components/ui/some-uiux/date-picker";

export const title = "With time and limits";

const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

export default function WithTimeAndLimitsExample() {
  const id = useId();
  const hint = useId();
  const [value, setValue] = useState<Date | null>(null);
  // Today is the visitor's, so the limits are set after mount and the server render matches.
  const [limits, setLimits] = useState<{ min: Date; max: Date }>();
  useEffect(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- new Date() is read after mount so the server render matches
    setLimits({ min: today, max: new Date(today.getFullYear(), today.getMonth() + 3, today.getDate()) });
  }, []);
  return (
    <div className="flex justify-center py-4">
      <div className="grid w-full max-w-[320px] gap-1.5">
        <label htmlFor={id} className="text-[13px] font-medium">
          Meeting
        </label>
        <DatePicker id={id} aria-describedby={hint} time minuteStep={15} min={limits?.min} max={limits?.max} isDateDisabled={weekend} value={value} onValueChange={setValue} placeholder="e.g. next tue 10:30" />
        <p id={hint} className="text-[12px] text-muted-foreground">
          Weekdays in the next three months. Try &apos;next tue 10:30&apos; or &apos;sat&apos;.
        </p>
        <p className="mt-1.5 text-center text-[12.5px] text-muted-foreground">
          Value: <span className="text-foreground">{value ? formatDate(value, { time: true }) : "nothing yet"}</span>
        </p>
      </div>
    </div>
  );
}

"use client";

import { useId, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Calendar, DateRangePicker, addDays, formatRange, startOfDay, type DateRange } from "@/components/ui/some-uiux/date-range-picker";

export const title = "Date Range Picker";

const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

function Field({ label, children, note, error }: { label: string; children: (id: string, hint: string) => ReactNode; note?: ReactNode; error?: boolean }) {
  const id = useId();
  const hint = useId();
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children(id, hint)}
      {note && (
        <p id={hint} className={error ? "text-[12px] text-destructive" : "text-[12px] text-muted-foreground"}>
          {note}
        </p>
      )}
    </div>
  );
}

const noopSubscribe = () => () => {};
/** Today as a stable key, read only in the browser: the server cannot know the visitor's date. */
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export default function DateRangePickerExample() {
  // Until hydration there is no "today", so the fields render empty and match the HTML; then the demo fills them.
  const key = useSyncExternalStore(noopSubscribe, todayKey, () => null);
  const today = useMemo(() => (key ? startOfDay(new Date()) : undefined), [key]);
  const quarter = useMemo(() => {
    if (!today) return undefined;
    const q = Math.floor(today.getMonth() / 3) * 3;
    return { from: new Date(today.getFullYear(), q, 1), to: new Date(today.getFullYear(), q + 3, 0) };
  }, [today]);
  // undefined: the demo's default, the last seven days.
  const [usageState, setUsage] = useState<DateRange | null | undefined>(undefined);
  const usage = usageState !== undefined ? usageState : today ? { from: addDays(today, -6), to: today } : null;
  const [run, setRun] = useState<DateRange | null>(null);
  const [start, setStart] = useState<DateRange | null>(null);

  return (
    <div className="grid gap-6 pt-[17px]">
      <div className="grid gap-x-8 gap-y-5 pb-4 sm:grid-cols-2">
        <Field label="Usage period" note={usage ? `${formatRange(usage, "en-US")} · up to today` : "Up to today"}>
          {(id, hint) => <DateRangePicker id={id} aria-describedby={hint} value={usage} onValueChange={setUsage} max={today} />}
        </Field>
        <Field label="Schedule the run" note="One day, from today on. Weekends are off.">
          {(id, hint) => <DateRangePicker id={id} aria-describedby={hint} mode="single" value={run} onValueChange={setRun} min={today} isDateDisabled={weekend} placeholder="Pick a date" />}
        </Field>
        <Field label="Invalid" note="Choose a range inside this quarter." error>
          {(id, hint) => <DateRangePicker id={id} aria-describedby={hint} size="sm" invalid aria-invalid min={quarter?.from} max={quarter?.to} placeholder="Pick a date range" />}
        </Field>
        <Field label="Disabled">{(id) => <DateRangePicker key={key ?? "server"} id={id} disabled defaultValue={today ? { from: addDays(today, -30), to: today } : null} />}</Field>
      </div>
      <div className="grid gap-2 border-t pt-6">
        <p className="text-[12.5px] text-muted-foreground">Inline Calendar · pick a start date</p>
        <Calendar mode="single" value={start} onValueChange={setStart} className="justify-self-start" />
      </div>
    </div>
  );
}

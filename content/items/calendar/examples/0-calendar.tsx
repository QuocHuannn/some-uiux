"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Calendar } from "@/components/ui/some-uiux/calendar/calendar";
import type { DateRange } from "@/components/ui/some-uiux/calendar/calendar-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Calendar";

type Range = DateRange;

const deploys = new Set(["2026-10-15", "2026-10-18", "2026-10-19", "2026-10-22", "2026-10-25", "2026-10-28", "2026-11-7"]);
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function CalendarExample() {
  const [months, setMonths] = useState<"1" | "2">("2");
  const [noWeekends, setNoWeekends] = useState(true);
  const [range, setRange] = useState<Range>({ from: new Date(2026, 10, 30), to: new Date(2026, 11, 4) });

  return (
    <div className="grid justify-items-center gap-4 py-4">
      <Calendar
        key={months}
        months={months === "2" ? 2 : 1}
        value={range}
        onValueChange={setRange}
        defaultMonth={new Date(2026, 10, 1)}
        isDateDisabled={noWeekends ? weekend : undefined}
        renderDay={(d) => (deploys.has(key(d)) ? <span className="size-1 rounded-full bg-foreground" /> : null)}
      />
      <p className="text-[13px] text-muted-foreground">
        Review window:{" "}
        <span className="text-foreground">
          {fmt.format(range.from)}
          {range.to ? ` to ${fmt.format(range.to)}` : ""}
        </span>
        . Dots mark deploy days.
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Months">
            <SegmentedControl aria-label="Months" size="sm" value={months} onValueChange={(v) => setMonths(v as "1" | "2")} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={noWeekends ? <Check /> : undefined} className={noWeekends ? PRESSED : UNPRESSED} aria-pressed={noWeekends} onClick={() => setNoWeekends((v) => !v)}>
            No weekends
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

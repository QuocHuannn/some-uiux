"use client";

import { useState } from "react";
import { Calendar } from "@/components/ui/some-uiux/calendar/calendar";

export const title = "Several days";

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export default function SeveralDaysExample() {
  const [days, setDays] = useState<Date[]>([new Date(2026, 11, 1), new Date(2026, 11, 2), new Date(2026, 11, 8)]);
  const sorted = [...days].sort((a, b) => a.getTime() - b.getTime());
  return (
    <div className="grid justify-items-center gap-[17px] py-[19px]">
      <Calendar mode="multiple" value={days} onValueChange={setDays} showOutsideDays fixedWeeks={false} />
      <p className="text-[13px] text-muted-foreground">
        Change freeze: <span className="text-foreground">{sorted.length ? sorted.map((d) => fmt.format(d)).join(", ") : "none"}</span>
      </p>
    </div>
  );
}

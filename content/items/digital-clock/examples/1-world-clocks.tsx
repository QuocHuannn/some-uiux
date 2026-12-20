"use client";

import { DigitalClock } from "@/components/ui/some-uiux/digital-clock/digital-clock";

export const title = "Team clocks";

const TEAM = [
  { city: "Lisbon", zone: "Europe/Lisbon", who: "Support, 3 on shift" },
  { city: "Ho Chi Minh City", zone: "Asia/Ho_Chi_Minh", who: "Platform, 5 on shift" },
  { city: "Denver", zone: "America/Denver", who: "Billing, 2 on shift" },
];

export default function TeamClocksExample() {
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section aria-labelledby="dc-team" className="w-full max-w-md rounded-xl border border-border bg-card shadow-xs">
        <h3 id="dc-team" className="border-b border-border px-4 py-3 text-[14px] font-medium">
          Who is awake
        </h3>
        <ul className="divide-y divide-border">
          {TEAM.map((t) => (
            <li key={t.zone} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium">{t.city}</p>
                <p className="truncate text-[12px] text-muted-foreground">{t.who}</p>
              </div>
              <DigitalClock timeZone={t.zone} showSeconds={false} hour12 label={t.city} className="shrink-0 text-[30px] text-emerald-700 dark:text-emerald-400" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

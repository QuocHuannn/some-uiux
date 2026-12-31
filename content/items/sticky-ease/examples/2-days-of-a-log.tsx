"use client";

import { StickyEase } from "@/components/ui/some-uiux/sticky-ease/sticky-ease";

export const title = "Days of a log";
export const flush = true;

const DAYS = [
  { day: "14", month: "June", place: "Pier 4", entries: [["06:10", "Fog until eight, then a flat sea. Hauled the first two lines."], ["09:40", "Eleven crab, two too small and put back."], ["13:05", "Engine warm again. New impeller is on the list."], ["17:30", "Tied up. Washed down with rain water."]] },
  { day: "15", month: "June", place: "Outer bank", entries: [["05:50", "Wind from the west, four. Reefed before the point."], ["08:15", "Seal on the marker buoy, not in a hurry."], ["11:20", "Swapped the frayed line on the third buoy."], ["15:45", "Home on the tide, no engine from the bank."]] },
  { day: "16", month: "June", place: "In harbour", entries: [["08:00", "Too much swell. Mending day."], ["10:30", "Impeller arrived with the ferry and fits."], ["14:10", "Painted the hatch. Do not touch the hatch."], ["19:00", "Forecast is kind for tomorrow."]] },
];

export default function DaysOfALogExample() {
  return (
    <div role="region" aria-label="Boat log, scroll through the days" tabIndex={0} className="h-[520px] overflow-y-auto overscroll-contain bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
      <div className="mx-auto max-w-2xl px-5 pt-6 pb-60 sm:px-8">
        {DAYS.map((d) => (
          <section key={d.day} aria-label={`${d.day} ${d.month}`} className="grid grid-cols-[84px_minmax(0,1fr)] gap-4 border-t border-border py-7 first:border-t-0 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-8">
            {/* A shorter distance for something small. */}
            <StickyEase top={28} distance={0.3}>
              <p className="text-[44px] leading-none font-semibold tracking-tight tabular-nums sm:text-[56px]">{d.day}</p>
              <p className="mt-1.5 text-[14px] font-medium">{d.month}</p>
              <p className="text-[13px] text-muted-foreground">{d.place}</p>
            </StickyEase>
            <ol className="grid gap-5">
              {d.entries.map(([time, text]) => (
                <li key={time} className="rounded-xl bg-muted/60 p-4">
                  <p className="text-[12.5px] text-muted-foreground tabular-nums">{time}</p>
                  <p className="mt-1 text-[15px] leading-relaxed text-pretty">{text}</p>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

"use client";

import { StreakBadge } from "@/components/ui/some-uiux/streak-card/streak-card";

export const title = "Streak badge";

export default function StreakBadgeExample() {
  return (
    <div className="mx-auto grid w-full max-w-[520px] justify-items-center gap-6 p-6">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <StreakBadge count={23} />
        <StreakBadge count={23} today="open" />
        <StreakBadge count={4} unit="week" today="rest" />
        <StreakBadge count={1} unit="month" />
      </div>
      <div className="flex flex-wrap items-start justify-center gap-3">
        <StreakBadge size="md" count={108} />
        <StreakBadge size="md" count={9} today="open" caption="days of journaling" />
        <StreakBadge size="md" count={0} today="open" caption="a new run starts today" />
      </div>
    </div>
  );
}

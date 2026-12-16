"use client";

import { useState } from "react";
import { SmallMultiples, type SmallMultiplesSeries } from "@/components/ui/some-uiux/small-multiples/small-multiples";

export const title = "Weekly, shared scale";

/** 26 invented weeks of sign-ups per plan, compared four weeks back. */
const WEEKS = Array.from({ length: 26 }, (_, i) => ({ short: `W${i + 1}`, long: `Week ${i + 1} of 2026` }));
const plan = (id: string, name: string, base: number, slope: number, swing: number): SmallMultiplesSeries => ({
  id,
  name,
  values: WEEKS.map((_, i) => Math.max(0, Math.round(base + slope * i + swing * Math.sin(i * 1.3 + base)))),
});
const PLANS = [plan("free", "Free", 4200, 38, 260), plan("starter", "Starter", 1650, 21, 120), plan("team", "Team", 980, -6, 70), plan("business", "Business", 410, 9, 40), plan("enterprise", "Enterprise", 64, 0.4, 6), plan("edu", "Education", 520, 1, 90)];
const count = (v: number) => Math.round(v).toLocaleString("en-US");

export default function SmallMultiplesWeekly() {
  const [index, setIndex] = useState<number | null>(null);
  return (
    <div className="mx-auto grid w-full max-w-[920px] gap-3 p-4 sm:p-6">
      <SmallMultiples title="Sign-ups by plan" description="Weekly sign-ups, first 26 weeks of 2026" seriesLabel="Plan" series={PLANS} periods={WEEKS} defaultScale="shared" defaultSort="growth" growthLag={4} formatValue={count} onIndexChange={setIndex} />
      <p className="text-[12.5px] text-muted-foreground" aria-hidden="true">
        onIndexChange: {index === null ? "null (latest week shown)" : `${index} (${WEEKS[index]?.long})`}
      </p>
    </div>
  );
}

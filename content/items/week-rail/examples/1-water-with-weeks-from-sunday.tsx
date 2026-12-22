"use client";

import { useState, type CSSProperties } from "react";
import { WeekRail } from "@/components/ui/some-uiux/week-rail/week-rail";
import { Button } from "@/components/ui/some-uiux/button";
import { TickNumber } from "@/lib/some-uiux/motion";

export const title = "Water, with weeks from Sunday";

const TODAY = "2026-12-09";
const GOAL = 2000;
const START: Record<string, number> = { "2026-12-09": 750, "2026-12-08": 2000, "2026-12-07": 1500, "2026-12-06": 2250, "2026-12-05": 1000, "2026-12-04": 2000, "2026-12-03": 1750, "2026-12-02": 2000, "2026-12-01": 500, "2026-11-30": 1250, "2026-11-29": 2000 };

export default function WaterExample() {
  const [drunk, setDrunk] = useState(START);
  const [day, setDay] = useState(TODAY);
  const ml = drunk[day] ?? 0;
  const add = (n: number) => setDrunk({ ...drunk, [day]: Math.max(0, ml + n) });
  return (
    <div className="mx-auto w-full max-w-[360px] py-4" style={{ "--su-accent": "var(--chart-1)" } as CSSProperties}>
      <WeekRail label="Day" progress={Object.fromEntries(Object.entries(drunk).map(([d, n]) => [d, n / GOAL]))} defaultValue={TODAY} onValueChange={setDay} today={TODAY} min="2026-11-29" weekStartsOn={0} describe={(_, d) => `${drunk[d] ?? 0} of ${GOAL} millilitres`} />
      <div className="mt-3 flex items-center justify-between gap-3 px-2">
        <p className="text-[13px] text-muted-foreground">
          <span className="text-[20px] font-semibold tracking-tight text-foreground">
            <TickNumber value={ml} format={(n) => Math.round(n).toLocaleString("en-US")} />
          </span>{" "}
          of 2,000 ml
        </p>
        <span className="flex gap-1.5">
          <Button variant="ghost" size="sm" aria-disabled={ml === 0 || undefined} className="aria-disabled:opacity-40" onClick={() => add(-250)}>
            Take back
          </Button>
          <Button variant="secondary" size="sm" onClick={() => add(250)}>
            Add 250 ml
          </Button>
        </span>
      </div>
    </div>
  );
}

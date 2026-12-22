"use client";

import { PhaseLedger, type PhaseBlock, type PhaseDay } from "@/components/ui/some-uiux/phase-ledger/phase-ledger";

export const title = "A delivery van";

/** Rounds from 07:00, a stop every so often, no Sundays, and one day in the garage. */
function round(date: string, i: number): PhaseDay {
  const blocks: PhaseBlock[] = [];
  let t = 420 + ((i * 5) % 3) * 10;
  const add = (phase: string, minutes: number) => {
    blocks.push({ phase, start: t, end: t + minutes });
    t += minutes;
  };
  add("load", 25 + ((i * 7) % 4) * 5);
  const stops = 7 + ((i * 3) % 4);
  for (let s = 0; s < stops; s++) {
    add("drive", 14 + ((i * 11 + s * 7) % 6) * 4);
    add("stop", 6 + ((i * 5 + s * 13) % 5) * 3);
    if (s === 3) add("idle", 35 + ((i * 3) % 3) * 5);
  }
  add("drive", 28);
  return { date, blocks };
}

const DAYS = Array.from({ length: 41 }, (_, i) => new Date(Date.UTC(2026, 10, 2 + i)).toISOString().slice(0, 10))
  .filter((d) => new Date(d).getUTCDay() !== 0 && d !== "2026-12-09")
  .map(round);

export default function DeliveryVanExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <PhaseLedger
        title="Van 3, north round"
        totalLabel="On duty"
        defaultView="week"
        phases={[
          { id: "idle", label: "Break", color: "color-mix(in oklab, var(--foreground) 22%, var(--card))", counted: false },
          { id: "load", label: "Loading", color: "var(--chart-4)" },
          { id: "stop", label: "At a stop", color: "var(--chart-3)" },
          { id: "drive", label: "Driving", color: "var(--foreground)" },
        ]}
        days={DAYS}
      />
    </div>
  );
}

"use client";

import { PhaseLedger, type PhaseBlock, type PhaseDay } from "@/components/ui/some-uiux/phase-ledger/phase-ledger";

export const title = "Phase Ledger";

/** The same wobble for the same night on every render. */
const wobble = (n: number) => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

/** One night in cycles of about ninety minutes: deep sleep early, more REM towards the morning, short wakings between. */
function night(date: string, seed: number): PhaseDay {
  const blocks: PhaseBlock[] = [];
  let t = -75 + Math.round(wobble(seed) * 70);
  const up = 400 + Math.round(wobble(seed + 3) * 60);
  const add = (phase: string, minutes: number) => {
    const end = Math.min(up, t + Math.max(3, Math.round(minutes)));
    if (end > t) blocks.push({ phase, start: t, end });
    t = end;
  };
  add("awake", 6 + wobble(seed + 1) * 12);
  for (let c = 0; t < up; c++) {
    const r = (k: number) => wobble(seed * 7 + c * 13 + k);
    add("light", 14 + r(1) * 18);
    add("deep", Math.max(0, 44 - c * 13) + r(2) * 10);
    add("light", 16 + r(3) * 14);
    add("rem", 9 + c * 8 + r(4) * 10);
    if (r(5) > 0.35) add("awake", 3 + r(6) * 8);
  }
  return { date, blocks };
}

const LAST = Date.UTC(2026, 11, 13);
const NIGHTS = Array.from({ length: 43 }, (_, i) => night(new Date(LAST - (42 - i) * 86_400_000).toISOString().slice(0, 10), i + 1));

export default function PhaseLedgerExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <PhaseLedger
        title="Sleep"
        totalLabel="Asleep"
        viewLabels={{ day: "Night" }}
        phases={[
          { id: "awake", label: "Awake", counted: false },
          { id: "rem", label: "REM" },
          { id: "light", label: "Light" },
          { id: "deep", label: "Deep" },
        ]}
        days={NIGHTS}
      />
    </div>
  );
}

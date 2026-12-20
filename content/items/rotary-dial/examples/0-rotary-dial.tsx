"use client";

import { useState } from "react";
import { RotaryDial } from "@/components/ui/some-uiux/rotary-dial/rotary-dial";

export const title = "Rotary dial";

// A kiln's firing programs: short codes on the dial, the full program in the hub and below.
const PROGRAMS = [
  { code: "BSQ", name: "Bisque", temp: "1000 °C", time: "8 h" },
  { code: "GLZ", name: "Glaze", temp: "1240 °C", time: "10 h" },
  { code: "LOW", name: "Low fire", temp: "1060 °C", time: "7 h" },
  { code: "LUS", name: "Lustre", temp: "740 °C", time: "4 h" },
  { code: "DEC", name: "Decal", temp: "800 °C", time: "5 h" },
  { code: "SLW", name: "Slow cool", temp: "1220 °C", time: "14 h" },
  { code: "CDY", name: "Candling", temp: "120 °C", time: "12 h" },
  { code: "TST", name: "Test tile", temp: "1180 °C", time: "3 h" },
];

export default function RotaryDialExample() {
  const [i, setI] = useState(1);
  const p = PROGRAMS[i]!;
  return (
    <div className="grid place-items-center gap-6 px-4 py-10">
      <RotaryDial
        aria-label="Firing program"
        items={PROGRAMS.map((x) => x.code)}
        value={i}
        onValueChange={setI}
        size={280}
        valueText={(_, n) => `${PROGRAMS[n]!.name}, ${PROGRAMS[n]!.temp}`}
        renderCenter={(code) => (
          <>
            <span className="font-mono text-2xl font-semibold tracking-tight">{code}</span>
            <span className="mt-0.5 truncate text-[11px] text-muted-foreground">{p.name}</span>
          </>
        )}
      />
      <dl className="grid w-full max-w-xs grid-cols-3 divide-x divide-border rounded-xl border border-border bg-card text-center">
        {[
          ["Program", p.name],
          ["Peak", p.temp],
          ["Cycle", p.time],
        ].map(([k, v]) => (
          <div key={k} className="px-2 py-2.5">
            <dt className="text-[11px] text-muted-foreground">{k}</dt>
            <dd className="mt-0.5 truncate text-[13px] font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="max-w-xs text-center text-[12.5px] text-muted-foreground">Drag the ring round, tap a code, or focus it and use the arrow keys or the wheel.</p>
    </div>
  );
}

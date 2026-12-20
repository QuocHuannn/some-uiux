"use client";

import { useState } from "react";
import { ToggleLever } from "@/components/ui/some-uiux/toggle-lever/toggle-lever";

export const title = "Console row, one locked";

const PUMPS = [
  { id: "p1", label: "Pump 1" },
  { id: "p2", label: "Pump 2" },
  { id: "p3", label: "Pump 3" },
  { id: "p4", label: "Pump 4 (service)" },
];

export default function ConsoleRowExample() {
  const [on, setOn] = useState<Record<string, boolean>>({ p1: true, p3: true });
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <form aria-labelledby="tl-pumps" className="w-full max-w-lg rounded-xl border border-border bg-card p-4 shadow-xs" onSubmit={(e) => e.preventDefault()}>
        <h3 id="tl-pumps" className="text-[14px] font-medium">
          Irrigation pumps
        </h3>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PUMPS.map((p) => (
            <li key={p.id} className="flex flex-col items-center gap-2 rounded-lg bg-muted/60 px-2 py-3">
              <ToggleLever
                size="sm"
                aria-label={p.label}
                name={p.id}
                disabled={p.id === "p4"}
                lamp="amber"
                checked={!!on[p.id]}
                onCheckedChange={(v) => setOn((s) => ({ ...s, [p.id]: v }))}
              />
              <span aria-hidden className="text-center text-[12px] text-muted-foreground">
                {p.label}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[12.5px] text-muted-foreground" aria-live="polite">
          Running: {PUMPS.filter((p) => on[p.id]).map((p) => p.label).join(", ") || "none"}
        </p>
      </form>
    </div>
  );
}

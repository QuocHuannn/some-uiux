"use client";

import { useState } from "react";
import { TimelineScrubber } from "@/components/ui/some-uiux/timeline-scrubber/timeline-scrubber";

export const title = "Timeline Scrubber";
export const flush = true;

/** Hours 22:00 to 07:00 the next day, on one axis (22 to 31). */
const pad = (n: number) => String(Math.floor(n) % 24).padStart(2, "0");
const clock = (v: number) => `${pad(v)}:${pad((v % 1) * 60)}`;

/** P95 latency in seconds for each quarter hour: flat, one spike around 02:00, flat again. */
function latency(v: number): number {
  const d = v - 26;
  return 0.4 + 2 * Math.exp(-((d - 0.25) ** 2) / 0.3);
}

function Spark() {
  return (
    <svg viewBox="0 0 168 26" className="mt-[6px] h-[26px] w-[168px] text-indigo-500" aria-hidden>
      <polyline points="0,22 50,22 68,2 83,16 100,22 168,22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export default function TimelineScrubberExample() {
  const [value, setValue] = useState(26.25);
  return (
    <div className="w-full pr-[76px] pl-10 pt-[145px] pb-8">
      <TimelineScrubber
        min={22}
        max={31}
        step={0.25}
        bigStep={1}
        tickEvery={1}
        value={value}
        onValueChange={setValue}
        label="Time of night"
        formatTick={(v) => pad(v)}
        formatValue={clock}
        card={(v) => (
          <div className="w-[198px] rounded-xl border bg-card px-[14px] py-3 whitespace-nowrap shadow-md">
            <div className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase">{clock(v)} · Checkout p95</div>
            <div className="mt-[3px] text-[15px] text-foreground">{latency(v) > 1.5 ? `${latency(v).toFixed(1)} s, rolling back` : `${latency(v).toFixed(1)} s, steady`}</div>
            <Spark />
          </div>
        )}
      />
    </div>
  );
}

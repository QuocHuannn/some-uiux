"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CompareSlider } from "@/components/ui/some-uiux/compare-slider/compare-slider";

export const title = "Controlled, any content";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const RUNS = [412, 486, 455, 530, 498, 214, 188];

function OldCard() {
  return (
    <div className="flex size-full flex-col bg-card px-4 pt-12 pb-4 text-[12px] text-muted-foreground sm:px-5 sm:pb-5">
      <p className="m-0 text-[12px] font-semibold tracking-wide text-foreground uppercase">Weekly report</p>
      <table className="mt-2 w-full max-w-[200px] border-collapse text-left tabular-nums">
        <thead>
          <tr className="border-b border-border">
            <th className="py-1 font-medium">Day</th>
            <th className="py-1 text-right font-medium">Runs</th>
          </tr>
        </thead>
        <tbody>
          {DAYS.map((d, i) => (
            <tr key={d} className="border-b border-border/60">
              <td className="py-[3px]">{d}</td>
              <td className="py-[3px] text-right text-foreground">{RUNS[i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NewCard() {
  const max = Math.max(...RUNS);
  return (
    <div className="flex size-full flex-col items-end bg-card px-4 pt-12 pb-4 text-right sm:px-5 sm:pb-5">
      <p className="m-0 text-[13px] text-muted-foreground">Agent runs this week</p>
      <p className="m-0 mt-1 text-[28px] leading-none font-semibold tracking-[-0.02em] tabular-nums">2,783</p>
      <p className="m-0 mt-1.5 text-[12px] text-muted-foreground">Busiest on Thursday</p>
      <div className="mt-auto flex h-[46%] w-full items-end gap-2">
        {RUNS.map((r, i) => (
          <div key={DAYS[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <div className={i === 3 ? "w-full rounded-[4px] bg-primary" : "w-full rounded-[4px] bg-[color-mix(in_srgb,var(--foreground)_14%,transparent)]"} style={{ height: `${(r / max) * 100}%` }} />
            <span className="text-[11px] text-muted-foreground">{DAYS[i]?.[0]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ControlledExample() {
  const [value, setValue] = useState(50);
  const [released, setReleased] = useState<number | null>(null);
  const shown = Math.round(value);

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3 py-2">
      <CompareSlider value={value} onValueChange={setValue} onValueCommit={setReleased} beforeLabel="Current" afterLabel="Redesign" aria-label="Design comparison" className="aspect-[5/4] sm:aspect-[4/3]" before={<OldCard />} after={<NewCard />} />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setValue(100)}>
          Current
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setValue(50)}>
          Half and half
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setValue(0)}>
          Redesign
        </Button>
        <span className="ml-auto text-[12.5px] text-muted-foreground tabular-nums">
          {shown}% current{released !== null && ` · released at ${Math.round(released)}%`}
        </span>
      </div>
    </div>
  );
}

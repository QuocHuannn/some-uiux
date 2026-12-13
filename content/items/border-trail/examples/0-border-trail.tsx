"use client";

import { useState } from "react";
import { BorderTrail } from "@/components/ui/some-uiux/border-trail/border-trail";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Border Trail";
export const flush = true;

const SPEEDS = { slow: 90, default: 160, fast: 280 } as const;
type Speed = keyof typeof SPEEDS;

const SOURCES = [
  { name: "Repository", detail: "2,418 files", done: true },
  { name: "Docs site", detail: "312 pages", done: true },
  { name: "Support inbox", detail: "Reading 9,104 threads", done: false },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function BorderTrailExample() {
  const [speed, setSpeed] = useState<Speed>("default");
  const [width, setWidth] = useState("1");
  const [running, setRunning] = useState(true);

  return (
    <>
      <div className="flex justify-center px-4 py-14">
        <div className="relative w-full max-w-[384px] rounded-2xl border bg-card p-5">
          <BorderTrail active={running} speed={SPEEDS[speed]} width={Number(width)} />
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-semibold tracking-tight">Indexing your workspace</h3>
            <span role="status" className="text-[12.5px] text-muted-foreground">
              {running ? "2 of 3" : "Paused"}
            </span>
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">Agents can search a source as soon as it is done.</p>
          <ul className="mt-4 flex flex-col divide-y rounded-xl border">
            {SOURCES.map((s) => (
              <li key={s.name} className="flex items-center gap-3 px-3 py-2.5 text-[13px]">
                <span className="flex-1 font-medium">{s.name}</span>
                <span className="text-[12.5px] text-muted-foreground">{s.done ? s.detail : running ? s.detail : "Waiting"}</span>
                <span aria-hidden="true" className={s.done ? "size-1.5 rounded-full bg-emerald-500" : "size-1.5 rounded-full bg-muted-foreground/40"} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={(v) => setSpeed(v as Speed)}
              options={[
                { value: "slow", label: "Slow" },
                { value: "default", label: "Default" },
                { value: "fast", label: "Fast" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Width">
            <SegmentedControl
              aria-label="Width"
              size="sm"
              value={width}
              onValueChange={setWidth}
              options={[
                { value: "1", label: "1px" },
                { value: "2", label: "2px" },
                { value: "3", label: "3px" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={running} icon={running ? <Check /> : undefined} className={running ? PRESSED : UNPRESSED} onClick={() => setRunning(!running)}>
            Running
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

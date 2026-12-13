"use client";

import { useEffect, useState } from "react";
import { ScrollingWaveform, formatTime } from "@/components/ui/some-uiux/waveform/waveform";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Scrolling";
export const flush = true;

const SPEEDS = { slow: 16, normal: 32, fast: 64 } as const;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function ScrollingExample() {
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("normal");
  const [paused, setPaused] = useState(false);
  const [seconds, setSeconds] = useState(7);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused]);

  return (
    <>
      <div className="grid place-items-center px-4 py-12 sm:px-8">
        <div className="flex w-full max-w-lg items-center gap-3 rounded-full border bg-card py-2 pl-4 pr-2 shadow-xs">
          <span className="flex flex-none items-center gap-2 text-[13px] font-medium tabular-nums">
            <span aria-hidden="true" className={paused ? "size-2 rounded-full bg-muted-foreground/50" : "size-2 rounded-full bg-red-500"} />
            {paused ? "Paused" : "Recording"} <span className="font-normal text-muted-foreground">{formatTime(seconds)}</span>
          </span>
          <ScrollingWaveform className="min-w-0 flex-1 text-foreground/80" height={32} speed={SPEEDS[speed]} paused={paused} barWidth={2} barGap={2} label="Recording level" />
          <Button variant="secondary" size="sm" className="flex-none rounded-full" onClick={() => setPaused((p) => !p)}>
            {paused ? "Resume" : "Pause"}
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={(v) => setSpeed(v as keyof typeof SPEEDS)}
              options={[
                { value: "slow", label: "Slow" },
                { value: "normal", label: "Normal" },
                { value: "fast", label: "Fast" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={paused} icon={paused ? <Check /> : undefined} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Paused
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

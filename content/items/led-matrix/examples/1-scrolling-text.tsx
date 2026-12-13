"use client";

import { useMemo, useState } from "react";
import { LedMatrix, marqueeFrames } from "@/components/ui/some-uiux/led-matrix/led-matrix";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Scrolling text";
export const flush = true;

const MESSAGES = {
  online: "Agent online",
  queue: "3 calls waiting",
  done: "Run finished: 42 tests passed",
} as const;
const SPEEDS = { slow: 8, normal: 14, fast: 24 } as const;
const COLS = 40;

export default function ScrollingTextExample() {
  const [message, setMessage] = useState<keyof typeof MESSAGES>("online");
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("normal");
  const text = MESSAGES[message];
  const frames = useMemo(() => marqueeFrames(text, COLS, 9), [text]);

  return (
    <>
      <div className="grid place-items-center px-4 py-12">
        <div className="max-w-full overflow-hidden rounded-xl bg-foreground p-3 dark:bg-card dark:ring-1 dark:ring-border">
          <LedMatrix rows={9} cols={COLS} frames={frames} fps={SPEEDS[speed]} size={6} gap={2} offOpacity={0.1} label={text} stillFrame={COLS} className="block text-amber-400" />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Message">
            <SegmentedControl
              aria-label="Message"
              size="sm"
              value={message}
              onValueChange={(v) => setMessage(v as keyof typeof MESSAGES)}
              options={[
                { value: "online", label: "Online" },
                { value: "queue", label: "Queue" },
                { value: "done", label: "Done" },
              ]}
            />
          </PanelRow>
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
      </ExamplePanel>
    </>
  );
}

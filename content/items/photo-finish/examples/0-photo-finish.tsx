"use client";

import { useEffect, useRef, useState } from "react";
import { PhotoFinish, type Racer } from "@/components/ui/some-uiux/photo-finish/photo-finish";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Photo Finish";

const TOTAL = 412;
const BASE = [
  { id: "atlas", name: "Atlas 3", detail: "Hosted · large" },
  { id: "kestrel", name: "Kestrel Pro", detail: "Hosted · large" },
  { id: "fernwood", name: "Fernwood 70B", detail: "Self-hosted" },
  { id: "mini", name: "Atlas 3 Mini", detail: "Hosted · small" },
];
const DURATIONS = { close: [2420, 2460, 3310, 3480], clear: [2420, 2990, 3310, 3480] } as const;
type Mode = keyof typeof DURATIONS;

const frame = (t: number, mode: Mode): Racer[] =>
  BASE.map((b, i) => {
    const d = DURATIONS[mode][i]!;
    const done = t >= d;
    const progress = Math.min(1, t / d);
    return { ...b, progress, tokens: Math.round(progress * TOTAL), finishedMs: done ? d : undefined };
  });

export default function PhotoFinishExample() {
  const [mode, setMode] = useState<Mode>("close");
  const [t, setT] = useState(0);
  const [state, setState] = useState<"idle" | "racing" | "done">("idle");
  const [key, setKey] = useState(0);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const start = () => {
    cancelAnimationFrame(raf.current);
    setKey((k) => k + 1);
    setState("racing");
    const t0 = performance.now();
    const end = Math.max(...DURATIONS[mode]) + 80;
    const step = (now: number) => {
      const el = Math.min(end, now - t0);
      setT(el);
      if (el < end) raf.current = requestAnimationFrame(step);
      else setState("done");
    };
    setT(0);
    raf.current = requestAnimationFrame(step);
  };

  return (
    <>
      <div className="w-full py-2">
        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3">
          <PhotoFinish racers={frame(state === "idle" ? 0 : t, mode)} raceKey={key} title="Summarise the incident report" />
          <Button variant="secondary" disabled={state === "racing"} onClick={start} className="self-start px-3 text-[13px]">
            {state === "idle" ? "Start the race" : state === "racing" ? "Racing" : "Race again"}
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Race">
            <SegmentedControl
              aria-label="Race"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as Mode)}
              options={[
                { value: "close", label: "Close" },
                { value: "clear", label: "Clear winner" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

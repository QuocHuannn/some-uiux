"use client";

import { useRef, useState } from "react";
import { MonitorField } from "@/components/ui/some-uiux/monitor-field/monitor-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Monitor Field";

/** A wandering signal for the demo: drifts toward a target that moves now and then, with a little noise. */
function useWander(start: number, lo: number, hi: number, jitter: number) {
  const state = useRef({ v: start, target: start });
  return () => {
    const s = state.current;
    if (Math.random() < 0.04) s.target = lo + Math.random() * (hi - lo);
    s.v += (s.target - s.v) * 0.12 + (Math.random() - 0.5) * jitter;
    s.v = Math.min(hi, Math.max(lo, s.v));
    return s.v;
  };
}

export default function MonitorFieldExample() {
  const [size, setSize] = useState<"sm" | "md">("md");
  const [rate, setRate] = useState("100");
  const tokens = useWander(42, 8, 96, 6);
  const queue = useWander(3, 0, 14, 0.8);
  const gpu = useWander(0.55, 0.1, 0.98, 0.04);

  return (
    <>
      <div className="mx-auto flex w-full max-w-[360px] flex-col gap-2 px-4 py-8">
        <p className="mb-1 text-[12px] font-medium text-muted-foreground">Batch run · live</p>
        <MonitorField label="Tokens per second" read={tokens} format={(n) => n.toFixed(0)} size={size} interval={Number(rate)} />
        <MonitorField label="Queue depth" read={() => Math.round(queue())} min={0} max={14} format={(n) => n.toFixed(0)} size={size} interval={Number(rate)} />
        <MonitorField label="GPU load" read={gpu} min={0} max={1} format={(n) => `${Math.round(n * 100)}%`} size={size} interval={Number(rate)} />
        <MonitorField label="Spend this hour" read={() => 1.84} format={(n) => `$${n.toFixed(2)}`} size={size} pausable={false} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={[{ value: "sm", label: "sm" }, { value: "md", label: "md" }]} />
          </PanelRow>
          <PanelRow label="Interval">
            <SegmentedControl aria-label="Interval" size="sm" value={rate} onValueChange={setRate} options={["50", "100", "400"].map((v) => ({ value: v, label: `${v} ms` }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PressDepth } from "@/components/ui/some-uiux/press-depth/press-depth";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Press Depth";
export const flush = true;

const DEPTHS = [
  { value: "2", label: "2px" },
  { value: "3", label: "3px" },
  { value: "5", label: "5px" },
];
const TILTS = [
  { value: "6", label: "On" },
  { value: "0", label: "Off" },
];

function Bell({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 11V7a4 4 0 0 1 8 0v4l1 1.5H3Z" />
      <path d="M6.5 14h3" />
      {off && <path d="M2.5 2.5l11 11" />}
    </svg>
  );
}

export default function PressDepthExample() {
  const [depth, setDepth] = useState("3");
  const [tilt, setTilt] = useState("6");
  const [rings, setRings] = useState(0);
  const [muted, setMuted] = useState(false);
  const d = Number(depth);
  const t = Number(tilt);

  return (
    <div className="mx-auto grid w-full max-w-[400px] gap-3 px-4 py-10">
      <div className="grid gap-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="grid gap-0.5">
          <h3 className="text-[15px] font-semibold tracking-tight">Workshop door</h3>
          <p className="text-[13px] text-muted-foreground">{rings === 0 ? "Nobody has rung yet." : `Rung ${rings} ${rings === 1 ? "time" : "times"} this morning.`}</p>
        </div>
        <div className="flex flex-wrap items-start gap-2.5">
          <PressDepth depth={d} tilt={t} tone="accent">
            <Button onClick={() => setRings((r) => r + 1)}>Ring the bell</Button>
          </PressDepth>
          <PressDepth depth={d} tilt={t}>
            <Button variant="secondary" onClick={() => setRings(0)}>
              Reset
            </Button>
          </PressDepth>
          <PressDepth depth={d} tilt={t}>
            <Button variant="secondary" aria-pressed={muted} aria-label="Mute the chime" icon={<Bell off={muted} />} onClick={() => setMuted((m) => !m)} />
          </PressDepth>
        </div>
        <PressDepth depth={d} tilt={t} radius={10} block>
          <Button size="lg" variant="secondary" className="w-full" onClick={() => setRings((r) => r + 1)}>
            Ring from the back door
          </Button>
        </PressDepth>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Depth">
            <SegmentedControl aria-label="Depth" size="sm" options={DEPTHS} value={depth} onValueChange={setDepth} />
          </PanelRow>
          <PanelRow label="Tilt">
            <SegmentedControl aria-label="Tilt" size="sm" options={TILTS} value={tilt} onValueChange={setTilt} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

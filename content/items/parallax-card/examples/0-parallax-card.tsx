"use client";

import { useState } from "react";
import { ParallaxCard, type ParallaxTone } from "@/components/ui/some-uiux/parallax-card";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Parallax Card";
export const flush = true;

const DEPTHS = { subtle: 5, default: 10, deep: 18 } as const;
type Depth = keyof typeof DEPTHS;

const STEPS = [
  { text: "Read the failing test", dot: "bg-emerald-500" },
  { text: "Find the retry loop in webhooks.ts", dot: "bg-emerald-500" },
  { text: "Patch the timeout and add a test", dot: "bg-indigo-500" },
  { text: "Open a pull request", dot: "bg-muted-foreground/40", muted: true },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

const RunPanel = (
  <div className="h-[420px] overflow-hidden rounded-tl-xl rounded-bl-xl border bg-card shadow-[0_8px_24px_rgb(0_0_0/0.06)] dark:bg-[color-mix(in_srgb,var(--background)_70%,black)]">
    <div className="flex items-start gap-2 border-b px-3 py-2">
      <span className="mt-1.5 flex gap-1" aria-hidden="true">
        <span className="size-2 rounded-full bg-muted-foreground/30" />
        <span className="size-2 rounded-full bg-muted-foreground/30" />
        <span className="size-2 rounded-full bg-muted-foreground/30" />
      </span>
      <span className="ml-1 text-[12px] leading-[17px] text-muted-foreground">Run #2184 · fix duplicate webhooks</span>
    </div>
    <ul className="flex flex-col gap-[13.5px] p-4 pt-[14px] text-[12.5px] leading-[19px]">
      {STEPS.map((s) => (
        <li key={s.text} className="flex items-start gap-2.5">
          <span className={`mt-[6px] size-1.5 flex-none rounded-full ${s.dot}`} />
          <span className={s.muted ? "text-muted-foreground" : "text-foreground"}>{s.text}</span>
        </li>
      ))}
    </ul>
  </div>
);

export default function ParallaxCardExample() {
  const [tone, setTone] = useState<ParallaxTone>("accent");
  const [depth, setDepth] = useState<Depth>("default");
  const [grain, setGrain] = useState(true);
  const shared = { tone, grain, depth: DEPTHS[depth] };

  return (
    <>
      <div className="mx-auto grid max-w-[660px] grid-cols-3 gap-4 px-4 py-10">
        <ParallaxCard {...shared} media={RunPanel} className="col-span-2 min-h-[368px]">
          <div className="flex max-w-[140px] flex-col items-start">
            <span className="text-[13px] text-muted-foreground">Agents</span>
            <h3 className="mt-2 text-[22px] leading-[26px] font-semibold tracking-[-0.01em] text-foreground">Hand off a whole ticket</h3>
            <p className="mt-2 text-[14.5px] leading-[23.5px] text-muted-foreground">Point an agent at an issue. It reads the code, makes the change, runs the tests and opens a pull request for you to review.</p>
            <Button size="sm" className="mt-5">
              Start a run
            </Button>
          </div>
        </ParallaxCard>
        <ParallaxCard {...shared} className="min-h-[368px]">
          <div className="max-w-[132px]">
          <span className="block text-[13px] text-muted-foreground">Audit</span>
          <h3 className="mt-2 text-[22px] leading-[26px] font-semibold tracking-[-0.01em] text-foreground">Every step on the record</h3>
          <p className="mt-2 text-[14.5px] leading-[23.5px] text-muted-foreground">Each run keeps its plan, tool calls and diffs, so you can see why a change was made long after it shipped.</p>
          </div>
        </ParallaxCard>
        <ParallaxCard {...shared} className="col-span-3 min-h-[256px]">
          <span className="block text-[13px] text-muted-foreground">Approvals</span>
          <h3 className="mt-2 text-[22px] leading-[26px] font-semibold tracking-[-0.01em] text-foreground">Say yes from anywhere</h3>
          <p className="mt-2 max-w-[340px] text-[14.5px] leading-[23.5px] text-muted-foreground">Risky actions wait for a person. Approve or send back from chat, email or the dashboard, with the diff in front of you.</p>
        </ParallaxCard>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tone">
            <SegmentedControl
              aria-label="Tone"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as ParallaxTone)}
              options={[
                { value: "accent", label: "Accent" },
                { value: "muted", label: "Muted" },
                { value: "plain", label: "Plain" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Depth">
            <SegmentedControl
              aria-label="Depth"
              size="sm"
              value={depth}
              onValueChange={(v) => setDepth(v as Depth)}
              options={[
                { value: "subtle", label: "Subtle" },
                { value: "default", label: "Default" },
                { value: "deep", label: "Deep" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={grain} icon={grain ? <Check /> : undefined} className={grain ? PRESSED : UNPRESSED} onClick={() => setGrain(!grain)}>
            Grain
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

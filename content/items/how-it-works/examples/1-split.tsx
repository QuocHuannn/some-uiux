"use client";

import { useState } from "react";
import { HowItWorks, type HowItWorksStep } from "@/components/ui/some-uiux/how-it-works/how-it-works";
import { IntegrationMark } from "@/components/ui/some-uiux/integrations-section/integrations-section";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Split";
export const flush = true;

const Tick = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

/* Illustrations of each step: inert, drawn with the theme tokens, readable at phone width. */
const frame = "flex size-full items-center justify-center p-4 sm:p-8";
const panel = "w-full max-w-[380px] rounded-xl border bg-card p-4 text-[13px] text-card-foreground shadow-sm";

const ConnectVisual = (
  <div className={frame} aria-hidden="true">
    <div className={panel}>
      <p className="mb-3 font-semibold">Sources</p>
      <ul className="grid gap-2">
        {[
          ["Docs wiki", "Wk", "Read-only", true],
          ["Issue tracker", "IT", "Read-only", true],
          ["Data warehouse", "DW", "Not connected", false],
        ].map(([name, mark, state, on]) => (
          <li key={String(name)} className="flex items-center gap-3 rounded-lg border px-3 py-2">
            <IntegrationMark integration={{ name: String(name), monogram: String(mark) }} size="sm" />
            <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
            <span className={on ? "inline-flex items-center gap-1 text-foreground" : "text-muted-foreground"}>
              {on && <Tick />}
              {state}
            </span>
          </li>
        ))}
      </ul>
    </div>
  </div>
);

const DescribeVisual = (
  <div className={frame} aria-hidden="true">
    <div className={panel}>
      <p className="mb-2 font-semibold">New agent</p>
      <p className="rounded-lg border bg-background p-3 leading-relaxed">
        Every Monday, read last week&apos;s closed issues and draft release notes for the docs wiki. Ask me before publishing.
      </p>
      <p className="mt-3 mb-1.5 text-[12px] font-medium text-muted-foreground">Plan</p>
      <ol className="grid gap-1.5 text-muted-foreground">
        {["Collect closed issues since last Monday", "Group them by area", "Draft notes in the house style", "Wait for approval"].map((s, i) => (
          <li key={s} className="flex gap-2">
            <span className="font-mono text-[12px] tabular-nums">{i + 1}.</span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  </div>
);

const ReviewVisual = (
  <div className={frame} aria-hidden="true">
    <div className={panel}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="font-semibold">Run #1</p>
        <span className="rounded-full border px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground">Needs approval</span>
      </div>
      <ul className="grid gap-2">
        {["Collected 23 issues", "Grouped into 4 areas", "Drafted 412 words"].map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span className="grid size-5 place-items-center rounded-full bg-muted text-foreground">
              <Tick />
            </span>
            {s}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end gap-2">
        <span className="inline-flex h-8 items-center rounded-lg border px-3 font-medium">Edit draft</span>
        <span className="inline-flex h-8 items-center rounded-lg bg-primary px-3 font-medium text-primary-foreground">Approve and publish</span>
      </div>
    </div>
  </div>
);

const STEPS: HowItWorksStep[] = [
  { title: "Connect your sources", text: "Pick the tools the agent may read. It starts read-only; you grant more later.", duration: "2 min", visual: ConnectVisual },
  { title: "Describe the job", text: "Say what done looks like in plain words. The agent drafts a plan you can edit.", duration: "5 min", visual: DescribeVisual },
  { title: "Review, then ship", text: "Watch the first runs step by step and approve anything that writes or sends.", duration: "1 day", visual: ReviewVisual },
];

export default function HowItWorksSplitExample() {
  const [auto, setAuto] = useState<"on" | "off">("on");
  return (
    <>
      <HowItWorks
        // Switching auto-advance starts the tour over.
        key={auto}
        variant="split"
        align="start"
        eyebrow="How it works"
        title="Three steps to your first agent"
        steps={STEPS}
        autoAdvance={auto === "on" ? 6000 : undefined}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Auto-advance">
            <SegmentedControl
              aria-label="Auto-advance"
              size="sm"
              value={auto}
              onValueChange={(v) => setAuto(v as "on" | "off")}
              options={[
                { value: "on", label: "Every 6s" },
                { value: "off", label: "Off" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

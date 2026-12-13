"use client";

import { useState, type ReactNode } from "react";
import { MAGIC_COLORS, MagicCard, type MagicGlow } from "@/components/ui/some-uiux/magic-card/magic-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Magic Card";
export const flush = true;

const NEUTRAL: [string, string] = ["color-mix(in oklab, var(--foreground) 70%, transparent)", "color-mix(in oklab, var(--foreground) 25%, transparent)"];

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d={d} />
  </svg>
);

const FEATURES: { title: string; text: string; icon: ReactNode }[] = [
  { title: "Scheduled runs", text: "Run an agent every night, every hour or on a cron you write. Missed runs catch up when the worker is back.", icon: <Icon d="M8 4.5V8l2.5 1.5M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z" /> },
  { title: "Approvals", text: "Risky steps wait for a person. Approve from the dashboard, email or chat, with the diff in front of you.", icon: <Icon d="m3.5 8.5 3 3 6-7" /> },
  { title: "Audit trail", text: "Every run keeps its plan, tool calls and output, so you can see why a change was made months later.", icon: <Icon d="M4 2.5h6l2.5 2.5v8.5H4zM6.5 7.5h4M6.5 10h4" /> },
];

export default function MagicCardExample() {
  const [glow, setGlow] = useState<MagicGlow>("both");
  const [colours, setColours] = useState<"accent" | "neutral">("accent");

  return (
    <>
      <div className="grid gap-4 px-4 py-12 sm:grid-cols-3 sm:px-8">
        {FEATURES.map((f) => (
          <MagicCard key={f.title} glow={glow} colors={colours === "accent" ? MAGIC_COLORS : NEUTRAL} fillColor={colours === "accent" ? undefined : "color-mix(in oklab, var(--foreground) 6%, transparent)"} className="flex flex-col p-5">
            <span className="grid size-8 place-items-center rounded-[9px] border bg-background text-muted-foreground">{f.icon}</span>
            <h3 className="mt-4 text-[15px] font-semibold tracking-tight">{f.title}</h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{f.text}</p>
            <a href="#" onClick={(e) => e.preventDefault()} className={cn("mt-4 w-fit rounded-[4px] text-[13px] font-medium text-foreground underline-offset-4 hover:underline", focusRing)}>
              Read the guide
            </a>
          </MagicCard>
        ))}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Glow">
            <SegmentedControl
              aria-label="Glow"
              size="sm"
              value={glow}
              onValueChange={(v) => setGlow(v as MagicGlow)}
              options={[
                { value: "both", label: "Border and fill" },
                { value: "border", label: "Border" },
                { value: "fill", label: "Fill" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Colours">
            <SegmentedControl
              aria-label="Colours"
              size="sm"
              value={colours}
              onValueChange={(v) => setColours(v as "accent" | "neutral")}
              options={[
                { value: "accent", label: "Accent" },
                { value: "neutral", label: "Neutral" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

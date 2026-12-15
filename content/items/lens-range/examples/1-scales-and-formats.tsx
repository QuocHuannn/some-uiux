"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { LensRange, type LensRangeProps, type LensRangeValue } from "@/components/ui/some-uiux/lens-range/lens-range";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Scales and formats";

const clock = (v: number) => `${Math.floor(v)}:${String(Math.round((v % 1) * 60)).padStart(2, "0")}`;
const tokens = (v: number) => (v >= 1_000_000 ? `${Number((v / 1_000_000).toFixed(2))}M tokens` : `${Math.round(v / 1000)}k tokens`);

type Scale = { props: Omit<LensRangeProps, "value" | "onValueChange">; start: LensRangeValue; note: string };

const SCALES: Record<string, Scale> = {
  hours: {
    props: {
      label: "Delivery window",
      min: 6,
      max: 22,
      step: 0.25,
      largeStep: 1,
      minStepsBetweenThumbs: 4,
      formatValue: clock,
      presets: [
        { value: 8, label: "Opens" },
        { value: 12.5, label: "Lunch" },
        { value: 18, label: "Closes" },
      ],
      thumbLabels: ["Earliest delivery", "Latest delivery"],
    },
    start: [9, 13],
    note: "Quarter-hour steps; the window never shrinks below one hour.",
  },
  tokens: {
    props: {
      label: "Context budget",
      min: 0,
      max: 2_000_000,
      step: 10_000,
      formatValue: tokens,
      presets: [
        { value: 128_000, label: "Chat" },
        { value: 400_000, label: "Report" },
        { value: 1_000_000, label: "Codebase" },
      ],
    },
    start: [128_000, 1_000_000],
    note: "Presets sit off the 10k grid and are taken exactly; long values fuse into one wide pill.",
  },
  tight: {
    props: { label: "Rating", min: 1, max: 5, step: 0.5, formatValue: (v) => `${v.toFixed(1)} stars` },
    start: [4, 4.5],
    note: "Nine values and no presets: the thumbs meet often and the bubbles fuse.",
  },
};

export default function ScalesAndFormatsExample() {
  const [scale, setScale] = useState("hours");
  const [values, setValues] = useState<Record<string, LensRangeValue>>(() => Object.fromEntries(Object.entries(SCALES).map(([k, s]) => [k, s.start])));
  const [committed, setCommitted] = useState<string | null>(null);
  const s = SCALES[scale]!;
  const fmt = s.props.formatValue!;

  return (
    <>
      <div className="mx-auto grid w-full max-w-[440px] gap-4 px-5 py-10">
        <LensRange
          key={scale}
          {...s.props}
          value={values[scale]}
          onValueChange={(v) => setValues((cur) => ({ ...cur, [scale]: v }))}
          onValueCommit={(v) => setCommitted(`${fmt(v[0])} – ${fmt(v[1])}`)}
        />
        <div className="grid gap-1 text-[12.5px] text-muted-foreground">
          <p>{s.note}</p>
          <p role="status" aria-live="polite">
            Last committed: <span className="font-medium text-foreground tabular-nums">{committed ?? "nothing yet"}</span>
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Scale">
            <SegmentedControl
              aria-label="Scale"
              size="sm"
              value={scale}
              onValueChange={(v) => {
                setScale(v);
                setCommitted(null);
              }}
              options={[
                { value: "hours", label: "Hours" },
                { value: "tokens", label: "Tokens" },
                { value: "tight", label: "Tight" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { AnimatedUnderline, type UnderlineVariant } from "@/components/ui/some-uiux/animated-underline/animated-underline";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Animated Underline";

const LINKS: { variant: UnderlineVariant; label: string; note: string }[] = [
  { variant: "center", label: "Timetable", note: "Grows from the middle" },
  { variant: "slide", label: "Harbour map", note: "In from the start, out through the end" },
  { variant: "redraw", label: "Season pass", note: "Runs off and draws back" },
  { variant: "fill", label: "Lost property", note: "Rises behind the words" },
];

export default function AnimatedUnderlineExample() {
  const [from, setFrom] = useState<"start" | "end">("start");
  const [thickness, setThickness] = useState("0.08");

  return (
    <>
      <ul className="mx-auto grid w-full max-w-[560px] gap-5 px-6 py-12 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-8">
        {LINKS.map((l) => (
          <li key={l.variant} className="flex flex-col gap-1">
            <span className="text-[12px] text-muted-foreground">{l.note}</span>
            <span className="text-[24px] leading-tight font-medium tracking-tight">
              <AnimatedUnderline href="#links" variant={l.variant} from={from} thickness={Number(thickness)}>
                {l.label}
              </AnimatedUnderline>
            </span>
          </li>
        ))}
      </ul>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="From">
            <SegmentedControl
              aria-label="From"
              size="sm"
              value={from}
              onValueChange={(v) => setFrom(v as "start" | "end")}
              options={[
                { value: "start", label: "Start" },
                { value: "end", label: "End" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Thickness">
            <SegmentedControl
              aria-label="Thickness"
              size="sm"
              value={thickness}
              onValueChange={setThickness}
              options={[
                { value: "0.05", label: "Hairline" },
                { value: "0.08", label: "Regular" },
                { value: "0.14", label: "Bold" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

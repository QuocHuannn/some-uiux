"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DitherBarChart, type DitherPalette } from "@/components/ui/some-uiux/dither-bar-chart/dither-bar-chart";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Dither Bar Chart";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const Mark = () => (
  <span aria-hidden="true" className="grid size-[18px] place-items-center rounded-[5px] bg-[oklch(0.62_0.19_42)] text-white">
    <svg viewBox="0 0 12 12" className="size-2.5" fill="currentColor">
      <path d="M6 0l1.3 4.7L12 6l-4.7 1.3L6 12 4.7 7.3 0 6l4.7-1.3z" />
    </svg>
  </span>
);

const WEEKS = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8", "W9", "W10"];
const DATA = {
  this: { passed: [238, 290, 302, 323, 340, 392, 410, 425, 446, 472], review: [86, 92, 118, 98, 126, 118, 102, 108, 124, 104], retried: [66, 56, 56, 56, 58, 66, 66, 50, 46, 58] },
  last: { passed: [180, 212, 204, 240, 262, 251, 290, 312, 301, 340], review: [74, 66, 84, 72, 92, 84, 74, 66, 72, 64], retried: [40, 48, 52, 44, 50, 46, 56, 52, 48, 50] },
};
const SERIES = [
  { key: "passed", label: "Passed" },
  { key: "review", label: "Needs review" },
  { key: "retried", label: "Retried" },
];

export default function Example() {
  const [period, setPeriod] = useState<"this" | "last">("this");
  const [palette, setPalette] = useState<DitherPalette>("editorial");
  const [stacked, setStacked] = useState(true);
  const d = DATA[period];
  const data = WEEKS.map((week, i) => ({ week, passed: d.passed[i], review: d.review[i], retried: d.retried[i] }));
  const total = data.reduce((a, r) => a + (r.passed ?? 0) + (r.review ?? 0) + (r.retried ?? 0), 0);
  const link = palette === "cobalt" ? "text-[oklch(0.5_0.19_262)] dark:text-[oklch(0.72_0.14_262)]" : palette === "auto" ? "text-primary" : "text-[oklch(0.55_0.18_40)] dark:text-[oklch(0.72_0.15_45)]";
  return (
    <>
      <div className="mx-auto flex w-full max-w-[660px] flex-col gap-5">
        <SegmentedControl
          aria-label="Period"
          size="sm"
          className="self-start"
          value={period}
          onValueChange={(v) => setPeriod(v as "this" | "last")}
          options={[
            { value: "this", label: "This quarter" },
            { value: "last", label: "Last quarter" },
          ]}
        />
        <DitherBarChart
          data={data}
          x="week"
          series={SERIES}
          stacked={stacked}
          palette={palette}
          label="Agent runs per week by outcome"
          header={
            <>
              <Mark />
              Kestrel Registry
            </>
          }
          eyebrow="Weekly volume"
          headline={
            <>
              <p className="text-[52px] font-bold leading-none tracking-[-0.03em] text-foreground tabular-nums">{total.toLocaleString("en-US")}</p>
              <p className="mt-2.5 text-[17px] text-muted-foreground">agent runs shipped {period === "this" ? "this" : "last"} quarter</p>
            </>
          }
          totalLabel="10 weeks, 3 outcomes"
          footer={
            <a href="#registry" className={`rounded-sm font-medium underline-offset-4 hover:underline ${link}`}>
              kestrel.dev
            </a>
          }
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Palette">
            <SegmentedControl
              aria-label="Palette"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as DitherPalette)}
              options={[
                { value: "editorial", label: "Editorial" },
                { value: "cobalt", label: "Cobalt" },
                { value: "auto", label: "Auto" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={stacked ? <Check /> : undefined} className={stacked ? PRESSED : UNPRESSED} aria-pressed={stacked} onClick={() => setStacked(!stacked)}>
            Stacked
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

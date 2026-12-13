"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DitherLineChart, type DitherPalette } from "@/components/ui/some-uiux/dither-line-chart/dither-line-chart";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Dither Line Chart";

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

const DATA = {
  this: { p50: [825, 816, 794, 839, 766, 747, 773, 778, 736, 746, 718, 670, 687, 634], p95: [2152, 2083, 1850, 1815, 1993, 1773, 1788, 1726, 1834, 1739, 1792, 1788, 1722, 1739] },
  last: { p50: [980, 940, 960, 900, 920, 880, 900, 860, 870, 840, 860, 820, 830, 800], p95: [2600, 2480, 2550, 2400, 2300, 2420, 2250, 2200, 2300, 2150, 2100, 2200, 2050, 2000] },
};
const SERIES = [
  { key: "p50", label: "Median" },
  { key: "p95", label: "Slowest 5%" },
];
// The headline: median over every run in the window, not the median of the daily medians.
const MEDIAN = { this: 684, last: 842 };
const ms = (v: number) => `${Math.round(v)} ms`;

export default function Example() {
  const [period, setPeriod] = useState<"this" | "last">("this");
  const [palette, setPalette] = useState<DitherPalette>("editorial");
  const [line, setLine] = useState<"smooth" | "pixel">("smooth");
  const [area, setArea] = useState(true);
  const d = DATA[period];
  const data = d.p50.map((p50, i) => ({ day: `Nov ${i + 1}`, p50, p95: d.p95[i] }));
  const median = MEDIAN[period];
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
        <DitherLineChart
          data={data}
          x="day"
          series={SERIES}
          format={ms}
          palette={palette}
          line={line}
          smooth
          area={area}
          label="Run latency in ms"
          header={
            <>
              <Mark />
              Kestrel Registry
            </>
          }
          eyebrow="Latency envelope"
          headline={
            <>
              <p className="text-[52px] font-bold leading-none tracking-[-0.03em] text-foreground tabular-nums">{ms(median)}</p>
              <p className="mt-2.5 text-[17px] text-muted-foreground">median agent response latency</p>
            </>
          }
          totalLabel="14-day rolling window"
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
          <PanelRow label="Line">
            <SegmentedControl aria-label="Line" size="sm" value={line} onValueChange={(v) => setLine(v as "smooth" | "pixel")} options={[{ value: "smooth", label: "Smooth" }, { value: "pixel", label: "Pixel" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={area ? <Check /> : undefined} className={area ? PRESSED : UNPRESSED} aria-pressed={area} onClick={() => setArea(!area)}>
            Area
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

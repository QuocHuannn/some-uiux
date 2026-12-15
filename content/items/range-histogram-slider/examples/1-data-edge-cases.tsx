"use client";

import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { RangeHistogramSlider, type RangeHistogramValue } from "@/components/ui/some-uiux/range-histogram-slider/range-histogram-slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Data edge cases";

type Kind = "gaps" | "equal" | "huge" | "empty";

/** Each dataset is built the same way on every render. */
function build(kind: Kind): number[] {
  if (kind === "empty") return [];
  if (kind === "equal") return Array.from({ length: 240 }, () => 42);
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  // Half a million latencies with one slow outlier: the tallest bar dwarfs its neighbours, and the outlier still shows.
  if (kind === "huge") return Array.from({ length: 500_000 }, (_, i) => (i === 0 ? 2000 : Math.round(120 + 80 * Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand()) ** 2)));
  // Two clusters with empty bars between them.
  return Array.from({ length: 300 }, (_, i) => (i % 3 === 0 ? Math.round(700 + rand() * 120) : Math.round(100 + rand() * 160)));
}

const LABEL: Record<Kind, { label: string; unit: (v: number) => string }> = {
  gaps: { label: "Response size", unit: (v) => `${v} kB` },
  equal: { label: "Seats per team", unit: (v) => String(v) },
  huge: { label: "Latency", unit: (v) => `${v.toLocaleString("en-US")} ms` },
  empty: { label: "Run cost", unit: (v) => `$${v}` },
};

export default function RangeHistogramEdgeCases() {
  const [kind, setKind] = useState<Kind>("gaps");
  const data = useMemo(() => build(kind), [kind]);
  const [range, setRange] = useState<RangeHistogramValue | null>(null);
  const { label, unit } = LABEL[kind];
  const inRange = range ? data.filter((v) => v >= range[0] && v <= range[1]).length : data.length;

  return (
    <>
      <div className="mx-auto grid w-full max-w-[440px] gap-4 px-5 py-10">
        <RangeHistogramSlider key={kind} label={label} data={data} bins={kind === "huge" ? 48 : 32} formatValue={unit} onValueChange={setRange} />
        <div className="flex items-baseline justify-between gap-3 border-t pt-3 text-[13px] text-muted-foreground">
          <span>{data.length ? "Rows in this range" : "No rows yet"}</span>
          <span dir="auto" className="tabular-nums">
            <span className="font-medium text-foreground">{inRange.toLocaleString("en-US")}</span> of {data.length.toLocaleString("en-US")}
          </span>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={kind}
              onValueChange={(v) => {
                setKind(v as Kind);
                setRange(null);
              }}
              options={[
                { value: "gaps", label: "Gaps" },
                { value: "equal", label: "All equal" },
                { value: "huge", label: "Huge counts" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

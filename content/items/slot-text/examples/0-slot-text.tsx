"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SlotText } from "@/components/ui/some-uiux/slot-text/slot-text";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Slot Text";

const PERIODS = {
  today: { label: "Today", revenue: 4182, change: 3.1 },
  week: { label: "Week", revenue: 31904, change: 12.4 },
  month: { label: "Month", revenue: 128377, change: -4.6 },
  year: { label: "Year", revenue: 1486210, change: 28.9 },
};
type Period = keyof typeof PERIODS;

const money = (v: number) => `$${v.toLocaleString("en-US")}`;
const pct = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;

export default function SlotTextExample() {
  const [period, setPeriod] = useState<Period>("week");
  const [spins, setSpins] = useState("1");
  const p = PERIODS[period];

  return (
    <>
      <div className="flex justify-center px-5 py-12">
        <div className="grid w-full max-w-[400px] gap-4 rounded-2xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span aria-hidden className="size-2 rounded-full bg-foreground" />
              Revenue
            </span>
            <SlotText value={p.change} format={pct} spins={0} className={p.change < 0 ? "font-medium text-red-600 dark:text-red-400" : "font-medium text-emerald-700 dark:text-emerald-400"} />
          </div>
          <SlotText value={p.revenue} format={money} spins={Number(spins)} announce className="text-[40px] font-medium tracking-tight" />
          <SegmentedControl
            aria-label="Period"
            value={period}
            onValueChange={(v) => setPeriod(v as Period)}
            options={(Object.keys(PERIODS) as Period[]).map((k) => ({ value: k, label: PERIODS[k].label }))}
          />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Spins">
            <SegmentedControl
              aria-label="Spins"
              size="sm"
              value={spins}
              onValueChange={setSpins}
              options={[
                { value: "0", label: "0" },
                { value: "1", label: "1" },
                { value: "2", label: "2" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

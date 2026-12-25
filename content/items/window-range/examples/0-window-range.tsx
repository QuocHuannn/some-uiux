"use client";

import { useState } from "react";
import { Odometer } from "@/lib/some-uiux/motion";
import { dateText } from "@/lib/some-uiux/utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WindowRange, type WindowRangeValue } from "@/components/ui/some-uiux/window-range/window-range";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { DAY, ELECTRICITY, FIRST_DAY, WATER, dayFormat, weekTicks } from "./data";

export const title = "Window Range";

const LAST = ELECTRICITY.length - 1;
const TICKS = weekTicks(ELECTRICITY.length);
/** "4 wk", "2 wk 3 d" or "6 d" for an inclusive span of days. */
const weeks = (span: number) => {
  const n = span + 1;
  const w = Math.floor(n / 7);
  const d = n % 7;
  return [w && `${w} wk`, d && `${d} d`].filter(Boolean).join(" ");
};
const day = (i: number) => dateText(dayFormat, FIRST_DAY + i * DAY);
const SPANS = { week: 7, month: 28, quarter: 91 } as const;

export default function WindowRangeExample() {
  const [period, setPeriod] = useState<WindowRangeValue>([LAST - 27, LAST]);
  const [meter, setMeter] = useState("power");
  const [live, setLive] = useState("on");
  const [state, setState] = useState("default");
  const power = meter === "power";
  const data = power ? ELECTRICITY : WATER;
  const days = period[1] - period[0] + 1;
  const slice = data.slice(period[0], period[1] + 1);
  const total = slice.reduce((a, b) => a + b, 0);
  const peak = Math.max(...slice);
  const preset = (Object.keys(SPANS) as (keyof typeof SPANS)[]).find((k) => SPANS[k] === days && period[1] === LAST) ?? "custom";
  const unit = power ? "kWh" : "L";

  return (
    <>
      <div className="mx-auto w-full max-w-[540px] px-4 py-10">
        <div className="grid gap-5 rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-0.5">
              <span className="text-[13px] text-muted-foreground">Harbour Street office · {power ? "electricity" : "water"}</span>
              <span className="flex items-baseline gap-1.5">
                <Odometer value={total} format={(n) => Math.round(n).toLocaleString("en-US")} className="text-[28px] leading-9 font-semibold tracking-tight" />
                <span className="text-[13px] text-muted-foreground">{unit}</span>
              </span>
              <span className="text-[12.5px] text-muted-foreground">
                Busiest day <span className="font-medium text-foreground tabular-nums">{peak.toLocaleString("en-US")} {unit}</span>, average{" "}
                <span className="font-medium text-foreground tabular-nums">{Math.round(total / days).toLocaleString("en-US")}</span> a day
              </span>
            </div>
            <SegmentedControl
              aria-label="Billing span"
              size="sm"
              value={preset}
              disabled={state === "disabled"}
              onValueChange={(v) => setPeriod([LAST - SPANS[v as keyof typeof SPANS] + 1, LAST])}
              options={[
                { value: "week", label: "Week" },
                { value: "month", label: "4 wk" },
                { value: "quarter", label: "13 wk" },
              ]}
            />
          </div>
          <WindowRange
            label="Billing period"
            data={data}
            value={period}
            onValueChange={setPeriod}
            minSpan={6}
            formatValue={day}
            formatSpan={weeks}
            ticks={TICKS}
            live={live === "on"}
            disabled={state === "disabled"}
          />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Meter">
            <SegmentedControl
              aria-label="Meter"
              size="sm"
              value={meter}
              onValueChange={setMeter}
              options={[
                { value: "power", label: "Electricity" },
                { value: "water", label: "Water" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Live">
            <SegmentedControl
              aria-label="Live"
              size="sm"
              value={live}
              onValueChange={setLive}
              options={[
                { value: "on", label: "On" },
                { value: "off", label: "Off" },
              ]}
            />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={setState}
              options={[
                { value: "default", label: "Default" },
                { value: "disabled", label: "Disabled" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WindowRange, type WindowRangeProps, type WindowRangeValue } from "@/components/ui/some-uiux/window-range/window-range";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { MONTHLY, REQUESTS, REVENUE } from "./data";

export const title = "Density and limits";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hourly = (h: number) => `${WEEKDAYS[Math.floor(h / 24) % 7]} ${String(h % 24).padStart(2, "0")}:00`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

type Setup = { props: Omit<WindowRangeProps, "value" | "onValueChange">; start: WindowRangeValue; note: string };

const SETUPS: Record<string, Setup> = {
  hours: {
    props: {
      label: "Request window",
      data: REQUESTS,
      minSpan: 6,
      maxSpan: 72,
      largeStep: 24,
      formatValue: hourly,
      formatSpan: (span) => `${span} hours`,
      ticks: [0, 1, 2].map((w) => ({ value: w * 7 * 24, label: `Week ${w + 1}` })),
    },
    start: [200, 248],
    note: "504 hourly points. The window stays between 6 and 72 hours: pull an edge past a limit and it strains back.",
  },
  weeks: {
    props: {
      label: "Revenue weeks",
      data: REVENUE,
      minSpan: 3,
      formatValue: (w) => `Week ${w + 1}`,
      formatSpan: (span) => `${span + 1} weeks`,
      ticks: [0, 13, 26, 39].map((w, q) => ({ value: w, label: `Q${q + 1}` })),
    },
    start: [26, 38],
    note: "52 weekly points and a four-week minimum. Flick the window and it coasts, then bumps softly into the end.",
  },
  months: {
    props: {
      label: "Months",
      data: MONTHLY,
      minSpan: 1,
      formatValue: (m) => MONTHS[m] ?? "",
      formatSpan: (span) => `${span + 1} months`,
      ticks: MONTHS.map((label, value) => ({ value, label })),
    },
    start: [2, 4],
    note: "Six points: each step is a sixth of the chart, so every drag lands on a month.",
  },
  flat: {
    props: {
      label: "Uptime",
      data: Array.from({ length: 30 }, () => 100),
      formatValue: (d) => `Day ${d + 1}`,
    },
    start: [10, 19],
    note: "A series that never changes draws a level line; the span readout is hidden.",
  },
};

export default function DensityAndLimitsExample() {
  const [setup, setSetup] = useState("hours");
  const [size, setSize] = useState("default");
  const [values, setValues] = useState<Record<string, WindowRangeValue>>(() => Object.fromEntries(Object.entries(SETUPS).map(([k, s]) => [k, s.start])));
  const [committed, setCommitted] = useState<string | null>(null);
  const s = SETUPS[setup]!;
  const fmt = s.props.formatValue!;

  return (
    <>
      <div className="mx-auto grid w-full max-w-[520px] gap-4 px-5 py-10">
        <WindowRange
          key={setup}
          {...s.props}
          height={size === "compact" ? 64 : size === "tall" ? 180 : 112}
          value={values[setup]}
          onValueChange={(v) => setValues((cur) => ({ ...cur, [setup]: v }))}
          onValueCommit={(v) => setCommitted(`${fmt(v[0])} – ${fmt(v[1])}`)}
        />
        <div className="grid gap-1 text-[12.5px] text-muted-foreground">
          <p>{s.note}</p>
          <p role="status" aria-live="polite">
            Settled on: <span className="font-medium text-foreground tabular-nums">{committed ?? "nothing yet"}</span>
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={setup}
              onValueChange={(v) => {
                setSetup(v);
                setCommitted(null);
              }}
              options={[
                { value: "hours", label: "Hours" },
                { value: "weeks", label: "Weeks" },
                { value: "months", label: "Months" },
                { value: "flat", label: "Flat" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Height">
            <SegmentedControl
              aria-label="Height"
              size="sm"
              value={size}
              onValueChange={setSize}
              options={[
                { value: "compact", label: "Compact" },
                { value: "default", label: "Default" },
                { value: "tall", label: "Tall" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

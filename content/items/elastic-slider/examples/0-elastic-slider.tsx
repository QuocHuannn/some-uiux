"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ElasticSlider } from "@/components/ui/some-uiux/elastic-slider/elastic-slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Elastic Slider";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Quiet = () => (
  <svg {...S}>
    <path d="M2.5 6v4h2.5L8.5 13V3L5 6z" />
  </svg>
);
const Loud = () => (
  <svg {...S}>
    <path d="M2 6v4h2.5L8 13V3L4.5 6z" />
    <path d="M10.5 6a2.5 2.5 0 0 1 0 4M12 4a5 5 0 0 1 0 8" />
  </svg>
);
/** Speed gauges: the needle low for slower, high for faster. */
const Slow = () => (
  <svg {...S}>
    <path d="M2.5 11.5a5.5 5.5 0 0 1 11 0" />
    <path d="M8 11.5 4.8 9" />
  </svg>
);
const Fast = () => (
  <svg {...S}>
    <path d="M2.5 11.5a5.5 5.5 0 0 1 11 0" />
    <path d="M8 11.5 11.2 9" />
  </svg>
);

const SPEEDS = [0.5, 1, 1.5, 2];
const EPISODE_MIN = 42;
const speed = (v: number) => `${Number(v.toFixed(2))}×`;

export default function ElasticSliderExample() {
  const [rate, setRate] = useState(1);
  const [detents, setDetents] = useState("on");
  const [state, setState] = useState("default");
  const disabled = state === "disabled";

  return (
    <>
      <div className="mx-auto grid w-full max-w-[420px] gap-8 px-5 py-10">
        <ElasticSlider label="Volume" defaultValue={64} formatValue={(v) => `${v}%`} startIcon={<Quiet />} endIcon={<Loud />} disabled={disabled} />
        <div className="grid gap-2">
          <ElasticSlider
            label="Playback speed"
            value={rate}
            onValueChange={setRate}
            min={0.5}
            max={2}
            step={0.05}
            largeStep={0.25}
            marks={detents === "on" ? SPEEDS.map((value) => ({ value, label: speed(value) })) : undefined}
            formatValue={speed}
            startIcon={<Slow />}
            endIcon={<Fast />}
            disabled={disabled}
          />
          <p dir="auto" className="text-[12.5px] text-muted-foreground">
            The episode plays in <span className="font-medium text-foreground tabular-nums">{Math.round(EPISODE_MIN / rate)} min</span> at this speed.
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Detents">
            <SegmentedControl
              aria-label="Detents"
              size="sm"
              value={detents}
              onValueChange={setDetents}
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

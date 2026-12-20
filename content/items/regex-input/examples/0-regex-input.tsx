"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { RegexInput } from "@/components/ui/some-uiux/regex-input/regex-input";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Regex Input";
export const flush = true;

/** A warehouse scanner log; the presets pull order numbers out of it, hang on it, or fail to compile. */
const LOG = `08:14:02 PICK  bin C-14  order WH-20931  qty 3
08:14:40 PACK  order WH-20931  box M
08:15:07 PICK  bin A-02  order WH-20944  qty 1
08:16:55 ERROR scanner 7 lost signal near dock 2
08:17:31 SHIP  order WH-20931  carrier slot 4`;
const RUNAWAY = "pick pack ship pick pack ship pick pack ship pick pack ship pick pack ship!";
const PRESETS: Record<string, { pattern: string; flags: string; sample: string }> = {
  orders: { pattern: "order (?<id>WH-\\d{5})", flags: "", sample: LOG },
  errors: { pattern: "^(\\d\\d:\\d\\d:\\d\\d) ERROR (.+)$", flags: "m", sample: LOG },
  runaway: { pattern: "^(\\w+\\s?)*$", flags: "", sample: RUNAWAY },
  broken: { pattern: "bin ([A-Z]-\\d+", flags: "", sample: LOG },
};
const OPTIONS = [
  { value: "orders", label: "Order ids" },
  { value: "errors", label: "Errors" },
  { value: "runaway", label: "Runaway" },
  { value: "broken", label: "Broken" },
];

export default function RegexInputExample() {
  const [preset, setPreset] = useState("orders");
  const [pattern, setPattern] = useState(PRESETS.orders.pattern);
  const [flags, setFlags] = useState(PRESETS.orders.flags);
  const [sample, setSample] = useState(PRESETS.orders.sample);
  return (
    <div className="mx-auto grid w-full max-w-[600px] justify-items-center px-4 py-10">
      <RegexInput value={pattern} onValueChange={setPattern} flags={flags} onFlagsChange={setFlags} sample={sample} onSampleChange={setSample} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Preset">
            <SegmentedControl
              aria-label="Preset pattern"
              size="sm"
              options={OPTIONS}
              value={preset}
              onValueChange={(v) => {
                setPreset(v);
                setPattern(PRESETS[v].pattern);
                setFlags(PRESETS[v].flags);
                setSample(PRESETS[v].sample);
              }}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

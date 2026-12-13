"use client";

import { useState } from "react";
import { JsonInspector } from "@/components/ui/some-uiux/json-inspector/json-inspector";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Broken JSON";

const SAMPLES = {
  "Missing comma": `{
  "id": "evt_7Q2M4K",
  "type": "order.shipped"
  "livemode": false,
  "data": { "order": "ord_10482" }
}`,
  "Trailing comma": `{
  "id": "evt_7Q2M4K",
  "type": "order.shipped",
  "livemode": false,
  "data": { "order": "ord_10482" },
}`,
  "Single quotes": `{
  "id": "evt_7Q2M4K",
  'type': "order.shipped",
  "livemode": false,
  "data": { "order": "ord_10482" }
}`,
  "Cut off": `{
  "id": "evt_7Q2M4K",
  "type": "order.shipped",
  "livemode": false,
  "data": { "order": "ord_10482"`,
} as const;

export default function BrokenJsonExample() {
  const [kind, setKind] = useState<keyof typeof SAMPLES>("Missing comma");
  return (
    <>
      <div className="px-0.5 py-4"><JsonInspector text={SAMPLES[kind]} label="Response body" /></div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Problem">
            <SegmentedControl aria-label="Problem" size="sm" value={kind} onValueChange={(v) => setKind(v as keyof typeof SAMPLES)} options={Object.keys(SAMPLES).map((k) => ({ value: k, label: k }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

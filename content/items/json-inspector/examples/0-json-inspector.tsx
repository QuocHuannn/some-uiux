"use client";

import { useState } from "react";
import { JsonInspector } from "@/components/ui/some-uiux/json-inspector/json-inspector";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { EVENT } from "../data";

export const title = "JSON Inspector";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const DEPTHS = { "1": 1, "2": 2, All: 99 } as const;
const PREFIX = { None: "", $: "$", body: "body" } as const;

export default function JsonInspectorExample() {
  const [depth, setDepth] = useState<keyof typeof DEPTHS>("2");
  const [prefix, setPrefix] = useState<keyof typeof PREFIX>("None");
  const [searchable, setSearchable] = useState(true);
  return (
    <>
      <div className="px-0.5 py-4">
      <JsonInspector
        key={depth}
        value={EVENT}
        label="order.shipped"
        meta={<Badge tone="success" size="sm" shape="pill">200</Badge>}
        defaultExpandDepth={DEPTHS[depth]}
        pathRoot={PREFIX[prefix]}
        searchable={searchable}
      />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Open levels">
            <SegmentedControl aria-label="Open levels" size="sm" value={depth} onValueChange={(v) => setDepth(v as keyof typeof DEPTHS)} options={Object.keys(DEPTHS).map((k) => ({ value: k, label: k }))} />
          </PanelRow>
          <PanelRow label="Path prefix">
            <SegmentedControl aria-label="Path prefix" size="sm" value={prefix} onValueChange={(v) => setPrefix(v as keyof typeof PREFIX)} options={Object.keys(PREFIX).map((k) => ({ value: k, label: k }))} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={searchable ? <Check /> : undefined} className={searchable ? PRESSED : UNPRESSED} onClick={() => setSearchable((s) => !s)}>
            Search
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

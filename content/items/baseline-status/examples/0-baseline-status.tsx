"use client";

import { useState } from "react";
import { BaselineStatus, type BaselineTier, type KnownFeature } from "@/components/ui/some-uiux/baseline-status/baseline-status";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Baseline status";
export const flush = true;

// Support data as of October 2025 (web-features). Keep your own copy current.
const ROWS: { feature: string; name: string; code: string; status: BaselineTier; since?: string; check: KnownFeature }[] = [
  { feature: "Modal dialog", name: "the dialog element", code: "<dialog>", status: "widely", since: "Sep 2024", check: "dialog" },
  { feature: "Container queries", name: "container queries", code: "@container", status: "widely", since: "Aug 2025", check: "container-queries" },
  { feature: "Parent selector", name: ":has()", code: ":has()", status: "newly", since: "Dec 2023", check: "has" },
  { feature: "Popover API", name: "the Popover API", code: "popover", status: "newly", since: "Apr 2024", check: "popover" },
  { feature: "View transitions", name: "view transitions", code: "startViewTransition()", status: "newly", since: "Oct 2025", check: "view-transitions" },
  { feature: "Animating to auto", name: "interpolate-size", code: "interpolate-size", status: "limited", check: "interpolate-size" },
];

export default function BaselineStatusExample() {
  const [size, setSize] = useState<"sm" | "md">("md");
  const [glyph, setGlyph] = useState(false);
  const [checks, setChecks] = useState(true);
  return (
    <>
      <div className="px-4 py-10 sm:px-8">
        <section aria-labelledby="bs-table" className="mx-auto w-full max-w-2xl">
          <h3 id="bs-table" className="text-[14px] font-semibold">
            Platform features this dialog relies on
          </h3>
          <p className="mt-1 text-[12.5px] text-muted-foreground">Support data as of October 2025.</p>
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
            {ROWS.map((r) => (
              <li key={r.code} className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium">{r.feature}</p>
                  <code className="font-mono text-[12px] text-muted-foreground">{r.code}</code>
                </div>
                <BaselineStatus status={r.status} since={r.since} size={size} iconOnly={glyph} feature={r.name} check={checks ? r.check : undefined} className="sm:justify-end" />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as "sm" | "md")}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Show">
            <Switch checked={glyph} onCheckedChange={setGlyph} label="Glyph only" />
            <Switch checked={checks} onCheckedChange={setChecks} label="Test this browser" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

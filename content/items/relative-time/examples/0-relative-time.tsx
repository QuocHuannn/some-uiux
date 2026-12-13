"use client";

import { useState, useSyncExternalStore } from "react";
import { RelativeTime, type RelativeTimeStyle } from "@/components/ui/some-uiux/relative-time/relative-time";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Relative Time";

/* The page is rendered at a fixed moment; once it is live the events move to "now", so the labels tick. */
const PINNED = Date.parse("2026-12-12T09:30:00Z");
const S = 1000;
const M = 60 * S;
const H = 60 * M;
const D = 24 * H;

const EVENTS = [
  { what: "Deploy of support-triage finished", by: "CI", ago: 4 * S },
  { what: "Eval run started on retrieval v2", by: "Lena Fischer", ago: 42 * S },
  { what: "Prompt v12 published", by: "Ivo Brandt", ago: 18 * M },
  { what: "Provider key rotated", by: "Priya Nair", ago: 3 * H + 12 * M },
  { what: "Invoice INV-20950 paid", by: "Billing", ago: 26 * H },
  { what: "Nightly batch scheduled", by: "Scheduler", ago: -2 * H - 5 * M },
  { what: "Workspace created", by: "Ana Costa", ago: 41 * D },
];

let mountedAt = 0;
const noSubscribe = () => () => {};
const liveBase = () => (mountedAt ||= Date.now());
const pinnedBase = () => null;

const ZONES = { utc: ["UTC"], world: ["UTC", "America/New_York", "Asia/Tokyo"] } as const;

export default function RelativeTimeExample() {
  const [format, setFormat] = useState<RelativeTimeStyle>("long");
  const [zones, setZones] = useState<keyof typeof ZONES>("world");
  const [copyable, setCopyable] = useState(true);

  // Fixed on the server and during hydration, then the moment the page came alive (kept for the page's life).
  const base = useSyncExternalStore(noSubscribe, liveBase, pinnedBase);
  const at = base ?? PINNED;

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <ul className="divide-y rounded-xl border bg-card">
        {EVENTS.map((e) => (
          <li key={e.what} className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-[13px]">
            <span className="min-w-0">
              <span className="block truncate font-medium">{e.what}</span>
              <span className="text-[12px] text-muted-foreground">{e.by}</span>
            </span>
            <span className="flex-none text-[12.5px] text-muted-foreground">
              <RelativeTime date={at - e.ago} now={base === null ? PINNED : undefined} format={format} zones={[...ZONES[zones]]} copyable={copyable} />
            </span>
          </li>
        ))}
      </ul>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Format">
            <SegmentedControl
              aria-label="Format"
              size="sm"
              value={format}
              onValueChange={(v) => setFormat(v as RelativeTimeStyle)}
              options={[
                { value: "long", label: "Long" },
                { value: "short", label: "Short" },
                { value: "narrow", label: "Narrow" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Zones">
            <SegmentedControl
              aria-label="Zones"
              size="sm"
              value={zones}
              onValueChange={(v) => setZones(v as keyof typeof ZONES)}
              options={[
                { value: "utc", label: "UTC" },
                { value: "world", label: "UTC, New York, Tokyo" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Copy">
            <Switch aria-label="Copy button in the card" checked={copyable} onCheckedChange={setCopyable} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

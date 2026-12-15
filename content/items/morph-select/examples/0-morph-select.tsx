"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { MorphSelect, type MorphSelectItem } from "@/components/ui/some-uiux/morph-select/morph-select";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Morph Select";

const ring = (children: React.ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden className="size-4">
    {children}
  </svg>
);

const STATUS: MorphSelectItem[] = [
  { value: "backlog", label: "Backlog", icon: ring(<circle cx="8" cy="8" r="5.5" strokeDasharray="2 2.2" />) },
  { value: "todo", label: "To do", icon: ring(<circle cx="8" cy="8" r="5.5" />) },
  {
    value: "progress",
    label: "In progress",
    icon: ring(
      <>
        <circle cx="8" cy="8" r="5.5" />
        <path d="M8 8V2.5A5.5 5.5 0 0 1 13.5 8z" fill="currentColor" stroke="none" />
      </>,
    ),
  },
  {
    value: "review",
    label: "In review",
    icon: ring(
      <>
        <circle cx="8" cy="8" r="5.5" />
        <path d="M8 8V2.5A5.5 5.5 0 1 1 2.5 8z" fill="currentColor" stroke="none" />
      </>,
    ),
  },
  {
    value: "done",
    label: "Done",
    icon: ring(
      <>
        <circle cx="8" cy="8" r="5.5" fill="currentColor" stroke="none" />
        <path d="m5.5 8.2 1.7 1.7 3.3-3.6" stroke="var(--background)" strokeWidth="1.6" />
      </>,
    ),
  },
  { value: "cancelled", label: "Cancelled", disabled: true, icon: ring(<path d="m5 5 6 6m0-6-6 6" />) },
];

const person = (value: string, label: string, file: string) => ({ value, label, icon: <Avatar label={label} src={`/demo/workspace/avatars/${file}.svg`} size="xs" shape="circle" decorative /> });
const PEOPLE: MorphSelectItem[] = [
  { value: "none", label: "No one" },
  { label: "Team", options: [person("olivia", "Olivia Bennett", "olivia-bennett"), person("tomas", "Tomas Ortega", "tomas-ortega"), person("priya", "Priya Raman", "priya-raman")] },
  { label: "Guests", options: [person("theo", "Theo Park", "theo-park"), person("lena", "Lena Fischer", "lena-fischer")] },
];

const bars = (n: number) =>
  ring(
    <>
      {[4, 8, 12].map((x, i) => (
        <path key={x} d={`M${x} ${12 - i * 3}V13`} strokeWidth="1.8" opacity={i < n ? 1 : 0.3} />
      ))}
    </>,
  );
const PRIORITY: MorphSelectItem[] = [
  { value: "urgent", label: "Urgent", meta: "P0", icon: ring(<path d="M8 4.5v4.5M8 11.5v.01" strokeWidth="1.8" />) },
  { value: "high", label: "High", meta: "P1", icon: bars(3) },
  { value: "medium", label: "Medium", meta: "P2", icon: bars(2) },
  { value: "low", label: "Low", meta: "P3", icon: bars(1) },
];

const SIZES = [
  { value: "md", label: "Medium" },
  { value: "sm", label: "Small" },
];
const STATES = [
  { value: "default", label: "Default" },
  { value: "invalid", label: "Invalid" },
  { value: "disabled", label: "Disabled" },
];

export default function MorphSelectExample() {
  const [size, setSize] = useState<"sm" | "md">("md");
  const [state, setState] = useState("default");
  const [status, setStatus] = useState<string | null>("progress");
  const [priority, setPriority] = useState<string | null>(null);
  const rows = [
    { label: "Status", node: <MorphSelect label="Status" hideLabel items={STATUS} value={status} onValueChange={setStatus} align="end" size={size} disabled={state === "disabled"} /> },
    { label: "Assignee", node: <MorphSelect label="Assignee" hideLabel items={PEOPLE} defaultValue="tomas" align="end" size={size} disabled={state === "disabled"} /> },
    { label: "Priority", node: <MorphSelect label="Priority" hideLabel items={PRIORITY} value={priority} onValueChange={setPriority} placeholder="Set priority" align="end" size={size} invalid={state === "invalid" && !priority} disabled={state === "disabled"} /> },
  ];
  return (
    <>
      <div className="mx-auto w-full max-w-md py-4">
        <div className="rounded-2xl border bg-card px-4 pt-4 pb-3 sm:px-5">
          <h3 className="text-[15px] font-semibold tracking-tight">Export button stalls on large reports</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">Exports over 40 MB keep the spinner running after the file is ready. Seen in the desktop app and on the web.</p>
          <dl className="mt-3 divide-y border-t">
            {rows.map((r) => (
              <div key={r.label} className="flex min-h-14 items-center justify-between gap-3 py-2">
                <dt className="text-[13px] text-muted-foreground">{r.label}</dt>
                <dd className="m-0 min-w-0">{r.node}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t pt-3 text-[12px] text-muted-foreground">
            Status is <span className="font-medium text-foreground">{STATUS.flatMap((s) => ("options" in s ? s.options : [s])).find((s) => s.value === status)?.label ?? "not set"}</span>
            {state === "invalid" && !priority ? ". Priority is required before triage." : "."}
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={SIZES} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={STATES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

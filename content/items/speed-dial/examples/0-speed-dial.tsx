"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SpeedDial, type SpeedDialAction, type SpeedDialSide } from "@/components/ui/some-uiux/speed-dial/speed-dial";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Speed Dial";
export const flush = true;

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const ACTIONS: Omit<SpeedDialAction, "onSelect">[] = [
  {
    id: "chat",
    label: "New chat",
    icon: (
      <svg {...svg}>
        <path d="M2.75 7.5c0-2.6 2.3-4.5 5.25-4.5s5.25 1.9 5.25 4.5S10.95 12 8 12c-.6 0-1.2-.1-1.7-.2L3.5 13l.7-2.3C3.3 9.9 2.75 8.8 2.75 7.5z" />
      </svg>
    ),
  },
  {
    id: "upload",
    label: "Upload a file",
    icon: (
      <svg {...svg}>
        <path d="M8 10.5V3M5 5.75 8 2.75l3 3M3 10.5v1.25c0 .7.55 1.25 1.25 1.25h7.5c.7 0 1.25-.55 1.25-1.25V10.5" />
      </svg>
    ),
  },
  {
    id: "voice",
    label: "Start a voice note",
    icon: (
      <svg {...svg}>
        <rect x="5.75" y="2" width="4.5" height="7.5" rx="2.25" />
        <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2" />
      </svg>
    ),
  },
  {
    id: "image",
    label: "Generate an image",
    icon: (
      <svg {...svg}>
        <rect x="2.25" y="2.75" width="11.5" height="10.5" rx="2" />
        <circle cx="5.75" cy="6.25" r="1.1" />
        <path d="m2.75 11.5 3.25-3 2.5 2.25L10.25 9l3 2.75" />
      </svg>
    ),
  },
];

const ROWS = [
  { title: "Quarterly churn summary", meta: "Analyst · 2 min ago" },
  { title: "Refund policy draft v3", meta: "Writer · 18 min ago" },
  { title: "Support inbox triage", meta: "Triage agent · 1 h ago" },
  { title: "Onboarding email sequence", meta: "Writer · yesterday" },
  { title: "Eval run: retrieval v2", meta: "Evals · 2 days ago" },
];

/** Where the trigger sits so its actions open into the screen. */
const CORNER: Record<SpeedDialSide, string> = {
  top: "right-4 bottom-4",
  left: "right-4 bottom-4",
  bottom: "top-[60px] right-4",
  right: "bottom-4 left-4",
};

export default function SpeedDialExample() {
  const [side, setSide] = useState<SpeedDialSide>("top");
  const [labels, setLabels] = useState<"visible" | "tooltip">("visible");
  const [activation, setActivation] = useState<"click" | "hover">("click");
  const [last, setLast] = useState("");

  const actions = ACTIONS.map((a) => ({ ...a, onSelect: () => setLast(a.label) }));

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-8">
      <div className="relative mx-auto h-[380px] w-full max-w-[560px] overflow-hidden rounded-2xl border bg-card">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-[13.5px] font-semibold">Recent work</h3>
          <p role="status" className="text-[12.5px] text-muted-foreground">
            {last ? `Chose: ${last}` : "Nothing chosen yet"}
          </p>
        </div>
        <ul className="divide-y">
          {ROWS.map((r) => (
            <li key={r.title} className="flex flex-col gap-0.5 px-4 py-2.5">
              <span className="truncate text-[13px] font-medium">{r.title}</span>
              <span className="text-[12px] text-muted-foreground">{r.meta}</span>
            </li>
          ))}
        </ul>
        <div className={`absolute ${CORNER[side]}`}>
          <SpeedDial key={side} defaultOpen actions={actions} side={side} labels={labels} activation={activation} label="Create" />
        </div>
      </div>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Opens">
            <SegmentedControl
              aria-label="Opens"
              size="sm"
              value={side}
              onValueChange={(v) => setSide(v as SpeedDialSide)}
              options={[
                { value: "top", label: "Up" },
                { value: "bottom", label: "Down" },
                { value: "left", label: "Left" },
                { value: "right", label: "Right" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Labels">
            <SegmentedControl
              aria-label="Labels"
              size="sm"
              value={labels}
              onValueChange={(v) => setLabels(v as "visible" | "tooltip")}
              options={[
                { value: "visible", label: "Beside" },
                { value: "tooltip", label: "Tooltip" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Open on">
            <SegmentedControl
              aria-label="Open on"
              size="sm"
              value={activation}
              onValueChange={(v) => setActivation(v as "click" | "hover")}
              options={[
                { value: "click", label: "Click" },
                { value: "hover", label: "Hover" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StatusDot, STATUS_PRESETS, type StatusDotSize, type StatusDotStatus } from "@/components/ui/some-uiux/status-dot";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Shapes and labels";
export const flush = true;

const STATUSES = Object.keys(STATUS_PRESETS) as StatusDotStatus[];

export default function ShapesAndLabelsExample() {
  const [mine, setMine] = useState<StatusDotStatus>("online");
  const [size, setSize] = useState<StatusDotSize>("md");
  return (
    <div className="flex flex-col items-center gap-8 px-4 py-10">
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5">
        {STATUSES.map((s) => (
          <StatusDot key={s} status={s} showLabel size={size} />
        ))}
      </div>

      <div className="flex w-full max-w-[340px] items-center gap-3 rounded-[14px] border bg-card p-3">
        <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-muted text-[13px] font-semibold text-foreground">
          IM
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-medium text-foreground">Ines Marquardt</p>
          <StatusDot status={mine} showLabel announce size="sm" />
        </div>
      </div>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Your status">
            <SegmentedControl aria-label="Your status" size="sm" value={mine} onValueChange={(v) => setMine(v as StatusDotStatus)} options={STATUSES.map((s) => ({ value: s, label: STATUS_PRESETS[s].label }))} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as StatusDotSize)}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
                { value: "lg", label: "Large" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

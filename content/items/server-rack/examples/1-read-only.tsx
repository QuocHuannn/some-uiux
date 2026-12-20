"use client";

import { useState } from "react";
import { ServerRack, type ServerRackUnit } from "@/components/ui/some-uiux/server-rack/server-rack";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Read-only, controlled";
export const flush = true;

// A fixed snapshot: the last twelve readings of a small lab bench, taken five minutes apart. No restart handler, so
// there are no power keys, and the open unit is owned by the page.
const pct = (label: string, values: number[]) => ({ label, unit: "%", max: 100, values });

const UNITS: ServerRackUnit[] = [
  {
    id: "gw",
    name: "lab-gw",
    role: "Bench gateway",
    kind: "switch",
    detail: "6 of 8 ports linked",
    metrics: [{ label: "Traffic", unit: " Mb/s", max: 1000, values: [120, 140, 96, 310, 420, 380, 260, 240, 515, 610, 470, 330] }],
  },
  {
    id: "sim",
    name: "sim-a",
    role: "Physics simulation",
    size: 2,
    detail: "Batch 18 of 40, 3 h left",
    metrics: [pct("CPU", [92, 95, 97, 96, 94, 98, 97, 95, 96, 97, 98, 96]), pct("RAM", [61, 63, 66, 68, 70, 71, 73, 74, 76, 77, 79, 80])],
  },
  {
    id: "cam",
    name: "cam-rig",
    role: "Camera capture",
    status: "offline",
    issue: "No heartbeat for 14 min, last seen after a USB reset",
    metrics: [pct("CPU", [22, 25, 21, 24, 28, 31, 0, 0, 0, 0, 0, 0]), { label: "Frames", unit: "/s", max: 120, values: [90, 90, 89, 90, 88, 72, 0, 0, 0, 0, 0, 0] }],
  },
  {
    id: "disks",
    name: "scratch",
    role: "Scratch disks",
    kind: "storage",
    status: "warning",
    issue: "94% full, oldest runs purge tonight",
    metrics: [pct("Used", [81, 82, 84, 85, 86, 88, 89, 90, 91, 92, 93, 94])],
  },
];

export default function ServerRackReadOnly() {
  const [open, setOpen] = useState<string>("none");
  return (
    <>
      <div className="mx-auto w-full max-w-[560px] px-3 py-6 sm:px-6 sm:py-10">
        <ServerRack title="Robotics bench" subtitle="Lab 3, under the window" units={UNITS} openId={open === "none" ? null : open} onOpenChange={(id) => setOpen(id ?? "none")} accent="oklch(0.72 0.14 200)" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Open unit">
            <SegmentedControl
              aria-label="Open unit"
              size="sm"
              value={open}
              onValueChange={setOpen}
              options={[{ value: "none", label: "None" }, ...UNITS.map((u) => ({ value: u.id, label: u.name }))]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

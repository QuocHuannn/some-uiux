"use client";

import { useState } from "react";
import { BookMarked, FlaskConical, Map as MapIcon, Sprout } from "lucide-react";
import { Squircle } from "@/components/ui/some-uiux/squircle/squircle";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Squircle";
export const flush = true;

/** A school's club workspaces. Names and counts are our own. */
const SPACES = [
  { id: "garden", name: "Garden club", count: "14 members", icon: Sprout, tint: "bg-chart-3/15 text-chart-3" },
  { id: "lab", name: "Science fair", count: "9 projects", icon: FlaskConical, tint: "bg-chart-1/15 text-chart-1" },
  { id: "maps", name: "Orienteering", count: "3 routes", icon: MapIcon, tint: "bg-chart-4/20 text-chart-4" },
  { id: "books", name: "Book swap", count: "62 titles", icon: BookMarked, tint: "bg-chart-5/15 text-chart-5" },
];

const SMOOTHING = [
  { value: "0", label: "0" },
  { value: "0.6", label: "0.6" },
  { value: "1", label: "1" },
];
const RADII = [
  { value: "16", label: "16" },
  { value: "28", label: "28" },
  { value: "44", label: "44" },
];

export default function SquircleExample() {
  const [smoothing, setSmoothing] = useState("0.6");
  const [radius, setRadius] = useState("28");
  const [picked, setPicked] = useState("lab");
  const s = Number(smoothing);
  const r = Number(radius);
  const current = SPACES.find((x) => x.id === picked)!;

  return (
    <div className="mx-auto grid w-full max-w-[460px] gap-6 px-4 py-10">
      <div className="flex items-center gap-5">
        {/* The big tile: a dashed circular-corner outline on top shows where border-radius alone would cut. */}
        <div className="relative size-28 flex-none sm:size-32">
          <Squircle radius={r} smoothing={s} border className="grid size-full place-items-center bg-muted">
            <current.icon aria-hidden="true" className="size-10 text-foreground" strokeWidth={1.5} />
          </Squircle>
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 border border-dashed border-chart-1/70" style={{ borderRadius: Math.min(r, 64) }} />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">Workspace</p>
          <h3 className="truncate text-[18px] font-semibold tracking-tight">{current.name}</h3>
          <p className="text-[13px] text-muted-foreground">{current.count}</p>
          <p className="mt-2 text-[12px] leading-4 text-muted-foreground">
            Dashed line: the same radius as a plain <code className="font-mono">border-radius</code>.
          </p>
        </div>
      </div>

      <div role="group" aria-label="Workspaces" className="grid grid-cols-4 gap-3">
        {SPACES.map((sp) => (
          // The focus ring sits on the button around the squircle: a clip-path would cut an outline off.
          <button
            key={sp.id}
            type="button"
            aria-pressed={picked === sp.id}
            onClick={() => setPicked(sp.id)}
            className={cn("group/tile grid min-w-0 justify-items-center gap-1.5 rounded-[18px] p-1", focusRing)}
          >
            <Squircle
              radius={r * 0.6}
              smoothing={s}
              className={cn(
                "grid aspect-square w-full max-w-16 place-items-center transition-[transform,box-shadow] duration-(--su-dur) ease-(--su-ease-out) group-active/tile:scale-95 motion-reduce:transition-none",
                sp.tint,
                picked === sp.id && "shadow-[inset_0_0_0_2px_currentColor]",
              )}
            >
              <sp.icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
            </Squircle>
            <span className={cn("w-full truncate text-center text-[12px] leading-4", picked === sp.id ? "font-medium text-foreground" : "text-muted-foreground")}>{sp.name}</span>
          </button>
        ))}
      </div>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Smoothing">
            <SegmentedControl aria-label="Smoothing" size="sm" options={SMOOTHING} value={smoothing} onValueChange={setSmoothing} />
          </PanelRow>
          <PanelRow label="Radius">
            <SegmentedControl aria-label="Radius" size="sm" options={RADII} value={radius} onValueChange={setRadius} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}

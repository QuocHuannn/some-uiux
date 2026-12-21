"use client";

import { useState } from "react";
import { DimensionFrame, type FrameBox } from "@/components/ui/some-uiux/dimension-frame/dimension-frame";

export const title = "Dimension Frame";
export const flush = true;

/** Laying out a name badge for a weekend repair café. Names are our own. */
export default function DimensionFrameExample() {
  const [box, setBox] = useState<FrameBox>({ x: 110, y: 64, width: 216, height: 150 });
  return (
    <div className="mx-auto grid w-full max-w-[560px] justify-items-center gap-2 px-4 py-10">
      <DimensionFrame value={box} onValueChange={setBox} label="Badge canvas">
        {/* The badge reflows inside the frame; what does not fit is clipped, as on a real canvas. */}
        <div className="flex size-full flex-col justify-between gap-2 bg-card p-2.5 sm:p-3">
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-full bg-chart-3/20 text-[11px] font-semibold text-foreground sm:size-8">
              MO
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold leading-tight text-foreground sm:text-[14px]">Mai Okafor</span>
              <span className="block truncate text-[11px] leading-tight text-muted-foreground">Fixer · small appliances</span>
            </span>
          </div>
          <span className="max-w-full self-start truncate rounded-full bg-chart-4/25 px-2 py-0.5 text-[11px] font-medium text-foreground">Repair café · Sat</span>
        </div>
      </DimensionFrame>
      <p className="text-[12px] text-muted-foreground">Drag a handle, or click a size and type it.</p>
    </div>
  );
}

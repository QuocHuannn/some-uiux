"use client";

import { useState } from "react";
import { DraftingRuler, type RulerLine, type RulerPose } from "@/components/ui/some-uiux/drafting-ruler/drafting-ruler";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "A sheet to draw on";
export const flush = true;

const POSES: Record<string, RulerPose> = {
  Flat: { x: 1, y: 1.5, angle: 0 },
  Upright: { x: 5.5, y: 0.5, angle: 90 },
  Diagonal: { x: 1.5, y: 1, angle: 30 },
};
const size = (l: RulerLine) => Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y);

export default function ASheetToDrawOnExample() {
  const [lines, setLines] = useState<RulerLine[]>([]);
  const [pose, setPose] = useState<RulerPose>(POSES.Flat!);
  const total = lines.reduce((sum, l) => sum + size(l), 0);
  return (
    <div className="mx-auto w-full max-w-[640px] px-5 py-8 sm:py-10">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-muted-foreground tabular-nums">
          {lines.length === 1 ? "1 line" : `${lines.length} lines`}, <span className="font-medium text-foreground">{total.toFixed(2)} in</span> in all
        </p>
        <div className="flex gap-1.5">
          {Object.entries(POSES).map(([name, p]) => (
            <Button key={name} size="sm" variant="secondary" onClick={() => setPose(p)}>
              {name}
            </Button>
          ))}
        </div>
      </div>
      <DraftingRuler
        label="Dotted sheet"
        span={10}
        unit="in"
        divisions={8}
        digits={2}
        length={6}
        value={lines}
        onChange={setLines}
        pose={pose}
        onPoseChange={setPose}
        lineColor="var(--foreground)"
      >
        {/* A dot every half inch. */}
        <svg aria-hidden="true" viewBox="0 0 10 6.25" className="block w-full fill-foreground/25">
          <pattern id="sheet-dots" x="-0.25" y="-0.25" width="0.5" height="0.5" patternUnits="userSpaceOnUse">
            <circle cx="0.25" cy="0.25" r="0.02" />
          </pattern>
          <rect width="10" height="6.25" fill="url(#sheet-dots)" />
        </svg>
      </DraftingRuler>
    </div>
  );
}

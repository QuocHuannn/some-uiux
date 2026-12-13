"use client";

import { useState } from "react";
import { Heatmap, type HeatActive } from "@/components/ui/some-uiux/heatmap/heatmap";

export const title = "Small";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
/** Agent runs per hour: a working-day plateau from 09:00 to 16:00, quiet at the weekend. */
const VALUES = [[4,3,2,2,3,4,9,18,39,76,85,79,66,69,76,83,58,37,24,14,9,8,6,6],[6,3,2,3,3,6,10,19,48,82,84,92,75,78,94,87,58,41,25,15,11,8,6,6],[4,3,3,2,3,6,9,19,52,78,83,92,65,78,100,85,60,41,22,15,12,8,7,6],[4,3,3,2,3,6,8,19,50,75,92,92,59,77,92,81,67,41,22,15,10,8,7,6],[3,3,2,2,3,4,7,17,39,60,83,76,54,70,70,67,57,33,21,14,8,7,6,4],[0,0,0,0,0,0,2,6,11,18,22,21,17,22,21,22,16,9,6,4,2,2,0,0],[0,0,0,0,0,0,2,3,8,16,17,15,12,15,16,17,11,7,4,2,2,2,0,0]];

export default function HeatmapSmallExample() {
  const [active, setActive] = useState<HeatActive | null>(null);
  return (
    <div className="w-full p-4 [--su-accent:#6366f1]">
      <Heatmap rows={DAYS} columns={HOURS} values={VALUES} min={0} max={100} size="sm" columnLabelEvery={3} label="Agent runs per hour" onActiveChange={setActive} />
      <p className="mt-3 text-[13px] text-muted-foreground">
        {active && active.value !== null
          ? `${DAYS[active.row]} ${HOURS[active.from]}:00, ${active.value} runs`
          : "Point at a cell, or focus the grid and use the arrow keys."}
      </p>
    </div>
  );
}

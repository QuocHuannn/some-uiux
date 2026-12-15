"use client";

import { BrushChart } from "@/components/ui/some-uiux/brush-chart/brush-chart";
import { DAY, END, RELEASE_NOTES, USERS } from "./data";

export const title = "Zoom from the strip";

/** Uncontrolled, starting on the last four weeks: drag the window, its handles or empty track; double-click resets. */
export default function ZoomFromTheStripExample() {
  return (
    <div className="grid gap-2">
      <BrushChart data={USERS} label="Daily active users" unit="users" annotations={RELEASE_NOTES} defaultRange={[END - 27 * DAY, END]} height={200} overviewHeight={44} />
      <p className="m-0 text-[12.5px] text-muted-foreground">Drag across the strip to zoom. Double-click either chart to see everything.</p>
    </div>
  );
}

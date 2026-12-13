"use client";

import { GanttTimeline } from "@/components/ui/some-uiux/blocks/gantt/gantt-timeline";
import { GROUPS, ITEMS, RANGE, TODAY } from "../gantt-data";

export const title = "On a phone";

export default function GanttTimelinePhoneExample() {
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <GanttTimeline items={ITEMS} groups={GROUPS} range={RANGE} today={TODAY} compact listWidth={128} dayWidth={30} scrollTo="2027-01-16" />
    </div>
  );
}

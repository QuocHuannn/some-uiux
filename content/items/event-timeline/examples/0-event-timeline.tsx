"use client";

import { EventTimeline } from "@/components/ui/some-uiux/event-timeline/event-timeline";
import { COURIER_EVENTS } from "./demo-data";

export const title = "Event timeline";

export default function EventTimelineExample() {
  return (
    <div className="py-8">
      <EventTimeline events={COURIER_EVENTS} defaultValue="hub" aria-label="Courier milestones" height={500} />
    </div>
  );
}

"use client";

import { ActivityGraph } from "@/components/ui/some-uiux/activity-graph/activity-graph";
import { ACTORS, EVENTS, NOW, OBJECTS } from "../data";

export const title = "A person pinned";

export default function ActivityGraphPinned() {
  return (
    <div className="py-4">
      <ActivityGraph header="Live activity" actors={ACTORS} objects={OBJECTS} events={EVENTS} now={NOW} defaultSelected="maya" />
    </div>
  );
}

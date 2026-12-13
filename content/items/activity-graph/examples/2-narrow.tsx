"use client";

import { ActivityGraph } from "@/components/ui/some-uiux/activity-graph/activity-graph";
import { ACTORS, EVENTS, NOW, OBJECTS } from "../data";

export const title = "Narrow";

export default function ActivityGraphNarrow() {
  return (
    <div className="mx-auto w-full max-w-[390px] py-4">
      <ActivityGraph header="Live activity" actors={ACTORS} objects={OBJECTS} events={EVENTS} now={NOW} defaultSelected="ines" />
    </div>
  );
}

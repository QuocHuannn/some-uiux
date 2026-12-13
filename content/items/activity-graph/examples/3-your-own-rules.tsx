"use client";

import { ActivityGraph, type ActivityEvent } from "@/components/ui/some-uiux/activity-graph/activity-graph";
import { ACTORS, EVENTS, NOW, OBJECTS } from "../data";

export const title = "Your own rules";

/** Who is assigned to what, from your tracker: the assignment decides the task and the agent, not the latest event. */
const ASSIGNED: Record<string, { task: string; agents: string[] }> = {
  maya: { task: "at-124", agents: ["fixer"] },
  ana: { task: "at-139", agents: ["reviewer"] },
  jun: { task: "hb-131", agents: [] },
  theo: { task: "lg-133", agents: [] },
  sam: { task: "lg-148", agents: ["triage"] },
  ines: { task: "bc-127", agents: ["triage"] },
};

// Stable module functions, so the graph does not re-derive on every render.
const currentOf = (personId: string) => ASSIGNED[personId]?.task;
const pairsOf = (personId: string, events: ActivityEvent[]) => {
  const a = ASSIGNED[personId];
  // Only agents that actually touched the assigned task in the window count as helping.
  return a?.agents.filter((agent) => events.some((e) => e.actorId === agent && e.objectId === a.task));
};

export default function ActivityGraphOwnRules() {
  return (
    <div className="py-4">
      <ActivityGraph header="Live activity" actors={ACTORS} objects={OBJECTS} events={EVENTS} now={NOW} defaultRange="15m" currentOf={currentOf} pairsOf={pairsOf} />
    </div>
  );
}

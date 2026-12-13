"use client";

import { useState } from "react";
import { MilestoneTrack, type Milestone } from "@/components/ui/some-uiux/milestone-track/milestone-track";

export const title = "Done, active and late";

const MILESTONES: Milestone[] = [
  { id: "design", title: "Design review", due: "Nov 20", state: "done" },
  { id: "audit", title: "Security audit", due: "Nov 28", state: "late", progress: 0.7, meta: "2 open, 4 days late" },
  { id: "store", title: "Store release", due: "Dec 9", state: "upcoming", progress: 0 },
];

export default function DoneActiveLateExample() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <MilestoneTrack milestones={MILESTONES} value={value} onValueChange={setValue} className="[&>button]:sm:w-[212px]" />
    </div>
  );
}

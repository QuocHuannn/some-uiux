"use client";

import { useState } from "react";
import { AgentTimeline, type TimelineStep } from "@/components/ui/some-uiux/agent-timeline/agent-timeline";

export const title = "Agent Timeline";
export const flush = true;

export default function AgentTimelineExample() {
  const [picked, setPicked] = useState<TimelineStep | null>(null);
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-8 sm:px-8 sm:py-10">
      <AgentTimeline onStepSelect={setPicked} />
      <p className="mt-3 min-h-5 text-[12.5px] text-muted-foreground">{picked ? `onStepSelect: ${picked.title}` : "Press a step to pin it; onStepSelect receives it."}</p>
    </div>
  );
}

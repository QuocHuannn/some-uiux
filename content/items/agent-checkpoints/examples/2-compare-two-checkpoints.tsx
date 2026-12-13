"use client";

import { AgentCheckpoints } from "@/components/ui/some-uiux/agent-checkpoints/agent-checkpoints";
import { CHECKPOINTS } from "../data";

export const title = "Compare two checkpoints";

export default function CompareExample() {
  return (
    <div>
      <div className="mx-auto max-w-[820px]">
        <AgentCheckpoints title="Compare two checkpoints" checkpoints={CHECKPOINTS} height={300} defaultCompared={["cp2", "cp5"]} />
      </div>
    </div>
  );
}

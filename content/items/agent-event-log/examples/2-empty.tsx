"use client";

import { AgentEventLog } from "@/components/ui/some-uiux/agent-event-log/agent-event-log";

export const title = "Empty";

export default function EmptyExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <AgentEventLog events={[]} height={200} empty="Connect the session to see its events." />
    </div>
  );
}

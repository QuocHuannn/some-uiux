"use client";

import { AgentTerminal } from "@/components/ui/some-uiux/agent-terminal/agent-terminal";

export const title = "Empty";

export default function EmptyExample() {
  return (
    <div className="mx-auto w-full max-w-3xl px-1 py-6 sm:px-4">
      <AgentTerminal commands={[]} host="agent@sandbox:~/app" />
    </div>
  );
}

"use client";

import { useState } from "react";
import { ReasoningEffort } from "@/components/ui/some-uiux/reasoning-effort/reasoning-effort";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";

export const title = "In the composer";
export const flush = true;

export default function ReasoningEffortCompactExample() {
  const [effort, setEffort] = useState("medium");
  const [sent, setSent] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10">
      <ChatComposer
        className="w-full max-w-[600px]"
        placeholder="Ask anything…"
        attachMenu={false}
        modeMenu={false}
        footer={
          <>
            <ReasoningEffort variant="compact" value={effort} onValueChange={setEffort} />
            <span className="pr-2 text-[12px] text-muted-foreground">Higher effort answers slower</span>
          </>
        }
        onSubmit={(m) => setSent(`Sent with ${effort} effort: “${m.text}”`)}
      />
      <p aria-live="polite" className="min-h-5 text-[12.5px] text-muted-foreground">
        {sent}
      </p>
    </div>
  );
}

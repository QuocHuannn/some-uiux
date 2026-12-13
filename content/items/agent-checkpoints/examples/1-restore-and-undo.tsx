"use client";

import { useRef } from "react";
import { AgentCheckpoints } from "@/components/ui/some-uiux/agent-checkpoints/agent-checkpoints";
import { CHECKPOINTS } from "../data";

export const title = "Restore and undo";

export default function RestoreAndUndoExample() {
  const calls = useRef(0);
  const restore = (_id: string, signal: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      calls.current += 1;
      const fail = calls.current === 1;
      const t = setTimeout(() => (fail ? reject(new Error("The queue is locked by another deploy. Try again in a moment.")) : resolve()), 700);
      signal.addEventListener("abort", () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      });
    });
  return (
    <div>
      <div className="mx-auto flex max-w-[820px] flex-col gap-3">
        <AgentCheckpoints title="Restore and undo" checkpoints={CHECKPOINTS} height={420} defaultOpen="cp4" onRestore={restore} />
        <p className="text-[13px] text-muted-foreground" role="status">
          Open a checkpoint and press Restore to here, or focus a row and press R. The first restore fails so the message can be seen; the next goes through, and Undo restore brings the later checkpoints back.
        </p>
      </div>
    </div>
  );
}

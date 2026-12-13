"use client";

import { useEffect, useRef, useState } from "react";
import { AgentCheckpoints } from "@/components/ui/some-uiux/agent-checkpoints/agent-checkpoints";
import type { Checkpoint } from "@/components/ui/some-uiux/agent-checkpoints/checkpoint-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CHECKPOINTS, NEXT_STEPS } from "../data";

export const title = "Agent checkpoints";

export default function AgentCheckpointsExample() {
  const [list, setList] = useState<Checkpoint[]>(CHECKPOINTS);
  const [running, setRunning] = useState(false);
  const next = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const step = NEXT_STEPS[next.current];
      if (!step) {
        setRunning(false);
        return;
      }
      next.current += 1;
      setList((l) => {
        const tail = l[l.length - 1]!;
        return [...l, { ...step, at: tail.at + 5 * 60_000, elapsedMs: tail.elapsedMs + 5 * 60_000 }];
      });
    }, 2600);
    return () => clearInterval(id);
  }, [running]);

  return (
    <div>
      <div className="mx-auto flex max-w-[820px] flex-col gap-3">
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line react-hooks/refs -- the demo reads its step counter to disable the button */}
          <Button variant="secondary" size="sm" disabled={next.current >= NEXT_STEPS.length && !running} onClick={() => setRunning((r) => !r)}>
            {running ? "Pause the run" : "Resume the run"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setRunning(false);
              next.current = 0;
              setList(CHECKPOINTS);
            }}
          >
            Reset
          </Button>
          <span className="text-[12.5px] text-muted-foreground">New checkpoints appear at the top. Scroll the list first: they wait behind a button.</span>
        </div>
        <AgentCheckpoints title="Billing queue migration" checkpoints={list} height={380} onRestore={async () => {}} />
      </div>
    </div>
  );
}

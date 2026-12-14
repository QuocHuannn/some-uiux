"use client";

import { useEffect, useMemo, useState } from "react";
import { AgentTree, type AgentSteerAction, type AgentTreeNode } from "@/components/ui/some-uiux/agent-tree/agent-tree";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { scriptHandoffs, scriptTree } from "../data";

export const title = "Agent Tree";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function AgentTreeExample() {
  const [playing, setPlaying] = useState(true);
  // The script's times count from 0: the cards show how long each agent ran, not the time of day.
  const [run, setRun] = useState(0);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const from = Date.now() - t * 1000;
    const id = setInterval(() => setT((Date.now() - from) / 1000), 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, run]);
  // Steering from the cards: pause and resume, stop, approve or decline, retry.
  const [steered, setSteered] = useState<Record<string, Partial<AgentTreeNode>>>({});
  const onSteer = (node: AgentTreeNode, action: AgentSteerAction) => {
    const patch: Partial<AgentTreeNode> | null =
      action === "pause"
        ? { paused: true }
        : action === "resume"
          ? { paused: false }
          : action === "stop"
            ? { paused: false, state: "finished", activity: "Stopped by you" }
            : action === "approve"
              ? { state: "busy", activity: "Approved: posting the draft" }
              : action === "decline"
                ? { state: "finished", activity: "Declined: the draft stays private" }
                : action === "retry"
                  ? { state: "busy", activity: "Retrying", endedAt: undefined }
                  : null;
    if (patch) setSteered((m) => ({ ...m, [node.id]: { ...m[node.id], ...patch } }));
  };
  const nodes = useMemo(() => {
    const apply = (n: AgentTreeNode): AgentTreeNode => ({ ...n, ...steered[n.id], children: n.children?.map(apply) });
    return [apply(scriptTree(t, 0))];
  }, [t, steered]);
  const handoffs = useMemo(() => scriptHandoffs(t, 0), [t]);
  const now = t * 1000;
  return (
    <>
      <AgentTree title="Pricing page" nodes={nodes} now={now} handoffs={handoffs} onSteer={onSteer} />
      <ExamplePanel>
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" size="sm" icon={playing ? <Check /> : undefined} className={playing ? PRESSED : UNPRESSED} onClick={() => setPlaying((p) => !p)}>
            Play the script
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRun((r) => r + 1);
              setSteered({});
              setT(0);
              setPlaying(true);
            }}
          >
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

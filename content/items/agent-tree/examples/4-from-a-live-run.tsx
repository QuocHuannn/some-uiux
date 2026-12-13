"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgentTree, type AgentTreeNode } from "@/components/ui/some-uiux/agent-tree/agent-tree";
import { Button } from "@/components/ui/some-uiux/button";
import { createAgentRun } from "@/lib/some-uiux/run";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "From a live run";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const TOOL_SETS = ["Forge", "Canvasly", "Huddle", "Pagebook"];

export default function LiveRunExample() {
  const run = useMemo(() => createAgentRun(), []);
  const [running, setRunning] = useState(true);
  const failed = useRef(false);
  const n = useRef(0);

  useEffect(() => {
    const now = Date.now();
    run.emit([
      { type: "reset" },
      { type: "actor", actor: { id: "lead", type: "agent", label: "Orchestrator", model: "Atlas Max 5", root: true, state: "busy", spend: 0.33 } },
      { type: "actor", actor: { id: "coder", type: "agent", label: "Coder", model: "Nova 5", state: "busy", spend: 0.02 } },
      { type: "actor", actor: { id: "writer", type: "agent", label: "Writer", model: "Atlas 5", state: "idle", spend: 0.04 } },
      { type: "task.start", id: "plan", actor: "lead", title: "Plan the pricing report", at: now },
      { type: "span.start", id: "s-coder", from: "lead", to: "coder", at: now },
      { type: "span.start", id: "s-writer", from: "lead", to: "writer", at: now },
    ]);
  }, [run]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const snap = run.getSnapshot();
      const spend = (a: string) => snap.actors.find((x) => x.id === a)?.spend ?? 0;
      n.current += 1;
      run.emit([
        { type: "actor", actor: { id: "lead", type: "agent", label: "Orchestrator", spend: spend("lead") + 0.01 } },
        ...(failed.current ? [] : [{ type: "actor" as const, actor: { id: "coder", type: "agent" as const, label: "Coder", spend: spend("coder") + 0.01 } }]),
        ...(n.current % 3 === 0 ? [{ type: "actor" as const, actor: { id: `tool-${TOOL_SETS[n.current % 4]}`, type: "tool" as const, label: TOOL_SETS[n.current % 4]! } }, { type: "span.start" as const, id: `t${n.current}`, from: "coder", to: `tool-${TOOL_SETS[n.current % 4]}` }] : []),
      ]);
    }, 1000);
    return () => clearInterval(id);
  }, [run, running]);

  const ask = useCallback(() => {
    run.emit([
      { type: "actor", actor: { id: "writer", type: "agent", label: "Writer", state: "blocked" } },
      { type: "approval.request", id: `ok-${Date.now()}`, actor: "writer", title: "Post the draft to #launch?" },
    ]);
  }, [run]);

  const fail = useCallback(() => {
    failed.current = !failed.current;
    if (failed.current) run.emit([{ type: "actor", actor: { id: "coder", type: "agent", label: "Coder", state: "failed" } }, { type: "span.start", id: `f${Date.now()}`, from: "coder", to: "lead" }, { type: "span.end", id: `f${Date.now()}`, outcome: "failure", error: "Build failed: chart.tsx does not compile" }]);
    else run.emit({ type: "actor", actor: { id: "coder", type: "agent", label: "Coder", state: "busy" } });
  }, [run]);

  const onResolve = useCallback(
    (node: AgentTreeNode, action: "approve" | "deny" | "retry") => {
      if (action === "retry") {
        failed.current = false;
        run.emit({ type: "actor", actor: { id: node.id, type: "agent", label: node.name, state: "busy" } });
      } else run.emit({ type: "actor", actor: { id: node.id, type: "agent", label: node.name, state: action === "approve" ? "busy" : "idle" } });
    },
    [run],
  );

  return (
    <>
      <AgentTree title="Live run" run={run} onResolve={onResolve} />
      <ExamplePanel>
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" size="sm" icon={running ? <Check /> : undefined} className={running ? PRESSED : UNPRESSED} onClick={() => setRunning((r) => !r)}>
            Run the simulation
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={ask}>
              Ask for approval
            </Button>
            <Button variant="secondary" size="sm" onClick={fail}>
              Toggle a failure
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

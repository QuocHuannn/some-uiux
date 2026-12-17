"use client";

import { useEffect, useRef, useState } from "react";
import { AgentLoader, AgentLoaderMark, type AgentPhase } from "@/components/ui/some-uiux/agent-loader/agent-loader";
import { AGENT_PHASES } from "@/components/ui/some-uiux/agent-loader/agent-loader-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Select } from "@/components/ui/some-uiux/select";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Spark mark";
export const flush = true;

/** A travel assistant's own words for each phase. */
const LABELS: Record<AgentPhase, string> = {
  think: "Weighing the options",
  search: "Looking up train times",
  read: "Reading timetable.pdf",
  write: "Drafting the itinerary",
  tool: "Running hold_seats",
  wait: "Waiting for your OK",
  done: "Itinerary ready",
  error: "The booking service is down",
};

/** The task the Run button plays, with how long each phase lasts (ms). */
const TASK: [AgentPhase, number][] = [
  ["search", 1800],
  ["read", 1600],
  ["think", 1700],
  ["tool", 1500],
  ["write", 2200],
];

export default function SparkMarkExample() {
  const [phase, setPhase] = useState<AgentPhase>("think");
  const [running, setRunning] = useState(false);
  const [fail, setFail] = useState(false);
  const [stopped, setStopped] = useState(false);
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);

  const run = () => {
    clear();
    if (running) {
      setRunning(false);
      setStopped(true);
      setPhase("wait");
      return;
    }
    setStopped(false);
    setRunning(true);
    let at = 0;
    const steps = fail ? TASK.slice(0, 4) : TASK;
    for (const [p, ms] of steps) {
      timers.current.push(window.setTimeout(() => setPhase(p), at));
      at += ms;
    }
    timers.current.push(
      window.setTimeout(() => {
        setPhase(fail ? "error" : "done");
        setRunning(false);
      }, at),
    );
  };

  return (
    <>
      <div className="grid place-items-center gap-8 px-4 py-12 sm:py-14">
        <AgentLoader mark="spark" size="xl" phase={phase} label={stopped ? "Stopped, run it again when ready" : LABELS[phase]} />
        <div className="flex w-full max-w-sm items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-xs">
          <span className="grid size-9 flex-none place-items-center rounded-full bg-[color-mix(in_oklab,var(--su-accent,var(--color-indigo-500))_12%,var(--card))]">
            <AgentLoaderMark mark="spark" size="md" phase={phase} />
          </span>
          <span className="grid min-w-0 gap-0.5">
            <span className="text-[13px] font-medium text-foreground">Wren · trip planner</span>
            <span className="truncate text-[12.5px] text-muted-foreground">Lisbon to Porto, Friday morning</span>
          </span>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Phase">
            <Select
              aria-label="Phase"
              size="sm"
              className="w-40"
              value={phase}
              onChange={(e) => {
                clear();
                setRunning(false);
                setStopped(false);
                setPhase(e.target.value as AgentPhase);
              }}
              options={AGENT_PHASES}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={run}>
            {running ? "Stop the task" : "Run a task"}
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={fail} className={fail ? PRESSED : UNPRESSED} onClick={() => setFail((v) => !v)}>
            Booking fails
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

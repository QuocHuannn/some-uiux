"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_EFFORT_LEVELS, ReasoningEffort } from "@/components/ui/some-uiux/reasoning-effort/reasoning-effort";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Reasoning Effort";
export const flush = true;

/** How much of its budget each level spends on this demo question. Low runs out. */
const USES: Record<string, number> = { low: 1.2, medium: 0.62, high: 0.41 };

export default function ReasoningEffortExample() {
  const [level, setLevel] = useState("medium");
  const [spent, setSpent] = useState<number>();
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const run = () => {
    const budget = DEFAULT_EFFORT_LEVELS.find((l) => l.value === level)?.budget ?? 0;
    const target = Math.round(budget * (USES[level] ?? 0.5));
    clearInterval(timer.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSpent(target);
      return;
    }
    setRunning(true);
    let s = 0;
    setSpent(0);
    timer.current = setInterval(() => {
      s = Math.min(target, s + Math.max(1, Math.round(budget / 40)));
      setSpent(s);
      if (s >= target) {
        clearInterval(timer.current);
        setRunning(false);
      }
    }, 60);
  };

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="w-full max-w-[400px] rounded-2xl border bg-card p-5">
        <ReasoningEffort
          value={level}
          disabled={running}
          onValueChange={(v) => {
            setLevel(v);
            setSpent(undefined);
          }}
          spent={spent}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" loading={running} onClick={run}>
            Run a question
          </Button>
          <Button size="sm" variant="secondary" disabled={running || spent === undefined} onClick={() => setSpent(undefined)}>
            Clear
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

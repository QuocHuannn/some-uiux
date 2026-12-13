"use client";

import { useEffect, useRef, useState } from "react";
import { CodeRunner, type OutputLine, type RunState } from "@/components/ui/some-uiux/code-runner/code-runner";

export const title = "Failed run";

const CODE = `import json

with open("orders.json") as f:
    orders = json.load(f)

average = sum(o["total"] for o in orders) / len(orders)
print(f"average order: {average:.2f}")`;

const ERR: OutputLine[] = [
  { text: "Traceback (most recent call last):", stream: "stderr" },
  { text: '  File "check.py", line 6, in <module>', stream: "stderr" },
  { text: '    average = sum(o["total"] for o in orders) / len(orders)', stream: "stderr" },
  { text: "ZeroDivisionError: division by zero", stream: "stderr" },
];

export default function ErrorExample() {
  const [state, setState] = useState<RunState>("error");
  const [startedAt, setStartedAt] = useState<number>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="mx-auto w-full max-w-[680px] py-4">
      <CodeRunner
        code={CODE}
        language="python"
        state={state}
        startedAt={startedAt}
        exitCode={1}
        durationMs={86}
        output={state === "running" ? [] : ERR}
        onRun={() => {
          setState("running");
          setStartedAt(Date.now());
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setState("error"), 900);
        }}
        onStop={() => {
          clearTimeout(timer.current);
          setState("stopped");
        }}
      />
    </div>
  );
}

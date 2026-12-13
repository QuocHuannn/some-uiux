"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CodeRunner, type OutputLine, type RunState } from "@/components/ui/some-uiux/code-runner/code-runner";

export const title = "Code Runner";

const CODE = `const lines = [1999, 1999, 1999];
const days = 12, period = 30;

const perLine = lines.map((c) => Math.floor((c * days) / period));
const once = Math.round((lines.reduce((a, c) => a + c, 0) * days) / period);

console.log("rounded per line:", perLine, "=", perLine.reduce((a, b) => a + b));
console.log("rounded once:    ", once);
console.log(once - perLine.reduce((a, b) => a + b), "cent lost per invoice");`;

const OUT: OutputLine[] = [{ text: "rounded per line: [ 799, 799, 799 ] = 2397" }, { text: "rounded once:     2399" }, { text: "2 cent lost per invoice" }];

export default function CodeRunnerExample() {
  const [state, setState] = useState<RunState>("idle");
  const [output, setOutput] = useState<OutputLine[]>([]);
  const [startedAt, setStartedAt] = useState<number>();
  const [duration, setDuration] = useState<number>();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const run = useCallback(() => {
    clear();
    const t0 = Date.now();
    setState("running");
    setOutput([]);
    setStartedAt(t0);
    OUT.forEach((l, i) => timers.current.push(setTimeout(() => setOutput((o) => [...o, l]), 450 + i * 380)));
    timers.current.push(
      setTimeout(() => {
        setState("success");
        setDuration(Date.now() - t0);
      }, 450 + OUT.length * 380),
    );
  }, []);

  return (
    <div className="mx-auto w-full max-w-[680px] py-4">
      <CodeRunner
        code={CODE}
        language="js"
        filename="proration-check.js"
        state={state}
        output={output}
        startedAt={startedAt}
        durationMs={duration}
        exitCode={0}
        onRun={run}
        onStop={() => {
          clear();
          setState("stopped");
        }}
        onClear={() => setOutput([])}
      />
    </div>
  );
}

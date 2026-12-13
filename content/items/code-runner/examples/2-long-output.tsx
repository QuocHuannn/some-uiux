"use client";

import { useEffect, useRef, useState } from "react";
import { CodeRunner, type RunState } from "@/components/ui/some-uiux/code-runner/code-runner";

export const title = "Long output, streaming";

const LINES = Array.from({ length: 40 }, (_, i) => `[${String(i + 1).padStart(2, "0")}/40] migrated invoices ${i * 250 + 1}–${(i + 1) * 250} in ${80 + ((i * 37) % 60)} ms, a fairly long line that keeps going past the edge of the card`);

export default function LongOutputExample() {
  const [state, setState] = useState<RunState>("running");
  const [count, setCount] = useState(12);
  const [startedAt, setStartedAt] = useState<number>();
  const [duration, setDuration] = useState<number>();
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  /** Streams the rest of the lines from `from`, then ends the run. */
  const stream = (from: number, t0: number) => {
    clearInterval(timer.current);
    let n = from;
    timer.current = setInterval(() => {
      n++;
      setCount(n);
      if (n >= LINES.length) {
        clearInterval(timer.current);
        setState("success");
        setDuration(Date.now() - t0);
      }
    }, 220);
  };
  const start = () => {
    const t0 = Date.now();
    setStartedAt(t0);
    setState("running");
    setCount(0);
    stream(0, t0);
  };
  // The demo opens mid-run: 12 lines in, still streaming.
  useEffect(() => {
    stream(12, Date.now());
    return () => clearInterval(timer.current);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[680px] py-4">
      <CodeRunner
        code={`for (const batch of batches) {\n  await migrate(batch);\n  log(batch);\n}`}
        language="ts"
        state={state}
        startedAt={startedAt}
        durationMs={duration}
        output={LINES.slice(0, count).join("\n")}
        onRun={start}
        onStop={() => {
          clearInterval(timer.current);
          setState("stopped");
        }}
      />
    </div>
  );
}

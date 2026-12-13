"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TestResults, type TestSuite } from "@/components/ui/some-uiux/test-results/test-results";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Test Results";

const ERROR = `expect(received).toBe(expected)

Expected: 4167
Received: 4166

  at <anonymous> (tests/billing/proration.test.ts:58:34)`;

const FINAL: TestSuite[] = [
  {
    name: "tests/billing/proration.test.ts",
    tests: [
      { name: "prorates by the day", status: "passed", durationMs: 4 },
      { name: "keeps a zero-day change free", status: "passed", durationMs: 2 },
      { name: "rounds each line down to the cent", status: "passed", durationMs: 3 },
      { name: "handles a leap-year cycle", status: "passed", durationMs: 6 },
      { name: "rounds once on the invoice total", status: "failed", durationMs: 9, error: ERROR },
      { name: "skips lines on a paused plan", status: "skipped" },
    ],
  },
  {
    name: "tests/billing/invoice.test.ts",
    tests: [
      { name: "adds a proration line under the plan change", status: "passed", durationMs: 12 },
      { name: "prints both dates", status: "passed", durationMs: 5 },
      { name: "keeps tax on the net amount", status: "passed", durationMs: 1340 },
      { name: "refuses a negative total", status: "passed", durationMs: 3 },
    ],
  },
  {
    name: "tests/auth/session.test.ts",
    tests: [
      { name: "refreshes an expired token", status: "passed", durationMs: 41 },
      { name: "signs out on every device", status: "passed", durationMs: 18 },
    ],
  },
];

const ORDER = FINAL.flatMap((s, si) => s.tests.map((_, ti) => [si, ti] as const));

/** Every test queued, then each one runs and lands on its final status. */
function frame(step: number): TestSuite[] {
  return FINAL.map((s, si) => ({
    ...s,
    tests: s.tests.map((t, ti) => {
      const k = ORDER.findIndex(([a, b]) => a === si && b === ti);
      return k < step ? t : k === step ? { name: t.name, status: "running" as const } : { name: t.name, status: "queued" as const };
    }),
  }));
}

export default function TestResultsExample() {
  const [suites, setSuites] = useState<TestSuite[]>(FINAL);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const run = useCallback(() => {
    clearInterval(timer.current);
    let step = 0;
    setSuites(frame(0));
    timer.current = setInterval(() => {
      step++;
      setSuites(frame(step));
      if (step >= ORDER.length) clearInterval(timer.current);
    }, 280);
  }, []);
  useEffect(() => () => clearInterval(timer.current), []);

  return (
    <div className="mx-auto w-full max-w-[680px] py-4">
      <div className="mb-3 flex justify-end">
        <Button variant="ghost" size="sm" onClick={run}>
          Replay
        </Button>
      </div>
      <TestResults
        suites={suites}
        command="bun test tests/"
        onRerun={(target) => {
          if (target.kind === "all" && !target.failedOnly) return run();
          // A re-run fixes the flaky rounding test in this demo.
          setSuites((ss) => ss.map((s) => ({ ...s, tests: s.tests.map((t) => (t.status === "failed" && (target.kind === "all" || target.suite.name === s.name) ? { name: t.name, status: "passed", durationMs: 7 } : t)) })));
        }}
      />
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Agent Plan";
export const flush = true;

const PLAN: PlanStep[] = [
  {
    id: "repro",
    title: "Reproduce the failure locally",
    steps: [
      { id: "deps", title: "Install dependencies" },
      { id: "loop", title: "Run checkout.spec.ts 20 times" },
    ],
  },
  { id: "read", title: "Read the checkout test and useCart" },
  { id: "ask", title: "Ask the team how the cart API retries" },
  { id: "patch", title: "Patch the race in useCart" },
  { id: "suite", title: "Run the full test suite" },
  { id: "changelog", title: "Update the changelog" },
  { id: "pr", title: "Open a draft pull request" },
];

type Edit = (steps: PlanStep[], now: number) => PlanStep[];
const set = (id: string, patch: Partial<PlanStep>): Edit => (steps) => steps.map((s) => (s.id === id ? { ...s, ...patch } : s.steps ? { ...s, steps: set(id, patch)(s.steps, 0) } : s));
const start = (id: string): Edit => (steps, now) => set(id, { status: "active", startedAt: now })(steps, now);
const finish = (id: string, detail?: string): Edit => (steps, now) => set(id, { status: "done", endedAt: now, ...(detail ? { detail } : {}) })(steps, now);
const all = (...edits: Edit[]): Edit => (steps, now) => edits.reduce((acc, e) => e(acc, now), steps);

/** The run after Approve plan: one beat every 1.4s. The plan changes on the way, as real plans do. */
const SCRIPT: Edit[] = [
  all(start("repro"), start("deps"), start("loop")),
  all(finish("deps"), (s, now) => set("loop", { status: "done", endedAt: now + 600 })(s, now)),
  all(finish("repro", "Fails 6 of 20 runs: the total is read before the cart loads"), start("read")),
  all(
    finish("read", "useCart resolves after the first render"),
    (steps) => steps.filter((s) => s.id !== "ask"),
    set("patch", { replacedBy: "wait" }),
    (steps, now) => {
      const at = steps.findIndex((s) => s.id === "patch") + 1;
      const added: PlanStep[] = [
        { id: "wait", title: "Wait for the cart to load before asserting", status: "active", startedAt: now },
        { id: "regress", title: "Add a regression test for a slow cart" },
      ];
      return [...steps.slice(0, at), ...added, ...steps.slice(at)];
    },
  ),
  all(finish("wait", "checkout.spec.ts: await cart.ready"), start("regress")),
  all(finish("regress"), start("suite")),
  all(finish("suite", "412 passed in 38s"), (steps) => {
    const pr = steps.find((s) => s.id === "pr")!;
    const rest = steps.filter((s) => s.id !== "pr");
    const at = rest.findIndex((s) => s.id === "changelog");
    return [...rest.slice(0, at), pr, ...rest.slice(at)];
  }, start("pr")),
  all(finish("pr", "#482 opened as a draft"), set("changelog", { status: "skipped", detail: "Generated on release" })),
];

export default function AgentPlanExample() {
  const [steps, setSteps] = useState(PLAN);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);

  const approve = useCallback(() => {
    stop();
    SCRIPT.forEach((edit, i) => timers.current.push(setTimeout(() => setSteps((s) => edit(s, Date.now())), i * 1400)));
  }, []);
  const reset = () => {
    stop();
    setSteps(PLAN);
  };

  return (
    <>
      <div className="px-4 py-10 sm:px-17">
        <AgentPlan
          title="Fix the flaky checkout test"
          goal="checkout.spec.ts fails about one run in three on CI. Find the cause, fix it and open a pull request."
          steps={steps}
          onApprove={approve}
          onEdit={() => {}}
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={reset}>Reset</Button>
        </div>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TaskFlow, type FlowSubtask } from "@/components/ui/some-uiux/illustrations/task-flow/task-flow";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const title = "Task Flow";
export const flush = true;

const PLANNER = { name: "Planner", kind: "agent", model: "Atlas" } as const;

const TASKS = {
  report: {
    head: { title: "Pricing page launch", meta: "Due Fri 14 Nov · 3 subtasks" },
    task: { title: "Prepare the Q3 pricing report", planner: PLANNER },
    subtasks: [
      { title: "Collect competitor prices", note: "Twelve public pages", assignee: { name: "Researcher", kind: "agent", model: "Lumen" } },
      { title: "Draft the summary", note: "One page, plain language", assignee: { name: "Writer", kind: "agent", model: "Atlas" } },
      { title: "Check the numbers", note: "Before it goes out", assignee: { name: "Maya", kind: "human" } },
    ] satisfies FlowSubtask[],
  },
  release: {
    head: { title: "Release 2.4", meta: "Due Thu 13 Nov · 4 subtasks" },
    task: { title: "Ship the 2.4 release", planner: PLANNER },
    subtasks: [
      { title: "Fix the flaky tests", note: "Three failing on CI", assignee: { name: "Coder", kind: "agent", model: "Nova 5" } },
      { title: "Write the release notes", note: "From the merged PRs", assignee: { name: "Writer", kind: "agent", model: "Atlas" } },
      { title: "Approve and publish", note: "Needs a person", assignee: { name: "Theo", kind: "human" } },
      { title: "Tell the customers", note: "Email and changelog", assignee: { name: "Notifier", kind: "agent", model: "Atlas" } },
    ] satisfies FlowSubtask[],
  },
  support: {
    head: { title: "Support queue", meta: "SLA 4 h left · 2 subtasks" },
    task: { title: "Resolve the billing ticket", planner: PLANNER },
    subtasks: [
      { title: "Find the duplicate charge", note: "Match it to the invoice", assignee: { name: "Investigator", kind: "agent", model: "Atlas" } },
      { title: "Refund and confirm", note: "Over the usual limit", assignee: { name: "Priya", kind: "human" } },
    ] satisfies FlowSubtask[],
  },
};
type TaskKey = keyof typeof TASKS;

const ACCENTS = [
  { name: "Indigo", value: "#6366f1" },
  { name: "Primary", value: "var(--primary)" },
  { name: "Orange", value: "#f97316" },
  { name: "Green", value: "#10b981" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="-ml-0.5" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function TaskFlowExample() {
  const [which, setWhich] = useState<TaskKey>("report");
  const [speed, setSpeed] = useState("1");
  const [accent, setAccent] = useState(ACCENTS[0]!.value);
  const [drag, setDrag] = useState(true);
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);
  const t = TASKS[which];

  return (
    <>
      <div className="flex w-full justify-center p-4 sm:p-8">
        <div className="w-full max-w-[34rem] overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="flex items-center gap-3 border-b px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] leading-tight font-semibold">{t.head.title}</p>
              <p className="truncate text-[12.5px] text-muted-foreground">{t.head.meta}</p>
            </div>
            <span className="flex-none rounded-full bg-muted px-2.5 py-1 text-[12px] font-medium text-muted-foreground">Split by Planner</span>
          </div>
          <div className="p-4 sm:p-6">
            <TaskFlow key={`${which}-${run}`} task={t.task} subtasks={t.subtasks} drag={drag} speed={+speed} color={accent} paused={paused} />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Task">
            <SegmentedControl aria-label="Task" size="sm" value={which} onValueChange={(v) => setWhich(v as TaskKey)} options={[{ value: "report", label: "Report" }, { value: "release", label: "Release" }, { value: "support", label: "Support" }]} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={setSpeed} options={[{ value: "0.5", label: "0.5×" }, { value: "1", label: "1×" }, { value: "2", label: "2×" }]} />
          </PanelRow>
          <PanelRow label="Accent">
            <div className="flex items-center gap-1.5" role="group" aria-label="Accent">
              {ACCENTS.map((a) => (
                <button
                  key={a.name}
                  type="button"
                  aria-label={a.name}
                  title={a.name}
                  aria-pressed={accent === a.value}
                  onClick={() => setAccent(a.value)}
                  className={`grid size-7 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${accent === a.value ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_1px_var(--border)]"}`}
                >
                  <span aria-hidden="true" className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: a.value }} />
                </button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="-mt-1 flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" size="sm" aria-pressed={drag} icon={drag ? <Check /> : undefined} className={drag ? PRESSED : "px-2.5 bg-transparent text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]"} onClick={() => setDrag((d) => !d)}>
            Drag a subtask
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setPaused((p) => !p)}>
              {paused ? "Resume" : "Pause"}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
              Restart
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

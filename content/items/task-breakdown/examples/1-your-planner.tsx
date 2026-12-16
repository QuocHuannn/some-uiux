"use client";

import { useRef, useState } from "react";
import { TaskBreakdown, type PlanTask, type PlanPerson } from "@/components/ui/some-uiux/task-breakdown/task-breakdown";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your planner and tracker";

const OWNERS: PlanPerson[] = [
  { id: "ama", name: "Ama Boateng" },
  { id: "jo", name: "Jonas Keller" },
  { id: "ri", name: "Rina Sato" },
];

const OPENING: PlanTask[] = [
  { id: "a", title: "Pick the two languages for the first release", estimate: 0.5, owner: "ama", after: [] },
  { id: "b", title: "Translate onboarding screens", estimate: 3, owner: "ri", after: ["a"] },
  { id: "c", title: "Make the date and currency formats follow the device", estimate: 2, owner: "jo", after: [] },
  { id: "d", title: "Check every screen at 130% text size in both languages, including the long German compound labels like Benachrichtigungseinstellungen", estimate: 2.5, owner: "ri", after: ["b", "c"] },
];

const REPLAN: PlanTask[] = [
  ...OPENING,
  { id: "e", title: "Record new store screenshots per language", estimate: 2, owner: "ama", after: ["d"] },
  { id: "f", title: "Get a native speaker to review the copy", estimate: 4, owner: "jo", after: ["b"] },
  { id: "g", title: "Ship to the beta group and collect feedback", estimate: 3, owner: "ama", after: ["e", "f"] },
];

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

export default function YourPlannerExample() {
  const [filing, setFiling] = useState("works");
  const filingRef = useRef(filing);
  const failed = useRef(false);
  const [last, setLast] = useState("Nothing yet");
  return (
    <>
      <TaskBreakdown
        className="mx-auto"
        defaultGoal="Ship the app in two more languages by May 7"
        defaultPlan={OPENING}
        people={OWNERS}
        startDate="2027-04-26"
        deadline="2027-05-07"
        trackerName="the team board"
        model="Planner M2"
        draftPlan={async (_goal, signal) => {
          await wait(1200, signal);
          return REPLAN;
        }}
        rewriteTask={async ({ task }, signal) => {
          await wait(700, signal);
          return { title: `${task.title}, smaller first pass`, estimate: Math.max(0.5, task.estimate - 1) };
        }}
        fileIssue={async (task, signal) => {
          await wait(450, signal);
          if (filingRef.current === "one fails" && task.id === "b" && !failed.current) {
            failed.current = true;
            throw new Error("The board refused the title: too long.");
          }
          return { key: `LOC-${40 + task.id.charCodeAt(0) - 96}`, url: `#LOC-${task.id}` };
        }}
        onPlanChange={(tasks) => setLast(`onPlanChange: ${tasks.map((t) => t.id).join(" ")}`)}
        onFiled={(issues) => setLast(`onFiled: ${Object.values(issues).map((i) => i.key).join(", ")}`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Filing">
            <SegmentedControl
              aria-label="Filing"
              size="sm"
              value={filing}
              onValueChange={(v) => {
                setFiling(v);
                filingRef.current = v;
                failed.current = false;
              }}
              options={[
                { value: "works", label: "Works" },
                { value: "one fails", label: "One fails once" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last call">
            <span className="text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { QuestionFlow, type FlowAnswers, type FlowStep } from "@/components/ui/some-uiux/question-flow/question-flow";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Question Flow";

const STEPS: FlowStep[] = [
  {
    id: "audience",
    title: "Who is the weekly report for?",
    description: "The answer changes what I ask next.",
    options: [
      { id: "leads", label: "Leadership", description: "Short, numbers first", next: "metrics" },
      { id: "team", label: "The whole team", description: "Posted where everyone sees it", next: "channel" },
      { id: "me", label: "Just me", description: "A private note", next: "time" },
    ],
  },
  {
    id: "metrics",
    title: "Which numbers should lead?",
    selectionMode: "multiple",
    maxSelections: 3,
    next: "time",
    options: [
      { id: "revenue", label: "Revenue" },
      { id: "churn", label: "Churn" },
      { id: "signups", label: "New sign-ups" },
      { id: "nps", label: "Satisfaction score" },
      { id: "burn", label: "Spend against budget" },
    ],
  },
  {
    id: "channel",
    title: "Where should it be posted?",
    next: "time",
    options: [
      { id: "general", label: "#general" },
      { id: "updates", label: "#weekly-updates" },
      { id: "email", label: "An email to the team list" },
    ],
  },
  {
    id: "time",
    title: "When should it go out?",
    options: [
      { id: "mon", label: "Monday at 9:00" },
      { id: "fri", label: "Friday at 16:00" },
      { id: "release", label: "After each release" },
    ],
  },
];

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function QuestionFlowExample() {
  const [send, setSend] = useState<Send>("slow");
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onSubmit = async (answers: FlowAnswers) => {
    setLog(`onSubmit(${JSON.stringify(answers)})`);
    if (send === "works") return;
    await wait(send === "slow" ? 1400 : 900);
    if (send === "fails") throw new Error("Could not save the schedule. Try again.");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Set up a weekly report for me</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">Sure. A few quick questions first.</p>
        <QuestionFlow key={run} title="Weekly report" steps={STEPS} onSubmit={onSubmit} submitLabel="Create report" submittedLabel="Report scheduled" />
        <p className="min-h-5 font-mono text-[12px] break-words text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Send">
            <SegmentedControl
              aria-label="Send"
              size="sm"
              value={send}
              onValueChange={(v) => setSend(v as Send)}
              options={[
                { value: "works", label: "At once" },
                { value: "slow", label: "Slow" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRun((r) => r + 1);
              setLog("");
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

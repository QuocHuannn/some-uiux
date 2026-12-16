"use client";

import { useRef, useState } from "react";
import { GoalTracker, type GoalCheckIn, type GoalCycle } from "@/components/ui/some-uiux/goal-tracker/goal-tracker";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your check-in API";

const CYCLES: GoalCycle[] = [
  {
    id: "h1",
    label: "Spring",
    status: "done",
    detail: "March to May · closed",
    objectives: [
      {
        id: "s1",
        title: "Open the second kitchen",
        owner: { name: "Rafael Moreno" },
        keyResults: [
          { id: "s1a", title: "Covers served on weekdays", start: 0, target: 140, current: 152, confidence: "on-track", updated: "May 30" },
          { id: "s1b", title: "Food cost as a share of sales", start: 36, target: 30, current: 31.5, unit: "%", decimals: 1, confidence: "at-risk", updated: "May 30" },
        ],
      },
    ],
  },
  {
    id: "h2",
    label: "Summer",
    status: "current",
    detail: "June to August · 6 weeks left",
    objectives: [
      {
        id: "u1",
        title: "Keep the terrace full on hot evenings without the kitchen falling behind on tickets during the rush",
        owner: { name: "Rafael Moreno" },
        keyResults: [
          { id: "u1a", title: "Average ticket time at 8pm", start: 24, target: 15, current: 19, unit: " min", confidence: "at-risk", updated: "last Friday", due: true },
          { id: "u1b", title: "Terrace bookings kept (no-shows excluded)", start: 70, target: 90, current: 84, unit: "%", confidence: "on-track", updated: "2 days ago" },
          { id: "u1c", title: "Reviews that mention the wait, counted from guest-feedback-weekly-export-terrace-and-dining-room.csv", start: 40, target: 10, current: 28, confidence: "off-track", updated: "a week ago", due: true },
        ],
      },
      {
        id: "u2",
        title: "Grow catering",
        owner: { name: "Ines Duarte" },
        keyResults: [{ id: "u2a", title: "Catering revenue", start: 8000, target: 20000, current: 12400, prefix: "€", confidence: "on-track", updated: "yesterday" }],
      },
    ],
  },
];

export default function YourCheckInApiExample() {
  const [outcome, setOutcome] = useState("saves");
  const outcomeRef = useRef(outcome);
  const [last, setLast] = useState("No check-in yet");
  const [cycleId, setCycleId] = useState("h2");
  return (
    <>
      <GoalTracker
        className="mx-auto"
        title="Bistro goals"
        cycles={CYCLES}
        cycleId={cycleId}
        onCycleChange={setCycleId}
        onCheckIn={async (c: GoalCheckIn, signal) => {
          const { promise, resolve, reject } = Promise.withResolvers<void>();
          const t = setTimeout(() => (outcomeRef.current === "fails" ? reject(new Error("The server timed out. Your values are still in the form.")) : resolve()), 900);
          signal.addEventListener("abort", () => {
            clearTimeout(t);
            reject(new DOMException("Aborted", "AbortError"));
          });
          await promise;
          setLast(`${c.keyResultId}: ${c.previous.value} → ${c.value}, ${c.confidence}${c.note ? `, “${c.note}”` : ""}`);
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next save">
            <SegmentedControl
              aria-label="Next save"
              size="sm"
              value={outcome}
              onValueChange={(v) => {
                setOutcome(v);
                outcomeRef.current = v;
              }}
              options={[
                { value: "saves", label: "Saves" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="onCheckIn">
            <span className="text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

"use client";

import { useState } from "react";
import { applyDecision, DecisionStack, type Decision, type DecisionPick } from "@/components/ui/some-uiux/decision-stack/decision-stack";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "People, links and a save in flight";

const STEWARD = { name: "Steward", hue: "#64748b" };

const QUEUE: Decision[] = [
  {
    id: "payouts",
    agent: { name: "Mara Lindqvist", hue: "#14b8a6", kind: "human", initials: "ML" },
    title: "Send the November payouts?",
    href: "#payouts",
    yes: "Send payouts",
    no: "Hold the run",
    tag: { label: "Spend", tone: "warning" },
    from: { agent: STEWARD, note: "prepared the run at 06:10" },
    message: "Steward matched 41 invoices to their payouts. Two vendors changed bank details this month, so I would like a second pair of eyes.",
  },
  {
    id: "seat",
    agent: { name: "Jonas Berg", hue: "#8b5cf6", kind: "human", src: "/demo/avatars/jonas-berg.svg" },
    title: "Add a seat for the new designer?",
    yes: "Add the seat",
    no: "Not yet",
    message: "Ana starts Monday and needs the design workspace. It adds $18 a month.",
  },
];

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function Example() {
  const [queue, setQueue] = useState(QUEUE);
  const [fail, setFail] = useState(false);
  const [error, setError] = useState("");
  const decide = async (d: Decision, c: DecisionPick) => {
    setError("");
    setQueue((q) => q.map((x) => (x.id === d.id ? { ...x, pending: true } : x)));
    await sleep(1200);
    if (fail) {
      setFail(false);
      setQueue((q) => q.map((x) => (x.id === d.id ? { ...x, pending: false } : x)));
      setError("The save failed. Nothing was sent; try again.");
      return;
    }
    setQueue((q) => applyDecision(q.map((x) => (x.id === d.id ? { ...x, pending: false } : x)), d.id, c));
  };
  return (
    <>
      <div className="w-full py-2">
        <DecisionStack title="Asked by your team" decisions={queue} total={QUEUE.length} onDecide={(d, c) => void decide(d, c)} />
        <p role="status" className="mt-3 min-h-5 text-[12.5px] text-red-700 dark:text-red-300">
          {error}
        </p>
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" size="sm" className={fail ? PRESSED : UNPRESSED} aria-pressed={fail} onClick={() => setFail((f) => !f)}>
            Fail the save
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setQueue(QUEUE);
              setError("");
            }}
          >
            Reset the queue
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

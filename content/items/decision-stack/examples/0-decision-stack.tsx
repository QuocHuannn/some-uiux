"use client";

import { useState } from "react";
import { applyDecision, DecisionBars, DecisionChecklist, DecisionFigure, DecisionLine, DecisionStack, type Decision, type DecisionPick } from "@/components/ui/some-uiux/decision-stack/decision-stack";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Decision Stack";

const STEWARD = { name: "Steward", hue: "#64748b" };
const CLERK = { name: "Receipt Clerk", hue: "#f59e0b" };
const SCRIBE = { name: "Standup Scribe", hue: "#f43f5e" };
const SCOUT = { name: "Research Scout", hue: "#8b5cf6" };

export const DECISIONS: Decision[] = [
  {
    id: "clerk",
    agent: CLERK,
    title: "Hi, I'm Receipt Clerk",
    yes: "Keep me",
    no: "Retire me",
    tag: { label: "New bot", tone: "info" },
    from: { agent: STEWARD, note: "built this bot 6 days ago" },
    message: "You forwarded 23 receipts to accounting in October, so Steward built me to file them every night. Last night I filed 9 and flagged one I could not read.",
    proof: <DecisionFigure label="Filed last night" value="9 receipts" aside="$2,318.40" note={{ text: "1 flagged: photo too blurry to read", tone: "warning" }} chart={<DecisionBars values={[3, 5, 4, 6, 2, 7, 9]} label="Receipts filed, last 7 nights: 3, 5, 4, 6, 2, 7, 9" caption="Last 7 nights" />} />,
  },
  {
    id: "scanner",
    agent: STEWARD,
    title: "Install a scan reader?",
    yes: "Allow install",
    no: "Find another",
    tag: { label: "Install", tone: "warning" },
    from: { agent: STEWARD, note: "for \"Read scanned contracts\"" },
    message: "Two of your vendor contracts are scans, so nobody on the team can search them. This tool reads them on your machine.",
    proof: (
      <DecisionChecklist
        title="Paperlens 2.3"
        aside="local text reader · 41 MB"
        items={[
          { text: "Reads the Contracts folder only", allowed: true },
          { text: "Runs on this machine, uploads nothing", allowed: true },
          { text: "No access to mail, calendar or drive" },
        ]}
      />
    ),
  },
  {
    id: "scribe",
    agent: SCRIBE,
    title: "Post the weekly update?",
    yes: "Post it",
    no: "Not this week",
    tag: { label: "On trial" },
    from: { agent: SCRIBE, note: "read-only while on trial" },
    message: "I drafted Friday's update from this week's tasks. I can't post while I'm on trial, so it needs your yes.",
    proof: (
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="flex flex-wrap items-baseline gap-x-2 text-[12.5px]">
          <span className="font-mono font-medium">#team-weekly</span>
          <span className="text-[12px] text-muted-foreground">Friday 9:00 · 14 people</span>
        </p>
        <ul className="flex list-disc flex-col gap-1 pl-4 text-[13px] leading-[19px] marker:text-muted-foreground">
          <li>Shipped: invoice export, the new onboarding email</li>
          <li>Slipped: contract search, waiting on a scan reader</li>
          <li>Next: Q1 plan draft by Wednesday</li>
        </ul>
      </div>
    ),
  },
  {
    id: "scout",
    agent: SCOUT,
    title: "Raise my daily cap to $1.50?",
    yes: "Raise to $1.50",
    no: "Keep $1.00",
    tag: { label: "Spend" },
    from: { agent: SCOUT, note: "at its cap 3 times this week" },
    message: "I stop at $1.00 a day. Three nights this week I stopped with a brief half done. $1.50 would have finished all of them.",
    proof: <DecisionFigure label="Hit the cap" value="3 of 7 days" note={{ text: "Each time one brief waited until morning" }} chart={<DecisionLine values={[0.62, 1, 0.81, 1, 0.44, 0.9, 1]} cap={1} label="Daily spend, last 7 days, in dollars: 0.62, 1.00, 0.81, 1.00, 0.44, 0.90, 1.00. Cap $1.00." caption="$1.00 cap" />} />,
  },
];

const HINT = "Click the stack, then press Y, N or S.";
const WORDS = (d: Decision, c: DecisionPick) => (c === "yes" ? d.yes : c === "no" ? d.no : c === "later" ? "Later" : "option" in c ? c.option : c.other);

export default function DecisionStackExample() {
  const [queue, setQueue] = useState(DECISIONS);
  const [noLater, setNoLater] = useState(false);
  const [last, setLast] = useState(HINT);

  return (
    <>
      <div className="mx-auto w-full max-w-[680px] py-2">
        <DecisionStack
          decisions={queue}
          total={DECISIONS.length}
          noLater={noLater}
          onDecide={(d, c) => {
            setQueue((q) => applyDecision(q, d.id, c));
            setLast(`Last: ${d.title}: ${WORDS(d, c)}`);
          }}
        />
        <p className="mt-4 min-h-5 text-[12.5px] text-muted-foreground" aria-live="off">
          {last}
        </p>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={noLater} onPressedChange={setNoLater}>
              Hide Later
            </Toggle>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQueue(DECISIONS);
                setLast(HINT);
              }}
            >
              Reset the queue
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

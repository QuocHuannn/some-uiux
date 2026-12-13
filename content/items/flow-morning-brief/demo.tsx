"use client";

import { useState } from "react";
import { MorningBriefFlow, type MorningBriefStage } from "@/components/ui/some-uiux/flows/morning-brief";
import type { TeamBot } from "@/components/ui/some-uiux/bot-roster/bot-roster";
import { applyDecision, DecisionBars, DecisionChecklist, DecisionFigure, DecisionLine, type Decision } from "@/components/ui/some-uiux/decision-stack/decision-stack";
import type { Gap } from "@/components/ui/some-uiux/capability-ladder/capability-ladder";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const BOTS: TeamBot[] = [
  { id: "steward", name: "Steward", hue: "#64748b", status: "working", line: "Coordinator · built 2 bots this month", spend: 0.31 },
  { id: "sorter", name: "Inbox Sorter", hue: "#14b8a6", status: "idle", line: "Sorted 48 emails, 3 left for you", spend: 0.15 },
  { id: "scout", name: "Research Scout", hue: "#8b5cf6", status: "at-cap", line: "2 briefs ready, 1 waiting on its cap", spend: 0.38 },
  { id: "clerk", name: "Receipt Clerk", hue: "#f59e0b", spend: 0.41, trial: { day: 1, days: 7, cap: 2, access: "Read-only" } },
  { id: "scribe", name: "Standup Scribe", hue: "#f43f5e", spend: 0.12, trial: { day: 4, days: 7, cap: 2, access: "Read-only" } },
];

const STEWARD = { name: "Steward", hue: "#64748b" };
const CLERK = { name: "Receipt Clerk", hue: "#f59e0b" };
const SCRIBE = { name: "Standup Scribe", hue: "#f43f5e" };
const SCOUT = { name: "Research Scout", hue: "#8b5cf6" };

const DECISIONS: Decision[] = [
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

const GAPS: Gap[] = [
  {
    id: "voice-memos",
    title: "Turn voice memos into notes",
    steps: [
      { rung: "reuse", state: "skipped", text: "Nothing on the team does this yet" },
      { rung: "install", state: "skipped", text: "Found one tool; it wanted your whole mic history" },
      { rung: "build", state: "active", text: "Writing a transcriber in a sandbox · 2 of 3 tests pass" },
      { rung: "hire", state: "pending", text: "Only if building fails" },
    ],
  },
  {
    id: "contracts",
    title: "Read scanned contracts",
    steps: [
      { rung: "reuse", state: "skipped", text: "Inbox Sorter reads text, not pictures of text" },
      { rung: "install", state: "waiting", text: "Paperlens fits; waiting for you to allow it" },
    ],
  },
  {
    id: "weekly",
    title: "Post the weekly update",
    steps: [{ rung: "reuse", state: "waiting", text: "Standup Scribe can draft it; posting needs your yes while it is on trial" }],
  },
  {
    id: "receipts",
    title: "File receipts to the ledger",
    steps: [
      { rung: "reuse", state: "skipped", text: "Nobody on the team files receipts" },
      { rung: "install", state: "skipped", text: "Two tools found, both wanted your bank login" },
      { rung: "build", state: "skipped", text: "Too many receipt layouts for a script" },
      { rung: "hire", state: "done", text: "Steward built Receipt Clerk; on trial since last night" },
    ],
  },
  {
    id: "threads",
    title: "Summarise long threads",
    steps: [{ rung: "reuse", state: "done", text: "Inbox Sorter already summarises; it now does threads too" }],
  },
];

const STAGES: MorningBriefStage[] = ["brief", "decide", "gaps", "done"];
/** The queue each frame opens with: all four, all four, one left for later, none. */
const QUEUES: Decision[][] = [DECISIONS, DECISIONS, DECISIONS.slice(3), []];

/** The journey opened at `start` (0 brief, 1 decide, 2 gap ladder, 3 done), then live from there. */
export function MorningBriefDemo({ start }: { start: number }) {
  const at = Math.min(3, Math.max(0, start));
  const [run, setRun] = useState(0);
  const [queue, setQueue] = useState(QUEUES[at]!);
  return (
    <>
      <div className="mx-auto w-full max-w-[640px] px-4 py-8 sm:py-10">
        <MorningBriefFlow
          key={run}
          defaultStage={STAGES[at]}
          date="Wednesday, 7:40"
          headline="Morning. One new bot, four calls for you."
          bots={BOTS}
          period="overnight"
          onBotClick={() => {}}
          decisions={queue}
          total={DECISIONS.length}
          onDecide={(d, c) => setQueue((q) => applyDecision(q, d.id, c))}
          gaps={GAPS}
          gapNote={(g) => (g.id === "voice-memos" ? "Install skipped: it asked for more than the job needs." : null)}
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setQueue(QUEUES[at]!);
              setRun((n) => n + 1);
            }}
          >
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

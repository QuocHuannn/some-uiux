"use client";

import { useState } from "react";
import { ActOnABudgetAlertFlow, type ActOnABudgetAlertStage } from "@/components/ui/some-uiux/flows/act-on-a-budget-alert";
import type { AskAnswer, Insight } from "@/components/ui/some-uiux/blocks/expense/spend-insights";
import type { BudgetLine } from "@/components/ui/some-uiux/blocks/expense/category-budget";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const INSIGHTS: Insight[] = [
  {
    id: "travel",
    tone: "danger",
    kicker: "Budget · Travel",
    title: "Travel runs out around Dec 26",
    body: "$119 a day against a $3,000 limit. That is a week before the month ends.",
    meter: { spent: 2140, limit: 3000, pace: 18 / 31 },
    series: {
      label: "Travel by day this week",
      points: [
        { x: "Dec 12", value: 64 },
        { x: "Dec 13", value: 0 },
        { x: "Dec 14", value: 122 },
        { x: "Dec 15", value: 0 },
        { x: "Dec 16", value: 1098 },
        { x: "Dec 17", value: 0 },
        { x: "Dec 18", value: 0 },
      ],
    },
    evidence: [
      { id: "e1", merchant: "Skyway Air", date: "2026-12-16", amount: 612.3, category: "travel", note: "Porto to Lisbon" },
      { id: "e2", merchant: "Harbor & Vale Hotels", date: "2026-12-16", amount: 486, category: "travel", note: "2 nights" },
    ],
    actions: [
      { id: "limit", label: "Set a new limit" },
      { id: "dismiss", label: "Dismiss" },
    ],
  },
  {
    id: "duplicate",
    tone: "info",
    kicker: "Possible duplicate",
    title: "Gridlight Power charged twice on Dec 1",
    body: "Two $93.20 charges, 4 minutes apart, on the same account.",
    icon: "repeat",
    evidence: [
      { id: "d1", merchant: "Gridlight Power", date: "2026-12-01", time: "07:00", amount: 93.2, category: "utilities", account: "Bank 7730" },
      { id: "d2", merchant: "Gridlight Power", date: "2026-12-01", time: "07:04", amount: 93.2, category: "utilities", account: "Bank 7730", tag: { label: "Duplicate?", tone: "info" } },
    ],
    actions: [
      { id: "refund", label: "Flag for refund" },
      { id: "dismiss", label: "It is fine" },
    ],
  },
  {
    id: "software",
    tone: "warning",
    kicker: "Trend · Software",
    title: "Software up 18% this month",
    body: "$290 so far in December against $246 in all of November. Two new tools and one price rise explain most of it.",
    series: {
      label: "Software by month",
      points: [
        { x: "Jul", value: 205 },
        { x: "Aug", value: 212 },
        { x: "Sep", value: 219 },
        { x: "Oct", value: 231 },
        { x: "Nov", value: 246 },
        { x: "Dec", value: 290 },
      ],
    },
    evidence: [
      { id: "s1", merchant: "Pinewire Cloud", date: "2026-12-03", amount: 23.2, category: "software", note: "was $19.00", tag: { label: "Up $4.20", tone: "warning" } },
      { id: "s2", merchant: "Lumen Notes", date: "2026-12-02", amount: 12, category: "software", note: "first charge", tag: { label: "New", tone: "info" } },
      { id: "s3", merchant: "Tallyform", date: "2026-12-01", amount: 8.8, category: "software", note: "first charge", tag: { label: "New", tone: "info" } },
    ],
    actions: [
      { id: "limit", label: "Review the limit" },
      { id: "dismiss", label: "Dismiss" },
    ],
  },
];

/** The category each card belongs to; the duplicate charge opens none. */
const CATEGORY_OF: Record<string, string> = { travel: "travel", software: "software" };

const LINES: BudgetLine[] = [
  { category: "travel", spent: 2140, limit: 3000 },
  { category: "meals", spent: 820, limit: 1000 },
  { category: "office", spent: 520, limit: 500 },
  { category: "software", spent: 290, limit: 600 },
  { category: "utilities", spent: 210, limit: 350 },
  { category: "transport", spent: 180, limit: 400 },
];

const HISTORY: Record<string, number[]> = {
  travel: [2410, 1980, 2655],
  meals: [910, 870, 1022],
  office: [380, 455, 410],
  software: [258, 231, 246],
  utilities: [330, 342, 338],
  transport: [320, 290, 355],
};

const ANSWERS: Record<string, AskAnswer> = {
  "Biggest jump vs October": {
    text: "Travel moved most: $2,140 so far against $1,980 in all of October, almost all of it the Lisbon trip[1][2].",
    sources: [
      { id: "j1", merchant: "Skyway Air", date: "2026-12-16", amount: 612.3, category: "travel" },
      { id: "j2", merchant: "Harbor & Vale Hotels", date: "2026-12-16", amount: 486, category: "travel" },
    ],
  },
  "Unused subscriptions": {
    text: "One plan looks unused: Quietroom Focus has not been opened since Oct 18[1]. Cancelling it saves $143.88 a year.",
    sources: [{ id: "u1", merchant: "Quietroom Focus", date: "2026-11-19", amount: 11.99, category: "office" }],
  },
};
const NONE: AskAnswer = { text: "I could not find that in your transactions. Try asking about a category or a month.", sources: [] };

/** An answer after a short read; it stops when the signal aborts. */
function ask(question: string, signal: AbortSignal): Promise<AskAnswer> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(ANSWERS[question] ?? NONE), 1400);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

const STAGES: ActOnABudgetAlertStage[] = ["insights", "category", "limit"];

/** The journey opened at `start` (0 insight, 1 category, 2 new limit), then live from there. */
export function ActOnABudgetAlertDemo({ start }: { start: number }) {
  const at = STAGES[Math.min(2, Math.max(0, start))]!;
  const [run, setRun] = useState(0);
  const [lines, setLines] = useState(LINES);

  const restart = () => {
    setLines(LINES);
    setRun((r) => r + 1);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[1040px] px-4 py-8 sm:py-10">
        <ActOnABudgetAlertFlow
          key={run}
          defaultStage={at}
          defaultCategory={at === "insights" ? undefined : "travel"}
          insights={INSIGHTS}
          categoryFor={(i) => CATEGORY_OF[i.id]}
          onAction={() => undefined}
          ask={ask}
          suggestions={Object.keys(ANSWERS)}
          today="2026-12-18"
          lines={lines}
          day={18}
          days={31}
          periodLabel="December"
          history={HISTORY}
          onLimitChange={(category, { limit, alertAt, rollover }) => setLines((ls) => ls.map((l) => (l.category === category ? { ...l, limit, alertAt, rollover } : l)))}
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={restart}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

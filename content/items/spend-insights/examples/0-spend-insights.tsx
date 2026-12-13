"use client";

import { useState } from "react";
import { SpendInsights, type AskAnswer, type Evidence, type Insight } from "@/components/ui/some-uiux/blocks/expense/spend-insights";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Spend Insights";

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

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
        { x: "Dec 16", value: 1000 },
        { x: "Dec 17", value: 0 },
        { x: "Dec 18", value: 0 },
      ],
    },
    evidence: [
      { id: "e1", merchant: "Skyway Air", date: "2026-12-16", amount: 612.3, category: "travel", note: "Porto to Lisbon" },
      { id: "e2", merchant: "Harbor & Vale Hotels", date: "2026-12-16", amount: 486, category: "travel", note: "2 nights" },
    ],
    actions: [
      { id: "raise", label: "Raise to $3,600" },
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
      { id: "limit", label: "Set a $300 limit" },
      { id: "remind", label: "Remind me" },
    ],
  },
];

const MEALS: AskAnswer = {
  text: "$412.80 across 7 client meals, 24% of November meal spend. The largest was Copperleaf Kitchen[1]. Two were over the $50 per person limit[2][3].",
  sources: [
    { id: "m1", merchant: "Copperleaf Kitchen", date: "2026-11-14", amount: 142.6, category: "meals" },
    { id: "m2", merchant: "Tasca do Rio", date: "2026-11-20", amount: 118, category: "meals" },
    { id: "m3", merchant: "Saffron Lane", date: "2026-11-27", amount: 61.4, category: "meals" },
  ],
};

const JUMP: AskAnswer = {
  text: "Travel moved most: $2,140 so far against $1,980 in all of October, almost all of it the Lisbon trip[1][2].",
  sources: [
    { id: "j1", merchant: "Skyway Air", date: "2026-12-16", amount: 612.3, category: "travel" },
    { id: "j2", merchant: "Harbor & Vale Hotels", date: "2026-12-16", amount: 486, category: "travel" },
  ],
};

const UNUSED: AskAnswer = {
  text: "One plan looks unused: Quietroom Focus has not been opened since Oct 18[1]. Cancelling it saves $143.88 a year. Two new tools started this month[2][3].",
  sources: [
    { id: "u1", merchant: "Quietroom Focus", date: "2026-11-19", amount: 11.99, category: "office" },
    { id: "u2", merchant: "Lumen Notes", date: "2026-12-02", amount: 12, category: "software" },
    { id: "u3", merchant: "Tallyform", date: "2026-12-01", amount: 8.8, category: "software" },
  ],
};

const ANSWERS: Record<string, AskAnswer> = { "Biggest jump vs October": JUMP, "Unused subscriptions": UNUSED, "Meals by person": MEALS };
const NONE: AskAnswer = { text: "I could not find that in your transactions. Try asking about a category or a month.", sources: [] as Evidence[] };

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

export default function Example() {
  const [asking, setAsking] = useState(true);
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[1040px]">
        <SpendInsights
          key={run}
          insights={INSIGHTS}
          today="2026-12-18"
          ask={asking ? ask : undefined}
          suggestions={["Biggest jump vs October", "Unused subscriptions", "Meals by person"]}
          defaultThread={[{ question: "What did client meals cost in November?", answer: MEALS }]}
          onAction={() => undefined}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" aria-pressed={asking} icon={asking ? <Check className="-ml-0.5" /> : undefined} className={asking ? PRESSED : UNPRESSED} onClick={() => setAsking((v) => !v)}>
              Ask
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setAsking(true);
                setRun((r) => r + 1);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

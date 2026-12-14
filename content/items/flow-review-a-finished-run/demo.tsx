"use client";

import { useEffect, useState } from "react";
import { ReviewAFinishedRunFlow, type ReviewAFinishedRunStage } from "@/components/ui/some-uiux/flows/review-a-finished-run";
import type { ReviewRun, Reviews } from "@/components/ui/some-uiux/run-review-queue/run-review-queue";
import { createAgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent, Span } from "@/lib/some-uiux/types";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const S = 1000;
const MIN = 60 * S;

/** The overnight triage: a dispatcher, five specialists and three tools, every one finished. */
const ACTORS: Actor[] = [
  { id: "you", type: "human", label: "You" },
  { id: "lead", type: "agent", label: "Dispatcher", model: "Atlas Max 5", root: true, state: "finished", activity: "Routed 48 tickets", spend: 0.09 },
  { id: "classify", type: "agent", label: "Classifier", model: "Atlas Mini 5", state: "finished", activity: "Tagged 48 tickets, 1 retry", spend: 0.03 },
  { id: "research", type: "agent", label: "Policy lookup", model: "Lumen 2 Pro", state: "finished", activity: "Read 3 policy pages", spend: 0.06 },
  { id: "billing", type: "agent", label: "Billing agent", model: "Atlas 5", state: "finished", activity: "Refunded 1 duplicate charge", spend: 0.05 },
  { id: "draft", type: "agent", label: "Reply drafter", model: "Atlas 5", state: "finished", activity: "Sent 6 replies", spend: 0.05 },
  { id: "tone", type: "agent", label: "Tone reviewer", model: "Atlas Mini 5", state: "finished", activity: "Checked 6 replies", spend: 0.02 },
  { id: "helpdesk", type: "tool", label: "Helpdesk" },
  { id: "kb", type: "tool", label: "Help center" },
  { id: "paylane", type: "tool", label: "Paylane" },
];

const LINKS: [string, string][] = [
  ["you", "lead"],
  ["lead", "classify"],
  ["lead", "research"],
  ["lead", "billing"],
  ["lead", "draft"],
  ["lead", "tone"],
  ["classify", "helpdesk"],
  ["draft", "helpdesk"],
  ["research", "kb"],
  ["billing", "paylane"],
  ["lead", "helpdesk"],
];

/** One call, `at` and `dur` in seconds from the start of the run. */
function call(t0: number, id: string, from: string, to: string, at: number, dur: number, summary: string, error?: string): AgentEvent[] {
  return [
    { type: "span.start", id, from, to, summary, at: t0 + at * S },
    { type: "span.end", id, at: t0 + (at + dur) * S, outcome: error ? "failure" : "success", error },
  ];
}

/** The run as its events, started `t0`; it took a little over six minutes. */
function events(t0: number): AgentEvent[] {
  return [
    { type: "reset" },
    ...ACTORS.map((actor): AgentEvent => ({ type: "actor", actor })),
    ...LINKS.map(([from, to]): AgentEvent => ({ type: "link", from, to })),
    { type: "task.start", id: "t-lead", actor: "lead", title: "Triage the overnight inbox", at: t0 },
    ...call(t0, "c1", "lead", "classify", 4, 96, "Tag 48 new tickets"),
    ...call(t0, "c2", "classify", "helpdesk", 7, 3, "list tickets: new"),
    ...call(t0, "c3", "classify", "helpdesk", 14, 4, "update #4801 tags", "422: tag limit exceeded"),
    ...call(t0, "c4", "classify", "helpdesk", 22, 3, "update #4801 tags, 1 merged"),
    ...call(t0, "c5", "classify", "helpdesk", 30, 62, "update 47 tickets"),
    ...call(t0, "c6", "lead", "research", 104, 58, "Find the refund rules"),
    ...call(t0, "c7", "research", "kb", 108, 9, "search: duplicate charge refund"),
    ...call(t0, "c8", "research", "kb", 121, 14, "open: Refunds and credits"),
    ...call(t0, "c9", "research", "kb", 140, 12, "open: EU withdrawal window"),
    ...call(t0, "c10", "lead", "billing", 166, 64, "Refund the duplicate on #4812"),
    ...call(t0, "c11", "billing", "paylane", 170, 6, "find charges for #4812"),
    { type: "approval.request", id: "refund", actor: "billing", title: "Refund $49.00 to order #4812", at: t0 + 178 * S },
    { type: "approval.resolve", id: "refund", decision: "approved", at: t0 + 205 * S },
    ...call(t0, "c12", "billing", "paylane", 207, 8, "refund ch_2207: $49.00"),
    ...call(t0, "c13", "lead", "draft", 234, 104, "Draft 6 replies"),
    ...call(t0, "c14", "draft", "helpdesk", 238, 4, "read 6 tickets"),
    ...call(t0, "c15", "draft", "helpdesk", 296, 12, "send 6 replies"),
    ...call(t0, "c16", "lead", "tone", 262, 30, "Check the tone of 6 drafts"),
    ...call(t0, "c17", "lead", "helpdesk", 344, 5, "close 41 tickets, 7 to people"),
    { type: "task.end", id: "t-lead", outcome: "success", summary: "48 routed, 6 answered, 1 refunded", at: t0 + 372 * S },
  ];
}

const tool = (id: string, to: string, at: number, ms: number, input: unknown, output: unknown): Span => ({ id, from: "draft", to, startedAt: at, endedAt: at + ms, outcome: "success", input, output });

/** What the run told people: the six replies it sent, newest first. */
function replies(t0: number): ReviewRun[] {
  const base = { agent: "Reply drafter", model: "Atlas 5" };
  const at = (s: number) => t0 + s * S;
  return [
    {
      ...base,
      id: "r-4812",
      title: "Refund for a duplicate charge",
      durationMs: 7200,
      costUsd: 0.024,
      createdAt: at(308),
      turns: [
        { role: "user", text: "I was charged $49 twice on December 9. Please refund the extra one." },
        {
          role: "agent",
          tools: [tool("s1", "billing_lookup", at(300), 900, { order: "#4812" }, { charges: [{ id: "ch_2206", amount: 4900 }, { id: "ch_2207", amount: 4900 }] }), tool("s2", "refund_status", at(301), 700, { charge: "ch_2207" }, { status: "succeeded" })],
          text: "Done. I refunded both charges of $49, so $98 is on its way back to your card within 5 business days.",
        },
      ],
    },
    {
      ...base,
      id: "r-4809",
      title: "Seats on the Team plan",
      durationMs: 4300,
      costUsd: 0.014,
      createdAt: at(306),
      turns: [
        { role: "user", text: "We hired two people. Can we add seats without changing the plan?" },
        { role: "agent", tools: [tool("s1", "plan_lookup", at(298), 600, { workspace: "ws_311" }, { plan: "Team", seats: 6 })], text: "Yes. Open Settings, then Members, and invite them. Each new seat is billed for the rest of the month only." },
      ],
    },
    {
      ...base,
      id: "r-4806",
      title: "Export stops at 1,000 rows",
      durationMs: 5100,
      costUsd: 0.017,
      createdAt: at(305),
      turns: [
        { role: "user", text: "The CSV export cuts off at 1,000 rows. Is that a limit?" },
        { role: "agent", tools: [tool("s1", "issue_search", at(297), 1400, { query: "csv export 1000 rows" }, { issues: [{ id: "BUG-512", status: "in review" }] })], text: "It is a bug the team is fixing now. Until it ships, export one month at a time and every row comes through." },
      ],
    },
    {
      ...base,
      id: "r-4803",
      title: "Card declined on renewal",
      durationMs: 4800,
      costUsd: 0.015,
      createdAt: at(303),
      turns: [
        { role: "user", text: "My card was declined when the annual plan renewed last night." },
        { role: "agent", tools: [tool("s1", "payment_status", at(296), 1000, { customer: "cus_5120" }, { lastError: "card_declined", code: "expired_card" })], text: "Your card on file expired in November. Add a new one under Billing and the renewal goes through right away; nothing is paused until Friday." },
      ],
    },
    {
      ...base,
      id: "r-4801",
      title: "Lost work after an update",
      durationMs: 5600,
      costUsd: 0.018,
      createdAt: at(302),
      turns: [
        { role: "user", text: "The app logged me out mid-edit and my draft is gone. Third time this month." },
        { role: "agent", text: "I am sorry, losing a draft three times is not acceptable. I have sent your account and the times to our engineers, and someone from the team will write to you today." },
      ],
    },
    {
      ...base,
      id: "r-4798",
      title: "Invoices in euros",
      durationMs: 3900,
      costUsd: 0.012,
      createdAt: at(300),
      turns: [
        { role: "user", text: "Can our invoices be in euros?" },
        { role: "agent", tools: [tool("s1", "price_list", at(295), 700, { plan: "Team" }, { currencies: ["USD"] })], text: "Invoices are in euros from the next one on: I switched your billing currency." },
      ],
    },
  ];
}

/** A session under way: the refund reply graded bad with its labels and the answer it should have given, one graded good. */
const SESSION: Reviews = {
  "r-4812": {
    grade: "down",
    labels: ["wrong-answer", "made-something-up"],
    ideal: "I found two charges of $49 on December 9, and the second one is a duplicate. I refunded that one, so $49 is on its way back to your card within 5 business days. The first charge is your plan for this month, so it stays.",
  },
  "r-4809": { grade: "up" },
};

const STAGES: ReviewAFinishedRunStage[] = ["overview", "trace", "review"];

/** The journey opened at `start` (0 overview, 1 trace, 2 review queue), then live from there. */
export function ReviewAFinishedRunDemo({ start }: { start: number }) {
  const at = STAGES[Math.min(2, Math.max(0, start))]!;
  // The run finished a few minutes before the page opened. Its events carry times, so they are added after mount.
  const [now, setNow] = useState<number>();
  const [run] = useState(() => createAgentRun({ initial: { actors: ACTORS, links: LINKS } }));
  const [runs, setRuns] = useState<ReviewRun[]>([]);
  useEffect(() => {
    const t = Date.now();
    const t0 = t - 9 * MIN - 20 * S;
    run.emit(events(t0));
    /* eslint-disable react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches */
    setNow(t);
    setRuns(replies(t0));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [run]);
  const [round, setRound] = useState(0);
  const [note, setNote] = useState("");

  return (
    <>
      <div className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:py-10">
        <ReviewAFinishedRunFlow
          key={round}
          defaultStage={at}
          run={run}
          title="Overnight ticket triage"
          breadcrumbs={[{ label: "Runs" }, { label: "Overnight" }]}
          budget={0.5}
          onShare={() => "Link copied"}
          runs={runs}
          defaultReviews={at === "review" ? SESSION : {}}
          onExport={async (cases) => {
            await new Promise((r) => setTimeout(r, 700));
            setNote(`${cases.length} eval ${cases.length === 1 ? "case" : "cases"} exported`);
          }}
          now={now}
        />
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-3">
          <span role="status" className="text-[12.5px] text-muted-foreground">
            {note}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setNote("");
              setRound((r) => r + 1);
            }}
          >
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

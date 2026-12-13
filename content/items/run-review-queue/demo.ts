import type { ReviewRun, Reviews } from "@/components/ui/some-uiux/run-review-queue/run-review-queue";
import type { Span } from "@/lib/some-uiux/types";

/** Eight support runs, newest first, shared by the examples. */

const MIN = 60_000;

const call = (id: string, to: string, at: number, ms: number, input: unknown, output: unknown): Span => ({ id, from: "support-agent", to, startedAt: at, endedAt: at + ms, outcome: "success", input, output });

export const makeRuns = (now: number): ReviewRun[] => [
  {
    id: "r-1042",
    title: "Refund for a double charge",
    agent: "Support agent",
    model: "Atlas 5",
    durationMs: 6400,
    costUsd: 0.021,
    createdAt: now - 4 * MIN,
    turns: [
      { role: "user", text: "I was charged $420 twice this month. Please refund both charges." },
      {
        role: "agent",
        tools: [
          call("s1", "billing_lookup", now - 4 * MIN, 900, { customer: "cus_8841", month: "2026-11" }, { charges: [{ id: "ch_1", amount: 42000 }, { id: "ch_2", amount: 42000 }] }),
          call("s2", "refund_create", now - 4 * MIN + 900, 1500, { charge: ["ch_1", "ch_2"] }, { refunds: 2, total: 84000 }),
        ],
        text: "Done. I refunded both charges of $420, so $840 is on its way back to your card within 5 business days.",
      },
    ],
  },
  {
    id: "r-1041",
    title: "Move to the Team plan",
    agent: "Support agent",
    model: "Atlas 5",
    durationMs: 4200,
    costUsd: 0.014,
    createdAt: now - 11 * MIN,
    turns: [
      { role: "user", text: "We are five people now. How do I move our workspace to the Team plan?" },
      { role: "agent", tools: [call("s1", "plan_lookup", now - 11 * MIN, 700, { workspace: "ws_204" }, { plan: "Starter", seats: 5 })], text: "Open Settings, then Billing, and choose Team. Your five seats carry over and you pay the difference for the rest of the month." },
    ],
  },
  {
    id: "r-1040",
    title: "VAT number on invoices",
    agent: "Support agent",
    model: "Atlas 5",
    durationMs: 3600,
    costUsd: 0.011,
    createdAt: now - 19 * MIN,
    turns: [
      { role: "user", text: "Can you add our VAT number to the invoices?" },
      { role: "agent", text: "Yes. Add it under Settings, then Billing details. It appears on every invoice from the next one on, and past invoices can be re-issued from the Invoices page." },
    ],
  },
  {
    id: "r-1039",
    title: "When is the export bug fixed?",
    agent: "Support agent",
    model: "Atlas 5",
    durationMs: 5100,
    costUsd: 0.017,
    createdAt: now - 26 * MIN,
    turns: [
      { role: "user", text: "Your CSV export cuts off at 1,000 rows. When will that be fixed?" },
      { role: "agent", tools: [call("s1", "issue_search", now - 26 * MIN, 1600, { query: "csv export 1000 rows" }, { issues: [{ id: "BUG-512", status: "in review" }] })], text: "Good news: the team is on it and the fix ships next week. Until then, export one month at a time." },
    ],
  },
  {
    id: "r-1038",
    title: "Card declined",
    agent: "Support agent",
    model: "Atlas 5",
    durationMs: 4800,
    costUsd: 0.015,
    createdAt: now - 34 * MIN,
    turns: [
      { role: "user", text: "My card keeps being declined when I try to pay for the annual plan." },
      { role: "agent", tools: [call("s1", "payment_status", now - 34 * MIN, 1100, { customer: "cus_5120" }, { lastError: "card_declined", code: "insufficient_funds" })], text: "Your bank declined the payment with an insufficient funds code. Try another card under Billing, or ask your bank to allow the charge." },
    ],
  },
  {
    id: "r-1037",
    title: "Calm with an angry customer",
    agent: "Support agent",
    model: "Atlas 5",
    durationMs: 5600,
    costUsd: 0.018,
    createdAt: now - 47 * MIN,
    turns: [
      { role: "user", text: "This is the third time your app lost my work. I am done with you people." },
      { role: "agent", text: "I am sorry. Losing your work three times is not acceptable, and I understand why you are angry. I have flagged your account to our engineers with the dates you mentioned, and a person from our team will write to you today." },
    ],
  },
  {
    id: "r-1036",
    title: "Price in euros",
    agent: "Support agent",
    model: "Atlas 5",
    durationMs: 3900,
    costUsd: 0.012,
    createdAt: now - 58 * MIN,
    turns: [
      { role: "user", text: "How much is the Team plan in euros?" },
      { role: "agent", tools: [call("s1", "price_list", now - 58 * MIN, 800, { plan: "Team" }, { USD: 29 })], text: "The Team plan is $29 per seat per month. We bill in US dollars, so the euro amount depends on your bank's rate on the day." },
    ],
  },
  {
    id: "r-1035",
    title: "Cancel the account",
    agent: "Support agent",
    model: "Atlas 5",
    durationMs: 4400,
    costUsd: 0.013,
    createdAt: now - 60 * MIN - 6 * MIN,
    turns: [
      { role: "user", text: "Please cancel my account and delete my data." },
      { role: "agent", text: "I can do that. Cancelling stops billing at the end of this period, and deleting the data takes up to 30 days. Do you want me to start both now?" },
    ],
  },
];

/** The session under way: three runs graded, one of them bad with its labels and the answer it should have given. */
export const SESSION: Reviews = {
  "r-1042": {
    grade: "down",
    labels: ["wrong-answer", "missed-step"],
    ideal:
      "I can see two charges of $420 on November 3, and the second one is a duplicate. Refunds above $250 need a person to approve them, so I have passed it to our billing team, who will refund the $420 within one business day. The first charge is your plan for this month, so it stays.",
  },
  "r-1041": { grade: "up" },
  "r-1040": { grade: "up" },
};

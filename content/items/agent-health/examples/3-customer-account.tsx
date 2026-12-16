"use client";

import { useState, type ReactNode } from "react";
import { AgentHealth, type HealthInput, type HealthPeriod } from "@/components/ui/some-uiux/agent-health/agent-health";
import { AS_OF, sleep } from "../data";

export const title = "Customer account";
export const flush = true;

const DAY = 86_400_000;
const at = (days: number) => new Date(AS_OF.getTime() + days * DAY);

const glyph = (d: string): ReactNode => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
/** Neutral glyphs for where each signal comes from: product analytics, the identity provider, the help desk, surveys, billing. */
const SOURCE = {
  usage: glyph("M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V7"),
  seats: glyph("M6 7.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM2 13c.5-2.3 2-3.5 4-3.5s3.5 1.2 4 3.5M11 7.5a2 2 0 1 0 0-4M12 9.6c1.2.4 1.9 1.6 2 3.4"),
  tickets: glyph("M2.5 4.5h11v2a1.5 1.5 0 0 0 0 3v2h-11v-2a1.5 1.5 0 0 0 0-3zM9.5 4.5v7"),
  survey: glyph("M3 3.5h10v7H7l-3 2.5v-2.5H3zM6 7h4"),
  billing: glyph("M2.5 4.5h11v7h-11zM2.5 7h11M5 9.5h2"),
};
const MARK = glyph("M3 12.5 8 3l5 9.5M5.2 8.5h5.6");

const ACCOUNT = { name: "Quillmark Studios", environment: "Enterprise", owner: "Renewal: $184,000 ARR, managed by Ana Lima", mark: MARK };
const QBR = { label: "Schedule business review", secondaryLabel: "Open usage report" };

const PERIODS: Record<string, HealthPeriod> = {
  "30d": {
    score: 58,
    previousScore: 71,
    milestone: { label: "Renewal", date: at(68), startedAt: at(-297) },
    signals: [
      { id: "usage", icon: SOURCE.usage, label: "Product usage", description: "Weekly active editors, down 18% in Reports.", value: "412", status: "risk", values: [70, 68, 69, 66, 64, 61, 60, 57, 55, 52, 50, 48] },
      { id: "seats", icon: SOURCE.seats, label: "Seat utilization", description: "Assigned seats used at least once this month.", value: "64%", status: "watch", values: [78, 77, 77, 75, 74, 72, 71, 70, 68, 66, 65, 64] },
      { id: "tickets", icon: SOURCE.tickets, label: "Support tickets", description: "Open tickets, two about export speed.", value: "7", status: "watch", values: [2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 7] },
      { id: "nps", icon: SOURCE.survey, label: "NPS", description: "Last survey, 14 responses.", value: "31", status: "good", values: [28, 29, 30, 30, 31, 31, 30, 31, 31, 32, 31, 31] },
      { id: "billing", icon: SOURCE.billing, label: "Invoice status", description: "October invoice paid on time.", value: "Paid", status: "good", values: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
    ],
    action: { text: "Book a business review before usage slips further: Reports usage fell 18% this month.", ...QBR },
  },
  "90d": {
    score: 66,
    previousScore: 74,
    milestone: { label: "Renewal", date: at(68), startedAt: at(-297) },
    signals: [
      { id: "usage", icon: SOURCE.usage, label: "Product usage", description: "Weekly active editors over the quarter.", value: "455", status: "watch", values: [80, 79, 78, 77, 75, 73, 72, 70, 66, 62, 58, 55] },
      { id: "seats", icon: SOURCE.seats, label: "Seat utilization", description: "Assigned seats used at least once.", value: "71%", status: "watch", values: [82, 82, 81, 80, 79, 78, 77, 76, 74, 73, 72, 71] },
      { id: "tickets", icon: SOURCE.tickets, label: "Support tickets", description: "Tickets opened this quarter.", value: "16", status: "good", values: [4, 3, 4, 4, 5, 4, 5, 5, 6, 6, 7, 7] },
      { id: "nps", icon: SOURCE.survey, label: "NPS", description: "Two surveys this quarter.", value: "33", status: "good", values: [35, 35, 34, 34, 34, 33, 33, 33, 32, 32, 33, 33] },
      { id: "billing", icon: SOURCE.billing, label: "Invoice status", description: "Three invoices, all paid on time.", value: "Paid", status: "good", values: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
    ],
    action: { text: "Usage has drifted down all quarter while tickets climbed; a review now leaves two months before renewal.", ...QBR },
  },
};

const SUMMARY: Record<string, string> = {
  "30d": "Score is 58 over the last 30 days, down 13. Product usage is at risk: Reports lost 18% of its weekly editors after the export slowdown, and two of seven open tickets are about it. Seat utilization (64%) is on watch. NPS (31) and billing are fine. With renewal in 68 days, a business review that walks through the export fix is the best next step.",
  "90d": "Score is 66 over the quarter, down 8. Usage and seat utilization drifted down every month while tickets climbed. NPS held at 33 and every invoice was paid on time, so the relationship is sound; the risk is adoption. Book a review before the renewal window opens.",
};

async function* summarize(input: HealthInput, signal: AbortSignal): AsyncGenerator<string> {
  await sleep(800, signal);
  const words = (SUMMARY[input.period] ?? SUMMARY["30d"]!).split(" ");
  for (let i = 0; i < words.length; i++) {
    await sleep(26, signal);
    yield (i ? " " : "") + words[i];
  }
}

export default function AgentHealthCustomer() {
  const [note, setNote] = useState("The same card for a customer: a mark, the plan as the badge, the renewal as the milestone and a business review as the next step.");
  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto max-w-[880px]">
        <AgentHealth
          agent={ACCOUNT}
          periods={PERIODS}
          asOf={AS_OF}
          model="demo-model"
          cuts={{ healthy: 75, watch: 55 }}
          summarize={summarize}
          onAction={async (_a, _input, signal) => {
            setNote("onAction: schedule business review");
            await sleep(900, signal);
            return "Invite drafted for Tue, Nov 24, 10:00";
          }}
          onSecondary={() => setNote("onSecondary: open usage report")}
        />
        <p className="mt-3 text-[13px] text-muted-foreground" role="status">
          {note}
        </p>
      </div>
    </div>
  );
}

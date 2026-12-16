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
/** Neutral glyphs for where each signal comes from: the API gateway, the admin console, integrations, the escalation queue, support surveys. */
const SOURCE = {
  api: glyph("M5 4.5 2 8l3 3.5M11 4.5 14 8l-3 3.5M9.25 3.5l-2.5 9"),
  admins: glyph("M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3 13.5c.6-2.6 2.5-4 5-4s4.4 1.4 5 4"),
  sync: glyph("M13 6.5A5 5 0 0 0 3.6 5M3 9.5A5 5 0 0 0 12.4 11M3.5 2.5V5H6M12.5 13.5V11H10"),
  escalations: glyph("M3.5 14V2.5M3.5 3h8l-1.75 3 1.75 3h-8"),
  csat: glyph("M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM5.75 9.25c.5.75 1.3 1.25 2.25 1.25s1.75-.5 2.25-1.25M6 6.5h.01M10 6.5h.01"),
};
const MARK = glyph("M2.5 11.5h11M4 11.5V7l4-3 4 3v4.5M7 11.5V9h2v2.5");

const ACCOUNT = { name: "Harborline Freight", environment: "Scale plan", owner: "Tomás Reyes", mark: MARK };
const FIX = { label: "Open sync incident", secondaryLabel: "Email the admins" };

const PERIODS: Record<string, HealthPeriod> = {
  "30d": {
    score: 54,
    previousScore: 69,
    milestone: { label: "Contract end", date: at(41), startedAt: at(-324) },
    signals: [
      { id: "api", icon: SOURCE.api, label: "API volume", description: "Shipment calls per day, steady since the v2 cutover.", value: "38k", status: "good", values: [36, 37, 36, 38, 37, 38, 39, 38, 37, 38, 38, 38] },
      { id: "sync", icon: SOURCE.sync, label: "Carrier sync", description: "One of three carrier feeds has failed for 9 days.", value: "2 of 3", status: "risk", values: [3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2] },
      { id: "admins", icon: SOURCE.admins, label: "Active admins", description: "Dispatch admins who signed in this month.", value: "6 of 11", status: "watch", values: [10, 10, 9, 9, 9, 8, 8, 7, 7, 7, 6, 6] },
      { id: "escalations", icon: SOURCE.escalations, label: "Escalations", description: "Open with engineering, both about duplicate labels.", value: "2", status: "watch", values: [0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2] },
      { id: "csat", icon: SOURCE.csat, label: "Support CSAT", description: "Average of 23 rated conversations.", value: "4.6", status: "good", values: [4.4, 4.5, 4.5, 4.6, 4.5, 4.6, 4.7, 4.6, 4.6, 4.5, 4.6, 4.6] },
    ],
    action: { text: "No labels have gone through the Coastal Haul feed for 9 days. Get it fixed before contract talks start.", ...FIX },
  },
  "90d": {
    score: 63,
    previousScore: 70,
    milestone: { label: "Contract end", date: at(41), startedAt: at(-324) },
    signals: [
      { id: "api", icon: SOURCE.api, label: "API volume", description: "Shipment calls per day over the quarter.", value: "37k", status: "good", values: [31, 32, 33, 34, 35, 35, 36, 36, 37, 37, 38, 38] },
      { id: "sync", icon: SOURCE.sync, label: "Carrier sync", description: "Feed uptime across the quarter.", value: "91%", status: "watch", values: [100, 100, 99, 100, 100, 99, 100, 98, 95, 90, 84, 80] },
      { id: "admins", icon: SOURCE.admins, label: "Active admins", description: "Admins who signed in at least once.", value: "8 of 11", status: "watch", values: [11, 11, 11, 10, 10, 10, 9, 9, 9, 8, 8, 8] },
      { id: "escalations", icon: SOURCE.escalations, label: "Escalations", description: "Raised to engineering this quarter.", value: "3", status: "good", values: [0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3] },
      { id: "csat", icon: SOURCE.csat, label: "Support CSAT", description: "Average of 61 rated conversations.", value: "4.5", status: "good", values: [4.3, 4.4, 4.4, 4.5, 4.5, 4.4, 4.5, 4.6, 4.5, 4.5, 4.6, 4.6] },
    ],
    action: { text: "Fewer admins sign in each month, and the failing feed makes it worse. Fix the sync, then retrain the dispatch team.", ...FIX },
  },
};

const SUMMARY: Record<string, string> = {
  "30d": "Score is 54 over the last 30 days, down 15. The weak spot is integrations: the Coastal Haul carrier feed has been failing for 9 days, so dispatchers print those labels by hand, and both open escalations trace back to it. Only 6 of 11 admins signed in. API traffic and support ratings look normal, so the platform itself is trusted. Contract end is 41 days out; an incident owner for the feed matters more than a sales call.",
  "90d": "Score is 63 over the quarter, down 7. Traffic grew every month and support ratings stayed above 4.3. Admin sign-ins slid from 11 to 8, and feed uptime dropped late in the quarter. The account is using the product more but trusting the integration less. Fix the feed first, then run a refresher for the dispatch admins.",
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
  const [note, setNote] = useState("The same card for a customer account: a mark, the plan as the badge, the contract end as the milestone and a broken integration as the next step.");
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
            setNote("onAction: open sync incident");
            await sleep(900, signal);
            return "Incident INC-2291 opened for the integrations team";
          }}
          onSecondary={() => setNote("onSecondary: email the admins")}
        />
        <p className="mt-3 text-[13px] text-muted-foreground" role="status">
          {note}
        </p>
      </div>
    </div>
  );
}

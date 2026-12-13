"use client";

import { useState } from "react";
import { Chart } from "@/components/ui/some-uiux/chart/chart";

export const title = "Drill into a bar";

const data = [
  { action: "Approve", events: 184 },
  { action: "Deny", events: 23 },
  { action: "Edit", events: 412 },
  { action: "Run", events: 268 },
  { action: "Revert", events: 17 },
];
const series = [{ key: "events", label: "Events" }];

const EVENTS: Record<string, { at: string; text: string }[]> = {
  Approve: [
    { at: "10:14", text: "PR #212 approved by Long" },
    { at: "10:02", text: "Deploy to staging approved by agent run 4819" },
    { at: "09:47", text: "src/billing/refund.ts approved by Long" },
  ],
  Deny: [
    { at: "10:09", text: "Delete migrations/ denied by Long" },
    { at: "09:31", text: "Force push denied by agent run 4807" },
  ],
  Edit: [
    { at: "10:11", text: "src/billing/invoice.ts by agent run 4821" },
    { at: "10:08", text: "src/billing/tax.ts by agent run 4821" },
    { at: "09:59", text: "README.md by Long" },
  ],
  Run: [
    { at: "10:12", text: "pnpm test by agent run 4821" },
    { at: "10:05", text: "pnpm lint by agent run 4821" },
    { at: "09:52", text: "pnpm build by Long" },
  ],
  Revert: [
    { at: "09:44", text: "src/billing/tax.ts reverted by Long" },
    { at: "09:12", text: "Checkpoint 3 restored by agent run 4807" },
  ],
};

export default function DrillIntoABar() {
  const [selected, setSelected] = useState<number | null>(2);
  const action = selected === null ? null : data[selected]!.action;
  return (
    <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Chart type="bar" data={data} x="action" series={series} label="Events by action" height={220} valueLabels onSelect={(i) => setSelected(i)} selected={selected} />
      <div className="rounded-xl border bg-card p-4">
        <p className="text-[13px] text-muted-foreground">{action ? `Latest ${action.toLowerCase()} events` : "Select a bar to see its events."}</p>
        {action && (
          <ul className="mt-2 grid gap-2 text-[13px]">
            {EVENTS[action]!.map((e) => (
              <li key={e.at} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-3">
                <span className="text-muted-foreground tabular-nums">{e.at}</span>
                <span>{e.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

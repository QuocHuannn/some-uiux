"use client";

import { FeatureSplit } from "@/components/ui/some-uiux/blocks/marketing/feature-split";

export const title = "Feature Split";
export const flush = true;

const RUNS: [string, string, string, string][] = [
  ["Triage support inbox", "Support agent", "Running", "2m 10s"],
  ["Draft release notes", "Docs agent", "Needs approval", "6m 41s"],
  ["Reconcile invoices", "Finance agent", "Finished", "3m 05s"],
  ["Review PR #418", "Review agent", "Finished", "1m 52s"],
  ["Migrate owner column", "Migration agent", "Failed", "0m 48s"],
];
const RATES: [string, number][] = [["Refund requests", 96], ["Order status", 91], ["Address changes", 84], ["Cancellations", 78], ["Refund eligibility", 94]];
const FACTS: [string, string][] = [["Reviewer", "Priya Nair, on call"], ["Changes", "12 files, +340 -58"], ["Cost", "$0.42 so far"], ["Rollback", "One click, previous build kept"], ["Last deploy", "Yesterday, 16:42, no incidents"]];

const tone = (s: string) => (s === "Needs approval" ? "text-indigo-600 dark:text-indigo-400" : s === "Failed" ? "text-red-600 dark:text-red-400" : "text-muted-foreground");

const Card = ({ children, h, top }: { children: React.ReactNode; h: string; top?: boolean }) => (
  <div aria-hidden="true" className={`flex flex-col ${top ? "" : "justify-center"} overflow-hidden rounded-xl border border-border bg-card text-[13px] ${h}`}>{children}</div>
);

const runs = (
  <Card h="h-[224px]" top>
    <div className="flex flex-none items-center justify-between px-4 py-3"><b className="font-semibold">Runs</b><span className="text-muted-foreground">Today · 5</span></div>
    <div className="divide-y divide-border border-t border-border">
      {RUNS.map(([t, a, s, d]) => (
        <div key={t} className="flex items-center gap-3 px-4 py-1">
          <div className="min-w-0 flex-1 leading-[15.5px]"><div className="truncate font-medium">{t}</div><div className="truncate text-muted-foreground">{a}</div></div>
          <span className={tone(s)}>{s}</span>
          <span className="w-14 text-right tabular-nums text-muted-foreground">{d}</span>
        </div>
      ))}
    </div>
  </Card>
);

const approval = (
  <Card h="h-[224px]">
    <div className="flex flex-col gap-3 px-8 pt-8 pb-14">
      <span className="text-[12px] font-semibold text-amber-600">Needs approval</span>
      <b className="text-[15px] font-semibold">Deploy v2.14 to production?</b>
      <p className="text-muted-foreground">Release agent, 4 checks passed, 0 failed.</p>
      <dl className="mt-1 border-t border-border pt-2.5">
        {FACTS.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[82px_1fr] gap-3 py-[3px]"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <div className="flex gap-2"><span className="rounded-lg bg-foreground px-3 py-1.5 font-medium text-background">Approve</span><span className="rounded-lg border border-border px-3 py-1.5 font-medium">Open run</span></div>
    </div>
  </Card>
);

const evals = (
  <Card h="h-[224px]" top>
    <div className="-mt-[53px] flex flex-col p-8">
      <div className="mb-[13px] flex items-end text-muted-foreground"><span className="w-[150px] text-[14px] font-semibold text-foreground">runs</span><span className="mr-[25px] ml-auto w-9 text-center">Pass rate</span></div>
      {RATES.map(([n, v]) => (
        <div key={n} className="flex items-center gap-3 py-2 leading-[21px]">
          <span className="w-[120px] flex-none text-[14px]">{n}</span>
          <span className="h-1.5 flex-1 rounded-full bg-foreground/10"><span className="block h-full rounded-full bg-indigo-500" style={{ width: `${v}%` }} /></span>
          <span className="w-10 flex-none text-right tabular-nums text-muted-foreground">{v}%</span>
        </div>
      ))}
    </div>
  </Card>
);

export default function Example() {
  return (
    <FeatureSplit
      spacing="tight"
      eyebrow="Platform"
      title="Agents that work with a person in the loop"
      rows={[
        {
          eyebrow: "Run",
          title: "Every agent run on one board",
          text: "See what is running, what is waiting for a person and what failed, with the agent, the time and the cost on each row.",
          checklist: ["Live status, no refresh", "Cost and duration per run", "Filter by agent or outcome"],
          media: runs,
        },
        {
          eyebrow: "Approve",
          title: "A person says yes before it ships",
          text: "Risky steps pause and ask the right reviewer, with the diff and the cost attached. Approve from the board or from team chat.",
          stat: { value: "3 min", label: "median time to approve" },
          link: { label: "How approvals work", href: "#approvals" },
          media: approval,
        },
        {
          eyebrow: "Evaluate",
          title: "Know when an agent gets worse",
          text: "Replay a set of real cases after every change and see the pass rate per task before you roll it out.",
          checklist: ["Cases from your own runs", "Compare against the last version"],
          media: evals,
        },
      ]}
    />
  );
}

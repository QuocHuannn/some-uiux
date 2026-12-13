"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { IssueChip, type IssueStatus } from "@/components/ui/some-uiux/issue-chip";
import { ExamplePanel, PRESSED } from "@/components/docs/example-kit";
import { IssueComposer, type IssueDraft } from "@/components/ui/some-uiux/issue-composer/issue-composer";
import type { PillOption } from "@/components/ui/some-uiux/pill-picker";

export const title = "Issue Composer";

const PEOPLE: PillOption[] = [
  { value: "bruno", label: "Bruno Alves", supportingText: "Payments" },
  { value: "ines", label: "Inês Duarte", supportingText: "Risk" },
  { value: "kai", label: "Kai Nakamura", supportingText: "Platform" },
];
const PROJECTS: PillOption[] = [
  { value: "PAY", label: "PAY", supportingText: "Payments" },
  { value: "RSK", label: "RSK", supportingText: "Risk" },
  { value: "WEB", label: "WEB", supportingText: "Web app" },
];
const START: { id: string; title: string; status: IssueStatus }[] = [
  { id: "PAY-214", title: "Retry failed payout webhooks with backoff", status: "in-progress" },
  { id: "PAY-209", title: "Show the payout schedule on the balance page", status: "todo" },
  { id: "PAY-201", title: "Refund flow for partial captures", status: "done" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const OFF = "px-2.5 shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]";

export default function Example() {
  const [open, setOpen] = useState(false);
  const [issues, setIssues] = useState(START);
  const [keep, setKeep] = useState(true);
  const [criteria, setCriteria] = useState(true);
  const [next, setNext] = useState(215);

  const create = async (d: IssueDraft) => {
    await new Promise((r) => setTimeout(r, 500));
    const id = `${d.project ?? "PAY"}-${next}`;
    setNext((n) => n + 1);
    setIssues((list) => [{ id, title: d.title, status: d.status as IssueStatus }, ...list]);
    return { id };
  };

  return (
    <>
      <div className="w-full py-6 sm:pl-2">
      <div className="w-full max-w-[528px] overflow-hidden rounded-2xl border bg-card shadow-xs">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <h3 className="text-[14px] font-semibold">Payments</h3>
          <Button size="sm" onClick={() => setOpen(true)}>
            New issue
          </Button>
        </div>
        <ul className="flex flex-col gap-1 px-5 py-3">
          {issues.map((i) => (
            <li key={i.id} className="flex h-8 min-w-0 items-center gap-2.5 text-[13.5px]">
              <IssueChip issue={{ id: i.id, status: i.status }} showTitle={false} />
              <span className="truncate">{i.title}</span>
            </li>
          ))}
        </ul>
      </div>
      </div>
      <IssueComposer
        open={open}
        onOpenChange={setOpen}
        onCreate={create}
        defaultValue={{ project: "PAY" }}
        projects={PROJECTS}
        people={PEOPLE}
        labels={["webhooks", "payouts", "refunds", "customer-reported"]}
        criteria={criteria}
        draftKey={keep ? "su-issue-composer-demo" : undefined}
      />
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={keep ? "secondary" : "ghost"} size="sm" aria-pressed={keep} icon={keep ? <Check /> : undefined} className={keep ? PRESSED : OFF} onClick={() => setKeep((v) => !v)}>
            Keep the draft
          </Button>
          <Button variant={criteria ? "secondary" : "ghost"} size="sm" aria-pressed={criteria} icon={criteria ? <Check /> : undefined} className={criteria ? PRESSED : OFF} onClick={() => setCriteria((v) => !v)}>
            Criteria
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

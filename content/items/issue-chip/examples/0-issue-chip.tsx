"use client";

import { useState } from "react";
import { IssueChip, type IssueChipIssue } from "@/components/ui/some-uiux/issue-chip";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Issue Chip";
export const flush = true;

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

interface Row {
  id: string;
  text: string;
  issue: IssueChipIssue | null;
}

const ROWS: Row[] = [
  { id: "r1", text: "Noor sends the refund summary to the four studios", issue: { id: "FIN-118", title: "Batch refunds stuck in pending after cutoff", status: "in-progress", assignee: "Noor Haddad" } },
  { id: "r2", text: "Move the uptime page to the new host before Thursday", issue: { id: "OPS-42", title: "Uptime page on the new host", status: "in-review", assignee: "Felix Brandt" } },
  { id: "r3", text: "Write the welcome email for teams on the yearly plan", issue: null },
  { id: "r4", text: "Find out why tablet login forgets the return page", issue: { id: "APP-207", title: "Tablet login drops the return page after the email link", status: "todo" } },
  { id: "r5", text: "Retire the old billing export screen", issue: { id: "OPS-37", title: "Remove the legacy billing export screen", status: "done", assignee: "Felix Brandt" } },
];

export default function IssueChipExample() {
  const [rows, setRows] = useState(ROWS);
  const [done, setDone] = useState<string[]>(["r5"]);
  const [size, setSize] = useState<"md" | "sm">("md");
  const [titles, setTitles] = useState(true);
  return (
    <div className="flex justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-[600px] rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
        <p className="text-[12.5px] text-muted-foreground">Weekly ops sync, Mar 4</p>
        <h3 className="mt-1 text-[15px] font-semibold">Follow-ups</h3>
        <ul className="mt-3 divide-y">
          {rows.map((row) => (
            <li key={row.id} data-issue-row="" className="flex items-start gap-3 py-2.5 max-sm:flex-col max-sm:gap-1.5">
              <div className="min-w-0 flex-1">
                <Checkbox
                  label={row.text}
                  checked={done.includes(row.id)}
                  onChange={(e) => setDone((d) => (e.target.checked ? [...d, row.id] : d.filter((x) => x !== row.id)))}
                />
              </div>
              <div className="flex max-w-full min-w-0 justify-end sm:w-[min(48%,260px)] max-sm:pl-6">
                <IssueChip
                  issue={row.issue}
                  size={size}
                  showTitle={titles}
                  onOpen={() => {}}
                  shortcut="⌘ Enter"
                  onCreate={() =>
                    setRows((list) =>
                      list.map((r) => (r.id === row.id ? { ...r, issue: { id: "APP-208", title: "Welcome email for yearly teams", status: "backlog" } } : r)),
                    )
                  }
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "md" | "sm")} options={[{ value: "md", label: "24px" }, { value: "sm", label: "20px" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon={titles ? <Check /> : undefined} className={titles ? PRESSED : UNPRESSED} aria-pressed={titles} onClick={() => setTitles(!titles)}>
            Titles
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

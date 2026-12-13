"use client";

import { useState } from "react";
import { PillPicker, type PillOption } from "@/components/ui/some-uiux/pill-picker";
import { IssueStatusGlyph, ISSUE_STATUSES, ISSUE_STATUS_LABEL } from "@/components/ui/some-uiux/issue-chip";
import { PriorityBars, PRIORITIES, PRIORITY_LABEL } from "@/components/ui/some-uiux/priority-bars";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Pill Picker";
export const flush = true;

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const PersonIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden className="size-3.5">
    <circle cx="8" cy="5.5" r="2.5" />
    <path d="M3 13.5c.8-2.4 2.7-3.5 5-3.5s4.2 1.1 5 3.5" strokeLinecap="round" />
  </svg>
);

const STATUS: PillOption[] = ISSUE_STATUSES.map((s) => ({ value: s, label: ISSUE_STATUS_LABEL[s], icon: <IssueStatusGlyph status={s} /> }));
const PRIORITY: PillOption[] = PRIORITIES.map((p) => ({ value: p, label: p === "none" ? "No priority" : PRIORITY_LABEL[p].replace(" priority", ""), icon: <PriorityBars priority={p} /> }));
const PEOPLE: PillOption[] = [
  { value: "noor", label: "Noor Haddad", supportingText: "noor@fernhill.io" },
  { value: "felix", label: "Felix Brandt", supportingText: "felix@fernhill.io" },
  { value: "aiko", label: "Aiko Mori", supportingText: "aiko@fernhill.io" },
  { value: "rui", label: "Rui Matos", supportingText: "rui@fernhill.io", keywords: "contractor" },
];
const LABELS: PillOption[] = [
  { value: "billing", label: "billing" },
  { value: "webhooks", label: "webhooks" },
  { value: "customer", label: "customer-reported" },
  { value: "infra", label: "infra" },
];

// A fixed "today" so the static page renders the same on every visit (no hydration mismatch).
const NOW = new Date(2026, 11, 14);

function nextFriday() {
  const d = new Date(NOW);
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7 || 7));
  return d;
}

export default function PillPickerExample() {
  const [size, setSize] = useState<"md" | "sm">("md");
  const [creatable, setCreatable] = useState(true);
  const [status, setStatus] = useState(["in-progress"]);
  const [priority, setPriority] = useState(["high"]);
  const [assignee, setAssignee] = useState<string[]>([]);
  const [labels, setLabels] = useState(["billing"]);
  const [labelOptions, setLabelOptions] = useState(LABELS);
  const [due, setDue] = useState<Date | null>(nextFriday);
  return (
    <div className="flex justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-[540px] rounded-2xl border bg-card p-5 shadow-xs">
        <p className="text-[12.5px] text-muted-foreground tabular-nums">FIN-118</p>
        <h3 className="mt-1 text-[15px] font-semibold">Batch refunds stuck in pending after cutoff</h3>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">Refunds queued after the 18:00 cutoff never left pending for four studios. Re-run the batch each hour for a day, then page whoever owns the account.</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          <PillPicker label="Status" size={size} options={STATUS} value={status} onChange={setStatus} />
          <PillPicker label="Priority" size={size} options={PRIORITY} value={priority} onChange={setPriority} />
          <PillPicker label="Assignee" size={size} options={PEOPLE} value={assignee} onChange={setAssignee} icon={<PersonIcon />} />
          <PillPicker
            label="Labels"
            size={size}
            multiple
            options={labelOptions}
            value={labels}
            onChange={setLabels}
            onCreate={
              creatable
                ? (text) => {
                    setLabelOptions((o) => [...o, { value: text, label: text }]);
                    setLabels((l) => [...l, text]);
                  }
                : undefined
            }
          />
          <PillPicker kind="date" label="Due date" size={size} value={due} onChange={setDue} lateIsWarning now={NOW} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "md" | "sm")} options={[{ value: "md", label: "28px" }, { value: "sm", label: "24px" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon={creatable ? <Check /> : undefined} className={creatable ? PRESSED : UNPRESSED} aria-pressed={creatable} onClick={() => setCreatable(!creatable)}>
            Create labels
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

"use client";

import { useState } from "react";
import { ActionBar } from "@/components/ui/some-uiux/action-bar/action-bar";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";

export const title = "Action Bar";
export const flush = true;

type Run = { id: string; name: string; agent: string; when: string };

const RUNS: Run[] = [
  { id: "r1", name: "Weekly filings summary", agent: "Research agent", when: "2h ago" },
  { id: "r2", name: "Churn risk report", agent: "Analytics agent", when: "5h ago" },
  { id: "r3", name: "Support backlog triage", agent: "Support agent", when: "Yesterday" },
  { id: "r4", name: "Pricing page copy draft", agent: "Writer agent", when: "Yesterday" },
  { id: "r5", name: "Invoice reconciliation", agent: "Finance agent", when: "2 days ago" },
];

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const DOWNLOAD = "M8 2.5v8m0 0L5 7.5m3 3 3-3M3 13.5h10";
const ARCHIVE = "M2.5 3.5h11v3h-11zM3.5 6.5v6a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-6M6.5 9h3";
const TRASH = "M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.1a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.1";

export default function ActionBarExample() {
  const [rows, setRows] = useState(RUNS);
  const [selected, setSelected] = useState<string[]>(["r2", "r3"]);
  const [note, setNote] = useState("");
  const all = rows.length > 0 && selected.length === rows.length;

  /** Takes the selected rows out and returns an undo that puts them back where they were. */
  const takeOut = (verb: string) => {
    const before = rows;
    const gone = rows.filter((r) => selected.includes(r.id));
    setRows(rows.filter((r) => !selected.includes(r.id)));
    setSelected([]);
    return {
      message: `${verb} ${gone.length} ${gone.length === 1 ? "run" : "runs"}`,
      undo: () => {
        setRows(before);
        setSelected(gone.map((r) => r.id));
      },
    };
  };

  return (
    <div className="relative min-h-[420px] px-4 pt-4 pb-24 sm:px-6">
      <div className="mx-auto max-w-[640px] overflow-hidden rounded-xl border bg-card">
        <div className="flex h-11 items-center gap-3 border-b px-3 text-[12.5px] text-muted-foreground">
          <Checkbox
            aria-label="Select all runs"
            checked={all}
            indeterminate={selected.length > 0 && !all}
            disabled={rows.length === 0}
            onChange={() => setSelected(all ? [] : rows.map((r) => r.id))}
          />
          <span className="flex-1">Run</span>
          <span className="hidden w-32 sm:block">Agent</span>
          <span className="w-20 text-right">Finished</span>
        </div>
        {rows.length === 0 && <p className="px-3 py-10 text-center text-[13px] text-muted-foreground">No runs left. Undo brings them back.</p>}
        <ul>
          {rows.map((r) => {
            const on = selected.includes(r.id);
            return (
              <li key={r.id} className={`flex min-h-11 items-center gap-3 border-b px-3 text-[13px] last:border-b-0 ${on ? "bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]" : ""}`}>
                <Checkbox aria-label={`Select ${r.name}`} checked={on} onChange={() => setSelected(on ? selected.filter((id) => id !== r.id) : [...selected, r.id])} />
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                <span className="hidden w-32 truncate text-muted-foreground sm:block">{r.agent}</span>
                <span className="w-20 text-right text-muted-foreground tabular-nums">{r.when}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p aria-live="polite" className="mx-auto mt-3 max-w-[640px] text-xs text-muted-foreground">
        {note || "Select runs to see the bar. Escape clears the selection."}
      </p>

      <ActionBar
        position="absolute"
        count={selected.length}
        noun="run"
        onClear={() => setSelected([])}
        actions={[
          {
            id: "download",
            label: "Download",
            icon: <Icon d={DOWNLOAD} />,
            onSelect: () => {
              const { promise, resolve } = Promise.withResolvers<void>();
              const n = selected.length;
              setTimeout(() => {
                setNote(`Downloaded ${n} ${n === 1 ? "run" : "runs"} as a zip.`);
                resolve();
              }, 900);
              return promise;
            },
          },
          { id: "archive", label: "Archive", icon: <Icon d={ARCHIVE} />, onSelect: () => takeOut("Archived") },
          { id: "delete", label: "Delete", icon: <Icon d={TRASH} />, tone: "danger", onSelect: () => takeOut("Deleted") },
        ]}
      />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Data Table";

type Run = { id: string; task: string; agent: string; status: string; calls: number; duration: number; cost: number; started: Date };

const TASKS = ["Compare pricing", "Triage tickets", "Fix checkout bug", "Sync CRM", "Rotate keys", "Digest feedback", "Ship v3.2"];
const AGENTS = ["Release lead", "Researcher", "Analyst", "Support", "Writer"];
const STATUSES = ["Done", "Failed", "Needs you", "Running"];
const TONE: Record<string, BadgeTone> = { Done: "success", Failed: "danger", "Needs you": "warning", Running: "info" };

/** Deterministic pseudo-random rows, so the demo renders the same on server and client. */
function makeRuns(count: number, seed: number): Run[] {
  let s = seed;
  const next = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  const pick = <T,>(list: T[]) => list[Math.floor(next() * list.length)] as T;
  const base = Date.UTC(2026, 10, 20);
  return Array.from({ length: count }, (_, i) => ({
    id: `run-${String(i + 1).padStart(4, "0")}`,
    task: pick(TASKS),
    agent: pick(AGENTS),
    status: pick(STATUSES),
    calls: 5 + Math.floor(next() * 110),
    duration: 3 + next() * 400,
    cost: 0.1 + next() * 2,
    started: new Date(base - Math.floor(next() * 14 * 24 * 60) * 60_000),
  }));
}

const fmtDuration = (sec: number) => (sec < 60 ? `${sec.toFixed(1)}s` : `${Math.floor(sec / 60)}m ${Math.round(sec % 60)}s`);
const fmtStarted = (d: Date) => d.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" });

function AgentMark({ agent }: { agent: string }) {
  const k = AGENTS.indexOf(agent) % 3;
  return (
    <svg viewBox="0 0 16 16" className="size-4 flex-none" aria-hidden>
      {k === 0 && <path d="M8 1.5c.5 3.3 2.7 5.5 6.5 6.5-3.8 1-6 3.2-6.5 6.5C7.5 11.2 5.3 9 1.5 8 5.3 7 7.5 4.8 8 1.5Z" fill="#4f8df5" />}
      {k === 1 && <path d="M8 2v12M2.8 5l10.4 6M2.8 11l10.4-6" stroke="#d9704f" strokeWidth="1.6" strokeLinecap="round" />}
      {k === 2 && (
        <>
          <circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <circle cx="8" cy="8" r="1.6" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

const COLUMNS: DataColumn<Run>[] = [
  { id: "id", header: "Run", cell: (r) => <span className="font-mono text-[12.5px] text-muted-foreground">{r.id}</span>, sortable: true },
  { id: "task", header: "Task", accessor: "task", cell: (r) => <span className="font-[450]">{r.task}</span>, sortable: true },
  {
    id: "agent",
    header: "Agent",
    accessor: "agent",
    variant: "select",
    sortable: true,
    cell: (r) => (
      <span className="inline-flex items-center gap-1.5">
        <AgentMark agent={r.agent} />
        {r.agent}
      </span>
    ),
  },
  { id: "status", header: "Status", accessor: "status", variant: "select", sortable: true, cell: (r) => <Badge tone={TONE[r.status] ?? "neutral"} size="sm">{r.status}</Badge> },
  { id: "calls", header: "Calls", accessor: "calls", align: "end", sortable: true },
  { id: "duration", header: "Duration", accessor: "duration", align: "end", sortable: true, cell: (r) => fmtDuration(r.duration) },
  { id: "cost", header: "Cost", accessor: "cost", variant: "range", align: "end", sortable: true, cell: (r) => `$${r.cost.toFixed(2)}`, formatFilter: (n) => `$${n.toFixed(2)}` },
  { id: "started", header: "Started", accessor: "started", variant: "date", sortable: true, cell: (r) => fmtStarted(r.started) },
];

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <Button variant="secondary" size="sm" aria-pressed={on} icon={on ? <Check /> : undefined} className={on ? PRESSED : UNPRESSED} onClick={onClick}>
      {children}
    </Button>
  );
}

export default function DataTableExample() {
  const runs = useMemo(() => {
    const all = makeRuns(240, 7);
    // A fixed shuffle, so the first page is not simply run-0001..0010.
    return all.map((r, i) => all[(i * 97 + 17) % all.length] as Run);
  }, []);
  const many = useMemo(() => makeRuns(5000, 11), []);
  const [filterBar, setFilterBar] = useState(true);
  const [filterRow, setFilterRow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const cols = useMemo(() => COLUMNS, []);
  const manyCols = useMemo(() => COLUMNS.map((c) => ({ ...c, variant: undefined })), []);

  return (
    <div className="flex w-full flex-col gap-6">
      <DataTable
        title="Runs"
        aria-label="Runs"
        rows={empty ? [] : runs}
        columns={cols}
        getRowId={(r) => r.id}
        selectable
        pageSize={10}
        filterBar={filterBar}
        filterRow={filterRow}
        loading={loading}
        empty="No runs yet"
      />
      <DataTable
        title="All runs · 5,000 rows, virtualised"
        aria-label="All runs"
        rows={many}
        columns={manyCols}
        getRowId={(r) => r.id}
        pageSize={false}
        maxHeight={420}
        defaultDensity="compact"
      />
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Toggle on={filterBar} onClick={() => setFilterBar((v) => !v)}>Filter bar</Toggle>
          <Toggle on={filterRow} onClick={() => setFilterRow((v) => !v)}>Filter row</Toggle>
          <Toggle on={loading} onClick={() => setLoading((v) => !v)}>Loading</Toggle>
          <Toggle on={empty} onClick={() => setEmpty((v) => !v)}>Empty</Toggle>
        </div>
      </ExamplePanel>
    </div>
  );
}

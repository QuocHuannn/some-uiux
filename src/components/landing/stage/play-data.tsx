"use client";

import { useMemo, useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

/*
 * Data: a week of agent runs in a data table you can search, filter and sort, over a chart of the same rows by agent
 * that switches between runs, tool calls and cost. Rows are seeded, so the server and the client draw the same ones.
 */

type Run = { id: string; task: string; agent: string; status: string; calls: number; duration: number; cost: number };

const TASKS = ["Triage tickets", "Draft the digest", "Fix checkout test", "Sync the CRM", "Rotate keys", "Summarise feedback", "Compare plans"];
const AGENTS = ["Analyst", "Researcher", "Support", "Writer", "Coder"];
const STATUSES = ["Done", "Done", "Done", "Failed", "Needs you", "Running"];
const TONE: Record<string, BadgeTone> = { Done: "success", Failed: "danger", "Needs you": "warning", Running: "info" };

function makeRuns(count: number, seed: number): Run[] {
  let s = seed;
  const next = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  const pick = <T,>(list: T[]) => list[Math.floor(next() * list.length)] as T;
  return Array.from({ length: count }, (_, i) => ({
    id: `run-${String(1200 + i)}`,
    task: pick(TASKS),
    agent: pick(AGENTS),
    status: pick(STATUSES),
    calls: 4 + Math.floor(next() * 80),
    duration: 3 + next() * 300,
    cost: 0.05 + next() * 1.6,
  }));
}

const fmtDuration = (sec: number) => (sec < 60 ? `${sec.toFixed(1)}s` : `${Math.floor(sec / 60)}m ${Math.round(sec % 60)}s`);

const COLUMNS: DataColumn<Run>[] = [
  { id: "id", header: "Run", accessor: "id", cell: (r) => <span className="font-mono text-[12.5px] text-muted-foreground">{r.id}</span>, sortable: true },
  { id: "task", header: "Task", accessor: "task", sortable: true, searchable: true },
  { id: "agent", header: "Agent", accessor: "agent", variant: "select", sortable: true },
  { id: "status", header: "Status", accessor: "status", variant: "select", sortable: true, cell: (r) => <Badge tone={TONE[r.status] ?? "neutral"} size="sm">{r.status}</Badge> },
  { id: "calls", header: "Calls", accessor: "calls", align: "end", sortable: true },
  { id: "duration", header: "Duration", accessor: "duration", align: "end", sortable: true, cell: (r) => fmtDuration(r.duration) },
  { id: "cost", header: "Cost", accessor: "cost", variant: "range", align: "end", sortable: true, cell: (r) => `$${r.cost.toFixed(2)}`, formatFilter: (n) => `$${n.toFixed(2)}` },
];

type Metric = "runs" | "calls" | "cost";
const METRICS: { value: Metric; label: string }[] = [
  { value: "runs", label: "Runs" },
  { value: "calls", label: "Tool calls" },
  { value: "cost", label: "Cost" },
];

export default function PlayData() {
  const runs = useMemo(() => makeRuns(64, 11), []);
  const [metric, setMetric] = useState<Metric>("runs");
  const byAgent = useMemo(
    () =>
      AGENTS.map((agent) => {
        const mine = runs.filter((r) => r.agent === agent);
        return {
          agent,
          runs: mine.length,
          calls: mine.reduce((n, r) => n + r.calls, 0),
          cost: Math.round(mine.reduce((n, r) => n + r.cost, 0) * 100) / 100,
        };
      }),
    [runs],
  );
  const label = METRICS.find((m) => m.value === metric)!.label;

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
      <div className="rounded-2xl border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px] font-medium">{label} by agent, this week</p>
          <SegmentedControl aria-label="Chart metric" size="sm" value={metric} onValueChange={(v) => setMetric(v as Metric)} options={METRICS} />
        </div>
        <Chart
          type="bar"
          data={byAgent}
          x="agent"
          series={[{ key: metric, label, color: "var(--su-accent, #7c6cff)" }]}
          label={`${label} by agent, this week`}
          height={150}
          legend={false}
          valueLabels
          format={metric === "cost" ? (v) => `$${v.toFixed(v < 10 ? 2 : 0)}` : undefined}
        />
      </div>
      <DataTable rows={runs} columns={COLUMNS} getRowId={(r) => r.id} title="Runs" search filterBar pageSize={6} noun={["run", "runs"]} className="min-w-0" />
    </div>
  );
}

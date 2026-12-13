"use client";

import { useMemo, useState } from "react";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { FilterBuilder, SortBuilder, compileQuery, type QueryField, type QueryGroup, type SortRule } from "@/components/ui/some-uiux/blocks/table/table-query-builder";
import { RUNS, type Run, type RunStatus } from "../runs-data";

export const title = "Table Query Builder";
export const flush = true;

const STATUSES: RunStatus[] = ["Running", "Done", "Failed", "Needs you", "Cancelled"];
const STATUS_CLASS: Record<RunStatus, string> = {
  Running: "bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
  Done: "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  Failed: "bg-red-500/12 text-red-700 dark:bg-red-400/15 dark:text-red-300",
  "Needs you": "bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  Cancelled: "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] text-muted-foreground",
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const duration = (ms: number) => {
  const s = ms / 1000;
  return s < 60 ? `${s.toFixed(1)}s` : `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
};
const startedLabel = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}, ${iso.slice(11, 16)}`;

const FIELDS: QueryField<Run>[] = [
  { id: "task", label: "Task", type: "text", get: (r) => r.task },
  { id: "status", label: "Status", type: "select", get: (r) => r.status, options: STATUSES },
  { id: "agent", label: "Agent", type: "select", get: (r) => r.agent, options: ["Researcher", "Coder", "Writer", "Analyst", "Release lead", "Support"] },
  { id: "model", label: "Model", type: "select", get: (r) => r.model, options: ["Atlas Max 5", "Atlas 5", "Atlas Mini 5", "Nova 5", "Lumen 2 Pro"] },
  { id: "cost", label: "Cost (USD)", type: "number", get: (r) => r.cost },
  { id: "calls", label: "Calls", type: "number", get: (r) => r.calls },
  { id: "started", label: "Started", type: "date", get: (r) => r.started },
];

const SORTABLE = [
  { id: "name", label: "Task" },
  { id: "agent", label: "Agent" },
  { id: "status", label: "Status" },
  { id: "calls", label: "Calls" },
  { id: "cost", label: "Cost" },
  { id: "started", label: "Started" },
];

const COLUMNS: DataColumn<Run>[] = [
  { id: "run", header: "Run", accessor: "id", width: 96, sortable: true, cell: (r) => <span className="font-mono text-[12px] text-muted-foreground">{r.id}</span> },
  { id: "name", header: "Task", accessor: "task", sortable: true, cell: (r) => <span className="font-medium">{r.task}</span> },
  {
    id: "agent",
    header: "Agent",
    accessor: "agent",
    sortable: true,
    cell: (r) => (
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className="grid size-4 place-items-center [&>*]:size-full">
          {modelIcon(r.model) ?? <span className="grid size-full place-items-center rounded-[4px] bg-muted text-[9px] font-semibold text-foreground">{r.model.charAt(0)}</span>}
        </span>
        {r.agent}
      </span>
    ),
  },
  { id: "status", header: "Status", accessor: "status", width: 92, sortable: true, cell: (r) => <span className={`rounded-[6px] px-1.5 py-0.5 text-[11.5px] font-medium ${STATUS_CLASS[r.status]}`}>{r.status}</span> },
  { id: "calls", header: "Calls", accessor: "calls", width: 64, align: "end", sortable: true },
  { id: "duration", header: "Duration", accessor: "durationMs", width: 88, align: "end", sortable: true, cell: (r) => duration(r.durationMs) },
  { id: "cost", header: "Cost", accessor: "cost", width: 72, align: "end", sortable: true, cell: (r) => `$${r.cost.toFixed(2)}` },
  { id: "started", header: "Started", accessor: "started", width: 132, sortable: true, cell: (r) => <span className="text-muted-foreground">{startedLabel(r.started)}</span> },
];

export default function TableQueryBuilderExample() {
  const [query, setQuery] = useState<QueryGroup>({
    join: "and",
    rules: [
      { id: "q1", field: "status", op: "isAnyOf", value: ["Needs you", "Failed"] },
      { id: "q2", field: "cost", op: "gt", value: "1" },
    ],
  });
  const [sort, setSort] = useState<SortRule[]>([
    { id: "cost", desc: true },
    { id: "started", desc: true },
  ]);
  const rowFilter = useMemo(() => compileQuery(query, FIELDS), [query]);

  return (
    <div className="flex flex-col gap-4 p-3 sm:p-4">
      <div className="flex flex-col gap-5 rounded-2xl border bg-card p-4">
        <FilterBuilder fields={FIELDS} value={query} onValueChange={setQuery} />
        <SortBuilder columns={SORTABLE} value={sort} onValueChange={setSort} />
      </div>
      <DataTable
        title="Runs"
        rows={RUNS}
        columns={COLUMNS}
        getRowId={(r) => r.id}
        rowFilter={rowFilter}
        sort={sort}
        onSortChange={setSort}
        search={false}
        controls={false}
        pageSize={8}
      />
    </div>
  );
}

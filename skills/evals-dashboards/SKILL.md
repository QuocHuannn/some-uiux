---
name: some-uiux-evals-dashboards
description: Build eval, run-history and LLM-ops dashboards with some-uiux - eval scores per run, charts of pass/fail and latency, a sortable and filterable runs table, trace waterfalls, plus the eval suite, experiment comparison and model leaderboard. Use when showing model or agent quality, evaluation results, run logs, cost or latency.
---

# Evals and run dashboards

A dashboard answers a few questions in order: is quality going up, what broke, where did the time and money go, which run do I open. Pick one part per question.

| Question | Part | Install |
| --- | --- | --- |
| How good is the latest run, by criterion, against earlier runs | `EvalScore` | `@some-uiux/eval-score` |
| How did pass / retry / fail, latency or cost move over time | `Chart` (line, area, bar, donut, pie, rings) | `@some-uiux/chart` |
| Which runs, sorted and filtered, with status badges | `DataTable` | `@some-uiux/data-table` |
| Where did the time go inside one run | `TraceWaterfall` | `@some-uiux/trace-waterfall` |
| A trend number with its sparkline | `AreaTrendCard` | `@some-uiux/area-trend-card` |
| Uptime or daily pass rate as bars | `UptimeBar` | `@some-uiux/uptime-bar` |
| A raw payload | `JsonInspector` | `@some-uiux/json-inspector` |

```bash
npx shadcn@latest add @some-uiux/eval-score @some-uiux/chart @some-uiux/data-table @some-uiux/trace-waterfall @some-uiux/badge
```

## Quality over runs

```tsx
"use client";
import { EvalScore, type EvalRun } from "@/components/ui/some-uiux/blocks/analytics/eval-score";
import { Chart } from "@/components/ui/some-uiux/chart/chart";

const criteria = (accuracy: number, grounded: number, latency: number) => [
  { label: "Accuracy", note: "Matches the reference answer", score: accuracy, max: 50 },
  { label: "Groundedness", note: "Claims are backed by the sources", score: grounded, max: 30 },
  { label: "Latency", note: "Median under 2 seconds", score: latency, max: 20 },
];

export function QualityPanel({ days }: { days: { day: string; passed: number; retried: number; failed: number }[] }) {
  const runs: EvalRun[] = [
    { label: "Run 12", date: "Nov 8", criteria: criteria(43, 24, 17) },
    { label: "Run 13", date: "Nov 11", criteria: criteria(46, 27, 18) },
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_1fr]">
      <EvalScore title="Support agent eval" description="Held-out set, 240 questions" runs={runs} />
      <Chart
        type="bar"
        stacked
        legend
        label="Runs by outcome per day"
        data={days}
        x="day"
        series={[
          { key: "passed", label: "Passed" },
          { key: "retried", label: "Retried" },
          { key: "failed", label: "Failed", color: "var(--chart-5)" },
        ]}
      />
    </div>
  );
}
```

`EvalScore` defaults to the last run and lets the reader step back through earlier ones (`run` / `onRunChange` to control it, `shape="arc" | "ring"`). `Chart` needs `label` (it is the chart's accessible name) and reads series colours from `--chart-1` … `--chart-5` unless a series sets `color`.

## The runs table

```tsx
"use client";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";

type Run = { id: string; task: string; status: "Done" | "Failed" | "Needs you" | "Running"; cost: number; started: Date };
const TONE: Record<Run["status"], BadgeTone> = { Done: "success", Failed: "danger", "Needs you": "warning", Running: "info" };

const COLUMNS: DataColumn<Run>[] = [
  { id: "id", header: "Run", cell: (r) => <span className="font-mono text-xs text-muted-foreground">{r.id}</span>, sortable: true },
  { id: "task", header: "Task", accessor: "task", sortable: true },
  { id: "status", header: "Status", accessor: "status", variant: "select", sortable: true, cell: (r) => <Badge tone={TONE[r.status]} size="sm">{r.status}</Badge> },
  { id: "cost", header: "Cost", accessor: "cost", variant: "range", align: "end", sortable: true, cell: (r) => `$${r.cost.toFixed(2)}`, formatFilter: (n) => `$${n.toFixed(2)}` },
  { id: "started", header: "Started", accessor: "started", variant: "date", sortable: true, cell: (r) => r.started.toLocaleDateString("en-US", { month: "short", day: "numeric" }) },
];

export function RunsTable({ runs, loading }: { runs: Run[]; loading?: boolean }) {
  return <DataTable title="Runs" aria-label="Runs" rows={runs} columns={COLUMNS} getRowId={(r) => r.id} pageSize={20} filterBar loading={loading} empty="No runs yet" />;
}
```

Keep `columns` stable (module scope or `useMemo`): the table derives its sorting and filtering setup from them, so a new array every render redoes that work. Set `pageSize={false}` with `maxHeight` for long lists: rows are virtualised.

## One run in detail

`TraceWaterfall` reads `spans` and `actors` (or a live `run`): nested by caller, critical path, filters, brush zoom. See the `some-uiux-agent-run-views` skill for the data shape. For a dashboard tile, `toolbar={false}` keeps only the title and count.

## More parts

The kit also has `eval-suite` (cases × targets matrix with assertions, scores, latency and tokens), `experiment-compare` (a baseline against other runs, metric by metric and case by case), `model-leaderboard` (scores with confidence intervals, win rate, cost and latency), `confusion-matrix`, `latency-cdf`, `annotation-queue`, `dataset-manager`, `prompt-registry`, `fine-tune-job`, `test-results`, `run-review-queue`, `live-metrics`, `cost-meter` and `usage-meter`.

## Pitfalls

- Show the sample size and the date next to every score; a score without them reads as more certain than it is.
- Use `tone` on badges (`success`, `warning`, `danger`, `info`, `neutral`, `accent`) instead of colour classes, so status reads the same in light and dark.
- Never colour-code alone: keep the word ("Failed") next to the red.
- Format numbers once (cost, ms, percent) and use the same formatter in the table, the chart tooltip (`format`) and the score.
- Dates rendered on the server and the client must match: format with a fixed `timeZone` or pass pre-formatted strings.

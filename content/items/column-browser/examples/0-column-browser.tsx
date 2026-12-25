"use client";

import { useState } from "react";
import { Bot, FolderKanban, Lock } from "lucide-react";
import { ColumnBrowser, type ColumnBrowserNode } from "@/components/ui/some-uiux/column-browser/column-browser";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StatusDot } from "@/components/ui/some-uiux/status-dot";
import { dateText } from "@/lib/some-uiux/utils";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Column Browser";

type RunStatus = "done" | "failed" | "running";
interface Run {
  id: string;
  number: number;
  status: RunStatus;
  model: string;
  started: string;
  seconds: number;
  tokensIn: number;
  tokensOut: number;
  agent: string;
  project: string;
}

const RUNS = new Map<string, Run>();

function runsFor(project: string, agent: string, model: string, first: number, count: number, startedAt: string): ColumnBrowserNode[] {
  const t0 = Date.parse(startedAt);
  return Array.from({ length: count }, (_, i) => {
    const number = first - i;
    const status: RunStatus = i === 0 && count > 5 ? "running" : i % 9 === 4 ? "failed" : "done";
    const seconds = 38 + ((i * 47) % 190);
    const run: Run = {
      id: `run-${number}`,
      number,
      status,
      model,
      started: new Date(t0 - i * 41 * 60_000).toISOString(),
      seconds,
      tokensIn: 9_200 + ((i * 3_517) % 41_000),
      tokensOut: 1_100 + ((i * 911) % 6_400),
      agent,
      project,
    };
    RUNS.set(run.id, run);
    return {
      id: run.id,
      label: `Run ${number}`,
      trailing: (
        <>
          <StatusDot state={status === "running" ? "busy" : status === "failed" ? "failed" : "finished"} pulse={false} label={false} />
          {status === "running" ? "Running" : status === "failed" ? "Failed" : duration(seconds)}
        </>
      ),
    };
  });
}

const duration = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`);
const agent = (id: string, label: string, runs: ColumnBrowserNode[]): ColumnBrowserNode => ({ id, label, icon: <Bot />, trailing: runs.length || undefined, children: runs });

const ITEMS: ColumnBrowserNode[] = [
  {
    id: "support",
    label: "Support copilot",
    icon: <FolderKanban />,
    children: [
      agent("triage", "Triage agent", runsFor("Support copilot", "Triage agent", "atlas-2-mini", 4812, 7, "2026-12-11T09:42:00Z")),
      agent("refunds", "Refund agent", runsFor("Support copilot", "Refund agent", "atlas-2-pro", 4790, 4, "2026-12-11T08:15:00Z")),
      agent("escalation", "Escalation agent", []),
    ],
  },
  {
    id: "research",
    label: "Research assistant",
    icon: <FolderKanban />,
    children: [
      agent("web", "Web researcher", runsFor("Research assistant", "Web researcher", "nova-3", 5136, 36, "2026-12-11T10:05:00Z")),
      agent("citations", "Citation checker for peer-reviewed journals and preprints", runsFor("Research assistant", "Citation checker", "atlas-2-mini", 3021, 3, "2026-12-10T16:30:00Z")),
    ],
  },
  {
    id: "outreach",
    label: "Sales outreach",
    icon: <FolderKanban />,
    children: [agent("drafter", "Email drafter", runsFor("Sales outreach", "Email drafter", "atlas-2-pro", 2210, 5, "2026-12-09T13:20:00Z"))],
  },
  { id: "finance", label: "Finance close", icon: <Lock />, disabled: true, children: [] },
];

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 3, maximumFractionDigits: 3 });
const INT = new Intl.NumberFormat("en-US");
const cost = (r: Run) => (r.tokensIn * 3 + r.tokensOut * 15) / 1_000_000;
const STATUS = { done: { tone: "success", text: "Done" }, failed: { tone: "danger", text: "Failed" }, running: { tone: "info", text: "Running" } } as const;

function RunPreview({ run, onOpen }: { run: Run; onOpen: () => void }) {
  const s = STATUS[run.status];
  const rows: [string, string][] = [
    ["Model", run.model],
    ["Started", `${dateText(DATE, new Date(run.started))} UTC`],
    ["Duration", run.status === "running" ? "In progress" : duration(run.seconds)],
    ["Tokens", `${INT.format(run.tokensIn)} in · ${INT.format(run.tokensOut)} out`],
    ["Cost", USD.format(cost(run))],
  ];
  return (
    <div className="flex min-h-full flex-col gap-3 p-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h3 className="m-0 text-[14px] font-medium">Run {run.number}</h3>
          <Badge tone={s.tone} dot size="sm">
            {s.text}
          </Badge>
        </div>
        <p className="m-0 truncate text-[12.5px] text-muted-foreground">
          {run.agent} · {run.project}
        </p>
      </div>
      <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[12.5px]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="m-0 truncate tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto flex gap-2 pt-1">
        <Button size="xs" variant="secondary" onClick={onOpen}>
          Open run
        </Button>
      </div>
    </div>
  );
}

export default function ColumnBrowserExample() {
  const [path, setPath] = useState(["support", "triage", "run-4811"]);
  const [preview, setPreview] = useState("on");
  const [pathBar, setPathBar] = useState("on");
  const [data, setData] = useState("runs");
  const [opened, setOpened] = useState<string | null>(null);

  const open = (node: ColumnBrowserNode) => setOpened(RUNS.has(node.id) ? `Opened ${node.label}.` : `${node.label}: press → to go into it.`);

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-2">
        <ColumnBrowser
          aria-label="Projects"
          items={data === "empty" ? [] : ITEMS}
          value={path}
          onValueChange={(p) => {
            setPath(p);
            setOpened(null);
          }}
          onOpen={open}
          pathBar={pathBar === "on"}
          emptyLabel="No runs yet"
          empty="No projects yet. Create one to see its agents and runs here."
          preview={
            preview === "on"
              ? (node) => {
                  const run = RUNS.get(node.id);
                  return run ? <RunPreview run={run} onOpen={() => open(node)} /> : null;
                }
              : undefined
          }
        />
        <p role="status" className="m-0 min-h-4 px-1 text-[12px] text-muted-foreground">
          {opened ?? "Pick a run to see its details. Open run, Enter or a double-click opens it."}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Preview">
            <SegmentedControl aria-label="Preview" size="sm" value={preview} onValueChange={setPreview} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
          <PanelRow label="Path bar">
            <SegmentedControl aria-label="Path bar" size="sm" value={pathBar} onValueChange={setPathBar} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={data} onValueChange={setData} options={[{ value: "runs", label: "Projects" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

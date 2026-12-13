"use client";
/** @registry part-of="template-platform-landing" */
/**
 * The sections of the Slipway landing (PlatformLandingTemplate) under the hero: Runs, Observability, Guardrails,
 * Workspace, Customers and Pricing, plus the frame they share (section head, grid stage, three-up feature row). Every
 * section reads the page's one run, so a decision made anywhere shows everywhere.
 */
import { useId, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import type { AgentRun } from "@/lib/some-uiux/run";
import type { Actor, Approval, ApprovalDecision, Span } from "@/lib/some-uiux/types";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { TraceWaterfall } from "@/components/ui/some-uiux/trace-waterfall/trace-waterfall";
import { AgentGraph } from "@/components/ui/some-uiux/agent-graph/agent-graph";
import { AgentCheckpoints, type Checkpoint } from "@/components/ui/some-uiux/agent-checkpoints/agent-checkpoints";
import { RequestLogs } from "@/components/ui/some-uiux/blocks/logs/request-logs";
import { CostMeter } from "@/components/ui/some-uiux/cost-meter/cost-meter";
import { Citations, type CitationSource } from "@/components/ui/some-uiux/citations/citations";
import { AgentPolicy } from "@/components/ui/some-uiux/agent-policy/agent-policy";
import type { Policy } from "@/components/ui/some-uiux/agent-policy/agent-policy-utils";
import { AgentBoard } from "@/components/ui/some-uiux/agent-board/agent-board";
import { AgentMemory, type MemoryItem } from "@/components/ui/some-uiux/agent-memory/agent-memory";
import { APPROVAL_ID, LOG_PATHS, PERSON, T0, compact, monthFor, requestLogs, runsPerDay, usd, type Addon } from "./platform-landing-utils";

/* ── The frame every section shares ── */

export const ORANGE_BTN = cn("inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] bg-(--pf-accent) px-3.5 text-[13.5px] font-medium text-(--pf-accent-ink) transition-[filter,transform] duration-(--su-dur-fast) ease-(--su-ease-out) hover:brightness-110 active:scale-[.97] motion-reduce:transition-none", focusRing);
export const CARD = "rounded-[14px] border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-18px_rgb(0_0_0/0.18)]";

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-mono text-[10.5px] tracking-[0.14em] text-muted-foreground uppercase", className)}>{children}</p>;
}

export function RunChip({ children = "run_4127", className }: { children?: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-[18px] items-center gap-1.5 rounded-[4px] bg-(--pf-accent) px-1.5 font-mono text-[10.5px] text-(--pf-accent-ink)", className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-(--pf-accent-ink)/70" />
      {children}
    </span>
  );
}

export function SectionHead({ id, eyebrow, title, lead }: { id: string; eyebrow: string; title: string[]; lead: string }) {
  return (
    <div className="grid gap-6 border-b px-5 py-14 sm:px-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-end lg:gap-10 lg:px-10 lg:py-[72px]">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 id={id} className="mt-6 text-[40px] leading-[1.02] font-semibold tracking-[-0.045em] sm:text-[56px] lg:text-[64px]">
          {title.map((t) => (
            <span key={t} className="block">
              {t}
            </span>
          ))}
        </h2>
      </div>
      <p className="max-w-[420px] text-[14.5px] leading-[1.6] text-muted-foreground">{lead}</p>
    </div>
  );
}

export const STAGE = "border-b bg-(--pf-stage) [background-image:linear-gradient(var(--pf-grid)_1px,transparent_1px),linear-gradient(90deg,var(--pf-grid)_1px,transparent_1px)] [background-size:24px_24px]";

export function Trio({ items }: { items: { widget: ReactNode; title: string; body: string }[] }) {
  return (
    <div className="grid border-b md:grid-cols-3">
      {items.map((it, i) => (
        <div key={it.title} className={cn("flex flex-col px-5 py-8 sm:px-8", i > 0 && "border-t md:border-t-0 md:border-l")}>
          <div className="flex-1">{it.widget}</div>
          <h3 className="mt-6 text-[14px] font-semibold">{it.title}</h3>
          <p className="mt-1.5 max-w-[320px] text-[13px] leading-[1.55] text-muted-foreground">{it.body}</p>
        </div>
      ))}
    </div>
  );
}

function Initials({ text, className }: { text: string; className?: string }) {
  return <span aria-hidden className={cn("grid size-7 flex-none place-items-center rounded-full bg-foreground/[0.07] text-[10.5px] font-semibold", className)}>{text}</span>;
}

/* ── Runs ── */

const DEPLOYS = [
  { v: "v14", note: "ask before refund over the line", state: "live", took: "2m 41s" },
  { v: "v13", note: "new policy prompt", state: "rolled back", took: "3m 02s" },
  { v: "v12", note: "refund tool", state: "replaced", took: "2m 18s" },
  { v: "v11", note: "eval set grows to 120 cases", state: "replaced", took: "2m 55s" },
];

const CHECKPOINTS: Checkpoint[] = [
  { id: "v11", step: "v11 · eval set grows to 120 cases", at: T0 - 4 * 86_400_000, elapsedMs: 175_000, cost: 0.07, files: [{ path: "evals/refunds.jsonl", status: "modified", added: 40, removed: 0 }] },
  { id: "v12", step: "v12 · refund tool", at: T0 - 3 * 86_400_000, elapsedMs: 138_000, cost: 0.08, files: [{ path: "tools/refund.ts", status: "added", added: 38, removed: 0 }] },
  { id: "v13", step: "v13 · new policy prompt", at: T0 - 2 * 86_400_000, elapsedMs: 182_000, cost: 0.11, summary: "Rolled back: the pass rate fell to 0.93.", files: [{ path: "prompts/policy.md", status: "modified", added: 12, removed: 7 }] },
  { id: "v14", step: "v14 · ask before refund over the line", at: T0 - 86_400_000, elapsedMs: 161_000, cost: 0.09, summary: "Adds an approval step in guardrails.yaml.", files: [{ path: "guardrails.yaml", status: "modified", added: 4, removed: 1, before: "refund:\n  over: 5000\n", after: "refund:\n  over: 500\n  ask: support-lead\n  log: run\n" }] },
];

const SCHEDULES = [
  { id: "triage-agent", when: "every 15 min", next: "next 09:45", on: true },
  { id: "invoice-agent", when: "weekdays 07:00", next: "next Tue 07:00", on: true },
  { id: "digest-agent", when: "Mondays 08:30", next: "next Mon 08:30", on: false },
];

function Schedules() {
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(SCHEDULES.map((s) => [s.id, s.on])));
  return (
    <ul className={cn(CARD, "divide-y")}>
      {SCHEDULES.map((s) => (
        <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="font-mono text-[12.5px]">{s.id}</p>
            <p className="text-[11.5px] text-muted-foreground">
              {s.when} · {on[s.id] ? s.next : "paused"}
            </p>
          </div>
          <Switch checked={on[s.id]} onCheckedChange={(v) => setOn((m) => ({ ...m, [s.id]: v }))} aria-label={`Run ${s.id} ${s.when}`} className="[--primary:var(--pf-accent)]" />
        </li>
      ))}
    </ul>
  );
}

function Canary() {
  const [pct, setPct] = useState(25);
  const regions = [
    ["eu-west", pct],
    ["us-east", Math.round(pct * 0.8)],
    ["ap-south", Math.round(pct * 0.56)],
  ] as const;
  return (
    <div className={cn(CARD, "px-4 py-3.5")}>
      <p className="flex justify-between font-mono text-[12px]">
        <span>v14 canary</span>
        <span className="text-muted-foreground">{pct}% of traffic</span>
      </p>
      <Slider aria-label="Canary traffic" value={pct} onValueChange={setPct} min={0} max={100} step={5} formatValue={(v) => `${v}%`} className="mt-3" />
      <ul className="mt-3 space-y-1.5">
        {regions.map(([r, v]) => (
          <li key={r} className="grid grid-cols-[64px_minmax(0,1fr)_32px] items-center gap-2 font-mono text-[11px] text-muted-foreground">
            {r}
            <span className="h-1 overflow-hidden rounded-full bg-foreground/[0.08]">
              <span className="block h-full rounded-full bg-(--pf-accent) transition-[width] duration-(--su-dur) motion-reduce:transition-none" style={{ width: `${v}%` }} />
            </span>
            <span className="text-right tabular-nums">{v}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Evals({ failing }: { failing: boolean }) {
  const scores = [0.9, 0.92, 0.95, 0.93, 0.96, 0.95, failing ? 0.91 : 0.98];
  const bar = 0.94;
  const y = (v: number) => 100 - ((v - 0.85) / 0.15) * 100;
  return (
    <div className={cn(CARD, "px-4 py-3.5")}>
      <p className="flex justify-between font-mono text-[12px]">
        <span>refund-evals</span>
        <span className="text-muted-foreground">bar {bar}</span>
      </p>
      <div className="relative mt-3 h-[72px]" role="img" aria-label={`Pass rate by version, v8 to v14. v14 is ${scores[6]}, the bar is ${bar}.`}>
        <span aria-hidden className="absolute inset-x-0 border-t border-dashed border-foreground/25" style={{ top: `${y(bar)}%` }} />
        <div className="flex h-full items-end gap-1.5">
          {scores.map((s, i) => (
            <span key={i} className={cn("flex-1 rounded-t-[3px] transition-[height] duration-(--su-dur-slow) motion-reduce:transition-none", i === 6 ? (s < bar ? "bg-[#d23c3c]" : "bg-(--pf-accent)") : i === 5 ? "bg-foreground/35" : "bg-foreground/[0.14]")} style={{ height: `${100 - y(s)}%` }} />
          ))}
        </div>
      </div>
      <p className="mt-2 flex justify-between font-mono text-[10.5px] text-muted-foreground">
        <span>v8 · 0.90</span>
        <span className={scores[6]! < bar ? "text-[#d23c3c]" : ""}>v14 · {scores[6]!.toFixed(2)}</span>
      </p>
    </div>
  );
}

export function Runs({ agent, failing }: { agent: string; failing: boolean }) {
  return (
    <section id="runs" aria-labelledby="pf-runs" className="scroll-mt-16">
      <SectionHead id="pf-runs" eyebrow="Runs" title={["Ship an agent", "like a service."]} lead="Deploys, schedules, canaries and rollbacks for code that thinks. A failed eval comes back with a fix you approve." />
      <div className={cn(STAGE, "grid gap-6 px-5 py-10 sm:px-10 lg:px-[60px] xl:grid-cols-[500px_minmax(0,1fr)] xl:items-start xl:gap-6 lg:py-[60px]")}>
        <div className={cn(CARD, "p-4")}>
          <p className="flex items-center justify-between text-[13px] font-medium">
            Deploys · {agent}
            <RunChip />
          </p>
          <ul className="mt-3 divide-y">
            {DEPLOYS.map((d) => (
              <li key={d.v} className="grid grid-cols-[36px_minmax(0,1fr)_auto_52px] items-center gap-3 py-2.5 text-[12.5px]">
                <span className="font-mono text-muted-foreground">{d.v}</span>
                <span className="truncate">{d.note}</span>
                <span className={cn("font-mono text-[11px]", d.state === "live" ? "text-(--pf-accent)" : "text-muted-foreground")}>{d.state}</span>
                <span className="text-right font-mono text-[11px] text-muted-foreground">{d.took}</span>
              </li>
            ))}
          </ul>
        </div>
        <AgentCheckpoints checkpoints={CHECKPOINTS} title="Versions" headingLevel={3} height={340} live={false} formatCost={(n) => usd(n)} className="xl:mt-10" />
      </div>
      <Trio
        items={[
          { widget: <Schedules />, title: "Schedules", body: "Cron for agents. Pause one with a switch, and its next run waits where it is." },
          { widget: <Canary />, title: "Canary rollouts", body: "Send a slice of traffic to the new prompt first. Slipway rolls back on its own if errors rise." },
          { widget: <Evals failing={failing} />, title: "Evals in the pipeline", body: "Every deploy runs your eval set. A drop below the bar stops it before a customer sees it." },
        ]}
      />
    </section>
  );
}

/* ── Observability ── */

const SOURCES: CitationSource[] = [
  { id: "s1", title: "Order 88213 delivery note", kind: "note", quote: "Carrier note: parcel arrived crushed, contents damaged.", match: "crushed" },
  { id: "s2", title: "Refund policy v7", kind: "file", file: "policy/refunds.md", page: 2, quote: "Refunds over $500 need a person to approve them before money moves.", match: "need a person" },
];

const SPEND = [
  { id: "refund-agent", usd: 28.2 },
  { id: "triage-agent", usd: 30.76 },
  { id: "invoice-agent", usd: 8.67 },
];
const SPEND_SHADES = ["bg-(--pf-accent)", "bg-(--pf-accent)/60", "bg-(--pf-accent)/30"];

function Spark({ points, tone }: { points: number[]; tone: string }) {
  const max = Math.max(...points);
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${(i / (points.length - 1)) * 100} ${30 - (p / max) * 26}`).join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden className="mt-1 h-8 w-full">
      <path d={d} fill="none" stroke={tone} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Metrics({ agent }: { agent: string }) {
  return (
    <div className={cn(CARD, "px-4 py-3.5")}>
      <p className="flex items-center gap-2 text-[13px]">
        <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 text-(--pf-accent)" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M1.5 9h3l2-5 3 8 2-4h3" />
        </svg>
        {agent}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-4">
        <div>
          <p className="text-[11px] text-muted-foreground">Runs / min</p>
          <p className="text-[22px] font-semibold tabular-nums">59</p>
          <Spark points={[20, 24, 22, 30, 28, 35, 33, 38, 42, 40, 46, 52, 49, 55, 59]} tone="var(--pf-accent)" />
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground">p95</p>
          <p className="text-[22px] font-semibold tabular-nums">1.8s</p>
          <Spark points={[8, 9, 7, 8, 14, 8, 7, 22, 9, 8, 10, 8, 9, 12, 10]} tone="#6366f1" />
        </div>
      </div>
    </div>
  );
}

function CostToday() {
  const [focus, setFocus] = useState<string | null>(null);
  const used = SPEND.reduce((s, x) => s + x.usd, 0);
  const cap = 80;
  return (
    <div className={cn(CARD, "px-4 py-3.5")}>
      <p className="text-[12.5px] text-muted-foreground">Today</p>
      <p className="mt-1 flex items-baseline gap-1.5">
        <span className="text-[26px] font-semibold tracking-[-0.02em] tabular-nums">{usd(used)}</span>
        <span className="text-[12px] text-muted-foreground">of {usd(cap)}</span>
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[#c2410c] dark:text-[#fb923c]">
        <svg viewBox="0 0 16 16" aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
          <path d="M8 2 14.5 13.5h-13zM8 6.5v3.2M8 11.6v.2" />
        </svg>
        {Math.round((used / cap) * 100)}% used · {usd(cap - used)} left
      </p>
      <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-foreground/[0.08]">
        {SPEND.map((x, i) => (
          <span key={x.id} className={cn("h-full transition-opacity", SPEND_SHADES[i], focus && focus !== x.id && "opacity-30")} style={{ width: `${(x.usd / cap) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-3 space-y-0.5">
        {SPEND.map((x, i) => (
          <li key={x.id}>
            <button type="button" aria-pressed={focus === x.id} onClick={() => setFocus(focus === x.id ? null : x.id)} className={cn("flex w-full cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-left text-[12px] hover:bg-foreground/[0.04] aria-pressed:bg-foreground/[0.06]", focusRing)} aria-label={`${x.id}: ${usd(x.usd)}, ${Math.round((x.usd / used) * 100)}% of used`}>
              <span aria-hidden className={cn("size-2 rounded-full", SPEND_SHADES[i])} />
              <span className="flex-1">{x.id}</span>
              <span className="tabular-nums">{usd(x.usd)}</span>
              <span className="w-8 text-right text-muted-foreground tabular-nums">{Math.round((x.usd / used) * 100)}%</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t pt-2 text-[11.5px] text-muted-foreground">Running low for this cycle.</p>
    </div>
  );
}

export function Observability({ spans, actors, now }: { spans: Span[]; actors: Actor[]; now: number }) {
  const [agent, setAgent] = useState("refund-agent");
  const [path, setPath] = useState("all");
  const paths = LOG_PATHS[agent] ?? {};
  const agentSpans = spans.filter((s) => s.from === agent);
  const agents = actors.filter((a) => a.type === "agent" && a.id !== "ops-lead");
  const filter = path === "all" ? {} : { path: [paths[path]!] };
  return (
    <section id="observability" aria-labelledby="pf-obs" className="scroll-mt-16">
      <SectionHead id="pf-obs" eyebrow="Observability" title={["Every call,", "on one clock."]} lead="The run's trace, the requests it made and what it read before it acted. Pick an agent on the rail and the logs follow." />
      <div className={cn(STAGE, "grid gap-6 px-5 py-10 sm:px-10 lg:px-[60px] xl:grid-cols-[540px_minmax(0,1fr)] xl:items-start lg:py-[60px]")}>
        <div className="min-w-0 space-y-3">
          <div className={cn(CARD, "p-3")}>
            <p className="px-1 text-[11.5px] text-muted-foreground">Agents</p>
            <ul className="mt-1.5 space-y-1">
              {agents.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    aria-pressed={agent === a.id}
                    onClick={() => {
                      setAgent(a.id);
                      setPath("all");
                    }}
                    className={cn("flex w-full cursor-pointer items-start gap-2.5 rounded-[10px] border border-transparent px-2.5 py-2 text-left hover:bg-foreground/[0.04] aria-pressed:border-border aria-pressed:bg-card aria-pressed:shadow-xs", focusRing)}
                  >
                    <span aria-hidden className={cn("mt-1.5 size-1.5 flex-none rounded-full", a.state === "busy" ? "bg-sky-500" : a.state === "blocked" ? "bg-amber-500" : "bg-foreground/30")} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium">
                        {a.label} <span className="font-normal text-muted-foreground">{a.state === "busy" ? "Working" : a.state === "blocked" ? "Waiting" : "Idle"}</span>
                      </span>
                      <span className="block truncate text-[12px] text-muted-foreground">{a.activity}</span>
                    </span>
                    <span className="text-[12px] tabular-nums">{usd(a.spend ?? 0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className={cn(CARD, "overflow-hidden p-1")}>
            <TraceWaterfall spans={agentSpans} actors={actors} title={`Trace · ${agent === "refund-agent" ? "run_4127" : agent}`} now={now} maxHeight={260} />
            <div className="flex flex-wrap items-center gap-2 border-t px-3 py-2.5">
              <span className="text-[12px] text-muted-foreground">Show the logs for</span>
              <SegmentedControl
                size="sm"
                aria-label="Show the logs for"
                value={path}
                onValueChange={setPath}
                options={[{ value: "all", label: "Every call" }, ...Object.keys(paths).map((k) => ({ value: k, label: k }))]}
              />
            </div>
          </div>
        </div>
        <RequestLogs key={agent} logs={requestLogs(agent)} filter={filter} onFilterChange={(f) => setPath(Object.entries(paths).find(([, p]) => f.path?.[0] === p)?.[0] ?? "all")} title="Request logs" description={`${agent}, the last hour.${agent === "refund-agent" ? " run_4127 is the newest." : ""}`} headingLevel={3} tableHeight={360} className={cn(CARD, "min-w-0 p-4 xl:mt-6")} />
      </div>
      <Trio
        items={[
          { widget: <Metrics agent={agent} />, title: "Metrics that know about runs", body: "Runs per minute and p95 by agent, with the deploy marked. Alerts go to the person on call." },
          { widget: <CostToday />, title: "Cost per run", body: "Tokens and dollars per run, per agent and per model. You see the bill before the invoice does." },
          { widget: <Citations text="Order 88213 arrived crushed [1]. Refunds over $500 need a person [2], so it asked before refunding $640." sources={SOURCES} defaultOpen={false} className="text-[13.5px]" />, title: "What it read", body: "Every source the agent used before it acted, cited in the run. Open one to see the passage." },
        ]}
      />
    </section>
  );
}

/* ── Guardrails ── */

export const POLICY: Policy = {
  fallback: "ask",
  tools: [
    { id: "t1", tool: "orders", outcome: "allow" },
    { id: "t2", tool: "policy", outcome: "allow" },
    { id: "t3", tool: "refund", args: "over $500*", outcome: "ask" },
    { id: "t4", tool: "email.send", outcome: "deny" },
  ],
  files: [{ id: "f1", pattern: "/data/exports/**", outcome: "deny" }],
  hosts: [{ id: "h1", pattern: "*.payments.example", outcome: "allow" }],
  caps: { spendUsd: 2, steps: 40 },
};

const OUTCOME_TONE = { allow: "text-muted-foreground", ask: "text-(--pf-accent)", deny: "text-muted-foreground" } as const;

function decisionWord(d: ApprovalDecision | undefined) {
  return d === "approved" ? "approved" : d === "denied" ? "denied" : "waiting";
}

export function Guardrails({ run, now, approval, cap, onCap, policy, onPolicy }: { run: AgentRun; now: number; approval: Approval | undefined; cap: number; onCap: (n: number) => void; policy: Policy; onPolicy: (p: Policy) => void }) {
  const scopes = [
    ...policy.hosts.map((h) => ["host", h.pattern, h.outcome] as const),
    ...policy.files.map((f) => ["path", f.pattern, f.outcome] as const),
    ...policy.tools.filter((t) => t.outcome !== "allow").map((t) => ["tool", t.args ? `${t.tool} (${t.args.replace(/\*$/, "").trim()})` : t.tool, t.outcome] as const),
  ];
  return (
    <section id="guardrails" aria-labelledby="pf-guard" className="scroll-mt-16 bg-(--pf-band)">
      <SectionHead id="pf-guard" eyebrow="Guardrails" title={["Draw the line", "it stops at."]} lead="Rules for what an agent may do on its own, a person for the rest, and a cap it cannot spend past." />
      <div className="grid gap-8 border-b px-5 py-10 sm:px-10 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:px-[60px] lg:py-[60px]">
        <div className="min-w-0">
          <p className="mb-3 flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
            <RunChip />
            {approval?.decision ? `${decisionWord(approval.decision)}, 0:38` : "paused, 0:38 waiting"}
          </p>
          <ApprovalPrompt run={run} history={1} live={false} now={now} renderDetail={() => <p className="text-[13px] text-muted-foreground">Over the $500 line, so it asks. The rule that asked is on the right.</p>} labels={{ region: "Guardrails approval" }} />
          <p className="mt-3 text-[12.5px] leading-[1.6] text-muted-foreground">The same approval as the hero: decide it here or there. It moves the card on the board below and sets how the run ends.</p>
          <div className={cn(CARD, "mt-6 p-4")}>
            <h3 className="text-[13.5px] font-semibold">Budgets that hold</h3>
            <p className="mt-1 text-[12.5px] leading-[1.55] text-muted-foreground">A daily cap for refund-agent. At 80% the owner hears about it, at 100% the agent pauses mid-run and waits.</p>
            <Slider label="Daily cap" value={cap} onValueChange={onCap} min={10} max={100} step={5} formatValue={(v) => `$${v}`} className="mt-4" />
            <CostMeter label="Today, all runs" usage={{ input: 5_740_800, cached: 3_057_600, output: 670_800 }} price={{ input: 3, cached: 0.3, output: 15 }} budget={cap} className="mt-4 border-0 bg-transparent p-0 shadow-none" />
          </div>
        </div>
        <AgentPolicy value={policy} onChange={onPolicy} title="refund-agent policy" description="Try a call and see which rule decides it." defaultTestCase={{ tool: "refund", args: "over $500: $640 to order 88213" }} usage={{ spentUsd: 0.09, steps: 3 }} className={cn(CARD, "min-w-0 p-4 sm:p-5")} />
      </div>
      <div className="grid md:grid-cols-2">
        <div className="px-5 py-8 sm:px-8">
          <ul className={cn(CARD, "divide-y")}>
            {[
              [PERSON.initials, "Refund $640 to order 88213", decisionWord(approval?.decision)],
              ["TP", "Raise triage-agent cap to $60", "approved"],
              ["AT", "Email 214 customers", "denied"],
            ].map(([who, what, state]) => (
              <li key={what} className="flex items-center gap-3 px-4 py-3 text-[12.5px]">
                <Initials text={who!} />
                <span className="flex-1">{what}</span>
                <span className={cn("font-mono text-[11px]", state === "waiting" ? "text-(--pf-accent)" : "text-muted-foreground")}>{state}</span>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 text-[14px] font-semibold">Approvals where people are</h3>
          <p className="mt-1.5 max-w-[340px] text-[13px] leading-[1.55] text-muted-foreground">The ask lands in chat, on a phone or here. Who decided and when is signed into the run.</p>
        </div>
        <div className="border-t px-5 py-8 sm:px-8 md:border-t-0 md:border-l">
          <ul className={cn(CARD, "divide-y font-mono text-[12px]")}>
            {scopes.map(([kind, what, outcome]) => (
              <li key={`${kind}-${what}`} className="grid grid-cols-[40px_minmax(0,1fr)_auto] gap-3 px-4 py-2.5">
                <span className="text-muted-foreground">{kind}</span>
                <span className="truncate">{what}</span>
                <span className={OUTCOME_TONE[outcome]}>{outcome}</span>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 text-[14px] font-semibold">Scopes, not keys</h3>
          <p className="mt-1.5 max-w-[340px] text-[13px] leading-[1.55] text-muted-foreground">Each agent gets the hosts, paths and tools it needs for this run, and nothing it does not. Edit the policy above and this list follows.</p>
        </div>
      </div>
    </section>
  );
}

/* ── Workspace ── */

const MEMORY: MemoryItem[] = [
  { id: "m1", text: "Customers in the EU get refunds in EUR, not USD.", scope: "project", createdAt: T0 - 120_000, lastUsedAt: T0 - 60_000, pinned: true, useCount: 41 },
  { id: "m2", text: `${PERSON.name.split(" ")[0]} approves refund requests between 08:00 and 18:00.`, scope: "project", createdAt: T0 - 60_000, lastUsedAt: T0 - 30_000, useCount: 6 },
  { id: "m3", text: "A carrier note that says crushed means the item is damaged.", scope: "session", createdAt: T0 - 180_000 },
];

export function Workspace({ run, approval, actors }: { run: AgentRun; approval: Approval | undefined; actors: Actor[] }) {
  // The team without its tools: the person, the lead and the three agents it hands work to.
  const team = actors.filter((a) => a.type !== "tool");
  const [memory, setMemory] = useState(MEMORY);
  const decide = (d: ApprovalDecision) => run.emit({ type: "approval.resolve", id: APPROVAL_ID, decision: d });
  return (
    <section id="workspace" aria-labelledby="pf-work" className="scroll-mt-16">
      <SectionHead id="pf-work" eyebrow="Workspace" title={["Where the run lands."]} lead="Agents and people on one board. The run you approved, or did not, is already on it." />
      <div className={cn(STAGE, "px-5 py-10 sm:px-10 lg:px-[60px] lg:py-[60px]")}>
        <div className="-mx-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
          <AgentBoard run={run} title="Morning queue" surface="panel" defaultGroupBy="status" detail={false} className="min-w-[760px] shadow-[0_12px_32px_-18px_rgb(0_0_0/0.18)]" />
        </div>
      </div>
      <Trio
        items={[
          { widget: <div className={cn(CARD, "overflow-hidden")}><AgentGraph actors={team} links={[[PERSON.id, "ops-lead"], ["ops-lead", "refund-agent"], ["ops-lead", "triage-agent"], ["ops-lead", "invoice-agent"], ["refund-agent", PERSON.id]]} height={230} layout="tree" fitPad={8} /></div>, title: "Who called whom", body: "The team as a graph: the lead hands work out, agents call tools and people. Pick one to see its calls." },
          {
            widget: (
              <AgentMemory
                items={memory}
                variant="compact"
                now={T0 + 40_000}
                title="Memory"
                onEdit={(id, text) => setMemory((m) => m.map((x) => (x.id === id ? { ...x, text } : x)))}
                onPin={(id, pinned) => setMemory((m) => m.map((x) => (x.id === id ? { ...x, pinned } : x)))}
                onForget={(ids) => setMemory((m) => m.filter((x) => !ids.includes(x.id)))}
                className={cn(CARD, "p-3")}
              />
            ),
            title: "Memory you can correct",
            body: "What each agent remembers, where it learned it and when it last used it. Edit or forget in place.",
          },
          {
            widget: (
              <div className={cn(CARD, "p-4")}>
                <p className="flex items-center gap-2.5">
                  <Initials text={PERSON.initials} className="size-8" />
                  <span>
                    <span className="block text-[13px] font-semibold">{PERSON.name}</span>
                    <span className="block text-[11.5px] text-muted-foreground">
                      {PERSON.role} · {PERSON.shift}
                    </span>
                  </span>
                </p>
                <p className="mt-3 text-[13px]">Refund $640 to order 88213</p>
                {approval?.decision ? (
                  <p className="mt-3 font-mono text-[12px] text-muted-foreground" role="status">
                    {approval.decision === "approved" ? "Approved" : "Denied"} by {PERSON.name.split(" ")[0]}
                  </p>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => decide("approved")} className={cn(ORANGE_BTN, "h-8 text-[12.5px]")}>
                      Approve
                    </button>
                    <button type="button" onClick={() => decide("denied")} className={cn("h-8 cursor-pointer rounded-[8px] border bg-card px-3 text-[12.5px] hover:bg-foreground/[0.04]", focusRing)}>
                      Deny
                    </button>
                  </div>
                )}
              </div>
            ),
            title: "People on the same board",
            body: "Approvals sit on the card that waits for them. Decide here and the run moves on.",
          },
        ]}
      />
    </section>
  );
}

/* ── Customers ── */

const CUSTOMERS = [
  { name: "Northwind", glyph: "M3 3h10M8 3v10", quote: "We moved eleven agents onto Slipway in a week. The first time one tried to refund a whole order book, it stopped and asked, and the trace told us why in one screen.", who: "Priya Raman", role: "Head of support engineering", avatar: "/demo/avatars/priya-raman.svg", n: "11", stat: "agents in production" },
  { name: "Brightline", glyph: "M3 12 8 4l5 8", quote: "Canaries for prompts sounded like overkill until one caught a pricing regression at 5% of traffic. We rolled back before lunch.", who: "Leo Duarte", role: "Platform lead", avatar: "/demo/avatars/leo-duarte.svg", n: "5%", stat: "of traffic saw the bad prompt" },
  { name: "Kestrel", glyph: "M2 11c3-6 9-6 12 0", quote: "Finance stopped asking what the agents cost. The cost per run is on every trace, and the daily cap has never been crossed.", who: "Ana Costa", role: "VP operations", avatar: "/demo/avatars/ana-costa.svg", n: "$0.07", stat: "median cost per run" },
  { name: "Juniper Labs", glyph: "M4 4h8v8H4z", quote: "Our eval set is the deploy gate now. Nothing ships below the bar, and the agent writes the fix when it falls short.", who: "Theo Lindqvist", role: "ML engineer", avatar: "/demo/avatars/theo-lindqvist.svg", n: "0.97", stat: "average pass rate" },
  { name: "Corvid", glyph: "M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2z", quote: "Approvals land in chat where our leads already are. The median wait went from hours to four minutes.", who: "Sana Whitfield", role: "Support director", avatar: "/demo/avatars/sana-whitfield.svg", n: "4 min", stat: "median approval wait" },
  { name: "Saltworks", glyph: "M8 2 13 5v6L8 14 3 11V5z", quote: "We run 1.2 million agent calls a month on Slipway and read every failed one in the same trace view.", who: "Jonah Feld", role: "Staff engineer", avatar: "/demo/avatars/jonah-feld.svg", n: "1.2M", stat: "calls a month" },
  { name: "Pinecrest", glyph: "M2 8h3l2-4 2 8 2-4h3", quote: "Memory you can correct was the feature nobody asked for and everyone uses. Wrong facts get fixed by the people who notice them.", who: "Mara Lindqvist", role: "CX operations", avatar: "/demo/avatars/mara-lindqvist.svg", n: "320", stat: "memories corrected" },
  { name: "Emberly", glyph: "M4 12 12 4M7 4h5v5", quote: "Schedules replaced our cron box. Pausing an agent is a switch, and its next run waits right where it was.", who: "Tomas Ortega", role: "DevOps lead", avatar: "/demo/avatars/tomas-ortega.svg", n: "36", stat: "scheduled agents" },
];

export function Customers() {
  const [i, setI] = useState(0);
  const c = CUSTOMERS[i]!;
  const uid = useId();
  return (
    <section aria-labelledby="pf-cust">
      <SectionHead id="pf-cust" eyebrow="Customers" title={["Run by teams who", "ship on Fridays."]} lead="Pick a team to read how they run agents." />
      <div className="grid border-b lg:grid-cols-2">
        <figure id={`${uid}-quote`} aria-live="polite" className="flex flex-col justify-between gap-8 px-5 py-10 sm:px-10">
          <blockquote className="text-[20px] leading-[1.45] font-medium tracking-[-0.01em] sm:text-[22px]">“{c.quote}”</blockquote>
          <figcaption className="flex items-end justify-between gap-4">
            <span className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small illustrated portrait */}
              <img src={c.avatar} alt="" className="size-9 rounded-full bg-muted" />
              <span>
                <span className="block text-[13px] font-semibold">{c.who}</span>
                <span className="block text-[12px] text-muted-foreground">
                  {c.role}, {c.name}
                </span>
              </span>
            </span>
            <span className="text-right">
              <span className="block text-[34px] leading-none font-semibold tracking-[-0.03em] tabular-nums">{c.n}</span>
              <span className="mt-1 block text-[11.5px] text-muted-foreground">{c.stat}</span>
            </span>
          </figcaption>
        </figure>
        <div role="radiogroup" aria-label="Customers" aria-controls={`${uid}-quote`} className="grid grid-cols-2 border-t sm:grid-cols-4 lg:border-t-0 lg:border-l">
          {CUSTOMERS.map((x, k) => (
            <button
              key={x.name}
              type="button"
              role="radio"
              aria-checked={k === i}
              onClick={() => setI(k)}
              className={cn("relative flex h-[84px] cursor-pointer items-center justify-center gap-2 text-[13.5px] font-medium transition-colors lg:h-[100px]", "border-b [&:nth-child(2n)]:border-l sm:[&:nth-child(n)]:border-l sm:[&:nth-child(4n+1)]:border-l-0", k === i ? "text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}
            >
              <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d={x.glyph} />
              </svg>
              {x.name}
              {k === i && <span aria-hidden className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-(--pf-accent)" />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Pricing ── */

const VOLUMES = [10_000, 100_000, 1_000_000, 5_000_000];
const SPLIT = [
  { id: "refund-agent", share: 0.6 },
  { id: "triage-agent", share: 0.28 },
  { id: "invoice-agent", share: 0.12 },
];
const ADDONS: Addon[] = [
  { id: "traces", label: "Traces kept 400 days", monthly: 120 },
  { id: "sso", label: "SSO and audit export", monthly: 90 },
  { id: "runners", label: "Dedicated runners", monthly: 480 },
];

export function Pricing({ cap, perRun }: { cap: number; perRun: number }) {
  const [runs, setRuns] = useState(100_000);
  const [on, setOn] = useState<string[]>(["traces"]);
  const m = monthFor(runs, ADDONS, on);
  const daily = runsPerDay(cap, perRun);
  return (
    <section id="pricing" aria-labelledby="pf-price" className="scroll-mt-16">
      <SectionHead id="pf-price" eyebrow="Pricing" title={["How many", "runs a month?"]} lead="One plan. The first 10,000 runs are free every month, then you pay per thousand." />
      <div className="grid border-b lg:grid-cols-[minmax(0,1fr)_500px]">
        <div className="px-5 py-10 sm:px-10">
          <SegmentedControl size="sm" aria-label="Runs this month" value={String(runs)} onValueChange={(v) => setRuns(Number(v))} options={VOLUMES.map((v) => ({ value: String(v), label: compact(v) }))} />
          <div className={cn(CARD, "mt-5 p-4")}>
            <p className="text-[13px] font-medium">Runs this month</p>
            <p className="mt-2 flex items-baseline justify-between gap-3">
              <span>
                <span className="text-[26px] font-semibold tracking-[-0.02em]">{compact(runs)}</span> <span className="text-[12px] text-muted-foreground">runs</span>
              </span>
              <span className="text-[12px] text-muted-foreground">{compact(runs)} runs used · Unlimited</span>
            </p>
            <div className="mt-2 flex h-2 gap-0.5 overflow-hidden rounded-full">
              {SPLIT.map((s, i) => (
                <span key={s.id} className={cn("h-full", SPEND_SHADES[i])} style={{ width: `${s.share * 100}%` }} />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
              {SPLIT.map((s, i) => (
                <li key={s.id} className="flex items-center gap-1.5">
                  <span aria-hidden className={cn("size-2 rounded-full", SPEND_SHADES[i])} />
                  {s.id} <span className="text-muted-foreground">{compact(Math.round(s.share * runs))}</span> <span className="text-muted-foreground">{Math.round(s.share * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-[12.5px] leading-[1.6] text-muted-foreground" aria-live="polite">
            Your ${cap} a day cap from Guardrails holds refund-agent to about {daily.toLocaleString("en-US")} runs a day, {Math.min(100, Math.round(((daily * 30) / runs) * 100))}% of this volume.
          </p>
          <ul className="mt-5 space-y-2.5">
            {ADDONS.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 text-[13px]">
                <Switch checked={on.includes(a.id)} onCheckedChange={(v) => setOn((o) => (v ? [...o, a.id] : o.filter((x) => x !== a.id)))} label={a.label} className="[--primary:var(--pf-accent)]" />
                <span className="font-mono text-[12px] text-muted-foreground">+${a.monthly}/mo</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="border-t px-5 py-10 sm:px-10 lg:border-t-0 lg:border-l">
          <Eyebrow>Your month</Eyebrow>
          <ul className="mt-5 divide-y font-mono text-[12.5px]">
            {m.lines.map((l) => (
              <li key={l.label} className="flex justify-between gap-4 py-2.5">
                <span className="text-muted-foreground">{l.label}</span>
                <span className="tabular-nums">{usd(l.amount)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-12 flex items-baseline gap-2" aria-live="polite">
            <span className="text-[52px] leading-none font-semibold tracking-[-0.04em] tabular-nums">{usd(m.total, 0)}</span>
            <span className="text-[13px] text-muted-foreground">a month</span>
          </p>
          <p className="mt-3 text-[12.5px] text-muted-foreground">Model tokens are billed at cost on top, about {usd(m.tokens, 0)} for this volume.</p>
          <a href="#top" className={cn(ORANGE_BTN, "mt-5")}>
            Start free
          </a>
        </div>
      </div>
    </section>
  );
}

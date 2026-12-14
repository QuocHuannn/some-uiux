"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PersonGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { createAgentRun, useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent, AgentSnapshot, Approval } from "@/lib/some-uiux/types";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { TaskDetail } from "@/components/ui/some-uiux/blocks/kanban/task-detail";
import { TaskDrawer, type DrawerSubtask, type TaskDrawerProps } from "@/components/ui/some-uiux/blocks/kanban/task-drawer";
import { DetailSheet, DetailSheetClose } from "@/components/ui/some-uiux/blocks/kanban/detail-sheet";
import { agentDetailProps } from "@/components/ui/some-uiux/blocks/kanban/agent-task-detail";
import type { DetailActivity, DetailPriority } from "@/components/ui/some-uiux/blocks/kanban/task-detail-utils";
import type { KanbanCard, KanbanColumn, KanbanLabel, KanbanPerson } from "@/components/ui/some-uiux/blocks/kanban/kanban-types";

export const title = "Task Detail";

/** The demo's clock for the people's tasks, so "in 15 days" and "2h ago" read the same every day. */
const NOW = new Date(2026, 10, 27, 12, 0).getTime();
const H = 3_600_000;
const D = 24 * H;

/* ── 1. The drawer ── */

const SUPPORT_PEOPLE: KanbanPerson[] = [
  { id: "pn", name: "Priya Nair" },
  { id: "tr", name: "Tomas Reyes" },
  { id: "lf", name: "Lena Fischer" },
];
const LABEL_OPTIONS: KanbanLabel[] = [
  { text: "Retrieval", tone: "info" },
  { text: "Evals" },
  { text: "Latency", tone: "warning" },
];
const STATUSES = [
  { value: "backlog", label: "Backlog", kind: "backlog" as const },
  { value: "todo", label: "To do", kind: "todo" as const },
  { value: "progress", label: "In progress", kind: "progress" as const },
  { value: "review", label: "In review", kind: "review" as const },
  { value: "done", label: "Done", kind: "done" as const },
];
const SUBTASKS: DrawerSubtask[] = [
  { id: "s1", title: "Split the articles with the new chunker", done: true, assignee: "pn" },
  { id: "s2", title: "Embed the chunks in batches of 200", done: true, assignee: "tr" },
  { id: "s3", title: "Run the recall set against both indexes", done: false, assignee: "pn", meta: "Running" },
  { id: "s4", title: "Compare recall at 5 and at 10", done: false, assignee: "lf" },
  { id: "s5", title: "Point the support agent at the new index", done: false },
];
const DRAWER_ACTIVITY: DetailActivity[] = [
  {
    id: "a1",
    who: "Tomas Reyes",
    person: SUPPORT_PEOPLE[1],
    text: "commented",
    at: NOW - 2 * H,
    comment: "Recall at 5 is two points under the old index. Short articles lose their titles in the new chunks, so I will prepend the title and run it again.",
  },
  { id: "a2", who: "Priya Nair", text: <>set priority to <span className="text-foreground">Urgent</span></>, at: NOW - D },
  { id: "a3", who: "Lena Fischer", text: <>created the task from <span className="text-foreground">Support agent v2 review</span></>, at: NOW - 31 * D },
];

/** Markdown links in the description become real links; the drawer keeps them out of its Edit button. */
function withLinks(text: string) {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    return m ? (
      <a key={i} href={m[2]}>
        {m[1]}
      </a>
    ) : (
      part
    );
  });
}

function useDrawerState(): TaskDrawerProps {
  const [title, setTitle] = useState("Rebuild the retrieval index for the help articles");
  const [status, setStatus] = useState("todo");
  const [priority, setPriority] = useState<DetailPriority | "none">("urgent");
  const [assignee, setAssignee] = useState<string | undefined>("pn");
  const [labels, setLabels] = useState<KanbanLabel[]>(LABEL_OPTIONS.slice(0, 2));
  const [due, setDue] = useState<string | undefined>("2026-12-12");
  const [description, setDescription] = useState(
    "Split the help articles again with the new chunker and embed them into the support index. The [grounded-answer check](#evl-198) reads from this index, so its scores stay unreliable until recall matches the old one.",
  );
  const [subtasks, setSubtasks] = useState(SUBTASKS);
  const [activity, setActivity] = useState(DRAWER_ACTIVITY);
  return {
    keyText: "EVL-212",
    project: "Support agent v2",
    title,
    onTitleChange: setTitle,
    rows: {
      status: { value: status, options: STATUSES, onChange: setStatus },
      priority: { value: priority, onChange: setPriority },
      assignee: { value: assignee, people: SUPPORT_PEOPLE, onChange: setAssignee },
      labels: { value: labels, options: LABEL_OPTIONS, onChange: setLabels },
      due: { value: due, onChange: setDue },
      blocks: [{ id: "evl-198", keyText: "EVL-198", title: "Ship the grounded answer check" }],
    },
    description: withLinks(description),
    descriptionText: description,
    onDescriptionChange: setDescription,
    subtasks,
    onSubtasksChange: setSubtasks,
    onSubtasksReorder: setSubtasks,
    people: SUPPORT_PEOPLE,
    files: [
      { id: "f1", label: "recall-at-k.csv" },
      { id: "f2", label: "chunking-notes.md" },
    ],
    activity,
    onComment: (text) => setActivity((a) => [{ id: `c${a.length}`, who: "You", icon: <PersonGlyph />, text: "commented", at: NOW, comment: text }, ...a]),
    onCopyLink: () => void navigator.clipboard?.writeText("https://example.com/tasks/EVL-212").catch(() => {}),
    now: NOW,
  };
}

/* ── 2. A person's card ── */

const BILLING_PEOPLE: KanbanPerson[] = [
  { id: "jw", name: "Jonas Weber" },
  { id: "mt", name: "Mai Tran" },
];
const COLUMNS: KanbanColumn[] = [
  { id: "todo", title: "To do" },
  { id: "progress", title: "In progress", tone: "accent" },
  { id: "review", title: "In review", tone: "warning" },
  { id: "done", title: "Done", tone: "success" },
];
const CARD: KanbanCard = { id: "inv-171", key: "INV-171", column: "progress", title: "Usage-based line items from the metering service", labels: [{ text: "API", tone: "info" }], assignee: "jw", due: "2026-06-10", points: 8 };
const CHECKLIST = [
  { id: "c1", title: "Read usage from the metering API", done: true, meta: "Shipped Jun 2" },
  { id: "c2", title: "Map meters to products", done: true, meta: "Shipped Jun 4" },
  { id: "c3", title: "Tiered pricing", done: true, meta: "Shipped Jun 6" },
  { id: "c4", title: "Proration at plan change", done: false, meta: "Due Jun 10" },
  { id: "c5", title: "Backfill last month", done: false, meta: "Planned for Jun 12" },
];
const CARD_ACTIVITY: DetailActivity[] = [
  { id: "b1", who: "You", icon: <PersonGlyph />, text: "ticked “Tiered pricing”", at: NOW - H },
  { id: "b2", who: "Mai Tran", person: BILLING_PEOPLE[1], text: "commented on the tier mapping", at: NOW - 3 * H },
  { id: "b3", who: "Jonas Weber", person: BILLING_PEOPLE[0], text: "moved INV-171 to In progress", at: NOW - D },
];

/* ── 3. An agent's task, from a run ── */

const AGENTS: Actor[] = [
  { id: "lead", type: "agent", label: "Orchestrator", model: "Atlas Max 5", root: true, spend: 0.32, activity: "Planning the pricing report" },
  { id: "researcher", type: "agent", label: "Researcher", model: "Lumen 2 Pro", spend: 0.11 },
  { id: "coder", type: "agent", label: "Coder", model: "Nova 5", spend: 0.25 },
  { id: "writer", type: "agent", label: "Writer", model: "Atlas 5", spend: 0.04 },
];
const TOOLS: Actor[] = ["Web search", "Forge", "Main DB", "Pagebook", "Huddle"].map((label) => ({ id: `tool-${label.toLowerCase().replace(/\W+/g, "-")}`, type: "tool", label }));
const tool = (label: string) => `tool-${label.toLowerCase().replace(/\W+/g, "-")}`;

/** What the page opens on: a finished chart task, and the orchestrator planning with four calls out. */
function settled(run: AgentRun, t: number) {
  run.emit([
    { type: "reset" },
    ...[...AGENTS, ...TOOLS].map((actor): AgentEvent => ({ type: "actor", actor })),
    { type: "task.start", id: "chart-0", actor: "coder", title: "Build the pricing chart", at: t - 19_000 },
    { type: "span.start", id: "chart-0-a", from: "coder", to: tool("Main DB"), summary: "select * from plans", at: t - 18_000 },
    { type: "span.end", id: "chart-0-a", at: t - 17_095 },
    { type: "span.start", id: "chart-0-b", from: "coder", to: tool("Forge"), summary: "open PR #42", at: t - 9_000 },
    { type: "span.end", id: "chart-0-b", at: t - 8_209 },
    { type: "task.end", id: "chart-0", summary: "Opened PR #42 with the chart.", handoffTo: "writer", handoffItems: [{ id: "pr", label: "PR #42 · pricing-chart.tsx", kind: "link" }], at: t - 7_000 },
    { type: "task.start", id: "plan-0", actor: "lead", title: "Plan the pricing report", at: t - 1_500 },
    { type: "span.start", id: "plan-0-a", from: "lead", to: tool("Web search"), summary: "Compare pricing", at: t - 1_400 },
    { type: "span.end", id: "plan-0-a", at: t - 200 },
    { type: "span.start", id: "plan-0-b", from: "lead", to: "writer", summary: "Draft summary", at: t - 900 },
    { type: "span.start", id: "plan-0-c", from: "lead", to: "writer", summary: "Draft summary", at: t - 600 },
    { type: "span.start", id: "plan-0-d", from: "lead", to: "coder", summary: "Build chart", at: t - 300 },
  ]);
}

/** The rest of the story, on a loop: the plan settles, research, the chart, the draft. Returns a stop function. */
function play(run: AgentRun): () => void {
  const timers: ReturnType<typeof setTimeout>[] = [];
  const at = (ms: number, events: () => AgentEvent[]) => void timers.push(setTimeout(() => run.emit(events()), ms));
  const spend = (id: string, by: number): AgentEvent => {
    const a = run.getSnapshot().actors.find((x) => x.id === id);
    return { type: "actor", actor: { ...(a as Actor), spend: Math.round(((a?.spend ?? 0) + by) * 100) / 100 } };
  };
  const call = (ms: number, id: string, from: string, to: string, summary: string, dur: number, fail = false) => {
    at(ms, () => [{ type: "span.start", id, from, to, summary }, spend(from, 0.01)]);
    at(ms + dur, () => [{ type: "span.end", id, outcome: fail ? "failure" : "success", error: fail ? "Timed out after 30s" : undefined }]);
  };
  let loop = 0;
  const cycle = (base: number) => {
    const n = loop;
    const k = (s: string) => `${s}-${n}`;
    if (n > 0) {
      at(base, () => [{ type: "task.start", id: k("plan"), actor: "lead", title: "Plan the pricing report" }]);
      call(base + 200, k("plan-a"), "lead", tool("Web search"), "Compare pricing", 1200);
      call(base + 900, k("plan-b"), "lead", "writer", "Draft summary", 2600);
      call(base + 1400, k("plan-d"), "lead", "coder", "Build chart", 1900, true);
    } else {
      at(base + 2500, () => [{ type: "span.end", id: "plan-0-b" }, spend("lead", 0.01)]);
      at(base + 3100, () => [{ type: "span.end", id: "plan-0-d", outcome: "failure", error: "Coder is busy" }]);
      at(base + 3800, () => [{ type: "span.end", id: "plan-0-c" }, spend("lead", 0.01)]);
    }
    const planEnd = base + 6000;
    at(planEnd, () => [{ type: "task.end", id: n ? k("plan") : "plan-0", summary: "Split the report into research, a chart and a summary.", handoffTo: "researcher" }]);
    const r = planEnd + 600;
    at(r, () => [{ type: "task.start", id: k("research"), actor: "researcher", title: "Collect competitor pricing" }]);
    call(r + 300, k("research-a"), "researcher", tool("Web search"), "pricing plan A", 1100);
    call(r + 500, k("research-b"), "researcher", tool("Web search"), "pricing plan B", 1100);
    call(r + 900, k("research-c"), "researcher", tool("Pagebook"), "read: Competitors", 1100);
    call(r + 3200, k("research-d"), "researcher", tool("Web search"), "pricing plan B", 1500);
    call(r + 3400, k("research-e"), "researcher", tool("Web search"), "pricing plan A", 1500);
    at(r + 7000, () => [{ type: "task.end", id: k("research"), summary: "Three competitors, nine plans.", handoffTo: "coder", handoffItems: [{ id: "csv", label: "competitor-pricing.csv", kind: "file" }] }]);
    const c = r + 7600;
    at(c, () => [{ type: "task.start", id: k("chart"), actor: "coder", title: "Build the pricing chart" }]);
    call(c + 300, k("chart-a"), "coder", tool("Main DB"), "select * from plans", 900);
    call(c + 1500, k("chart-b"), "coder", tool("Forge"), "open PR #42", 1300, n % 2 === 0);
    call(c + 3200, k("chart-c"), "coder", tool("Forge"), "open PR #42", 800);
    at(c + 6000, () => [{ type: "task.end", id: k("chart"), summary: "Opened PR #42 with the chart.", handoffTo: "writer", handoffItems: [{ id: "pr", label: "PR #42 · pricing-chart.tsx", kind: "link" }] }]);
    const w = c + 6600;
    at(w, () => [{ type: "task.start", id: k("draft"), actor: "writer", title: "Draft the summary" }]);
    call(w + 300, k("draft-a"), "writer", tool("Pagebook"), "write: Report draft", 1200);
    call(w + 1800, k("draft-b"), "writer", tool("Pagebook"), "write: Report draft", 1300);
    at(w + 5000, () => [{ type: "task.end", id: k("draft"), summary: "The summary is in Pagebook, ready to post." }]);
    loop += 1;
    timers.push(setTimeout(() => cycle(0), w + 8000 - base));
  };
  cycle(0);
  return () => timers.forEach(clearTimeout);
}

type CardView = "running" | "review" | "done";

/** Which task the agent card shows for each control value. */
function pickTask(snap: AgentSnapshot, view: CardView): { task?: string; approval?: Approval } {
  const pending = snap.approvals.filter((a) => !a.decision && a.task);
  const blocked = new Set(pending.map((a) => a.task));
  const newest = <T extends { startedAt: number }>(xs: T[]) => xs.reduce<T | undefined>((b, x) => (!b || x.startedAt >= b.startedAt ? x : b), undefined);
  if (view === "review" && pending.length) {
    const approval = pending[pending.length - 1] as Approval;
    return { task: approval.task, approval };
  }
  if (view === "done") {
    const ended = snap.tasks.filter((t) => t.endedAt !== undefined);
    const last = ended.reduce<(typeof ended)[number] | undefined>((b, x) => (!b || (x.endedAt ?? 0) >= (b.endedAt ?? 0) ? x : b), undefined);
    if (last) return { task: last.id };
  }
  return { task: (newest(snap.tasks.filter((t) => !t.outcome && !blocked.has(t.id))) ?? newest(snap.tasks))?.id };
}

const POST_DETAIL = "Hi team 👋 The pricing comparison is ready.\nPlan A $8 · Plan B $6.99 · Plan C $7.75 per seat.\nFull report: docs.example.com/pricing-report";

const PANEL = "overflow-y-auto overscroll-contain rounded-xl bg-background px-5 pb-8 shadow-[0_0_0_1px_var(--border)]";

export default function TaskDetailExample() {
  const drawer = useDrawerState();
  const [sheet, setSheet] = useState(false);

  const [card, setCard] = useState(CARD);
  const [cardActivity, setCardActivity] = useState(CARD_ACTIVITY);
  const cardScroller = useRef<HTMLDivElement>(null);

  // First paint: the settled run; then the story plays on a loop and the clock ticks. Its events carry times, so it
  // is built after mount (before the browser paints) and the server render matches.
  const [run] = useState(() => createAgentRun({ initial: { actors: [...AGENTS, ...TOOLS] } }));
  const [view, setView] = useState<CardView>("running");
  const [following, setFollowing] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  useLayoutEffect(() => {
    const t = Date.now();
    settled(run, t);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(t);
  }, [run]);
  const agentScroller = useRef<HTMLDivElement>(null);
  const snap = useAgentSnapshot(run) as AgentSnapshot;

  useEffect(() => {
    const stop = play(run);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      stop();
      clearInterval(tick);
    };
  }, [run]);

  const askForApproval = () => {
    const id = `post-${Date.now()}`;
    const writer = run.getSnapshot().actors.find((a) => a.id === "writer") as Actor;
    run.emit([
      { type: "actor", actor: { ...writer, spend: 0.12 } },
      { type: "task.start", id, actor: "writer", title: "Post to #pricing" },
      { type: "approval.request", id: `${id}-ok`, actor: "writer", task: id, title: "Post the pricing report to #pricing", detail: POST_DETAIL },
    ]);
    setView("review");
  };
  const decide = (a: Approval, approved: boolean) => {
    run.emit({ type: "approval.resolve", id: a.id, decision: approved ? "approved" : "denied" });
    if (!a.task) return;
    const task = a.task;
    if (!approved) {
      run.emit({ type: "task.end", id: task, outcome: "failure", summary: "You denied the post." });
      return;
    }
    run.emit({ type: "span.start", id: `${task}-s`, from: "writer", to: tool("Huddle"), summary: "post #pricing" });
    setTimeout(() => run.emit([{ type: "span.end", id: `${task}-s` }, { type: "task.end", id: task, summary: "Posted the pricing report to #pricing." }]), 1600);
  };

  const pick = pickTask(snap, view);
  const agent = agentDetailProps({
    snap,
    task: pick.task,
    approval: pick.approval,
    // Until the clock is read the run has no tasks, so no time is shown.
    now: now ?? 0,
    onApprove: (a) => decide(a, true),
    onDeny: (a) => decide(a, false),
    onRetry: (t) => {
      const id = `${t.id}-retry-${run.getSnapshot().tasks.length}`;
      run.emit({ type: "task.start", id, actor: t.actor, title: t.title });
      setView("running");
    },
    following,
    onFollow: setFollowing,
  });

  return (
    <>
      <div className="flex flex-col gap-8 py-2">
        <div className={`relative h-[640px] sm:px-8 ${PANEL}`}>
          <TaskDrawer {...drawer} onExpand={() => setSheet(true)} />
        </div>

        <div className="flex flex-col gap-3">
          <div ref={cardScroller} className={`h-[560px] sm:px-7 ${PANEL}`}>
            <TaskDetail
              card={card}
              people={BILLING_PEOPLE}
              columns={COLUMNS}
              boardTitle="Invoicing revamp"
              description="Pull metered usage from the metering service at close and turn it into line items, grouped by product with tiered prices."
              checklist={CHECKLIST}
              activity={cardActivity}
              comments={<p className="text-[13.5px] text-muted-foreground">Comments are a slot: pass any thread component.</p>}
              commentsCount={2}
              onMove={(col) => {
                setCard((c) => ({ ...c, column: col.id }));
                setCardActivity((a) => [{ id: `m${a.length}`, who: "You", icon: <PersonGlyph />, text: `moved INV-171 to ${col.title}`, at: NOW }, ...a]);
              }}
              onAssign={() => {
                const next = BILLING_PEOPLE.find((p) => p.id !== card.assignee) ?? BILLING_PEOPLE[0];
                setCard((c) => ({ ...c, assignee: next?.id }));
                setCardActivity((a) => [{ id: `s${a.length}`, who: "You", icon: <PersonGlyph />, text: `assigned ${next?.name}`, at: NOW }, ...a]);
              }}
              link="https://example.com/billing/INV-171"
              scrollContainer={cardScroller}
              now={NOW}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div ref={agentScroller} className={`h-[560px] sm:px-7 ${PANEL}`}>
            <TaskDetail {...agent} boardTitle="Pricing launch" scrollContainer={agentScroller} />
          </div>
        </div>
      </div>

      <DetailSheet open={sheet} onOpenChange={setSheet} label="Task">
        {({ close }) => <TaskDrawer {...drawer} trailing={<DetailSheetClose onClick={close} />} />}
      </DetailSheet>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Agent card">
            <SegmentedControl
              aria-label="Agent card"
              size="sm"
              value={view}
              onValueChange={(v) => setView(v as CardView)}
              options={[
                { value: "running", label: "Running" },
                { value: "review", label: "Needs review" },
                { value: "done", label: "Done" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setSheet(true)}>
              Open in sheet
            </Button>
            <Button variant="secondary" size="sm" onClick={askForApproval}>
              Ask for approval
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

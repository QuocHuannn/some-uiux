"use client";

/**
 * The task page: every field edits in place (Task Detail's drawer body), a rich-text description whose links open and
 * whose [[LKR-45]] chips open that task, subtasks that tick and reorder, and a thread where @Planner answers with the
 * tasks it read. The same body opens in the Board's side sheet.
 */
import { useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { TaskDrawer, type DrawerStatusOption, type DrawerSubtask, type TaskDrawerProps } from "@/components/ui/some-uiux/blocks/kanban/task-drawer";
import type { DetailActivity, DetailPriority } from "@/components/ui/some-uiux/blocks/kanban/task-detail-utils";
import { RichEditor, type RichChipItem } from "@/components/ui/some-uiux/rich-editor/rich-editor";
import { AgentCommentThread, type CommentAuthor, type CommentData } from "@/components/ui/some-uiux/agent-comment-thread/agent-comment-thread";
import { RelatedLinks, type RelatedLinksGroup } from "@/components/ui/some-uiux/related-links";
import { LABELS, ME, NOW, STAGES, type Stage, type Task } from "./projects-app-data";
import { hrefOf, Panel, RouteLink, StageIcon, linkAction, useApp } from "./projects-app-parts";
import { byRank, formatDay, fromHash, milestoneInfo, milestoneOf, nameOf, pause, plural, projectOf, scriptPlannerReply, stageTitle } from "./projects-app-utils";

const KIND: Partial<Record<Stage, DrawerStatusOption["kind"]>> = { todo: "todo", "in-progress": "progress", "in-review": "review", done: "done" };
const STATUS_OPTIONS: DrawerStatusOption[] = STAGES.map((s) => ({ value: s.id, label: s.title, kind: KIND[s.id], icon: s.id === "blocked" ? <StageIcon stage="blocked" /> : undefined }));
const TASK_REF = /\[\[([A-Z]+-\d+)\]\]/;

/** The description as text with live links: [text](url) opens (a #/ route in the app), [[LKR-45]] is a chip that opens that task. */
export function RichText({ text, tasks }: { text: string; tasks: Task[] }) {
  return (
    <>
      {text.split(/\n{2,}/).map((para, p) => (
        <p key={p} className="mb-2 last:mb-0">
          {para.split(/(\[\[[A-Z]+-\d+\]\]|\[[^\]]+\]\([^)]+\))/).map((part, i) => {
            const ref = TASK_REF.exec(part);
            if (ref) {
              const t = tasks.find((x) => x.id === ref[1]);
              return (
                <a
                  key={i}
                  href={hrefOf({ screen: "task", id: ref[1] })}
                  title={t?.title}
                  className="mx-0.5 inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-px align-baseline text-[12.5px] font-medium text-foreground no-underline! hover:bg-[color-mix(in_srgb,var(--foreground)_10%,var(--muted))]"
                >
                  {t && <StageIcon stage={t.stage} className="size-3" />}
                  <span className="font-mono text-[11.5px]">{ref[1]}</span>
                  {t && <span className="max-w-48 truncate font-normal">{t.title}</span>}
                </a>
              );
            }
            const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
            if (link)
              return (
                <a key={i} href={link[2]} {...(link[2]!.startsWith("#") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
                  {link[1]}
                </a>
              );
            return part;
          })}
        </p>
      ))}
    </>
  );
}

/** The description editor: Rich Editor with [[ to link a task. Done keeps it, Cancel or Escape drops the edit. */
function DescriptionEditor({ value, onDone, tasks, onOpenTask }: { value: string; onDone: (v: string) => void; tasks: Task[]; onOpenTask: (id: string) => void }) {
  const [draft, setDraft] = useState(value);
  const item = (t: Task): RichChipItem => ({ id: t.id, label: t.title, kind: "task", href: hrefOf({ screen: "task", id: t.id }) });
  return (
    <div
      className="flex flex-col gap-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onDone(value);
        }
      }}
    >
      <RichEditor
        defaultValue={value}
        onChange={(v) => setDraft(v as string)}
        aria-label="Description"
        footer={false}
        dragHandle={false}
        slash={false}
        minHeight="7rem"
        exclude={["image", "table", "align", "callout", "codeBlock"]}
        onOpenLink={(url) => {
          const r = url.startsWith("#") ? fromHash(url) : null;
          if (!r) return false;
          if (r.screen === "task" && r.id) onOpenTask(r.id);
        }}
        refs={{
          search: (q) =>
            tasks
              .filter((t) => `${t.id} ${t.title}`.toLowerCase().includes(q.toLowerCase()))
              .slice(0, 8)
              .map(item),
          serialize: (r) => `[[${r.id}]]`,
          parse: {
            pattern: TASK_REF,
            toItem: (m) => {
              const t = tasks.find((x) => x.id === m[1]);
              return t ? item(t) : null;
            },
          },
          onOpen: (r) => onOpenTask(r.id),
        }}
        placeholder="What it is, why, and links. Type [[ to link a task."
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="xs" onClick={() => onDone(value)}>
          Cancel
        </Button>
        <Button size="xs" onClick={() => onDone(draft.trim())}>
          Done
        </Button>
      </div>
    </div>
  );
}

/** The task's thread. Mention @Planner and it answers with the tasks it read. */
export function TaskThread({ task }: { task: Task }) {
  const { tasks, authors, comment, named } = useApp();
  const [writing, setWriting] = useState<CommentData | null>(null);
  const all = [...authors.people, ...authors.agents];
  const authorOf = (id: string): CommentAuthor => all.find((a) => a.id === id) ?? { id, name: nameOf(id) };
  const comments: CommentData[] = [
    ...(task.thread ?? []).map((c) => ({
      id: c.id,
      author: authorOf(c.author),
      body: c.body,
      at: c.at,
      time: c.time,
      sources: c.sources?.map((id, i) => ({ n: i + 1, title: `${id} ${tasks.find((t) => t.id === id)?.title ?? ""}`, href: hrefOf({ screen: "task", id }), meta: stageTitle(tasks.find((t) => t.id === id)?.stage ?? "todo") })),
    })),
    ...(writing ? [writing] : []),
  ];

  const ask = async (agent: CommentAuthor, signal: AbortSignal) => {
    const read = (task.after?.length ?? 0) + tasks.filter((t) => t.after?.includes(task.id)).length + 1;
    setWriting({ id: "writing", author: agent, body: "", streaming: true, status: `Reading ${plural(read, "task")}` });
    try {
      await pause(1100, signal);
    } catch {
      setWriting(null);
      return;
    }
    // The reply reads the task as it was asked about: a scripted stand-in for your agent endpoint.
    const reply = scriptPlannerReply(task, tasks);
    setWriting(null);
    comment(task, reply.body, agent.id, reply.sources);
  };

  if (comments.length === 0) return <StartThread onSend={(body) => {
    // Mentions are stored as @[Name](id), as the thread stores them; a mentioned agent answers.
    let stored = body;
    for (const a of all) stored = stored.replace(new RegExp(`@${a.name}\\b`, "g"), `@[${a.name}](${a.id})`);
    comment(task, stored);
    const agent = authors.agents.find((a) => stored.includes(`](${a.id})`));
    if (agent) void ask(agent, new AbortController().signal);
  }} />;

  return (
    <AgentCommentThread
      aria-label={named(`${task.id} thread`)}
      comments={comments}
      me={ME}
      people={authors.people}
      agents={authors.agents}
      keep={4}
      onReply={(body) => comment(task, body)}
      onAsk={(agent, _body, signal) => void ask(agent, signal)}
      onStop={() => setWriting(null)}
    />
  );
}

/** The first comment of an empty thread: a plain box, then the thread takes over. */
function StartThread({ onSend }: { onSend: (body: string) => void }) {
  const [draft, setDraft] = useState("");
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft("");
  };
  return (
    <div className="flex flex-col gap-1.5 rounded-xl bg-card px-3 pt-2.5 pb-2 ring-1 ring-foreground/12 focus-within:ring-foreground/40">
      <textarea
        rows={2}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            send();
          }
        }}
        placeholder="Start the thread. @Planner answers with the tasks it read."
        aria-label="Start the thread"
        className="w-full resize-none bg-transparent text-[13.5px] leading-5 text-foreground outline-none placeholder:text-muted-foreground"
      />
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setDraft((d) => `${d}${d && !/\s$/.test(d) ? " " : ""}@Planner `)} className="rounded-md px-1.5 py-0.5 text-[12.5px] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          @Planner
        </button>
        <span className="ml-auto hidden text-[11.5px] text-muted-foreground sm:inline">⌘ Enter</span>
        <Button size="sm" disabled={!draft.trim()} onClick={send}>
          Send
        </Button>
      </div>
    </div>
  );
}

/** Everything Task Detail's drawer body needs for one task, wired to the shared state. */
export function useDrawerProps(task: Task): TaskDrawerProps {
  const { tasks, people, update, go, compact } = useApp();
  const project = projectOf(task.project);
  const milestone = milestoneOf(task.milestone);
  const blocks = tasks.filter((t) => t.after?.includes(task.id));
  const blockedBy = (task.after ?? []).map((id) => tasks.find((t) => t.id === id)).filter((t): t is Task => !!t);
  const link = (t: Task) => ({ id: t.id, keyText: t.id, title: t.title, onOpen: () => go({ screen: "task", id: t.id }) });
  const activity: DetailActivity[] = [
    ...(task.events ?? []).map((e) => ({ id: e.id, who: nameOf(e.who), text: e.text, at: e.at, person: people.find((p) => p.id === e.who) })),
    { id: "created", who: nameOf(task.owner ?? ME), text: "created the task", at: NOW - 21 * 86_400_000 },
  ];
  return {
    keyText: task.id,
    project: compact ? (milestone?.title ?? "") : `${project?.name ?? ""} · ${milestone?.title ?? ""}`,
    title: task.title,
    onTitleChange: (title) => update(task.id, { title }, "renamed it"),
    rows: {
      status: { value: task.stage, options: STATUS_OPTIONS, onChange: (v) => update(task.id, { stage: v as Stage }, `moved it to ${stageTitle(v as Stage)}`) },
      priority: { value: task.priority as DetailPriority | "none", onChange: (v) => update(task.id, { priority: v }, `set the priority to ${v === "none" ? "none" : v}`) },
      assignee: { value: task.owner, people, onChange: (id) => update(task.id, { owner: id }, id ? `gave it to ${nameOf(id)}` : "took the owner off") },
      labels: { value: task.labels, options: LABELS.map((l) => ({ text: l })), onChange: (ls) => update(task.id, { labels: ls.map((l) => l.text) }, "changed the labels") },
      due: { value: task.due, onChange: (v) => v && update(task.id, { due: v < task.start ? task.start : v }, `set the due date to ${formatDay(v)}`) },
      blocks: blocks.map(link),
      blockedBy: blockedBy.map(link),
    },
    description: task.description ? <RichText text={task.description} tasks={tasks} /> : undefined,
    descriptionText: task.description ?? "",
    onDescriptionChange: (description) => update(task.id, { description }, "edited the description"),
    descriptionEditor: ({ value, onDone }) => <DescriptionEditor value={value} onDone={onDone} tasks={tasks} onOpenTask={(id) => go({ screen: "task", id })} />,
    subtasks: task.subtasks,
    onSubtasksChange: (subtasks: DrawerSubtask[]) => update(task.id, { subtasks: subtasks.map((s) => ({ id: s.id, title: s.title, done: s.done, assignee: s.assignee })) }),
    onSubtasksReorder: (subtasks: DrawerSubtask[]) => update(task.id, { subtasks: subtasks.map((s) => ({ id: s.id, title: s.title, done: s.done, assignee: s.assignee })) }, "reordered the subtasks"),
    people,
    activity,
    commentBox: <TaskThread task={task} />,
    onCopyLink: () => void navigator.clipboard?.writeText(`${window.location.href.split("#")[0]}${hrefOf({ screen: "task", id: task.id })}`).catch(() => {}),
    now: NOW,
  };
}

function Rail({ task }: { task: Task }) {
  const { tasks, go } = useApp();
  const item = (t: Task) => ({ id: t.id, key: t.id, title: t.title, href: hrefOf({ screen: "task", id: t.id }), status: <StageIcon stage={t.stage} />, statusLabel: stageTitle(t.stage), done: t.stage === "done" });
  const blocks = tasks.filter((t) => t.after?.includes(task.id));
  const blockedBy = (task.after ?? []).map((id) => tasks.find((t) => t.id === id)).filter((t): t is Task => !!t);
  const same = tasks.filter((t) => t.milestone === task.milestone && t.id !== task.id && t.stage !== "done").sort(byRank);
  const groups: RelatedLinksGroup[] = [
    { id: "blocks", label: "Blocks", tone: "attention" as const, items: blocks.map(item) },
    { id: "blocked", label: "Blocked by", tone: "attention" as const, items: blockedBy.map(item) },
    { id: "same", label: "Same milestone", items: same.map(item), limit: 4 },
  ].filter((g) => g.items.length);
  const m = milestoneInfo(task.project, tasks).find((x) => x.id === task.milestone);
  return (
    <aside aria-label="Linked tasks" className="flex min-w-0 flex-col gap-4">
      {groups.length > 0 && (
        <div className="rounded-2xl border border-border bg-card px-4 py-3 shadow-xs">
          <RelatedLinks
            heading="Linked tasks"
            headingLevel={2}
            readOnly
            groups={groups}
            onOpen={(it, _g, e) => {
              e.preventDefault();
              go({ screen: "task", id: it.id });
            }}
          />
        </div>
      )}
      {m && (
        <Panel title="In this milestone" bodyClassName="flex flex-col gap-1 px-4 py-3 text-[13px]">
          <p>
            <span className="font-medium">{m.title}</span>
            <span className="text-muted-foreground">
              {" "}
              · due {formatDay(m.due)} · {m.open} of {m.total} open
            </span>
          </p>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${m.done} of ${m.total} done`}>
            <div className="h-full rounded-full bg-foreground/70" style={{ width: `${m.total ? (m.done / m.total) * 100 : 0}%` }} />
          </div>
          <RouteLink to={{ screen: "list", id: task.project, q: `milestone:${task.milestone}` }} className={cn(linkAction, "-mx-1.5 mt-1 self-start font-medium text-foreground")}>
            See them in the List
          </RouteLink>
        </Panel>
      )}
    </aside>
  );
}

export function TaskScreen({ task }: { task: Task }) {
  const drawer = useDrawerProps(task);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-background px-5 shadow-xs sm:px-8">
        {/* The page opens at the title, so the drawer's sticky header stays in the flow here. */}
        <TaskDrawer {...drawer} className="[&>header]:static [&>header]:border-b-0" />
      </div>
      <Rail task={task} />
    </div>
  );
}

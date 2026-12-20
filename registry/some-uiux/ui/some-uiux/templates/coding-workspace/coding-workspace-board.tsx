"use client";

/**
 * Board: every task across the repositories in four columns, dragged by pointer, touch or keyboard (the Kanban
 * Board block), filtered by repository, grouped by status or by who owns it. A drop changes the task everywhere
 * and can be undone from the toast; a card opens the task sheet.
 */
import { useRef, useState } from "react";
import { KanbanBoard, type KanbanCard, type KanbanColumn, type KanbanMove, type KanbanPerson } from "@/components/ui/some-uiux/blocks/kanban/kanban-board";
import { Select } from "@/components/ui/some-uiux/select";
import { ACTORS, REPO_BY_ID, REPOS, STATUS_TITLE, STATUSES, TASK_PREFIX, type RepoId, type Task, type TaskStatus } from "./coding-workspace-data";
import { agentIcon, PriorityMark, StatusIcon, useWorkspace } from "./coding-workspace-parts";

const COLUMNS: KanbanColumn[] = STATUSES.map((s) => ({ id: s.id, title: s.title, icon: <StatusIcon status={s.id} />, locked: false, addLabel: "Add task" }));
const PEOPLE: KanbanPerson[] = ACTORS.map((a) => (a.kind === "agent" ? { id: a.id, name: a.name, kind: "agent", model: a.model, icon: agentIcon(a.id) } : { id: a.id, name: a.name, kind: "person" }));

export function BoardScreen() {
  const { tasks, setTasks, openTask, named } = useWorkspace();
  const [repo, setRepo] = useState<RepoId | "all">("all");
  const lastMove = useRef<KanbanMove | null>(null);

  const visible = repo === "all" ? tasks : tasks.filter((t) => t.repo === repo);
  const cards: KanbanCard[] = visible.map((t) => ({
    id: t.id,
    key: t.id,
    column: t.status,
    title: t.title,
    labels: [{ text: REPO_BY_ID[t.repo].name.replace("marlow-", ""), icon: <PriorityMark priority={t.priority} /> }],
    assignee: t.assignee,
    checklist: { done: t.criteria.filter((x) => x.done).length, total: t.criteria.length },
    state: t.waiting ? "blocked" : t.status === "running" ? "busy" : undefined,
  }));

  // Hidden cards (another repository) keep their places; the visible ones take the new order and columns.
  const onCardsChange = (next: KanbanCard[]) => {
    const order = new Map(next.map((card, i) => [card.id, { card, i }]));
    const shown = tasks.filter((t) => order.has(t.id)).sort((a, b) => order.get(a.id)!.i - order.get(b.id)!.i);
    let k = 0;
    const merged: Task[] = tasks.map((t) => {
      if (!order.has(t.id)) return t;
      const src = shown[k++]!;
      const card = order.get(src.id)!.card;
      const status = card.column as TaskStatus;
      const moved = status !== src.status;
      return moved
        ? { ...src, status, assignee: card.assignee, updated: 0, waiting: undefined, started: status === "running" ? src.started ?? 0 : undefined }
        : { ...src, assignee: card.assignee };
    });
    const mv = lastMove.current;
    lastMove.current = null;
    const message = mv ? (mv.from !== mv.to ? `${mv.card.id} moved to ${STATUS_TITLE[mv.to as TaskStatus]}` : mv.assignee !== undefined ? `${mv.card.id} given to ${ACTORS.find((a) => a.id === mv.assignee)?.name ?? "nobody"}` : `${mv.card.id} moved`) : "Board changed";
    setTasks(merged, message);
  };

  const add = (column: string, title: string) => {
    const r = repo === "all" ? "api" : repo;
    const top = Math.max(0, ...tasks.filter((t) => t.repo === r).map((t) => Number(t.id.split("-")[1]) || 0));
    const task: Task = { id: `${TASK_PREFIX[r]}-${top + 1}`, repo: r, title, status: column as TaskStatus, priority: "normal", criteria: [], updated: 0 };
    setTasks([...tasks, task], `${task.id} added to ${STATUS_TITLE[task.status]}`);
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Board</h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {visible.length} tasks {repo === "all" ? `across ${REPOS.length} repositories` : `in ${REPO_BY_ID[repo].name}`}. Drag a card, or focus it and press Space, then the arrow keys.
          </p>
        </div>
        <Select
          size="sm"
          aria-label="Repository"
          value={repo}
          onChange={(e) => setRepo(e.target.value as RepoId | "all")}
          options={[{ value: "all", label: "All repositories" }, ...REPOS.map((r) => ({ value: r.id, label: r.name }))]}
          className="w-48"
        />
      </header>
      <KanbanBoard
        aria-label={named("Task board")}
        columns={COLUMNS}
        people={PEOPLE}
        cards={cards}
        onMove={(m) => {
          lastMove.current = m;
        }}
        onCardsChange={onCardsChange}
        onCardOpen={(card) => openTask(card.id)}
        onAddCard={add}
        columnMinWidth={232}
        className="min-w-0"
      />
    </div>
  );
}

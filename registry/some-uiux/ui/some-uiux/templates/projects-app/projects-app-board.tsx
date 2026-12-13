"use client";

/** The Board: five stages with drag and drop by pointer, touch or keyboard, Undo on a move, filters by milestone and owner, rows per person, and a side sheet to edit a card in place. */
import { useMemo, useRef, useState } from "react";
import { KanbanBoard, type KanbanCard, type KanbanColumn, type KanbanMove } from "@/components/ui/some-uiux/blocks/kanban/kanban-board";
import { TaskDrawer } from "@/components/ui/some-uiux/blocks/kanban/task-drawer";
import { DetailSheet, DetailSheetClose } from "@/components/ui/some-uiux/blocks/kanban/detail-sheet";
import { FilterChips, type FilterField, type FilterValue } from "@/components/ui/some-uiux/filter-chips";
import { STAGES, TODAY, type Project, type Stage, type Task } from "./projects-app-data";
import { PriorityIcon, StageIcon, useApp } from "./projects-app-parts";
import { ProjectHeader } from "./projects-app-project";
import { useDrawerProps } from "./projects-app-task";
import { byRank, milestoneInfo, milestonesOf, nameOf, nextId, stageTitle } from "./projects-app-utils";

const COLUMNS: KanbanColumn[] = STAGES.map((s) => ({ id: s.id, title: s.title, icon: <StageIcon stage={s.id} />, addLabel: "Add task" }));

function Sheet({ task, onClose }: { task: Task; onClose: () => void }) {
  const { go } = useApp();
  const drawer = useDrawerProps(task);
  return <TaskDrawer {...drawer} onExpand={() => go({ screen: "task", id: task.id })} trailing={<DetailSheetClose onClick={onClose} />} />;
}

export function BoardScreen({ project }: { project: Project }) {
  const { tasks, people, reorder, create, named, compact } = useApp();
  const [filter, setFilter] = useState<FilterValue>({});
  const [open, setOpen] = useState<string | null>(null);
  const lastMove = useRef<KanbanMove | null>(null);

  const fields: FilterField[] = useMemo(
    () => [
      { id: "milestone", label: "Milestone", plural: "milestones", options: milestonesOf(project.id).map((m) => ({ value: m.id, label: m.title })) },
      { id: "owner", label: "Owner", plural: "people", options: people.map((p) => ({ value: p.id, label: p.name, avatar: p.avatar })) },
    ],
    [project.id, people],
  );

  const own = tasks.filter((t) => t.project === project.id).sort(byRank);
  const visible = own.filter((t) => (!filter.milestone?.length || filter.milestone.includes(t.milestone)) && (!filter.owner?.length || (t.owner && filter.owner.includes(t.owner))));
  const titles = new Map(milestonesOf(project.id).map((m) => [m.id, m.title]));
  const cards: KanbanCard[] = visible.map((t) => ({
    id: t.id,
    column: t.stage,
    key: t.id,
    title: t.title,
    labels: [{ text: titles.get(t.milestone) ?? "", icon: <PriorityIcon priority={t.priority} /> }],
    assignee: t.owner,
    due: t.due,
    checklist: t.subtasks?.length ? { done: t.subtasks.filter((s) => s.done).length, total: t.subtasks.length } : undefined,
  }));
  const sheetTask = open ? tasks.find((t) => t.id === open) : undefined;

  const onCardsChange = (next: KanbanCard[]) => {
    // The visible cards in their new order take the ranks they held between them, so hidden cards keep their places.
    const slots = visible.map((t) => t.rank).sort((a, b) => a - b);
    const byId = new Map(next.map((c, i) => [c.id, { card: c, rank: slots[i] ?? i }]));
    const changed: { id: string; patch: Partial<Task> }[] = [];
    const updated = tasks.map((t) => {
      const n = byId.get(t.id);
      if (!n) return t;
      const patch: Partial<Task> = {};
      if (n.card.column !== t.stage) patch.stage = n.card.column as Stage;
      if (n.card.assignee !== t.owner) patch.owner = n.card.assignee;
      if (Object.keys(patch).length) changed.push({ id: t.id, patch });
      return { ...t, ...patch, rank: n.rank };
    });
    const mv = lastMove.current;
    lastMove.current = null;
    const message = mv
      ? mv.from !== mv.to
        ? `${mv.card.id} moved to ${stageTitle(mv.to as Stage)}`
        : mv.assignee !== undefined
          ? `${mv.card.id} given to ${nameOf(mv.assignee ?? undefined)}`
          : `${mv.card.id} moved`
      : "Board changed";
    if (mv && !changed.some((c) => c.id === mv.card.id)) changed.push({ id: mv.card.id, patch: { rank: byId.get(mv.card.id)?.rank } });
    reorder(updated, message, changed);
  };

  const add = (column: string, title: string) => {
    const m = milestoneInfo(project.id, tasks).find((x) => x.id === filter.milestone?.[0]) ?? milestoneInfo(project.id, tasks).find((x) => x.state === "active" || x.state === "late");
    create({
      id: nextId(project.id, tasks),
      project: project.id,
      milestone: m?.id ?? milestonesOf(project.id)[0]!.id,
      title,
      stage: column as Stage,
      owner: filter.owner?.[0],
      priority: "medium",
      labels: [],
      start: TODAY,
      due: m && m.due > TODAY ? m.due : TODAY,
      rank: Math.max(0, ...own.filter((t) => t.stage === column).map((t) => t.rank)) + 0.5,
      events: [],
    });
  };

  return (
    <>
      <ProjectHeader project={project} tab="board" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <FilterChips aria-label={named("Board filters")} fields={fields} value={filter} onChange={setFilter} collapsed={compact ? true : "auto"} className="min-w-0 flex-1" />
      </div>
      <KanbanBoard
        aria-label={named(`${project.name} board`)}
        columns={COLUMNS}
        people={people}
        cards={cards}
        onMove={(m) => {
          lastMove.current = m;
        }}
        onCardsChange={onCardsChange}
        onCardOpen={(c) => setOpen(c.id)}
        onAddCard={add}
        columnWidth={compact ? 264 : undefined}
        columnMinWidth={232}
        className="min-w-0"
      />
      <DetailSheet open={!!sheetTask} onOpenChange={(o) => !o && setOpen(null)} label={sheetTask ? `${sheetTask.id} ${sheetTask.title}` : "Task"}>
        {({ close }) => sheetTask && <Sheet task={sheetTask} onClose={close} />}
      </DetailSheet>
    </>
  );
}

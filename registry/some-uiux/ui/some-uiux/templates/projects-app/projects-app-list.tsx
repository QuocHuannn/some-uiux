"use client";

/** The List: a filter with operators built from chips or typed as text and kept in the address, grouped by stage, owner or milestone, with rows you drag to reorder. */
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FilterChips, matchesFilter, parseFilter, printFilter, type FilterQuery } from "@/components/ui/some-uiux/filter-chips";
import { GroupedList, buildRows, type GroupedGroup } from "@/components/ui/some-uiux/grouped-list/grouped-list";
import { AGENTS, PEOPLE, TODAY, type Project, type Stage, type Task } from "./projects-app-data";
import { Face, ProjectMark, StageIcon, useApp } from "./projects-app-parts";
import { placeTask, ProjectHeader, taskRow, type TaskRow as Row } from "./projects-app-project";
import { byRank, cellOf, filterFields, milestoneOf, milestonesOf, nameOf, plural, stageTitle } from "./projects-app-utils";

type GroupBy = "stage" | "owner" | "milestone";

export function ListScreen({ project, q }: { project: Project; q: string }) {
  const { tasks, go, reorder, named, compact } = useApp();
  const fields = useMemo(() => filterFields(project.id), [project.id]);
  const parsed = useMemo(() => parseFilter(q, fields), [q, fields]);
  const query = parsed.query;
  const [groupBy, setGroupBy] = useState<GroupBy>("stage");
  const [draft, setDraft] = useState(q);
  const [shownQ, setShownQ] = useState(q);
  const [errors, setErrors] = useState<string[]>([]);
  // A new query from the chips or the address shows in the text field.
  if (q !== shownQ) {
    setShownQ(q);
    setDraft(q);
    setErrors([]);
  }

  const setQuery = (next: FilterQuery) => go({ screen: "list", id: project.id, q: printFilter(next, fields) || undefined });
  const apply = (e: FormEvent) => {
    e.preventDefault();
    const r = parseFilter(draft, fields);
    setErrors(r.errors.map((x) => `${x.token}: ${x.message}`));
    go({ screen: "list", id: project.id, q: printFilter(r.query, fields) || undefined });
  };

  const rows = tasks.filter((t) => t.project === project.id && matchesFilter(query, fields, (f) => cellOf(t, f), TODAY)).sort(byRank);
  const groups: GroupedGroup<Row>[] = useMemo(() => {
    const mk = (id: string, label: string, icon: ReactNode, list: Task[], milestone = true) => ({ id, label, icon, items: list.map((t) => taskRow(t, { milestone: milestone ? milestoneOf(t.milestone)?.title : undefined })) });
    if (groupBy === "stage") return ["in-progress", "in-review", "blocked", "todo", "done"].map((s) => mk(s, stageTitle(s as Stage), <StageIcon stage={s as Stage} />, rows.filter((t) => t.stage === s))).filter((g) => g.items.length);
    if (groupBy === "owner")
      return [...PEOPLE.map((p) => p.id), ...AGENTS.map((a) => a.id), "none"]
        .map((id) => mk(id, id === "none" ? "No owner" : nameOf(id), <Face id={id === "none" ? undefined : id} size="xs" />, rows.filter((t) => (t.owner ?? "none") === id)))
        .filter((g) => g.items.length);
    return milestonesOf(project.id)
      .map((m) => mk(m.id, m.title, <ProjectMark project={project.id} />, rows.filter((t) => t.milestone === m.id), false))
      .filter((g) => g.items.length);
  }, [rows, groupBy, project.id]);
  const height = buildRows(groups, [], false).total;

  return (
    <>
      <ProjectHeader project={project} tab="list" />
      <div className="flex flex-col gap-3">
        <FilterChips aria-label={named("List filters")} fields={fields} value={query} onChange={setQuery} collapsed={compact ? true : "auto"} />
        <form onSubmit={apply} className="flex gap-2" role="search" aria-label={named("Filter as text")}>
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="status:todo,in-progress owner:mara due<2026-12-05"
            aria-label="Filter as text"
            spellCheck={false}
            className="min-w-0 flex-1 font-mono text-[12.5px]"
            invalid={errors.length > 0}
          />
          <Button type="submit" variant="secondary">
            Apply
          </Button>
        </form>
        {errors.length > 0 && (
          <p role="alert" className="text-[12.5px] text-red-600 dark:text-red-400">
            Left out: {errors.join("; ")}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
            {plural(rows.length, "task")}
          </p>
          <SegmentedControl
            aria-label="Group by"
            size="sm"
            value={groupBy}
            onValueChange={(v) => setGroupBy(v as GroupBy)}
            options={[
              { value: "stage", label: "Stage" },
              { value: "owner", label: "Owner" },
              { value: "milestone", label: "Milestone" },
            ]}
          />
        </div>
        {groups.length ? (
          <GroupedList<Row>
            groups={groups}
            height={height}
            label={named(`${project.name} tasks by ${groupBy}`)}
            onSelect={(row) => go({ screen: "task", id: row.id })}
            reorderAcrossGroups
            onReorder={(mv) => {
              const target = groups.find((g) => g.id === mv.to)!;
              const patch: Partial<Task> =
                mv.from === mv.to ? {} : groupBy === "stage" ? { stage: mv.to as Stage } : groupBy === "owner" ? { owner: mv.to === "none" ? undefined : mv.to } : { milestone: mv.to };
              const next = placeTask(
                tasks,
                mv.item.id,
                target.items.map((r) => r.task),
                mv.index,
                patch,
              );
              const what = groupBy === "stage" ? stageTitle(mv.to as Stage) : groupBy === "owner" ? nameOf(mv.to === "none" ? undefined : mv.to) : milestoneOf(mv.to)?.title;
              reorder(next, mv.from === mv.to ? `Moved ${mv.item.id}` : `${mv.item.id} moved to ${what}`, [{ id: mv.item.id, patch: { ...patch, rank: next.find((t) => t.id === mv.item.id)!.rank } }]);
            }}
          />
        ) : (
          <div className="grid place-items-center rounded-xl border border-dashed px-6 py-12 text-center">
            <p className="text-[14px] font-medium">No task matches this filter</p>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => go({ screen: "list", id: project.id })}>
              Clear the filter
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

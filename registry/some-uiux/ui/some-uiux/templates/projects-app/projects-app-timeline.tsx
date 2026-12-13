"use client";

/** The Timeline: tasks by milestone on a day grid with their dependencies. The Planner's date move shows as ghosts at the old dates; nothing moves until you approve it. */
import { useState } from "react";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { GanttTimeline } from "@/components/ui/some-uiux/blocks/gantt/gantt-timeline";
import type { GanttOwner } from "@/components/ui/some-uiux/blocks/gantt/gantt-timeline-utils";
import { PLAN, TODAY, type Project } from "./projects-app-data";
import { useApp } from "./projects-app-parts";
import { PlanPrompt, ProjectHeader } from "./projects-app-project";
import { agentOf, byRank, formatDay, fromDay, milestoneInfo, nameOf, toDay, toGantt } from "./projects-app-utils";

export function TimelineScreen({ project }: { project: Project }) {
  const { tasks, faces, update, go, plan, decision, named, compact } = useApp();
  const [selected, setSelected] = useState<string | null>(null);
  const own = tasks.filter((t) => t.project === project.id).sort((a, b) => a.start.localeCompare(b.start) || byRank(a, b));
  const info = milestoneInfo(project.id, tasks);
  const who = (id: string | undefined): GanttOwner | undefined => (id ? (agentOf(id) ? { name: nameOf(id), kind: "agent" } : { name: nameOf(id), kind: "person", src: faces[id] }) : undefined);
  const items = toGantt(own, who);
  const start = own.reduce((a, t) => (t.start < a ? t.start : a), project.start);
  const end = own.reduce((a, t) => (t.due > a ? t.due : a), project.end);
  const pending = PLAN.project === project.id && plan.moves.length > 0 && !decision.decision;

  return (
    <>
      <ProjectHeader project={project} tab="timeline" />
      {PLAN.project === project.id && <PlanPrompt detail={compact ? "short" : "full"} />}
      <GanttTimeline
        aria-label={named(`${project.name} timeline`)}
        items={items}
        range={{ start, end: fromDay(toDay(end) + 6) }}
        today={TODAY}
        groups={info.map((m) => ({ id: m.id, title: m.title }))}
        defaultCollapsed={info.filter((m) => m.state === "done").map((m) => m.id)}
        proposal={pending ? plan.changes : undefined}
        compact={compact}
        listWidth={compact ? 132 : 320}
        dayWidth={compact ? 30 : 26}
        scrollTo={fromDay(toDay(TODAY) - (compact ? 3 : 16))}
        selected={selected}
        onSelect={setSelected}
        onOpen={(it) => go({ screen: "task", id: it.id })}
        onEscape={() => setSelected(null)}
        onItemChange={(next) => update(next.id, { start: next.start, due: next.end }, `moved it to ${formatDay(next.start)} to ${formatDay(next.end)}`)}
        onLinkCreate={(from, to) => {
          const t = tasks.find((x) => x.id === to);
          if (t && !t.after?.includes(from)) update(to, { after: [...(t.after ?? []), from] }, `made it wait on ${from}`);
        }}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted-foreground max-md:hidden">
        <span className="font-medium text-foreground">Keyboard</span>
        {(
          [
            [["←", "→"], "Move a day"],
            [["Shift", "→"], "Longer"],
            [["Enter"], "Open the task"],
            [["D"], "Link a dependency"],
          ] as [string[], string][]
        ).map(([keys, label]) => (
          <span key={label} className="flex items-center gap-1.5">
            {keys.map((k) => (
              <Kbd key={k} size="sm">
                {k}
              </Kbd>
            ))}
            {label}
          </span>
        ))}
      </div>
    </>
  );
}

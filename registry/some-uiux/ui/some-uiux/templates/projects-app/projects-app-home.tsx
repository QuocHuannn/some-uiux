"use client";

/** Home (every project and what the agents have ready) and Team (roles per project, who carries what, what each agent does). */
import { useState } from "react";
import { SparkGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Progress } from "@/components/ui/some-uiux/progress";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { StatStrip } from "@/components/ui/some-uiux/live-metrics/stat-strip";
import { MemberRolesTable, type MemberRow } from "@/components/ui/some-uiux/member-roles-table/member-roles-table";
import { AGENTS, PEOPLE, PLAN, PROJECTS, ROLES, TODAY, type Project } from "./projects-app-data";
import { Face, hrefOf, Panel, ProjectMark, RouteLink, TaskKey, useApp } from "./projects-app-parts";
import { formatDay, HEALTH, isOpen, nameOf, nextMilestone, planTitle, plural, projectOf, projectStats, scriptStandup, word, type Route } from "./projects-app-utils";

const DATE = new Date(`${TODAY}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/* ── Home ── */

interface ProjectRow {
  project: Project;
  progress: number;
  next?: { title: string; due: string };
  open: number;
}

export function HomeScreen() {
  const { tasks, issues, plan, decision, go, named } = useApp();
  const rows: ProjectRow[] = PROJECTS.map((p) => {
    const s = projectStats(p.id, tasks);
    const n = nextMilestone(p.id, tasks);
    return { project: p, progress: s.progress, next: n ? { title: n.title, due: n.due } : undefined, open: s.open };
  });
  const open = tasks.filter(isOpen).length;
  const late = tasks.filter((t) => isOpen(t) && t.due < TODAY).sort((a, b) => a.due.localeCompare(b.due));
  const move = plan.moves.length > 0 && !decision.decision ? 1 : 0;
  const launch = PROJECTS.filter((p) => p.end >= TODAY).sort((a, b) => a.end.localeCompare(b.end))[0];

  const columns: DataColumn<ProjectRow>[] = [
    {
      id: "project",
      header: "Project",
      accessor: (r) => r.project.name,
      cell: (r) => (
        <RouteLink to={{ screen: "project", id: r.project.id }} className="flex items-center gap-2.5 font-medium">
          <ProjectMark project={r.project.id} size={20} />
          {r.project.name}
        </RouteLink>
      ),
    },
    {
      id: "health",
      header: "Health",
      accessor: (r) => r.project.health,
      cell: (r) => (
        <Badge tone={HEALTH[r.project.health].tone} dot size="sm">
          {HEALTH[r.project.health].label}
        </Badge>
      ),
    },
    {
      id: "done",
      header: "Done",
      accessor: (r) => r.progress,
      cell: (r) => <Progress aria-label={`${r.project.name} done`} value={Math.round(r.progress * 100)} size="sm" className="w-28" />,
    },
    { id: "next", header: "Next milestone", accessor: (r) => r.next?.due ?? "", cell: (r) => (r.next ? <span>{r.next.title} <span className="text-muted-foreground">{formatDay(r.next.due)}</span></span> : <span className="text-muted-foreground">Done</span>) },
    {
      id: "lead",
      header: "Lead",
      accessor: (r) => nameOf(r.project.lead),
      cell: (r) => (
        <span className="flex items-center gap-2">
          <Face id={r.project.lead} size="xs" />
          {nameOf(r.project.lead).split(" ")[0]}
        </span>
      ),
    },
  ];

  const lockers = scriptStandup("lockers", tasks, issues);
  const renewal = scriptStandup("renewal", tasks, issues);
  const ready: { agent: string; title: string; note: string; to: Route }[] = [
    ...(move ? [{ agent: "Planner", title: planTitle(plan), note: `${projectOf(PLAN.project)?.name}, ${plural(plan.moves.filter((m) => m.kind === "task").length, "task")} move${plan.holds ? `, ${plan.holds.title.toLowerCase()} holds` : ""}`, to: { screen: "timeline" as const, id: PLAN.project } }] : []),
    ...(issues.length ? [{ agent: "Sorter", title: `${plural(issues.length, "new issue")} triaged, waiting for approval`, note: `${word(issues.filter((i) => i.unread).length)} unread`, to: { screen: "triage" as const } }] : []),
    { agent: "Scribe", title: "Standup for Locker pickup", note: `${plural(lockers.sentences.length, "point")}, ${plural(lockers.sources.length, "task")} cited`, to: { screen: "project", id: "lockers" } },
    { agent: "Scribe", title: "Standup for Card renewal online", note: `${plural(renewal.sentences.length, "point")}, ${plural(renewal.sources.length, "task")} cited`, to: { screen: "project", id: "renewal" } },
  ];

  return (
    <>
      <header className="flex flex-col gap-1.5">
        <h1 className="text-[20px] leading-7 font-semibold tracking-[-0.01em]">Home</h1>
        <p className="text-[14px] text-muted-foreground">
          {DATE}. {word(PROJECTS.length)} projects, {open} open tasks.
        </p>
      </header>
      <StatStrip
        label={named("Every project in numbers")}
        stats={[
          { label: "Open tasks", value: open, note: `${tasks.filter((t) => t.stage === "in-progress").length} in progress` },
          { label: "Late", value: <span className={late.length ? "text-red-600 dark:text-red-400" : undefined}>{late.length}</span>, note: late[0] ? `Oldest: ${late[0].id}` : "Nothing is late", tone: late.length ? "negative" : "neutral", href: late[0] ? hrefOf({ screen: "task", id: late[0].id }) : undefined },
          { label: "Waiting on you", value: issues.length + move, note: `${issues.length} to triage${move ? ", 1 date move" : ""}`, href: hrefOf({ screen: "triage" }) },
          { label: "Next launch", value: launch ? formatDay(launch.end) : "None", note: launch?.name },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 min-[1400px]:grid-cols-[minmax(0,1fr)_340px]">
        <DataTable<ProjectRow>
          title="Projects"
          aria-label={named("Projects")}
          titleAs="h2"
          rows={rows}
          columns={columns}
          getRowId={(r) => r.project.id}
          search={false}
          controls={false}
          pageSize={false}
          onRowClick={(r) => go({ screen: "project", id: r.project.id })}
          noun={["project", "projects"]}
        />
        <Panel title="From your agents" bodyClassName="flex flex-col py-1">
          <ul className="flex flex-col">
            {ready.map((r) => (
              <li key={`${r.agent}-${r.title}`}>
                <RouteLink to={r.to} className="flex gap-3 px-4 py-2.5 hover:bg-muted/60">
                  <span aria-hidden="true" className="mt-0.5 grid size-6 flex-none place-items-center rounded-md bg-muted [&_svg]:size-3.5">
                    <SparkGlyph />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13.5px] leading-5">
                      <span className="font-medium">{r.agent}</span> · {r.title}
                    </span>
                    <span className="block truncate text-[12.5px] text-muted-foreground">{r.note}</span>
                  </span>
                </RouteLink>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

/* ── Team ── */

export function TeamScreen() {
  const { tasks, named } = useApp();
  const [members, setMembers] = useState<MemberRow[]>(() =>
    PEOPLE.map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      workspaceRole: p.role,
      lockedReason: p.id === "ana" ? "The last admin can't be changed or removed" : undefined,
      projectRoles: PROJECTS.filter((x) => x.members[p.id]).map((x) => ({ projectId: x.id, projectName: x.name, roleId: x.members[p.id]! })),
    })),
  );
  const { faces } = useApp();
  const load = PEOPLE.map((p) => ({ id: p.id, open: tasks.filter((t) => t.owner === p.id && isOpen(t)).length, late: tasks.filter((t) => t.owner === p.id && isOpen(t) && t.due < TODAY).length })).sort((a, b) => b.open - a.open);
  const max = Math.max(1, ...load.map((l) => l.open));
  const top = load[0]!;
  const open = tasks.filter(isOpen).length;
  return (
    <>
      <header className="flex max-w-2xl flex-col gap-1.5">
        <h1 className="text-[20px] leading-7 font-semibold tracking-[-0.01em]">Team</h1>
        <p className="text-[14px] leading-[22px] text-pretty text-muted-foreground">
          {word(PEOPLE.length)} people and {word(AGENTS.length).toLowerCase()} agents across {word(PROJECTS.length).toLowerCase()} projects. Roles are per project; workload counts the open tasks each person owns.
        </p>
      </header>
      <StatStrip
        label={named("Team in numbers")}
        stats={[
          { label: "People", value: PEOPLE.length, note: `${PEOPLE.filter((p) => p.role === "guest").length} guest from a branch` },
          { label: "Open tasks", value: open, note: `Across ${PROJECTS.length} projects` },
          { label: "Most on their plate", value: nameOf(top.id).split(" ")[0], note: `${plural(top.open, "open task")}` },
          { label: "Agents", value: AGENTS.length, note: "Each waits for approval" },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label={named("Members and roles")} className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card pt-4 shadow-xs">
          <div className="mb-2 px-5">
            <h2 className="text-[14px] font-semibold">Members</h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground">Workspace role, then a role in each project they are on.</p>
          </div>
          <MemberRolesTable
            members={members.map((m) => ({ ...m, avatarUrl: faces[m.id] }))}
            roles={ROLES}
            onWorkspaceRoleChange={(id, roleId) => setMembers((ms) => ms.map((m) => (m.id === id ? { ...m, workspaceRole: roleId } : m)))}
            onProjectRoleChange={(id, projectId, roleId) => setMembers((ms) => ms.map((m) => (m.id === id ? { ...m, projectRoles: m.projectRoles?.map((p) => (p.projectId === projectId ? { ...p, roleId } : p)) } : m)))}
            onRemove={(id) => setMembers((ms) => ms.filter((m) => m.id !== id))}
          />
        </section>
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Workload" aside={<span className="text-[12.5px] text-muted-foreground">Open tasks</span>} bodyClassName="flex flex-col gap-3 px-4 py-3">
            {load.map((l) => (
              <div key={l.id} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-[13px]">
                  <Face id={l.id} size="xs" />
                  <span className="min-w-0 flex-1 truncate">{nameOf(l.id)}</span>
                  {l.late > 0 && <span className="text-[12px] text-red-600 dark:text-red-400">{l.late} late</span>}
                  <span className="w-5 text-right tabular-nums">{l.open}</span>
                </div>
                <Progress aria-label={`${nameOf(l.id)}, ${l.open} open tasks`} value={l.open} max={max} size="sm" valueLabel="none" tone={l.open === max ? "warning" : "neutral"} />
              </div>
            ))}
          </Panel>
          <Panel title="Agents" bodyClassName="flex flex-col gap-3 px-4 py-3">
            {AGENTS.map((a) => {
              const owns = tasks.filter((t) => t.owner === a.id && isOpen(t));
              return (
                <div key={a.id} className="flex gap-2.5">
                  <Face id={a.id} size="sm" />
                  <div className="min-w-0 text-[13px]">
                    <p>
                      <span className="font-medium">{a.name}</span> <span className="text-muted-foreground">{a.model}</span>
                    </p>
                    <p className="text-muted-foreground">{a.does}</p>
                    {owns.length > 0 && (
                      <p className="mt-0.5 flex flex-wrap gap-1.5">
                        {owns.map((t) => (
                          <RouteLink key={t.id} to={{ screen: "task", id: t.id }} className="hover:underline">
                            <TaskKey id={t.id} />
                          </RouteLink>
                        ))}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </Panel>
        </div>
      </div>
    </>
  );
}

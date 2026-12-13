"use client";

/**
 * ProjectsAppTemplate: the project tracker of Bookwell, a made-up company that builds software for libraries, on the
 * App Shell. Eight screens on one dataset: Home, a project page led by the standup and what the agents wait on you
 * for, a Board, a List with filter operators, a Task page, a Timeline with a date move behind approval, Triage and
 * the Team. A card moved on the Board is the same row in the List, the same bar on the Timeline and the same count
 * on the project page and on Home.
 *
 * The data is in projects-app-data.ts (pass `tasks` and `issues` for yours). Every write and AI call goes to a
 * handler you pass; without one a scripted stand-in runs, so it works as installed.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import type { ApprovalDecision } from "@/lib/some-uiux/types";
import { cn } from "@/lib/some-uiux/utils";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Button } from "@/components/ui/some-uiux/button";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { COMPANY, ISSUES, ME, NOW, PROJECTS, TASKS, TODAY, type NewIssue, type Proposal, type Task } from "./projects-app-data";
import { Ctx, commentAuthors, glyph, ICON, kanbanPeople, ProjectMark, type AppCtx, type ProjectsAppHandlers } from "./projects-app-parts";
import { applyPlan, fromHash, isOpen, isProjectScreen, milestoneInfo, nameOf, nextId, planFor, planTitle, projectOf, sameRoute, toHash, type Route } from "./projects-app-utils";
import { AskDialog, NewTaskDialog, SearchDialog } from "./projects-app-dialogs";
import { ProjectScreen } from "./projects-app-project";
import { BoardScreen } from "./projects-app-board";
import { ListScreen } from "./projects-app-list";
import { TaskScreen } from "./projects-app-task";
import { TimelineScreen } from "./projects-app-timeline";
import { TriageScreen } from "./projects-app-triage";
import { HomeScreen, TeamScreen } from "./projects-app-home";

export type { ProjectsAppHandlers } from "./projects-app-parts";
export type { Route as ProjectsAppRoute, Screen as ProjectsAppScreen } from "./projects-app-utils";
export type { NewIssue, Task } from "./projects-app-data";

export interface ProjectsAppTemplateProps {
  /** The screen to open on. A route in the address hash wins on load when history is "hash". Default the Locker pickup project. */
  defaultRoute?: Route;
  /** The screen shown (controlled). Pair it with onRouteChange. */
  route?: Route;
  /** A link was followed: a sidebar row, a tab, a row, a search result or a citation. */
  onRouteChange?: (route: Route) => void;
  /** "hash" keeps the route in location.hash so Back and Forward work. "none" keeps it in state, for a preview on a page. Default "hash". */
  history?: "hash" | "none";
  /** The tasks every screen derives from. Default: Bookwell's. */
  tasks?: Task[];
  /** New issues with the triage agent's proposal. Default: Bookwell's. */
  issues?: NewIssue[];
  /** Faces by person id. Without them avatars show initials. */
  faces?: Record<string, string>;
  handlers?: ProjectsAppHandlers;
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a preview inside another page: no second main landmark. */
  embedded?: boolean;
  /** Prefixes the landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

const COMPACT = "(max-width: 767.98px)";
const subscribeCompact = (cb: () => void) => {
  const mq = window.matchMedia(COMPACT);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
function useCompact() {
  return useSyncExternalStore(subscribeCompact, () => window.matchMedia(COMPACT).matches, () => false);
}

const NO_FACES: Record<string, string> = {};
const NO_HANDLERS: ProjectsAppHandlers = {};

export function ProjectsAppTemplate(props: ProjectsAppTemplateProps) {
  return (
    <ToastProvider>
      <ProjectsApp {...props} />
    </ToastProvider>
  );
}

function ProjectsApp({
  defaultRoute = { screen: "project", id: "lockers" },
  route: routeProp,
  onRouteChange,
  history = "hash",
  tasks: tasksProp,
  issues: issuesProp,
  faces = NO_FACES,
  handlers = NO_HANDLERS,
  layout = "page",
  embedded,
  labelPrefix,
  className,
}: ProjectsAppTemplateProps) {
  const toast = useToast();
  const compact = useCompact();
  const [own, setOwn] = useState<Route>(defaultRoute);
  const route = routeProp ?? own;
  const [tasks, setTasks] = useState<Task[]>(() => tasksProp ?? TASKS);
  const [issues, setIssues] = useState<NewIssue[]>(() => issuesProp ?? ISSUES);
  const [decision, setDecision] = useState<{ decision?: ApprovalDecision; decidedAt?: number; title?: string }>({});
  const [dialog, setDialog] = useState<null | "search" | "ask" | { kind: "new"; project?: string; milestone?: string }>(null);
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const named = useCallback((s: string) => (labelPrefix ? `${labelPrefix} ${s}` : s), [labelPrefix]);

  const go = useCallback(
    (next: Route) => {
      if (routeProp === undefined) setOwn(next);
      onRouteChange?.(next);
      if (history === "hash" && typeof window !== "undefined" && window.location.hash !== toHash(next)) window.history.pushState(null, "", toHash(next));
    },
    [routeProp, onRouteChange, history],
  );

  // The address wins on load, and Back and Forward move between screens.
  useEffect(() => {
    if (history !== "hash") return;
    const read = () => {
      const r = fromHash(window.location.hash);
      if (!r) return;
      if (routeProp === undefined) setOwn((cur) => (sameRoute(cur, r) ? cur : r));
      onRouteChange?.(r);
    };
    read();
    window.addEventListener("popstate", read);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("hashchange", read);
    };
  }, [history, routeProp, onRouteChange]);

  // A new screen starts at the top, with focus on it for a screen reader.
  const screenKey = `${route.screen}:${route.id ?? ""}`;
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = top.current;
    if (!el) return;
    const scroller = layout === "fill" ? el.closest<HTMLElement>("[class*='overflow-y-auto']") : null;
    if (scroller) scroller.scrollTo({ top: 0 });
    else window.scrollTo({ top: 0 });
    el.focus({ preventScroll: true });
  }, [screenKey, layout]);

  const people = useMemo(() => kanbanPeople(faces), [faces]);
  const authors = useMemo(() => commentAuthors(faces), [faces]);
  const plan = useMemo(() => (decision.decision ? { changes: [], moves: [] } : planFor(tasks)), [tasks, decision.decision]);

  const update = useCallback<AppCtx["update"]>(
    (id, patch, event) => {
      setTasks((all) =>
        all.map((t) => (t.id === id ? { ...t, ...patch, events: event ? [{ id: `e${Date.now()}`, who: ME, text: event, at: NOW + (t.events?.length ?? 0) }, ...(t.events ?? [])] : t.events } : t)),
      );
      void handlers.onUpdateTask?.(id, patch);
    },
    [handlers],
  );

  const reorder = useCallback<AppCtx["reorder"]>(
    (next, message, changed) => {
      let before: Task[] = [];
      setTasks((all) => {
        before = all;
        return next;
      });
      for (const c of changed) void handlers.onUpdateTask?.(c.id, c.patch);
      toast({
        title: message,
        action: {
          label: "Undo",
          onClick: () => {
            setTasks(before);
            for (const c of changed) {
              const was = before.find((t) => t.id === c.id);
              if (was) void handlers.onUpdateTask?.(c.id, Object.fromEntries(Object.keys(c.patch).map((k) => [k, was[k as keyof Task]])) as Partial<Task>);
            }
          },
        },
      });
    },
    [handlers, toast],
  );

  const comment = useCallback<AppCtx["comment"]>(
    (task, body, author = ME, sources) => {
      setTasks((all) =>
        all.map((t) => (t.id === task.id ? { ...t, thread: [...(t.thread ?? []), { id: `c${Date.now()}-${author}`, author, body, at: NOW, time: "now", sources }] } : t)),
      );
      if (author === ME) void handlers.onComment?.(task, body);
    },
    [handlers],
  );

  const decide = useCallback(
    (d: ApprovalDecision) => {
      const title = planTitle(plan);
      if (d === "approved") {
        setTasks((all) => applyPlan(all, plan.changes));
        void handlers.onApproveDates?.(plan.moves);
        toast({ title: "Dates moved", description: `${plan.moves.filter((m) => m.kind === "task").length} tasks and ${plan.milestone?.title ?? "the milestone"} moved.`, tone: "success" });
      } else toast({ title: "Kept the dates", description: "Nothing moved. The Planner will ask again if the delivery slips." });
      setDecision({ decision: d, decidedAt: Date.now(), title });
    },
    [plan, handlers, toast],
  );

  const approveIssue = useCallback<AppCtx["approveIssue"]>(
    (issue) => {
      const p = issue.proposal;
      const m = milestoneInfo(p.project, tasks).find((x) => x.id === p.milestone);
      const task: Task = {
        id: nextId(p.project, tasks),
        project: p.project,
        milestone: p.milestone,
        title: issue.title,
        stage: "todo",
        owner: p.owner,
        priority: p.priority,
        labels: p.labels,
        start: TODAY,
        due: m && m.due > TODAY ? m.due : TODAY,
        description: `${issue.body}\n\nFrom ${issue.from}. ${issue.why}`,
        rank: Math.max(0, ...tasks.map((t) => t.rank)) + 1,
        events: [{ id: "e0", who: "sorter", text: `created it from an issue, approved by ${nameOf(ME)}`, at: NOW }],
      };
      setTasks((all) => [...all, task]);
      setIssues((all) => all.filter((i) => i.id !== issue.id));
      void handlers.onCreateTask?.(task);
      toast({ title: `Created ${task.id}`, description: task.title, tone: "success", action: { label: "Open", onClick: () => go({ screen: "task", id: task.id }) } });
      return task;
    },
    [tasks, handlers, toast, go],
  );

  const dismissIssue = useCallback((issue: NewIssue) => setIssues((all) => all.filter((i) => i.id !== issue.id)), []);
  const editProposal = useCallback((id: string, proposal: Proposal) => setIssues((all) => all.map((i) => (i.id === id ? { ...i, proposal } : i))), []);
  const newTask = useCallback((project?: string, milestone?: string) => setDialog({ kind: "new", project, milestone }), []);

  const create = useCallback(
    (task: Task) => {
      setTasks((all) => [...all, task]);
      void handlers.onCreateTask?.(task);
    },
    [handlers],
  );
  const createTask = (task: Task) => {
    create(task);
    setDialog(null);
    toast({ title: `Created ${task.id}`, description: task.title, tone: "success", action: { label: "Open", onClick: () => go({ screen: "task", id: task.id }) } });
  };

  const ctx: AppCtx = {
    tasks,
    issues,
    route,
    go,
    faces,
    update,
    reorder,
    comment,
    people,
    authors,
    plan,
    decision,
    decide,
    approveIssue,
    dismissIssue,
    editProposal,
    handlers,
    compact,
    named,
    newTask,
    create,
  };

  /* ── Shell ── */

  const task = route.screen === "task" ? tasks.find((t) => t.id === route.id) : undefined;
  const projectId = isProjectScreen(route.screen) ? route.id : task?.project;
  const project = projectOf(projectId);
  const active = route.screen === "home" || route.screen === "triage" || route.screen === "team" ? route.screen : (projectId ?? "home");

  const nav: SidebarNode[] = [
    { id: "home", label: "Home", href: "#/", icon: glyph(ICON.home) },
    { id: "triage", label: "Triage", href: "#/triage", icon: glyph(ICON.triage), count: issues.length || undefined },
    { id: "team", label: "Team", href: "#/team", icon: glyph(ICON.team) },
  ];
  const groups = [
    {
      id: "projects",
      label: "Projects",
      items: PROJECTS.map((p) => ({ id: p.id, label: p.name, href: `#/p/${p.id}`, icon: <ProjectMark project={p.id} />, count: tasks.filter((t) => t.project === p.id && isOpen(t)).length })),
    },
  ];

  const crumbs = [{ label: COMPANY.name, onClick: () => go({ screen: "home" }) }];
  if (route.screen === "home") crumbs.push({ label: "Home", onClick: () => go({ screen: "home" }) });
  if (route.screen === "triage") crumbs.push({ label: "Triage", onClick: () => go({ screen: "triage" }) });
  if (route.screen === "team") crumbs.push({ label: "Team", onClick: () => go({ screen: "team" }) });
  if (project) {
    if (route.screen === "project") crumbs.push({ label: "Projects", onClick: () => go({ screen: "home" }) });
    crumbs.push({ label: project.name, onClick: () => go({ screen: "project", id: project.id }) });
    if (route.screen === "board" || route.screen === "list" || route.screen === "timeline")
      crumbs.push({ label: route.screen === "board" ? "Board" : route.screen === "list" ? "List" : "Timeline", onClick: () => go(route) });
    if (task) crumbs.push({ label: task.id, onClick: () => go(route) });
  }

  // Links inside the app are real "#/" hrefs; a plain click routes in place instead of reloading or leaving.
  const keepHere = (e: MouseEvent) => {
    const a = (e.target as Element).closest?.("a[href^='#']");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const r = fromHash(a.getAttribute("href") ?? "");
    if (r) go(r);
  };

  let screen;
  if (route.screen === "home") screen = <HomeScreen />;
  else if (route.screen === "triage") screen = <TriageScreen />;
  else if (route.screen === "team") screen = <TeamScreen />;
  else if (route.screen === "task") screen = task ? <TaskScreen key={task.id} task={task} /> : <Missing what={`Task ${route.id ?? ""}`} />;
  else if (!project) screen = <Missing what={`Project ${route.id ?? ""}`} />;
  else if (route.screen === "board") screen = <BoardScreen project={project} />;
  else if (route.screen === "list") screen = <ListScreen key={project.id} project={project} q={route.q ?? ""} />;
  else if (route.screen === "timeline") screen = <TimelineScreen project={project} />;
  else screen = <ProjectScreen key={project.id} project={project} />;

  return (
    <Ctx.Provider value={ctx}>
      <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
        <AppShell
          layout={layout}
          embedded={embedded}
          labelPrefix={labelPrefix}
          hotkey={false}
          sidebarWidth={232}
          workspaces={[
            {
              id: "bookwell",
              name: COMPANY.name,
              description: COMPANY.tagline,
              icon: <span className="flex size-full items-center justify-center rounded-md bg-foreground text-[13px] font-semibold text-background">B</span>,
            },
          ]}
          workspace="bookwell"
          nav={nav}
          groups={groups}
          active={active}
          onSelect={(n) => {
            const r = n.href ? fromHash(n.href) : null;
            if (r) go(r);
          }}
          breadcrumb={crumbs}
          search={{ onOpen: () => setDialog("search"), label: "Search tasks, projects" }}
          actions={
            <>
              <Button variant="ghost" size="sm" icon={glyph(ICON.spark, "size-3.5")} onClick={() => setDialog("ask")} aria-haspopup="dialog" className="max-sm:w-8 max-sm:px-0">
                <span className="max-sm:sr-only">Ask</span>
              </Button>
              <Button size="sm" icon={glyph(ICON.plus, "size-3.5")} onClick={() => newTask(projectId, task?.milestone)} aria-haspopup="dialog" className="max-sm:w-8 max-sm:px-0">
                <span className="max-sm:sr-only">New task</span>
              </Button>
            </>
          }
          user={<UserMenu user={{ name: nameOf(ME), email: "ana@bookwell.example", image: faces[ME] }} items={[{ id: "profile", label: "Profile" }, { id: "settings", label: "Settings" }]} onSignOut={() => {}} sheet="never" />}
        >
          <div ref={top} tabIndex={-1} className="flex w-full min-w-0 flex-col gap-5 px-4 pt-5 pb-12 outline-none sm:px-6 lg:px-7" aria-label={named(screenName(route, project?.name, task?.id))} role="region">
            {screen}
          </div>
        </AppShell>
      </div>
      <SearchDialog open={dialog === "search"} onClose={() => setDialog(null)} />
      <AskDialog open={dialog === "ask"} onClose={() => setDialog(null)} project={projectId} />
      <NewTaskDialog
        open={typeof dialog === "object" && dialog?.kind === "new"}
        project={typeof dialog === "object" && dialog ? dialog.project : undefined}
        milestone={typeof dialog === "object" && dialog ? dialog.milestone : undefined}
        onClose={() => setDialog(null)}
        onCreate={createTask}
      />
    </Ctx.Provider>
  );
}

function screenName(route: Route, project?: string, task?: string): string {
  if (route.screen === "task") return task ?? "Task";
  if (route.screen === "home" || route.screen === "triage" || route.screen === "team") return route.screen.charAt(0).toUpperCase() + route.screen.slice(1);
  const sub = route.screen === "project" ? "Overview" : route.screen.charAt(0).toUpperCase() + route.screen.slice(1);
  return `${project ?? "Project"} ${sub}`;
}

function Missing({ what }: { what: string }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed px-6 py-16 text-center">
      <p className="text-[14px] font-medium">{what} is not here</p>
      <p className="mt-1 text-[13px] text-muted-foreground">It may have moved or been deleted. Open Home to see every project.</p>
    </div>
  );
}

export default ProjectsAppTemplate;

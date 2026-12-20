"use client";

/**
 * CodingWorkspaceTemplate: one place for a team that ships with coding agents across several repositories, on the
 * App Shell. Six screens over one task list: the Overview (what needs you, agents at work with a live clock, each
 * repository's queue and CI), the Board (drag and drop by pointer, touch or keyboard), a Repository dashboard
 * (flow, health rings, up next), Specs (the document, its acceptance criteria and an agent check run), the
 * Knowledge map (specs, tasks, decisions and modules with their links) and Analytics (when agents run, merges per
 * week, cost per agent). Change a task anywhere and every screen follows; each change can be undone from the toast.
 *
 * The team, repositories, tasks and history are in coding-workspace-data.ts: fictional. Replace them with yours.
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { cn } from "@/lib/some-uiux/utils";
import { ACTOR_BY_ID, REPO_BY_ID, REPOS, SPECS, TASKS, WORKSPACE, type RepoId, type Task } from "./coding-workspace-data";
import { Ctx, glyph, ICON, TaskSheet, type View, type WorkspaceCtx } from "./coding-workspace-parts";
import { AnalyticsScreen } from "./coding-workspace-analytics";
import { BoardScreen } from "./coding-workspace-board";
import { GraphScreen } from "./coding-workspace-graph";
import { OverviewScreen } from "./coding-workspace-overview";
import { RepoScreen } from "./coding-workspace-repo";
import { SpecsScreen } from "./coding-workspace-specs";

export type CodingWorkspaceView = View;
export type { Task as CodingWorkspaceTask } from "./coding-workspace-data";

export interface CodingWorkspaceTemplateProps {
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  /** The screen it opens on. Default "overview". */
  defaultView?: View;
  /** The tasks every screen derives from. Default: Marlow's. */
  tasks?: Task[];
  /** Called after every change to the task list (a drop, a merge, a criterion ticked), with the new list. */
  onTasksChange?: (tasks: Task[]) => void;
  className?: string;
}

const TITLE: Record<View, string> = { overview: "Overview", board: "Board", repo: "Repository", specs: "Specs", graph: "Knowledge map", analytics: "Analytics" };

export function CodingWorkspaceTemplate(props: CodingWorkspaceTemplateProps) {
  return (
    <ToastProvider>
      <CodingWorkspace {...props} />
    </ToastProvider>
  );
}

function CodingWorkspace({ layout = "page", embedded, labelPrefix, defaultView = "overview", tasks: initial = TASKS, onTasksChange, className }: CodingWorkspaceTemplateProps) {
  const toast = useToast();
  const [view, setView] = useState<View>(defaultView);
  const [repo, setRepo] = useState<RepoId>("api");
  const [spec, setSpec] = useState(SPECS[0].id);
  const [tasks, setTasksState] = useState<Task[]>(initial);
  const [sheet, setSheet] = useState<{ id: string; open: boolean } | null>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  // The latest list for handlers that run between renders (a toast's Undo, two quick changes in a row).
  const tasksRef = useRef(tasks);
  useLayoutEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const commit = useCallback(
    (next: Task[], message?: string) => {
      const before = tasksRef.current;
      tasksRef.current = next;
      setTasksState(next);
      onTasksChange?.(next);
      if (message)
        toast({
          title: message,
          action: {
            label: "Undo",
            onClick: () => {
              tasksRef.current = before;
              setTasksState(before);
              onTasksChange?.(before);
            },
          },
        });
    },
    [onTasksChange, toast],
  );

  const go = useCallback((to: View, opts?: { repo?: RepoId; spec?: string }) => {
    if (opts?.repo) setRepo(opts.repo);
    if (opts?.spec) setSpec(opts.spec);
    setView(to);
    // Whatever had the focus (a sheet's button, a row) may be gone with the old screen: land on the new title.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        // A button left inside a sheet that just closed still counts as focused until the browser tidies up.
        const a = document.activeElement as HTMLElement | null;
        if (a && a !== document.body && a.isConnected && !a.closest("dialog:not([open])") && (a.checkVisibility?.() ?? true)) return;
        const h = screenRef.current?.querySelector<HTMLElement>("h1");
        h?.setAttribute("tabindex", "-1");
        h?.focus({ preventScroll: false });
      }),
    );
  }, []);

  const ctx: WorkspaceCtx = useMemo(
    () => ({
      tasks,
      updateTask: (id, patch, message) => commit(tasksRef.current.map((t) => (t.id === id ? { ...t, ...patch } : t)), message),
      setTasks: (next, message) => commit(next, message),
      go,
      openTask: (id) => setSheet({ id, open: true }),
      named: (label) => (labelPrefix ? `${labelPrefix} ${label}` : label),
    }),
    [tasks, commit, go, labelPrefix],
  );

  const open = tasks.filter((t) => t.status !== "merged");
  const nav: SidebarNode[] = [
    { id: "overview", href: "#/overview", label: "Overview", icon: glyph(ICON.overview), count: tasks.filter((t) => t.waiting || (t.status === "review" && ACTOR_BY_ID[t.assignee ?? ""]?.kind === "agent")).length || undefined },
    { id: "board", href: "#/board", label: "Board", icon: glyph(ICON.board), count: open.length },
    { id: "specs", href: "#/specs", label: "Specs", icon: glyph(ICON.specs), count: SPECS.length },
    { id: "graph", href: "#/graph", label: "Knowledge map", icon: glyph(ICON.graph) },
    { id: "analytics", href: "#/analytics", label: "Analytics", icon: glyph(ICON.analytics) },
  ];
  const groups = [
    {
      id: "repos",
      label: "Repositories",
      collapsible: false,
      items: REPOS.map((r) => ({
        id: `repo:${r.id}`,
        href: `#/repo/${r.id}`,
        label: r.name,
        icon: <span aria-hidden="true" className="m-[4px] block size-2 rounded-full" style={{ background: r.color }} />,
        count: open.filter((t) => t.repo === r.id).length,
      })),
    },
  ];
  const active = view === "repo" ? `repo:${repo}` : view;
  const crumbs = [{ label: WORKSPACE.name }, ...(view === "repo" ? [{ label: "Repositories" }, { label: REPO_BY_ID[repo].name }] : [{ label: TITLE[view] }])];
  const sheetTask = sheet ? tasks.find((t) => t.id === sheet.id) : undefined;
  const route = (id: string) => (id.startsWith("repo:") ? go("repo", { repo: id.slice(5) as RepoId }) : go(id as View));

  // Sidebar rows are real "#/" links (so the mobile sheet closes on them); a plain click switches the screen in place.
  const keepHere = (e: MouseEvent) => {
    const a = (e.target as Element).closest?.("a[href^='#/']");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const [screen, id] = (a.getAttribute("href") ?? "").slice(2).split("/");
    route(screen === "repo" ? `repo:${id}` : screen);
  };

  return (
    <Ctx.Provider value={ctx}>
      <div className={cn(layout === "fill" && "h-full", className)} onClick={keepHere}>
        <AppShell
          layout={layout}
          embedded={embedded}
          labelPrefix={labelPrefix}
          hotkey={false}
          sidebarWidth={232}
          workspaces={[
            {
              id: "marlow",
              name: WORKSPACE.name,
              description: WORKSPACE.tagline,
              icon: <span className="flex size-full items-center justify-center rounded-md bg-foreground text-[13px] font-semibold text-background">M</span>,
            },
          ]}
          workspace="marlow"
          nav={nav}
          groups={groups}
          active={active}
          onSelect={(n) => route(n.id)}
          onHome={() => go("overview")}
          breadcrumb={crumbs}
        >
          <div ref={screenRef} className="min-w-0 px-4 pt-5 pb-12 sm:px-6 lg:px-7 [&_h1]:rounded-[6px] [&_h1]:outline-none [&_h1:focus-visible]:ring-2 [&_h1:focus-visible]:ring-ring">
            {view === "overview" && <OverviewScreen />}
            {view === "board" && <BoardScreen />}
            {view === "repo" && <RepoScreen repo={repo} />}
            {view === "specs" && <SpecsScreen spec={spec} />}
            {view === "graph" && <GraphScreen />}
            {view === "analytics" && <AnalyticsScreen />}
          </div>
        </AppShell>
      </div>
      <TaskSheet task={sheetTask} open={!!sheet?.open} onOpenChange={(o) => setSheet((s) => (s ? { ...s, open: o } : s))} />
    </Ctx.Provider>
  );
}

export default CodingWorkspaceTemplate;

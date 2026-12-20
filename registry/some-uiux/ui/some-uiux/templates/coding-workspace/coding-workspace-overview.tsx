"use client";

/**
 * Overview: what needs a person (an agent asking for permission, agent work waiting for review), the agents at
 * work with a live clock and their spend, and every repository's queue, review and CI state.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Empty } from "@/components/ui/some-uiux/empty";
import { cn } from "@/lib/some-uiux/utils";
import { ACTOR_BY_ID, AGENTS, REPOS, usd, type Task } from "./coding-workspace-data";
import { ActorMark, CriteriaMeter, glyph, ICON, Panel, RepoTag, StatusIcon, useWorkspace } from "./coding-workspace-parts";

/** Seconds since mount, ticking once a second while the element is on screen and the tab is visible. */
function useSeconds(ref: RefObject<HTMLElement | null>) {
  const [s, setS] = useState(0);
  useEffect(() => {
    const el = ref.current;
    let visible = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      const run = visible && document.visibilityState === "visible";
      if (run && !timer) timer = setInterval(() => setS((v) => v + 1), 1000);
      if (!run && timer) {
        clearInterval(timer);
        timer = undefined;
      }
    };
    const io = el && typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([e]) => ((visible = e.isIntersecting), sync())) : null;
    if (el) io?.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      clearInterval(timer);
    };
  }, [ref]);
  return s;
}

const clock = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m ${String(s).padStart(2, "0")}s`;
};

const CI = {
  passing: { tone: "success", text: "CI passing" },
  failing: { tone: "danger", text: "CI failing" },
  running: { tone: "info", text: "CI running" },
} as const;

export function OverviewScreen() {
  const { tasks, updateTask, openTask, go, named } = useWorkspace();
  const agentsRef = useRef<HTMLUListElement>(null);
  const needsRef = useRef<HTMLUListElement>(null);
  const needsPanel = useRef<HTMLDivElement>(null);
  const seconds = useSeconds(agentsRef);

  const asks = tasks.filter((t) => t.waiting);
  const reviews = tasks.filter((t) => t.status === "review" && t.assignee && ACTOR_BY_ID[t.assignee]?.kind === "agent");
  const needs = [...asks, ...reviews];
  const running = tasks.filter((t) => t.status === "running");
  const open = tasks.filter((t) => t.status !== "merged").length;
  const spend = running.reduce((sum, t) => sum + (t.cost ?? 0), 0);

  // The row that was acted on leaves the list: hand the focus to the next row's first action, or to the heading.
  const settle = (index: number) =>
    requestAnimationFrame(() => {
      const rows = needsRef.current?.querySelectorAll<HTMLElement>("[data-need]");
      const next = rows?.[Math.min(index, (rows?.length ?? 1) - 1)]?.querySelector<HTMLButtonElement>("[data-need-action]");
      (next ?? needsPanel.current?.querySelector<HTMLElement>("h2"))?.focus();
    });

  const stats = [
    { label: "Open tasks", value: String(open), note: `${tasks.filter((t) => t.status === "queued").length} queued`, icon: ICON.board },
    { label: "Agents running", value: `${running.filter((t) => ACTOR_BY_ID[t.assignee ?? ""]?.kind === "agent").length} of ${AGENTS.length}`, note: asks.length ? `${asks.length} waiting on you` : "none waiting", icon: ICON.spark },
    { label: "Spent on open runs", value: usd(spend), note: "across running tasks", icon: ICON.dollar },
  ];

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {REPOS.length} repositories · {open} open tasks · {needs.length ? `${needs.length} need you` : "nothing needs you"}
        </p>
      </header>

      <ul className="grid gap-3 sm:grid-cols-3" aria-label={named("Today")}>
        {stats.map((s) => (
          <li key={s.label} className="flex items-start gap-3 rounded-2xl border bg-card px-4 py-3.5">
            <span className="grid size-8 flex-none place-items-center rounded-lg bg-muted text-muted-foreground">{glyph(s.icon)}</span>
            <div className="min-w-0">
              <p className="text-[12.5px] text-muted-foreground">{s.label}</p>
              <p className="text-xl font-semibold tabular-nums tracking-tight">{s.value}</p>
              <p className="text-[12px] text-muted-foreground">{s.note}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div ref={needsPanel} className="min-w-0">
          <Panel title="Needs you" description="Agents wait here for a yes, a no or a review." action={needs.length ? <Badge tone="warning" size="sm">{needs.length}</Badge> : undefined} className="h-full">
            {needs.length === 0 ? (
              <Empty size="sm" icon={glyph(ICON.check)} title="All clear" description="No agent is waiting on you." />
            ) : (
              <ul ref={needsRef} className="-mx-1 flex flex-col">
                {needs.map((t, i) => (
                  <NeedRow
                    key={t.id}
                    task={t}
                    onOpen={() => openTask(t.id)}
                    onYes={() => {
                      if (t.waiting) updateTask(t.id, { waiting: undefined, updated: 0 }, `${ACTOR_BY_ID[t.assignee ?? ""]?.name ?? "The agent"} may go ahead on ${t.id}`);
                      else updateTask(t.id, { status: "merged", updated: 0 }, `${t.id} merged`);
                      settle(i);
                    }}
                    onNo={() => {
                      updateTask(t.id, t.waiting ? { waiting: undefined, status: "queued", started: undefined, updated: 0 } : { status: "running", updated: 0 }, t.waiting ? `${t.id} stopped and back in the queue` : `${t.id} sent back to its agent`);
                      settle(i);
                    }}
                  />
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel title="Agents at work" description="Each open run: its clock, its spend, its criteria.">
          <ul ref={agentsRef} className="flex flex-col gap-2">
            {AGENTS.map((a) => {
              const t = running.find((x) => x.assignee === a.id);
              return (
                <li key={a.id} className="rounded-xl border px-3 py-2.5">
                  {t ? (
                    <>
                      <button type="button" onClick={() => openTask(t.id)} className="block max-w-full cursor-pointer rounded-[6px] text-left text-[13px] font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                        {t.title}
                      </button>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <ActorMark actor={a} />
                          {a.name} on <span className="tabular-nums">{t.id}</span>
                        </span>
                        <span className={cn("inline-flex items-center gap-1 tabular-nums", t.waiting ? "text-amber-700 dark:text-amber-400" : "text-indigo-600 dark:text-indigo-400")}>
                          {glyph(t.waiting ? ICON.warn : ICON.clock, "size-3.5")}
                          {t.waiting ? "paused, needs you" : clock((t.started ?? 0) * 60 + seconds)}
                        </span>
                        <span className="tabular-nums">{usd(t.cost ?? 0)} so far</span>
                        <CriteriaMeter task={t} className="ml-auto" />
                      </div>
                    </>
                  ) : (
                    <p className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                      <ActorMark actor={a} />
                      {a.name} has nothing assigned
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title="Repositories" description="Queue, review and CI per repository. Open one for its dashboard." bodyClassName="px-0 pb-1 pt-2">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead>
              <tr className="border-b text-left text-[12px] text-muted-foreground">
                <th scope="col" className="px-4 py-2 font-medium">Repository</th>
                {(["queued", "running", "review", "merged"] as const).map((s) => (
                  <th key={s} scope="col" className="px-3 py-2 text-right font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <StatusIcon status={s} />
                      {s === "review" ? "Review" : s[0].toUpperCase() + s.slice(1)}
                    </span>
                  </th>
                ))}
                <th scope="col" className="px-4 py-2 text-right font-medium">CI</th>
              </tr>
            </thead>
            <tbody>
              {REPOS.map((r) => {
                const mine = tasks.filter((t) => t.repo === r.id);
                const n = (s: Task["status"]) => mine.filter((t) => t.status === s).length;
                return (
                  <tr key={r.id} className="border-b last:border-0">
                    <th scope="row" className="px-4 py-2 text-left font-normal">
                      <button type="button" onClick={() => go("repo", { repo: r.id })} className="cursor-pointer rounded-[6px] font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                        <RepoTag repo={r.id} />
                      </button>
                      <p className="text-[12px] text-muted-foreground">{r.about}</p>
                    </th>
                    <td className="px-3 py-2 text-right tabular-nums">{n("queued")}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{n("running")}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{n("review")}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{n("merged")}</td>
                    <td className="px-4 py-2 text-right">
                      <Badge size="sm" tone={CI[r.ci].tone} dot>
                        {CI[r.ci].text}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function NeedRow({ task, onOpen, onYes, onNo }: { task: Task; onOpen: () => void; onYes: () => void; onNo: () => void }) {
  const actor = ACTOR_BY_ID[task.assignee ?? ""];
  const ask = !!task.waiting;
  return (
    <li data-need className="flex flex-wrap items-start gap-x-3 gap-y-2 rounded-xl px-1 py-2.5 [&+li]:border-t">
      <ActorMark actor={actor} size="sm" />
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-[13px]">
          <span className="font-medium">{actor?.name}</span> {ask ? "needs permission" : "is ready for review"} <span className="text-muted-foreground">·</span> <RepoTag repo={task.repo} short className="align-middle text-[12px] text-muted-foreground" />
        </p>
        <button type="button" onClick={onOpen} className="mt-0.5 block max-w-full cursor-pointer rounded-[6px] text-left text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          {ask ? task.waiting : task.title} <span className="tabular-nums">({task.id})</span>
        </button>
        {!ask && <CriteriaMeter task={task} className="mt-1.5" />}
      </div>
      <div className="flex flex-none items-center gap-1.5 max-sm:w-full max-sm:pl-9">
        <Button data-need-action size="sm" onClick={onYes} icon={glyph(ask ? ICON.check : ICON.merge, "size-3.5")}>
          {ask ? "Allow" : "Merge"}
        </Button>
        <Button size="sm" variant="secondary" onClick={onNo}>
          {ask ? "Stop" : "Send back"}
        </Button>
      </div>
    </li>
  );
}

"use client";

/**
 * Repository: one repository's pulse. Where the hours of its last merges went (queue, run, review), how CI on main
 * has been behaving run by run and how much of the code its tests cover, and what is open, grouped by where it
 * stands, with its criteria.
 */
import { Badge } from "@/components/ui/some-uiux/badge";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Empty } from "@/components/ui/some-uiux/empty";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import { ACTOR_BY_ID, ciRunsOf, cycleOf, REPO_BY_ID, REPOS, STATUS_TITLE, ago, type RepoId, type TaskStatus } from "./coding-workspace-data";
import { ActorMark, CriteriaMeter, glyph, ICON, Panel, PriorityMark, StatusIcon, useWorkspace } from "./coding-workspace-parts";

const REPO_OPTIONS = REPOS.map((r) => ({ value: r.id, label: r.name.replace("marlow-", "") }));
const CI_TONE = { passing: "success", failing: "danger", running: "info" } as const;
const CI_TEXT = { passing: "CI passing", failing: "CI failing on main", running: "CI running" } as const;
const GROUPS: TaskStatus[] = ["running", "review", "queued"];
const RUN_COLOR = { pass: "bg-emerald-500", fail: "bg-red-500", running: "bg-indigo-500/55" } as const;

const hours = (h: number) => `${h % 1 ? h.toFixed(1) : h} h`;

export function RepoScreen({ repo }: { repo: RepoId }) {
  const { tasks, go, openTask, named } = useWorkspace();
  const r = REPO_BY_ID[repo];
  const open = tasks.filter((t) => t.repo === repo && t.status !== "merged").sort((a, b) => a.updated - b.updated);
  const cycle = cycleOf(repo);
  const totals = cycle.map((c) => c.queued + c.running + c.review).sort((a, b) => a - b);
  const median = (totals[3] + totals[4]) / 2;
  const queuedShare = Math.round((cycle.reduce((s, c) => s + c.queued, 0) / totals.reduce((s, t) => s + t, 0)) * 100);
  const runs = ciRunsOf(repo);
  const latest = runs[runs.length - 1];
  const done = runs.filter((x) => x.outcome !== "running");
  const passed = done.filter((x) => x.outcome === "pass").length;
  const longest = Math.max(...runs.map((x) => x.minutes));
  const typical = [...done].sort((a, b) => a.minutes - b.minutes)[Math.floor(done.length / 2)].minutes;

  const facts = [
    { label: "Open", value: String(open.length), note: `${open.filter((t) => t.status === "running").length} running now` },
    { label: "Median to merge", value: hours(median), note: "over the last 8 merges" },
    { label: "CI on main", value: `${passed} of ${done.length}`, note: "recent runs passed" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: r.color }} />
            <h1 className="text-xl font-semibold tracking-tight">{r.name}</h1>
            <Badge size="sm" tone={CI_TONE[r.ci]} dot>
              {CI_TEXT[r.ci]}
            </Badge>
          </div>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{r.about}</p>
        </div>
        <SegmentedControl aria-label={named("Repository")} size="sm" options={REPO_OPTIONS} value={repo} onValueChange={(v) => go("repo", { repo: v as RepoId })} className="max-w-full overflow-x-auto" />
      </header>

      <dl className="grid divide-y rounded-2xl border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {facts.map((f) => (
          <div key={f.label} className="flex items-baseline justify-between gap-3 px-4 py-3 sm:block">
            <dt className="text-[12.5px] text-muted-foreground">{f.label}</dt>
            <dd className="text-right sm:mt-0.5 sm:text-left">
              <span className="text-lg font-semibold tabular-nums tracking-tight">{f.value}</span>
              <span className="ml-2 text-[12px] text-muted-foreground">{f.note}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Where the hours went" description={`Queue, run and review for the last 8 merges. Waiting in the queue is ${queuedShare}% of it.`}>
          <Chart
            type="bar"
            stacked
            label={`${r.name}: hours each of the last 8 merged tasks spent queued, running and in review`}
            data={cycle}
            x="task"
            series={[
              { key: "queued", label: "Queued", color: "var(--chart-2, oklch(0.62 0 0))" },
              { key: "running", label: "Running", color: "var(--chart-1, oklch(0.585 0.2 277))" },
              { key: "review", label: "In review", color: "var(--chart-4, oklch(0.74 0.15 75))" },
            ]}
            height={210}
            format={hours}
          />
        </Panel>

        <Panel title="CI on main" description={`The last ${runs.length} runs, oldest first. Taller bars took longer.`}>
          <div role="img" aria-label={`${passed} of ${done.length} finished runs passed; ${latest.outcome === "running" ? "the latest is still running" : `the latest ${latest.outcome === "pass" ? "passed" : "failed"}`}. A typical run takes ${typical} minutes.`} className="flex h-24 items-end gap-[3px]">
            {runs.map((run) => (
              <span key={run.n} title={`#${run.n} · ${run.outcome === "running" ? "running" : run.outcome === "pass" ? "passed" : "failed"} · ${run.minutes} min`} className={cn("min-w-0 flex-1 rounded-[2px]", RUN_COLOR[run.outcome])} style={{ height: `${Math.max(12, (run.minutes / longest) * 100)}%` }} />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11.5px] tabular-nums text-muted-foreground">
            <span>#{runs[0].n}</span>
            <span>#{latest.n}</span>
          </div>
          <div className="mt-4 flex items-center gap-4 border-t pt-3 text-[12.5px]">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-[2px] bg-emerald-500" /> Passed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-[2px] bg-red-500" /> Failed
            </span>
            <span className="ml-auto text-muted-foreground">Typical run {typical} min</span>
          </div>
          <div className="mt-3">
            <p className="flex justify-between text-[12.5px]">
              <span className="text-muted-foreground">Lines covered by tests</span>
              <span className="font-medium tabular-nums">{r.coverage}%</span>
            </p>
            <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${r.coverage}%` }} />
            </span>
          </div>
        </Panel>
      </div>

      <Panel title="Open work" description="Grouped by where it stands, the most recently touched first.">
        {open.length === 0 ? (
          <Empty size="sm" icon={glyph(ICON.check)} title="Nothing open" description={`Every task in ${r.name} is merged.`} />
        ) : (
          <div className="flex flex-col gap-4">
            {GROUPS.map((status) => {
              const rows = open.filter((t) => t.status === status);
              if (!rows.length) return null;
              return (
                <section key={status} aria-label={`${STATUS_TITLE[status]}, ${rows.length}`}>
                  <h3 className="flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground">
                    <StatusIcon status={status} />
                    {STATUS_TITLE[status]}
                    <span className="tabular-nums">{rows.length}</span>
                  </h3>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {rows.map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          onClick={() => openTask(t.id)}
                          className="flex w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border px-3 py-2 text-left outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="min-w-0 flex-1 basis-60">
                            <span className="flex items-center gap-1.5 text-[13px] font-medium">
                              <span className="truncate">{t.title}</span>
                              {(t.priority === "urgent" || t.priority === "high") && <PriorityMark priority={t.priority} />}
                            </span>
                            <span className="text-[12px] tabular-nums text-muted-foreground">
                              {t.id} · {t.waiting ? "waiting on you" : `touched ${ago(t.updated)}`}
                            </span>
                          </span>
                          <span className="flex flex-none items-center gap-3">
                            <CriteriaMeter task={t} />
                            <ActorMark actor={t.assignee ? ACTOR_BY_ID[t.assignee] : undefined} />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}

"use client";

/**
 * Specs: the list of specs, the open spec as a document whose acceptance criteria are its task's, and a check run
 * where an agent (the Agent CLI block, replayed from a script) tests each criterion and ticks the ones that pass.
 * The result lands on the task, so the board, the overview and the repository see it at once.
 */
import { useMemo, useRef, useState } from "react";
import { AgentCli } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { endOf, sequence, type ScriptStep, type SequenceItem } from "@/components/ui/some-uiux/agent-cli-core/agent-cli-utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Select } from "@/components/ui/some-uiux/select";
import { cn } from "@/lib/some-uiux/utils";
import { ACTOR_BY_ID, REPO_BY_ID, SPECS, SPEC_BY_ID, ago, type Spec, type Task } from "./coding-workspace-data";
import { ActorMark, glyph, ICON, RepoTag, StatusBadge, useWorkspace } from "./coding-workspace-parts";

interface CheckRun {
  steps: ScriptStep[];
  /** When each criterion's verdict is known, in ms from the start. */
  verdictAt: Record<string, number>;
  end: number;
}

/** The agent's script for checking `task` against `spec`: one test run per criterion, in order. */
function checkRun(spec: Spec, task: Task): CheckRun {
  const agent = ACTOR_BY_ID[task.assignee ?? ""]?.kind === "agent" ? ACTOR_BY_ID[task.assignee!] : ACTOR_BY_ID.atlas;
  const fails = new Map((spec.failing ?? []).map((f) => [f.id, f]));
  const items: SequenceItem[] = [
    { type: "session", agent: agent.name, model: agent.model, cwd: `~/${REPO_BY_ID[spec.repo].name}`, mode: "read only" },
    { type: "status", tokens: 0, cost: 0 },
    { gap: 200, event: { type: "prompt", id: "p", text: `Check ${task.id} against "${spec.title}".`, typeFor: 900 } },
    { gap: 160, event: { type: "think", id: "th", for: 600, text: `${task.criteria.length} criteria, one test run each` } },
    { type: "todos", items: task.criteria.map((c) => ({ id: c.id, title: c.text })) },
  ];
  task.criteria.forEach((c, i) => {
    const fail = fails.get(c.id);
    items.push(
      { type: "task.start", id: c.id, actor: "agent", title: c.text },
      { type: "span.start", id: `run-${c.id}`, from: "agent", to: "Shell", summary: `${spec.check} -run C${i + 1}` },
      { gap: 120, event: { type: "output", id: `run-${c.id}`, text: fail ? `C${i + 1}: ${fail.output}\nFAIL\n` : `C${i + 1}: ok\nPASS\n`, streamFor: 420 } },
      { type: "span.end", id: `run-${c.id}`, outcome: fail ? "failure" : "success", summary: fail ? "1 failed" : "passed" },
      { type: "task.end", id: c.id, outcome: fail ? "failure" : "success" },
    );
  });
  const failed = task.criteria.filter((c) => fails.has(c.id));
  items.push(
    { type: "status", tokens: 1800 + task.criteria.length * 420, cost: 0.006 * task.criteria.length },
    {
      type: "say",
      id: "done",
      text: failed.length ? `${task.criteria.length - failed.length} of ${task.criteria.length} pass. "${failed[0].text}" does not: ${fails.get(failed[0].id)!.reason}. I left it unticked.` : `All ${task.criteria.length} criteria pass. Ticked them on ${task.id}.`,
      streamFor: 900,
    },
  );
  const steps = sequence(items);
  const verdictAt: Record<string, number> = {};
  for (const s of steps) if (s.event.type === "task.end") verdictAt[s.event.id] = s.at;
  return { steps, verdictAt, end: endOf(steps) };
}

export function SpecsScreen({ spec: specId }: { spec: string }) {
  const { tasks, updateTask, go, openTask, named } = useWorkspace();
  const spec = SPEC_BY_ID[specId] ?? SPECS[0];
  const task = tasks.find((t) => t.id === spec.task);
  const [run, setRun] = useState<{ spec: string; key: number } | null>(null);
  const [time, setTime] = useState(0);
  const applied = useRef<string | null>(null);
  const active = run?.spec === spec.id && task ? run : null;
  // Built from the task as it was when the run started, so ticking a box mid-run never changes the script.
  const script = useMemo(() => (active && task ? checkRun(spec, task) : null), [active?.key, spec.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const fails = new Set((spec.failing ?? []).map((f) => f.id));
  const verdict = (id: string): "pass" | "fail" | null => (script && time >= script.verdictAt[id] ? (fails.has(id) ? "fail" : "pass") : null);

  const onTime = (t: number) => {
    setTime(t);
    // At the end of the run, write the verdicts onto the task once.
    if (!script || !task || !active || t < script.end || applied.current === `${spec.id}:${active.key}`) return;
    applied.current = `${spec.id}:${active.key}`;
    const criteria = task.criteria.map((c) => ({ ...c, done: !fails.has(c.id) }));
    const passed = criteria.filter((c) => c.done).length;
    updateTask(task.id, { criteria, updated: 0 }, `${task.id}: ${passed} of ${criteria.length} criteria pass`);
  };

  const start = () => {
    setTime(0);
    setRun((r) => ({ spec: spec.id, key: (r?.key ?? 0) + 1 }));
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Specs</h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">What each task has to do, written before an agent starts on it.</p>
        </div>
        <Select size="sm" aria-label={named("Spec")} value={spec.id} onChange={(e) => go("specs", { spec: e.target.value })} options={SPECS.map((s) => ({ value: s.id, label: s.title }))} className="w-52 lg:hidden" />
      </header>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[200px_minmax(0,1fr)] 2xl:grid-cols-[200px_minmax(0,1fr)_minmax(0,400px)]">
        <nav aria-label={named("Specs")} className="hidden lg:block">
          <ul className="flex flex-col gap-0.5">
            {SPECS.map((s) => {
              const on = s.id === spec.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-current={on ? "page" : undefined}
                    onClick={() => go("specs", { spec: s.id })}
                    className={cn("flex w-full cursor-pointer flex-col items-start rounded-lg px-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "bg-muted" : "hover:bg-muted/60")}
                  >
                    <span className="text-[13px] font-medium">{s.title}</span>
                    <span className="text-[12px] text-muted-foreground">
                      <RepoTag repo={s.repo} short /> · {s.status === "approved" ? "Approved" : "Draft"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <article aria-labelledby={`${spec.id}-title`} className="min-w-0 rounded-2xl border bg-card px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
            <Badge size="sm" tone={spec.status === "approved" ? "success" : "neutral"}>
              {spec.status === "approved" ? "Approved" : "Draft"}
            </Badge>
            <RepoTag repo={spec.repo} />
            <span>·</span>
            <span className="inline-flex items-center gap-1.5">
              <ActorMark actor={ACTOR_BY_ID[spec.owner]} />
              {ACTOR_BY_ID[spec.owner]?.name}
            </span>
            <span>· edited {ago(spec.edited)}</span>
          </div>
          <h2 id={`${spec.id}-title`} className="mt-3 text-2xl font-semibold tracking-tight">
            {spec.title}
          </h2>
          <p className="mt-2 max-w-[62ch] text-[14.5px] leading-relaxed text-muted-foreground">{spec.summary}</p>
          {spec.sections.map((sec) => (
            <section key={sec.title} className="mt-6">
              <h3 className="text-[14px] font-semibold">{sec.title}</h3>
              {sec.body && <p className="mt-1.5 max-w-[66ch] text-[13.5px] leading-relaxed">{sec.body}</p>}
              {sec.bullets && (
                <ul className="mt-1.5 flex max-w-[66ch] list-disc flex-col gap-1 pl-5 text-[13.5px] leading-relaxed marker:text-muted-foreground">
                  {sec.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          {task && (
            <section className="mt-6">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[14px] font-semibold">Acceptance criteria</h3>
                <button type="button" onClick={() => openTask(task.id)} className="cursor-pointer rounded-[6px] text-[12.5px] tabular-nums text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                  from {task.id}
                </button>
                <StatusBadge task={task} />
              </div>
              <ol className="mt-2 flex flex-col gap-1.5">
                {task.criteria.map((c, i) => {
                  const v = verdict(c.id);
                  return (
                    <li key={c.id} className="flex items-start gap-2.5 rounded-lg border px-3 py-2 text-[13.5px]">
                      <span
                        className={cn(
                          "mt-0.5 grid size-4 flex-none place-items-center rounded-full border",
                          v === "fail" ? "border-red-500 bg-red-500 text-white" : c.done || v === "pass" ? "border-emerald-500 bg-emerald-500 text-white" : "border-border text-transparent",
                        )}
                        aria-hidden="true"
                      >
                        {glyph(v === "fail" ? ICON.close : ICON.check, "size-2.5 [stroke-width:2.4]")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="mr-1.5 text-muted-foreground tabular-nums">C{i + 1}</span>
                        {c.text}
                      </span>
                      <span className={cn("flex-none text-[12px]", v === "fail" ? "text-red-600 dark:text-red-400" : c.done || v === "pass" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
                        {v === "fail" ? "Fails" : v === "pass" ? "Passes" : c.done ? "Met" : "Open"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </article>

        <section aria-label={named("Check run")} className="min-w-0 lg:col-start-2 2xl:col-start-auto">
          <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3">
            <div className="flex items-center gap-3 px-1 pt-0.5">
              <div className="min-w-0 flex-1">
                <h2 className="text-[14px] font-semibold tracking-tight">Check against the spec</h2>
                <p className="text-[12.5px] text-muted-foreground">An agent runs one test per criterion and ticks what passes.</p>
              </div>
              <Button size="sm" variant={active ? "secondary" : "primary"} icon={glyph(active ? ICON.refresh : ICON.play, "size-3.5")} onClick={start} disabled={!task || !task.criteria.length}>
                {active ? "Run again" : "Run check"}
              </Button>
            </div>
            {active && script ? (
              <AgentCli key={`${spec.id}-${active.key}`} steps={script.steps} autoPlay controls={false} onTimeChange={onTime} height={340} className="w-full" />
            ) : (
              <div className="grid h-[200px] place-items-center rounded-xl border border-dashed text-center">
                <div className="max-w-[30ch] px-4">
                  <p className="text-[13px] font-medium">No check run yet</p>
                  <p className="mt-1 text-[12.5px] text-muted-foreground">
                    {task ? `Run check tests ${task.criteria.length} criteria of ${task.id} with ${spec.check.split(" ")[0]}.` : "This spec has no task yet."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

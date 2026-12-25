"use client";
/**
 * Agent Tasks: where coding jobs are handed to background agents. The composer collects the job, repository, branch and model;
 * each task becomes a card that moves from queued through setup and running steps to waiting for review, with its
 * diff stat, files and checks, and a pull request button. Cards open in place to their step log and changed files;
 * running work can be cancelled, stopped work retried, and done work archived (with undo).
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { Archive, Check, ChevronDown, CircleCheck, CircleSlash, CircleX, Clock, FolderGit2, GitBranch, GitMerge, GitPullRequest, RotateCcw, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Menu } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { Fold, MotionStyle, Odometer, RowShell, SwapText, prefersReducedMotion, useMotionList } from "@/lib/some-uiux/motion";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import {
  FILTER_OF,
  SAMPLE_EPOCH,
  branchFor,
  demoPhases,
  isLive,
  sampleModels,
  sampleRepositories,
  sampleRunningPhases,
  sampleTasks,
  type AgentModel,
  type AgentRepository,
  type AgentTask,
  type AgentTaskFilter,
  type DemoPhase,
  type PullRequestRef,
  type StartRequest,
} from "./agent-tasks-data";

export { sampleModels, sampleRepositories, sampleTasks } from "./agent-tasks-data";
export type { AgentModel, AgentRepository, AgentTask, AgentTaskCheck, AgentTaskFile, AgentTaskFilter, AgentTaskStatus, AgentTaskStep, PullRequestRef, StartRequest } from "./agent-tasks-data";

export interface AgentTasksProps {
  /** Ordered newest first. Once you pass any data the card stops simulating: buttons only call back and your store changes the list. */
  tasks?: AgentTask[];
  repositories?: AgentRepository[];
  /** The first model is the default. */
  models?: AgentModel[];
  /** Start or ⌘/Ctrl+Enter. If it rejects, the prompt stays and the message appears below the composer. */
  onStart?: (request: StartRequest) => void | Promise<void>;
  /** Creates the pull request for a task in review; throwing offers Try again. Without it only the demo tasks have the button. */
  onCreatePullRequest?: (task: AgentTask) => PullRequestRef | Promise<PullRequestRef>;
  onCancel?: (task: AgentTask) => void;
  onRetry?: (task: AgentTask) => void;
  /** The card is hidden right away with a six-second Undo, which only brings it back in this card. */
  onArchive?: (task: AgentTask) => void;
  defaultFilter?: AgentTaskFilter;
  className?: string;
}

const FILTERS: { value: AgentTaskFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "review", label: "To review" },
  { value: "closed", label: "Closed" },
];

const UNDO_MS = 6000;
/** The wall clock, read only in effects and event handlers (never during render). */
const wallClock = () => Date.now();
const FIRST_SIM_PR = 214;

function Spark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5l1.6 4.9 4.9 1.6-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z" />
    </svg>
  );
}

function elapsed(ms: number): { short: string; long: string } {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  if (h) return { short: `${h}h ${m}m`, long: `${plural(h, "hour")} ${plural(m, "minute")}` };
  if (m) return { short: `${m}m ${sec}s`, long: `${plural(m, "minute")} ${plural(sec, "second")}` };
  return { short: `${sec}s`, long: plural(sec, "second") };
}

type PrState = { phase: "opening" | "open" | "failed"; pr?: PullRequestRef; error?: string };

export function AgentTasks(props: AgentTasksProps) {
  // The demo tasks run when no data is given.
  const data = orSample(props, { tasks: undefined, repositories: sampleRepositories, models: sampleModels });
  return <AgentTasksView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function AgentTasksView({ data, sample }: { data: AgentTasksProps; sample: boolean }) {
  const { tasks: tasksProp, repositories = NONE, models = NONE, onStart, onCreatePullRequest, onCancel, onRetry, onArchive, defaultFilter = "all", className } = data;
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const reduced = useReducedMotion();
  const demo = sample;

  const [own, setOwn] = useState<AgentTask[]>(() => sampleTasks(SAMPLE_EPOCH));
  const tasks = demo ? own : tasksProp ?? NONE;
  const [now, setNow] = useState<number | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  // The archived task stays in state while the Undo strip folds away, so its title never goes blank.
  const [undo, setUndo] = useState<AgentTask | null>(null);
  const [undoOpen, setUndoOpen] = useState(false);
  const [filter, setFilter] = useState<AgentTaskFilter>(defaultFilter);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [prs, setPrs] = useState<Record<string, PrState>>({});
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const [say, setSay] = useState("");

  const [prompt, setPrompt] = useState("");
  // The first ones are picked as soon as the lists are there, which can be after mount, and stay when the order changes.
  // A pick that is gone gives way to the first.
  const [pickedRepo, setRepo] = useState("");
  if (!pickedRepo && repositories[0]) setRepo(repositories[0].name);
  const repoInfo = repositories.find((r) => r.name === pickedRepo) ?? repositories[0];
  const repo = repoInfo?.name ?? "";
  const [pickedBranch, setBranch] = useState("");
  const branch = pickedBranch && (repoInfo?.branches ?? [pickedBranch]).includes(pickedBranch) ? pickedBranch : (repoInfo?.defaultBranch ?? "main");
  const [pickedModel, setModel] = useState("");
  if (!pickedModel && models[0]) setModel(models[0].id);
  const model = (models.find((m) => m.id === pickedModel) ?? models[0])?.id ?? "";
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);

  const latest = useRef({ onStart, onCreatePullRequest, onCancel, onRetry, onArchive, demo });
  useEffect(() => {
    latest.current = { onStart, onCreatePullRequest, onCancel, onRetry, onArchive, demo };
  });

  /* ── Demo engine: one chained timer per task ── */
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const plans = useRef(new Map<string, { phases: DemoPhase[]; index: number }>());
  const engaged = useRef(new Set<string>());
  const taskSeq = useRef(0);
  const clearTimer = useCallback((tid: string) => {
    clearTimeout(timers.current.get(tid));
    timers.current.delete(tid);
  }, []);
  const schedule = useCallback(
    (tid: string) => {
      const next = () => {
        const plan = plans.current.get(tid);
        if (!plan || plan.index >= plan.phases.length) return;
        const phase = plan.phases[plan.index]!;
        clearTimer(tid);
        timers.current.set(
          tid,
          setTimeout(() => {
            timers.current.delete(tid);
            plan.index++;
            const at = wallClock();
            setOwn((list) => list.map((t) => (t.id === tid ? phase.apply(t, at) : t)));
            // Only tasks the reader started announce that they finished.
            if (plan.index >= plan.phases.length && engaged.current.has(tid)) setSay("A task is ready for review.");
            next();
          }, phase.after),
        );
      };
      next();
    },
    [clearTimer],
  );
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  // After mount: the demo moves onto the real clock and the running sample task carries on.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the clock has to wait for the client
    setNow(wallClock());
    if (!latest.current.demo) return;
    setOwn(sampleTasks(wallClock()));
    plans.current.set("fare-tests", { phases: sampleRunningPhases, index: 0 });
    schedule("fare-tests");
  }, [schedule]);

  // One clock ticks once a second while anything runs.
  const anyLive = tasks.some((t) => isLive(t.status));
  useEffect(() => {
    if (!anyLive) return;
    const t = setInterval(() => setNow(wallClock()), 1000);
    return () => clearInterval(t);
  }, [anyLive]);

  const visibleTasks = tasks.filter((t) => !hidden.has(t.id));
  const counts = useMemo(() => {
    const c: Record<AgentTaskFilter, number> = { all: 0, active: 0, review: 0, closed: 0 };
    for (const t of visibleTasks) {
      c.all++;
      c[FILTER_OF[t.status]]++;
    }
    return c;
  }, [visibleTasks]);
  const shown = visibleTasks.filter((t) => filter === "all" || FILTER_OF[t.status] === filter);
  const rows = useMotionList(shown, (t) => t.id);
  const modelOf = (mid: string) => models.find((m) => m.id === mid);

  const focusSoon = (selector: string, fallback?: () => HTMLElement | null | undefined) =>
    requestAnimationFrame(() => {
      const el = root.current?.querySelector<HTMLElement>(selector) ?? fallback?.();
      el?.focus({ preventScroll: true });
    });
  /** Where focus goes when a card leaves the filtered list: the next card, the previous one, or the selected filter tab. */
  const neighbourOf = (id: string, list: AgentTask[] = shown) => {
    const i = list.findIndex((x) => x.id === id);
    const n = list[i + 1] ?? list[i - 1];
    return n ? `[data-su-task-toggle="${CSS.escape(n.id)}"]` : '[role="tab"][aria-selected="true"]';
  };
  const stays = (status: AgentTask["status"]) => filter === "all" || FILTER_OF[status] === filter;

  // A card that leaves the list on its own (a task finishing under Active) hands focus on instead of dropping it.
  const lastFocus = useRef<{ id: string; list: AgentTask[] } | null>(null);
  const shownKey = shown.map((t) => t.id).join("|");
  useLayoutEffect(() => {
    const last = lastFocus.current;
    if (!last || shown.some((t) => t.id === last.id)) return;
    lastFocus.current = null;
    if (document.activeElement && document.activeElement !== document.body) return;
    root.current?.querySelector<HTMLElement>(neighbourOf(last.id, last.list))?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the ids that are shown
  }, [shownKey]);
  const trackFocus = (e: FocusEvent<HTMLElement>) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-su-task-card]")?.dataset.suTaskCard;
    lastFocus.current = id ? { id, list: shown } : null;
  };

  /* ── Actions ── */
  const start = async () => {
    const text = prompt.trim();
    if (!text || starting) return;
    const request: StartRequest = { prompt: text, repo, branch, model };
    setStartError("");
    setStarting(true);
    try {
      await latest.current.onStart?.(request);
    } catch (e) {
      setStarting(false);
      setStartError(e instanceof Error && e.message ? e.message : "The task could not be started.");
      return;
    }
    setStarting(false);
    setPrompt("");
    if (filter !== "all" && filter !== "active") setFilter("all");
    if (latest.current.demo) {
      const tid = `task-${++taskSeq.current}`;
      const task: AgentTask = { id: tid, title: text, repo, branch: branchFor(text), baseBranch: branch, model, status: "queued", startedAt: wallClock(), step: "Waiting for a runner" };
      setOwn((list) => [task, ...list]);
      setFresh((f) => new Set(f).add(tid));
      engaged.current.add(tid);
      plans.current.set(tid, { phases: demoPhases(text), index: 0 });
      schedule(tid);
      setSay(`Started “${text}” on ${repo}. This run is simulated.`);
    } else setSay(`Started “${text}”${repo && ` on ${repo}`}.`);
    promptRef.current?.focus({ preventScroll: true });
  };

  const cancel = (t: AgentTask) => {
    latest.current.onCancel?.(t);
    if (latest.current.demo) {
      clearTimer(t.id);
      plans.current.delete(t.id);
      setOwn((list) => list.map((x) => (x.id === t.id ? { ...x, status: "cancelled", finishedAt: wallClock(), steps: (x.steps ?? []).map((s) => (s.state === "active" ? { ...s, state: "failed" as const } : s)) } : x)));
    }
    setSay(`Cancelled “${t.title}”.`);
    // Under a filter that hides cancelled tasks the card leaves, so focus goes to its neighbour.
    focusSoon(stays("cancelled") ? `[data-su-task-action="retry-${CSS.escape(t.id)}"]` : neighbourOf(t.id));
  };

  const retry = (t: AgentTask) => {
    latest.current.onRetry?.(t);
    if (latest.current.demo) {
      engaged.current.add(t.id);
      const phases = demoPhases(t.title);
      plans.current.set(t.id, { phases, index: 0 });
      setOwn((list) => list.map((x) => (x.id === t.id ? { ...x, status: "queued", startedAt: wallClock(), finishedAt: undefined, error: undefined, step: "Waiting for a runner", steps: [], files: undefined, checks: undefined } : x)));
      schedule(t.id);
    }
    setSay(`Retrying “${t.title}”.`);
    focusSoon(stays("queued") ? `[data-su-task-action="cancel-${CSS.escape(t.id)}"]` : neighbourOf(t.id));
  };

  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(undoTimer.current ?? undefined), []);
  const archive = (t: AgentTask) => {
    latest.current.onArchive?.(t);
    // Focus moves to the neighbouring card before this one leaves, or to the task field when it was the last.
    const index = shown.findIndex((x) => x.id === t.id);
    const neighbour = shown[index + 1] ?? shown[index - 1];
    setHidden((h) => new Set(h).add(t.id));
    setUndo(t);
    setUndoOpen(true);
    setSay(`Archived “${t.title}”. Undo is available for six seconds.`);
    clearTimeout(undoTimer.current ?? undefined);
    undoTimer.current = setTimeout(() => {
      // A focused Undo is about to fold away: focus moves to the selected filter tab first.
      if (root.current?.querySelector("[data-su-task-undo]")?.contains(document.activeElement)) root.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
      setUndoOpen(false);
    }, UNDO_MS);
    focusSoon(neighbour ? `[data-su-task-toggle="${CSS.escape(neighbour.id)}"]` : "[data-su-task-prompt]");
  };
  const undoArchive = () => {
    if (!undo || !undoOpen) return;
    const t = undo;
    setHidden((h) => {
      const n = new Set(h);
      n.delete(t.id);
      return n;
    });
    setUndoOpen(false);
    clearTimeout(undoTimer.current ?? undefined);
    setSay(`Restored “${t.title}”.`);
    focusSoon(`[data-su-task-toggle="${CSS.escape(t.id)}"]`, () => promptRef.current);
  };

  const simPr = useRef(FIRST_SIM_PR);
  const prTimers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const t = prTimers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const createPr = async (t: AgentTask) => {
    const cur = prs[t.id];
    if (t.pullRequest || cur?.phase === "opening" || cur?.phase === "open") return;
    setPrs((p) => ({ ...p, [t.id]: { phase: "opening" } }));
    const handler = latest.current.onCreatePullRequest;
    try {
      let pr: PullRequestRef;
      if (handler) pr = await handler(t);
      else {
        const { promise, resolve } = Promise.withResolvers<void>();
        const timer = setTimeout(resolve, prefersReducedMotion() ? 300 : 1100);
        prTimers.current.add(timer);
        await promise;
        prTimers.current.delete(timer);
        pr = { number: simPr.current++, state: "open" };
      }
      // The button becomes a link (or a label): focus goes back to the card, unless the reader has moved on.
      const active = document.activeElement;
      const card = root.current?.querySelector(`[data-su-task-card="${CSS.escape(t.id)}"]`);
      const follow = !active || active === document.body || !!card?.contains(active);
      setPrs((p) => ({ ...p, [t.id]: { phase: "open", pr } }));
      if (follow) focusSoon(`[data-su-task-toggle="${CSS.escape(t.id)}"]`);
      setSay(`Pull request #${pr.number} is open for “${t.title}”.${handler ? "" : " This preview simulates it."}`);
    } catch (e) {
      const message = e instanceof Error && e.message ? e.message : "The pull request could not be opened.";
      setPrs((p) => ({ ...p, [t.id]: { phase: "failed", error: message } }));
      setSay(`Could not open the pull request. ${message}`);
    }
  };

  const toggle = (tid: string) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(tid)) n.delete(tid);
      else n.add(tid);
      return n;
    });

  const onPromptKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void start();
    }
  };

  const chip = cn("inline-flex h-7 max-w-full min-w-0 items-center gap-1.5 rounded-[8px] px-2 text-[12.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground [&_svg]:size-3.5 [&_svg]:shrink-0", focusRing);
  const empty = !prompt.trim();

  return (
    <section ref={root} aria-label="Agent tasks" className={cn("@container w-full max-w-[760px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <div className="p-3 @min-[440px]:p-4">
        <div className="rounded-[12px] bg-background shadow-[0_0_0_1px_var(--border)] focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_60%,var(--border))] dark:bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))]">
          <label htmlFor={`${id}-prompt`} className="sr-only">
            Task for the agent
          </label>
          <textarea
            ref={promptRef}
            id={`${id}-prompt`}
            data-su-task-prompt=""
            rows={2}
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              if (startError) setStartError("");
            }}
            onKeyDown={onPromptKey}
            placeholder="What should the agent work on?"
            aria-invalid={startError ? true : undefined}
            aria-describedby={startError ? `${id}-error` : undefined}
            className="block w-full resize-none bg-transparent px-3.5 pt-3 text-[14px] leading-[22px] outline-none placeholder:text-muted-foreground"
          />
          <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5 px-2 pb-2 pt-1">
            {repositories.length > 0 && <Menu
              aria-label="Repository"
              items={repositories.map((r) => ({ id: r.name, label: r.name, kind: "radio" as const, checked: r.name === repo }))}
              onSelect={(item) => {
                const r = repositories.find((x) => x.name === item.id);
                if (!r) return;
                setRepo(r.name);
                setBranch(r.defaultBranch);
              }}
              trigger={
                <button type="button" className={chip} aria-label={`Repository: ${repo}`}>
                  <FolderGit2 aria-hidden="true" />
                  <span className="truncate">{repo}</span>
                  <ChevronDown aria-hidden="true" className="opacity-60" />
                </button>
              }
            />}
            {repositories.length > 0 && <Menu
              aria-label="Branch"
              items={(repoInfo?.branches ?? [branch]).map((b) => ({ id: b, label: b, kind: "radio" as const, checked: b === branch }))}
              onSelect={(item) => setBranch(item.id)}
              trigger={
                <button type="button" className={chip} aria-label={`Branch: ${branch}`}>
                  <GitBranch aria-hidden="true" />
                  <span className="truncate">{branch}</span>
                  <ChevronDown aria-hidden="true" className="opacity-60" />
                </button>
              }
            />}
            {models.length > 0 && <Menu
              aria-label="Model"
              items={models.map((m) => ({ id: m.id, label: m.name, kind: "radio" as const, checked: m.id === model }))}
              onSelect={(item) => setModel(item.id)}
              trigger={
                <button type="button" className={chip} aria-label={`Model: ${modelOf(model)?.name ?? model}`}>
                  <span aria-hidden="true" className="inline-flex text-primary [&_svg]:size-3.5">
                    <Spark />
                  </span>
                  <span className="truncate">{modelOf(model)?.short ?? modelOf(model)?.name ?? model}</span>
                  <ChevronDown aria-hidden="true" className="opacity-60" />
                </button>
              }
            />}
            <span className="ml-auto flex items-center gap-2">
              <span aria-hidden="true" className="flex gap-0.5 @max-[519px]:hidden">
                <Kbd size="sm">⌘</Kbd>
                <Kbd size="sm">↵</Kbd>
              </span>
              <Button size="sm" onClick={() => void start()} aria-disabled={empty || undefined} aria-keyshortcuts="Meta+Enter Control+Enter" loading={starting} className={cn(empty && "opacity-50")}>
                Start
              </Button>
            </span>
          </div>
        </div>
        {startError && (
          <p id={`${id}-error`} role="alert" className="mt-2 flex items-start gap-1.5 text-[12.5px] leading-5 text-red-700 dark:text-red-400">
            <CircleX aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            {startError}
          </p>
        )}
      </div>

      <div className="relative px-3 @min-[440px]:px-4">
        <div className="-mx-1 overflow-x-auto px-1 pb-1 [mask-image:linear-gradient(to_right,black_calc(100%-16px),transparent)] [scrollbar-width:none] @min-[520px]:[mask-image:none]">
          <SegmentedControl
            aria-label="Filter tasks"
            size="sm"
            className="w-max"
            role="tablist"
            value={filter}
            onValueChange={(v) => setFilter(v as AgentTaskFilter)}
            options={FILTERS.map((f) => ({
              value: f.value,
              id: `${id}-tab-${f.value}`,
              controls: `${id}-list`,
              label: (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  {f.label}
                  <Odometer value={counts[f.value]} className="text-muted-foreground" />
                </span>
              ),
            }))}
          />
        </div>
      </div>

      <Fold open={undoOpen} ms={200}>
        <div data-su-task-undo="" className="mx-3 mt-2 flex items-center gap-3 rounded-[10px] bg-muted/60 px-3 py-2 text-[12.5px] leading-5 @min-[440px]:mx-4">
          <Archive aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate">Archived “{undo?.title}”</span>
          <Button size="xs" variant="secondary" icon={<RotateCcw />} onClick={undoArchive}>
            Undo
          </Button>
        </div>
      </Fold>

      <div id={`${id}-list`} role="tabpanel" aria-labelledby={`${id}-tab-${filter}`} className="px-3 pb-2 pt-1 @min-[440px]:px-4">
        {rows.length === 0 ? (
          <p className="px-1 py-8 text-center text-[13px] text-muted-foreground">{filter === "review" ? "Nothing is waiting for review." : filter === "active" ? "No task is running right now." : filter === "closed" ? "No merged or cancelled tasks yet." : "Describe a task above to start an agent."}</p>
        ) : (
          <ul className="flex flex-col" onFocus={trackFocus}>
            {rows.map((row) => (
              <RowShell key={row.key} row={row} className="group/row -mx-2" innerClassName="mx-2 border-b border-border group-last/row:border-b-0">
                <TaskCard
                  task={row.item}
                  model={modelOf(row.item.model)}
                  now={now}
                  expanded={open.has(row.item.id)}
                  onToggle={() => toggle(row.item.id)}
                  pr={row.item.pullRequest ? { phase: "open", pr: row.item.pullRequest } : prs[row.item.id]}
                  fresh={fresh.has(row.item.id)}
                  reduced={reduced}
                  onCancel={() => cancel(row.item)}
                  onRetry={() => retry(row.item)}
                  onArchive={() => archive(row.item)}
                  onCreatePr={demo || onCreatePullRequest ? () => void createPr(row.item) : undefined}
                />
              </RowShell>
            ))}
          </ul>
        )}
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {say}
      </p>
    </section>
  );
}

/** An opened pull request: a link when it has a url, a label otherwise. */
function PrLink({ pr }: { pr: PullRequestRef }) {
  const merged = pr.state === "merged";
  const href = safeHref(pr.url);
  const body = (
    <>
      {merged ? <GitMerge aria-hidden="true" className="size-3.5" /> : <GitPullRequest aria-hidden="true" className="size-3.5" />}
      PR #{pr.number} {merged ? "merged" : "open"}
    </>
  );
  const cls = "inline-flex h-7 items-center gap-1.5 rounded-[8px] px-2 text-[12.5px] font-medium whitespace-nowrap";
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(cls, "text-foreground underline-offset-2 hover:bg-muted hover:underline", focusRing)}>
      {body}
    </a>
  ) : (
    <span className={cn(cls, "text-muted-foreground")}>{body}</span>
  );
}

const STATUS: Record<AgentTask["status"], { label: string; tone: string; icon: ReactNode }> = {
  queued: { label: "Queued", tone: "text-muted-foreground", icon: <Clock /> },
  "setting-up": { label: "Setting up the environment", tone: "text-muted-foreground", icon: null },
  running: { label: "Running", tone: STATE_TEXT.busy, icon: null },
  ready: { label: "Needs review", tone: STATE_TEXT.blocked, icon: <CircleCheck /> },
  merged: { label: "Merged", tone: STATE_TEXT.finished, icon: <GitMerge /> },
  failed: { label: "Failed", tone: STATE_TEXT.failed, icon: <CircleX /> },
  cancelled: { label: "Cancelled", tone: "text-muted-foreground", icon: <CircleSlash /> },
};

function TaskCard({
  task,
  model,
  now,
  expanded,
  onToggle,
  pr,
  fresh,
  reduced,
  onCancel,
  onRetry,
  onArchive,
  onCreatePr,
}: {
  task: AgentTask;
  model?: AgentModel;
  now: number | null;
  expanded: boolean;
  onToggle: () => void;
  pr?: PrState;
  fresh: boolean;
  reduced: boolean;
  onCancel: () => void;
  onRetry: () => void;
  onArchive: () => void;
  onCreatePr?: () => void;
}) {
  const detailsId = useId();
  const card = useRef<HTMLDivElement>(null);
  const live = isLive(task.status);
  const info = STATUS[task.status];
  const end = task.finishedAt ?? (live ? now : null);
  const time = end !== null && end !== undefined && task.startedAt ? elapsed(end - task.startedAt) : null;
  const files = task.files ?? [];
  const add = files.reduce((n, f) => n + f.additions, 0);
  const del = files.reduce((n, f) => n + f.deletions, 0);
  const checks = task.checks ?? [];
  const failedChecks = checks.filter((c) => c.state === "failed").length;
  const label = task.status === "running" || task.status === "queued" || task.status === "setting-up" ? (task.step ?? info.label) : info.label;

  // When the status swaps the actions while one of them has focus, focus follows the control that replaced it.
  const actionsFocused = useRef(false);
  const prevStatus = useRef(task.status);
  useLayoutEffect(() => {
    if (prevStatus.current === task.status) return;
    prevStatus.current = task.status;
    // Only when the focused action really vanished (focus fell to the page), never from somewhere else.
    if (!actionsFocused.current || document.activeElement !== document.body) return;
    const pick = live ? "cancel" : task.status === "failed" || task.status === "cancelled" ? "retry" : task.status === "ready" ? "pr" : "toggle";
    const el = card.current?.querySelector<HTMLElement>(pick === "toggle" ? "[data-su-task-toggle]" : `[data-su-task-action^="${pick}-"]`) ?? card.current?.querySelector<HTMLElement>("[data-su-task-toggle]");
    el?.focus({ preventScroll: true });
  }, [task.status, live]);

  const prLabel = pr?.phase === "opening" ? "Opening…" : pr?.phase === "failed" ? "Try again" : "Create PR";

  return (
    <div ref={card} data-su-task-card={task.id} className={cn("py-3", fresh && !reduced && "su-m-flash -mx-2 rounded-[10px] px-2")}>
      <button type="button" data-su-task-toggle={task.id} aria-expanded={expanded} aria-controls={detailsId} onClick={onToggle} className={cn("-mx-1.5 flex w-[calc(100%+12px)] items-start gap-3 rounded-[8px] px-1.5 py-0.5 text-left transition-colors hover:bg-muted/50", focusRing, "focus-visible:-outline-offset-2")}>
        <span className="line-clamp-2 min-w-0 flex-1 text-[14px] font-medium leading-5 [overflow-wrap:anywhere]">{task.title}</span>
        <span className="flex shrink-0 items-center gap-1.5 pt-px text-[12px] leading-5 tabular-nums text-muted-foreground">
          {time && (
            <span aria-label={live ? `Running for ${time.long}` : `Took ${time.long}`} role={live ? "timer" : undefined}>
              {time.short}
            </span>
          )}
          <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", expanded && "rotate-180")} />
        </span>
      </button>

      <p className="mt-1 flex min-w-0 items-center gap-x-3 text-[12px] leading-5 text-muted-foreground [&_svg]:size-3.5 [&_svg]:shrink-0">
        <span className="flex shrink-0 items-center gap-1">
          <FolderGit2 aria-hidden="true" />
          {task.repo}
        </span>
        <span className="flex min-w-0 items-center gap-1" title={task.branch}>
          <GitBranch aria-hidden="true" />
          <span className="truncate font-mono text-[11.5px]">{task.branch}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 @max-[419px]:hidden">
          <span aria-hidden="true" className="inline-flex text-primary [&_svg]:size-3">
            <Spark />
          </span>
          {model?.name ?? task.model}
        </span>
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1 text-[12.5px] leading-5">
          <span className={cn("flex min-w-0 items-center gap-1.5", info.tone)}>
            <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5">
              {info.icon ?? <Spinner label="" className="size-3.5" />}
            </span>
            <SwapText value={label} className="min-w-0 truncate">
              {(task.status === "running" || task.status === "setting-up") && !reduced ? <ShimmerText text={label} variant="sweep" duration={1.8} /> : label}
            </SwapText>
            {files.length > 0 && task.status !== "failed" && (
              <span className="ml-1.5 flex shrink-0 items-center gap-1.5 text-muted-foreground" aria-label={`${add} lines added, ${del} removed, ${files.length} files changed`}>
                <span className="font-mono text-[12px] tabular-nums">
                  <span className="text-emerald-700 dark:text-emerald-400">+{add}</span> <span className="text-red-700 dark:text-red-400">−{del}</span>
                </span>
                <span aria-hidden="true" className="flex h-1.5 w-10 overflow-hidden rounded-full bg-muted @max-[419px]:hidden">
                  <span className="bg-emerald-600 dark:bg-emerald-400" style={{ width: `${(add / Math.max(1, add + del)) * 100}%` }} />
                  <span className="bg-red-600 dark:bg-red-400" style={{ width: `${(del / Math.max(1, add + del)) * 100}%` }} />
                </span>
                <span>
                  {files.length} file{files.length === 1 ? "" : "s"}
                </span>
              </span>
            )}
          </span>
          {task.status === "failed" && task.error && <span className="text-muted-foreground [overflow-wrap:anywhere]">{task.error}</span>}
          {checks.length > 0 && task.status !== "failed" && (
            <span className={cn("flex items-center gap-1.5", failedChecks ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>
              {failedChecks ? <ShieldAlert aria-hidden="true" className="size-3.5" /> : <ShieldCheck aria-hidden="true" className="size-3.5 text-emerald-700 dark:text-emerald-400" />}
              {failedChecks ? `${failedChecks} of ${checks.length} checks failed` : `${checks.length} check${checks.length === 1 ? "" : "s"} passed`}
            </span>
          )}
        </div>

        <div
          className="flex shrink-0 items-center gap-1.5 @max-[419px]:w-full @max-[419px]:justify-end"
          onFocus={() => (actionsFocused.current = true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) actionsFocused.current = false;
          }}
        >
          <div key={live ? "live" : task.status} className="flex items-center gap-1.5 animate-[su-agent-tasks-in_160ms_ease-out] motion-reduce:animate-none">
            {live && (
              <Button size="sm" variant="secondary" icon={<X />} data-su-task-action={`cancel-${task.id}`} onClick={onCancel}>
                Cancel
              </Button>
            )}
            {(task.status === "failed" || task.status === "cancelled") && (
              <Button size="sm" variant="secondary" icon={<RotateCcw />} data-su-task-action={`retry-${task.id}`} onClick={onRetry}>
                Retry
              </Button>
            )}
            {pr?.phase === "open" && pr.pr && (task.status === "ready" || task.status === "merged") && <PrLink pr={pr.pr} />}
            {onCreatePr && task.status === "ready" && pr?.phase !== "open" && (
              <Button
                size="sm"
                icon={pr?.phase === "opening" ? <Spinner label="" className="size-[1.1em]" /> : <GitPullRequest />}
                data-su-task-action={`pr-${task.id}`}
                onClick={onCreatePr}
                aria-busy={pr?.phase === "opening" || undefined}
              >
                <span className="grid [&>*]:[grid-area:1/1]">
                  <span className="invisible whitespace-nowrap" aria-hidden="true">
                    Create PR
                  </span>
                  <SwapText value={prLabel} className="whitespace-nowrap text-left">
                    {prLabel}
                  </SwapText>
                </span>
              </Button>
            )}
          </div>
          {(task.status === "ready" || task.status === "merged" || task.status === "failed" || task.status === "cancelled") && (
            <Tooltip content="Archive">
              <button type="button" aria-label={`Archive “${task.title}”`} onClick={onArchive} className={cn("inline-flex size-7 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&_svg]:size-4", focusRing)}>
                <Archive aria-hidden="true" />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
      {pr?.phase === "failed" && <p className="mt-1.5 text-right text-[12.5px] leading-5 text-red-700 dark:text-red-400">{pr.error}</p>}

      <Fold open={expanded} ms={240}>
        <div id={detailsId} className="mt-3 grid gap-3 @min-[600px]:grid-cols-2">
          <section aria-label="Steps" className="rounded-[10px] bg-muted/45 px-3 py-2.5 dark:bg-muted/35">
            <h4 className="mb-1.5 text-[12px] font-medium text-muted-foreground">Steps</h4>
            {(task.steps ?? []).length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No steps yet.</p>
            ) : (
              <ol className="flex flex-col gap-1">
                {(task.steps ?? []).map((s, i) => (
                  <li key={`${i}-${s.text}`} className="flex items-start gap-2 text-[12.5px] leading-5">
                    <span aria-hidden="true" className="mt-[3px] inline-flex size-3.5 shrink-0 items-center justify-center">
                      {s.state === "done" ? <Check className="size-3.5 text-emerald-700 dark:text-emerald-400" /> : s.state === "failed" ? <X className="size-3.5 text-red-700 dark:text-red-400" /> : <Spinner label="" className="size-3" />}
                    </span>
                    <span className="sr-only">{s.state === "done" ? "Done: " : s.state === "failed" ? "Failed: " : "In progress: "}</span>
                    <span className={cn("min-w-0 flex-1 [overflow-wrap:anywhere]", s.state === "done" && "text-muted-foreground")}>{s.text}</span>
                    {s.seconds !== undefined && <span className="shrink-0 tabular-nums text-muted-foreground">{elapsed(s.seconds * 1000).short}</span>}
                  </li>
                ))}
              </ol>
            )}
          </section>
          <section aria-label="Changed files" className="rounded-[10px] bg-muted/45 px-3 py-2.5 dark:bg-muted/35">
            <h4 className="mb-1.5 text-[12px] font-medium text-muted-foreground">Changed files</h4>
            {files.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">{live ? "Files show up when the agent is done." : "No files changed."}</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {files.map((f) => {
                  const cut = f.path.lastIndexOf("/") + 1;
                  return (
                    <li key={f.path} className="flex min-w-0 items-center gap-2 font-mono text-[12px] leading-5">
                      <span className="sr-only">{f.status === "added" ? "Added: " : f.status === "deleted" ? "Deleted: " : "Changed: "}</span>
                      <span className="flex min-w-0 flex-1" title={f.path}>
                        <span className="min-w-0 truncate text-muted-foreground">{f.path.slice(0, cut)}</span>
                        <span className="shrink-0">{f.path.slice(cut)}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {f.additions > 0 && <span className="text-emerald-700 dark:text-emerald-400">+{f.additions}</span>} {f.deletions > 0 && <span className="text-red-700 dark:text-red-400">−{f.deletions}</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </Fold>
    </div>
  );
}

"use client";
/**
 * Agent Run: a coding agent's work on a single task, in one card. Each step appears as it begins and the current one
 * shimmers; a tool step unfolds to show what it was given and what it returned. Before writing, the agent waits on a
 * proposed diff for Approve, or for Reject with a note. Once finished, the list collapses to a single line above a
 * result with the files, the checks and a pull request button.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, CircleCheck, CircleSlash, CircleX, FileCode, FileDiff, FilePen, FileText, FlaskConical, GitPullRequest, Hand, ListChecks, RotateCcw, Search, Sparkles, SquareTerminal } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { Fold, MotionStyle, RowShell, SwapText, prefersReducedMotion, useMotionList } from "@/lib/some-uiux/motion";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing, orSample } from "@/lib/some-uiux/utils";
import { sampleScript, useSimulatedRun, type AgentRunState, type AgentRunStep, type AgentRunStepKind, type ChangedFile, type ProposedChange, type PullRequest, type RunScript } from "./agent-run-data";

export { advanceRun, approveRun, rejectRun, sampleScript, skipToGate, startRun, stopRun, useSimulatedRun } from "./agent-run-data";
export type { AgentRunResult, AgentRunState, AgentRunStatus, AgentRunStep, AgentRunStepKind, AgentRunStepStatus, ChangedFile, DiffLine, ProposedChange, PullRequest, RunScript, RunScriptStep } from "./agent-run-data";

export interface AgentRunProps {
  /** The job, shown as the card heading. */
  task?: string;
  /** Which model runs the task; only its name is read out. */
  model?: { name: string; mark?: ReactNode };
  /** The simulated run. Ignored when `run` is set. */
  script?: RunScript;
  /** A live run from your runtime. The card renders exactly this; leave it out to play `script`; without either the card waits. */
  run?: AgentRunState;
  /** Plays the script as soon as a third of the card is visible; false waits for the Start run button. */
  autoPlay?: boolean;
  onApprove?: (change: ProposedChange) => void;
  onReject?: (change: ProposedChange, note: string) => void;
  /** Creates the pull request from the result; throwing shows its message. Without it only the sample has the button, as a labelled demo. */
  onOpenPullRequest?: () => Promise<PullRequest | void> | PullRequest | void;
  onRestart?: () => void;
  className?: string;
}

const KIND_ICON: Record<AgentRunStepKind, ReactNode> = {
  think: <Sparkles />,
  read: <FileText />,
  search: <Search />,
  edit: <FilePen />,
  terminal: <SquareTerminal />,
  test: <FlaskConical />,
  review: <FileDiff />,
};

function Spark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5l1.6 4.9 4.9 1.6-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z" />
    </svg>
  );
}

/** Words per tick and tick length for the closing message. */
const WORDS_PER_TICK = 4;
const TICK_MS = 34;
const SIM_PR = 318;

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const spokenTime = (ms: number) => {
  const s = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return m ? `${m} minute${m === 1 ? "" : "s"} ${s % 60} second${s % 60 === 1 ? "" : "s"}` : `${s} second${s === 1 ? "" : "s"}`;
};
const tally = (file: ChangedFile) => ({ add: file.lines.filter((l) => l.type === "add").length, del: file.lines.filter((l) => l.type === "del").length });

/** The words a step shows for its state. */
function stepLabel(step: AgentRunStep): string {
  const join = (a: string, b?: string) => (b ? `${a} ${b}` : a);
  if (step.status === "running" || step.status === "stopped") return join(step.verb, step.target);
  if (step.status === "waiting") return `Your call on ${step.doneTarget ?? "the edit"}`;
  if (step.status === "rejected") return "Sent back";
  return join(step.doneVerb, step.doneTarget ?? step.target);
}

const NO_SCRIPT: RunScript = { steps: [], result: { summary: "", files: [], checks: [] } };

export function AgentRun(props: AgentRunProps) {
  // The sample run plays when no data is given.
  const data = orSample(props, { task: "Show reading time on blog posts", script: sampleScript, run: undefined });
  return <AgentRunView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function AgentRunView({ data, sample }: { data: AgentRunProps; sample: boolean }) {
  const {
    task = "Agent run",
    model = sample ? { name: "Lumen 4 Pro" } : undefined,
    script,
    run,
    autoPlay = true,
    onApprove,
    onReject,
    onOpenPullRequest,
    onRestart,
    className,
  } = data;
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const restartRef = useRef<HTMLButtonElement>(null);
  const foldRef = useRef<HTMLButtonElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const sim = useSimulatedRun(script ?? NO_SCRIPT, { running: inView && visible });
  // Without a run or a script there is nothing to play: the card waits.
  const live = run !== undefined || !script;
  const state = run ?? sim.state;
  const { status, steps, result } = state;

  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [showSteps, setShowSteps] = useState(false);
  const [status_, setStatus] = useState("");
  const [pr, setPr] = useState<{ phase: "idle" | "opening" | "open" | "failed"; pr?: PullRequest; error?: string }>({ phase: "idle" });
  const [prStatus, setPrStatus] = useState("");

  const latest = useRef({ onApprove, onReject, onOpenPullRequest, onRestart, live, reduced });
  useEffect(() => {
    latest.current = { onApprove, onReject, onOpenPullRequest, onRestart, live, reduced };
  });

  const { start: simStart, skip: simSkip } = sim;
  const begin = useCallback(() => {
    simStart();
    // Reduced motion opens on the first decision instead of playing every step.
    if (prefersReducedMotion()) simSkip();
  }, [simStart, simSkip]);

  // Autostart once, when a third of the card first comes into view.
  const started = useRef(false);
  useEffect(() => {
    const el = root.current;
    if (live || !autoPlay || started.current || !el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || started.current) return;
        started.current = true;
        io.disconnect();
        begin();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [live, autoPlay, begin]);

  // Bumped by Restart, so a pull request that resolves after it is dropped.
  const generation = useRef(0);
  const prTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(prTimer.current), []);
  const resetUi = () => {
    generation.current++;
    clearTimeout(prTimer.current);
    setOpen(new Set());
    setShowSteps(false);
    setPr({ phase: "idle" });
    setPrStatus("");
  };

  // A simulation that started by itself stays quiet; once the reader acts (or the run is live) its milestones are announced.
  const engaged = useRef(false);

  const restart = () => {
    engaged.current = true;
    resetUi();
    latest.current.onRestart?.();
    if (!live) {
      started.current = true;
      begin();
      setStatus("Restarted. This run is simulated.");
    }
  };

  const startClick = () => {
    engaged.current = true;
    started.current = true;
    begin();
    setStatus("Started. This run is simulated.");
    requestAnimationFrame(() => restartRef.current?.focus({ preventScroll: true }));
  };

  // Speak the review gate, the finish and a stop (only once the reader is involved).
  const last = steps[steps.length - 1];
  const announceKey = `${status}|${last?.id ?? ""}|${last?.status ?? ""}`;
  const announced = useRef("");
  useEffect(() => {
    if (announced.current === announceKey) return;
    announced.current = announceKey;
    if (!live && !engaged.current) return;
    let msg = "";
    if (status === "waiting" && last) msg = `The agent waits for your call on ${last.doneTarget ?? "the edit"}.`;
    else if (status === "done") {
      const tests = result?.checks.map((c) => c.label).join(", ");
      msg = `Run finished in ${spokenTime(state.elapsedMs)}.${tests ? ` ${tests}.` : ""}`;
    } else if (status === "stopped") msg = last?.status === "rejected" ? "Run stopped after the change was sent back twice." : "Run stopped.";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the live region follows the run's own progress
    if (msg) setStatus(msg);
  }, [announceKey, status, last, result, state.elapsedMs, live]);

  // Finishing collapses the list; if a step row had focus, the collapsed line takes it.
  const prevStatus = useRef(status);
  useLayoutEffect(() => {
    const was = prevStatus.current;
    prevStatus.current = status;
    if (was === status || status !== "done") return;
    // Someone reading the steps keeps them open (and keeps focus); otherwise they fold away.
    const active = document.activeElement;
    const reading = open.size > 0 || (!!active && !!root.current?.querySelector(`#${CSS.escape(`${id}-steps`)}`)?.contains(active));
    if (reading) setShowSteps(true);
  }, [status, id, open]);

  const toggle = (sid: string) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(sid)) n.delete(sid);
      else n.add(sid);
      return n;
    });

  const focusStep = (sid: string) =>
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-su-run-step="${CSS.escape(sid)}"]`)?.focus({ preventScroll: true }));

  const approve = (step: AgentRunStep) => {
    if (!step.change) return;
    engaged.current = true;
    latest.current.onApprove?.(step.change);
    if (!live) sim.approve();
    setStatus(`Approved ${step.doneTarget ?? "the change"}.`);
    focusStep(step.id);
  };
  const reject = (step: AgentRunStep, note: string) => {
    if (!step.change) return;
    engaged.current = true;
    latest.current.onReject?.(step.change, note);
    if (!live) sim.reject(note);
    setStatus(`Sent back${note ? `: ${note}` : ""}.`);
    focusStep(step.id);
  };

  const openPr = async () => {
    if (pr.phase === "opening") return;
    if (pr.phase === "open") {
      const href = safeHref(pr.pr?.url);
      if (href) window.open(href, "_blank", "noopener,noreferrer");
      return;
    }
    setPr({ phase: "opening" });
    setPrStatus("Opening a pull request.");
    const handler = latest.current.onOpenPullRequest;
    const gen = generation.current;
    try {
      let got: PullRequest | void = undefined;
      if (handler) got = await handler();
      else {
        const { promise, resolve } = Promise.withResolvers<void>();
        prTimer.current = setTimeout(resolve, latest.current.reduced ? 300 : 900);
        await promise;
      }
      if (gen !== generation.current) return;
      const value = got ?? { number: SIM_PR };
      setPr({ phase: "open", pr: value });
      setPrStatus(`Pull request #${value.number} opened.${handler ? "" : " This preview only simulates it."}`);
    } catch (e) {
      if (gen !== generation.current) return;
      const message = e instanceof Error && e.message ? e.message : "The pull request could not be opened.";
      setPr({ phase: "failed", error: message });
      setPrStatus(`Could not open the pull request. ${message}`);
    }
  };

  const rows = useMotionList(steps, (s) => s.id);
  const statusInfo = STATUS[status];
  const stepsOpen = status !== "done" || showSteps;

  return (
    <section ref={root} aria-labelledby={`${id}-title`} className={cn("@container w-full max-w-[720px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <header className="border-b border-border px-4 pb-3 pt-4 @min-[440px]:px-5">
        <div className="flex items-start justify-between gap-3">
          <h3 id={`${id}-title`} className="min-w-0 text-[15px] font-semibold leading-6 tracking-[-0.01em] [overflow-wrap:anywhere]">
            {task}
          </h3>
          {status !== "idle" && (
            <Tooltip content="Restart run">
              <button ref={restartRef} type="button" aria-label="Restart run" onClick={restart} className={cn("-mr-1.5 inline-flex size-7 shrink-0 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&_svg]:size-4", focusRing)}>
                <RotateCcw aria-hidden="true" />
              </button>
            </Tooltip>
          )}
        </div>
        <div className="mt-1 flex items-center justify-between gap-3 text-[12.5px] leading-5 text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            {model && <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center text-primary [&_svg]:size-3.5">
              {model.mark ?? <Spark />}
            </span>}
            {model && <span className="truncate">{model.name}</span>}
          </span>
          <span className="flex shrink-0 items-center gap-2.5">
            <span className={cn("inline-flex items-center gap-1.5", statusInfo.tone)}>
              <span aria-hidden="true" className="inline-flex size-3.5 items-center justify-center [&_svg]:size-3.5">
                {status === "working" ? <Spinner label="" className="size-3.5" /> : statusInfo.icon}
              </span>
              <SwapText value={status}>
                {status === "working" && !reduced ? <ShimmerText text={statusInfo.label} variant="sweep" duration={1.6} /> : statusInfo.label}
              </SwapText>
            </span>
            {status !== "idle" && (
              <span className="inline-block min-w-[4ch] text-right tabular-nums text-foreground/80" aria-label={`Elapsed ${spokenTime(state.elapsedMs)}`} role="timer">
                {clock(state.elapsedMs)}
              </span>
            )}
          </span>
        </div>
      </header>

      {status === "idle" && !live && (
        <div className="flex flex-col items-center gap-3 px-5 py-8 text-center">
          <p className="max-w-80 text-[13px] leading-5 text-muted-foreground">The agent will read the code, propose a change for you to review, then check its work.</p>
          <Button size="sm" icon={<Sparkles />} onClick={startClick}>
            Start run
          </Button>
        </div>
      )}
      {status === "idle" && live && <p className="px-5 py-6 text-center text-[13px] text-muted-foreground">Waiting for the agent to start.</p>}

      {status !== "idle" && (
        <div className="px-2 py-2 @min-[440px]:px-3">
          {status === "done" && (
            <button
              ref={foldRef}
              type="button"
              aria-expanded={showSteps}
              aria-controls={`${id}-steps`}
              onClick={() => setShowSteps((v) => !v)}
              className={cn("flex w-full items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-left text-[13px] leading-5 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground", focusRing)}
            >
              <ListChecks aria-hidden="true" className="size-4 shrink-0" />
              <span className="flex-1">
                {steps.length} steps in <span className="tabular-nums">{spokenTime(state.elapsedMs).replace(/ seconds?/, "s").replace(/ minutes?/, "m")}</span>
              </span>
              <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none", showSteps && "rotate-180")} />
            </button>
          )}
          <Fold open={stepsOpen} ms={260}>
            <ol id={`${id}-steps`} aria-label="Steps" className="flex flex-col">
              {rows.map((row) => (
                <RowShell key={row.key} row={row}>
                  <StepRow step={row.item} expanded={open.has(row.item.id)} onToggle={() => toggle(row.item.id)} reduced={reduced} live={live} onApprove={() => approve(row.item)} onReject={(note) => reject(row.item, note)} />
                </RowShell>
              ))}
            </ol>
          </Fold>
          {status === "stopped" && (
            <p className="mx-2 mb-1 mt-2 flex items-center gap-2 rounded-[8px] bg-muted/60 px-3 py-2 text-[12.5px] leading-5 text-muted-foreground">
              <CircleSlash aria-hidden="true" className="size-3.5 shrink-0" />
              {last?.status === "rejected" ? "The agent stopped after the change was sent back twice. Restart to try again." : "The run was stopped before it finished."}
            </p>
          )}
        </div>
      )}

      <Fold open={status === "done" && !!result} ms={300}>
        {result && (
          <div className="border-t border-border px-4 pb-4 pt-3.5 @min-[440px]:px-5">
            <Streamed text={result.summary} reduced={reduced} />
            <ResultFiles files={result.files} />
            <ul aria-label="Checks" className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] leading-5 text-muted-foreground">
              {result.checks.map((c) => (
                <li key={c.label} className="inline-flex items-center gap-1.5">
                  {c.passed ? <CircleCheck aria-hidden="true" className="size-3.5 text-emerald-700 dark:text-emerald-400" /> : <CircleX aria-hidden="true" className="size-3.5 text-red-700 dark:text-red-400" />}
                  <span className="sr-only">{c.passed ? "Passed: " : "Failed: "}</span>
                  {c.label}
                </li>
              ))}
            </ul>
            {(sample || onOpenPullRequest) && <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2">
              <Button size="sm" variant={pr.phase === "open" ? "secondary" : "primary"} icon={pr.phase === "opening" ? <Spinner label="" className="size-[1.1em]" /> : <GitPullRequest />} onClick={openPr} aria-busy={pr.phase === "opening" || undefined}>
                <span className="grid [&>*]:[grid-area:1/1]">
                  {(["idle", "opening", "open", "failed"] as const).map((p) => (
                    <span key={p} aria-hidden={pr.phase !== p || undefined} className={cn("whitespace-nowrap text-left transition-opacity motion-reduce:transition-none", pr.phase === p ? "opacity-100 duration-160" : "invisible opacity-0 duration-100")}>
                      {p === "idle" ? "Create PR" : p === "opening" ? "Opening…" : p === "open" ? `PR #${pr.pr?.number ?? SIM_PR} is open` : "Try again"}
                    </span>
                  ))}
                </span>
              </Button>
              {pr.phase === "failed" && <span className="text-[12.5px] leading-5 text-red-700 dark:text-red-400">{pr.error}</span>}
            </div>}
          </div>
        )}
      </Fold>

      <p role="status" aria-live="polite" className="sr-only">
        {status_}
      </p>
      <p role="status" aria-live="polite" className="sr-only">
        {prStatus}
      </p>
    </section>
  );
}

const STATUS: Record<AgentRunState["status"], { label: string; icon: ReactNode; tone: string }> = {
  idle: { label: "Ready", icon: <span className="size-2 rounded-full bg-muted-foreground/50" />, tone: "" },
  working: { label: "Working", icon: null, tone: "text-indigo-600 dark:text-indigo-400" },
  waiting: { label: "Needs your review", icon: <Hand />, tone: "text-amber-700 dark:text-amber-400" },
  done: { label: "Done", icon: <CircleCheck />, tone: "text-emerald-700 dark:text-emerald-400" },
  stopped: { label: "Stopped", icon: <CircleSlash />, tone: "text-muted-foreground" },
};

function DrawnCheck() {
  return (
    <span data-su-m="draw" className="inline-flex size-4 items-center justify-center text-emerald-700 dark:text-emerald-400">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
        <path className="su-m-stroke" pathLength={1} d="M3.5 8.5l3 3 6-7" />
      </svg>
    </span>
  );
}

function StepRow({
  step,
  expanded,
  onToggle,
  reduced,
  live,
  onApprove,
  onReject,
}: {
  step: AgentRunStep;
  expanded: boolean;
  onToggle: () => void;
  reduced: boolean;
  live: boolean;
  onApprove: () => void;
  onReject: (note: string) => void;
}) {
  const panelId = useId();
  const label = stepLabel(step);
  const waiting = step.status === "waiting";
  const settled = step.status === "done" || step.status === "rejected";
  const hasDetail = !waiting && !!(step.io || step.change || step.note);
  const icon = step.icon ?? KIND_ICON[step.kind];

  const inner = (
    <>
      <span aria-hidden="true" className={cn("inline-flex size-4 shrink-0 items-center justify-center [&_svg]:size-4", waiting ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
        {icon}
      </span>
      <span className={cn("min-w-0 flex-1 truncate", settled || step.status === "stopped" ? "text-muted-foreground" : "text-foreground", waiting && "font-medium")}>
        <SwapText value={step.status} className="inline-block max-w-full truncate align-top">
          {step.status === "running" && !reduced ? <ShimmerText text={label} variant="sweep" duration={1.8} /> : label}
          {step.status === "rejected" && step.note ? <span className="text-muted-foreground">: {step.note}</span> : null}
          {step.status === "stopped" ? <span className="sr-only">, stopped</span> : null}
        </SwapText>
      </span>
      {step.status === "running" && step.progress && (
        <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground" aria-label={`${step.progress.value} of ${step.progress.total}`}>
          {step.progress.value}/{step.progress.total}
        </span>
      )}
      {step.status === "done" && step.ms !== undefined && step.ms > 0 && <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground @max-[519px]:hidden">{(step.ms / 1000).toFixed(1)}s</span>}
      <span className="inline-flex size-4 shrink-0 items-center justify-center">
        {step.status === "done" && <DrawnCheck />}
        {step.status === "rejected" && <CircleX aria-hidden="true" className="size-3.5 text-red-700 dark:text-red-400" />}
        {step.status === "running" && <Spinner label="" className="size-3.5 text-muted-foreground" />}
      </span>
      <span className="sr-only">{step.status === "done" ? ", done" : step.status === "running" ? ", running" : step.status === "waiting" ? ", waiting for you" : ""}</span>
      {hasDetail && <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none", expanded && "rotate-180")} />}
    </>
  );

  const rowClass = "flex min-h-9 w-full items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-left text-[13px] leading-5";
  return (
    <div>
      {hasDetail ? (
        <button type="button" data-su-run-step={step.id} aria-expanded={expanded} aria-controls={panelId} onClick={onToggle} className={cn(rowClass, "transition-colors hover:bg-muted/60", focusRing, "focus-visible:-outline-offset-2")}>
          {inner}
        </button>
      ) : (
        <div data-su-run-step={step.id} tabIndex={-1} className={cn(rowClass, "outline-none")}>
          {inner}
        </div>
      )}
      {hasDetail && (
        <Fold open={expanded} ms={220}>
          <div id={panelId} className="pb-2 pl-2 pr-2 @min-[520px]:pl-[34px]">
            <StepDetail step={step} />
          </div>
        </Fold>
      )}
      {waiting && step.change && <ChangeReview key={step.id} change={step.change} live={live} onApprove={onApprove} onReject={onReject} />}
    </div>
  );
}

function StepDetail({ step }: { step: AgentRunStep }) {
  if (step.change && (step.status === "done" || step.status === "rejected")) {
    return (
      <div className="rounded-[8px] bg-muted/55 px-3 py-2 text-[12.5px] leading-5 dark:bg-muted/40">
        {step.note && (
          <p className="mb-1.5">
            <span className="font-medium">Your note:</span> {step.note}
          </p>
        )}
        <p className="text-muted-foreground">{step.change.summary}</p>
        <ul className="mt-1.5 flex flex-col gap-0.5 font-mono text-[12px]">
          {step.change.files.map((f) => {
            const t = tally(f);
            return (
              <li key={f.path} className="flex min-w-0 items-center gap-2">
                <span className="min-w-0 truncate" title={f.path}>
                  {f.path}
                </span>
                <span className="shrink-0 tabular-nums">
                  <span className="text-emerald-700 dark:text-emerald-400">+{t.add}</span> {t.del > 0 && <span className="text-red-700 dark:text-red-400">−{t.del}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  if (!step.io) return null;
  return (
    <div className="overflow-hidden rounded-[8px] bg-muted/55 font-mono text-[12px] leading-5 dark:bg-muted/40">
      <div className="overflow-x-auto px-3 py-2">
        <p className="whitespace-pre text-muted-foreground">
          <span className="sr-only">Input: </span>
          <span aria-hidden="true">› </span>
          {step.io.input}
        </p>
        {step.io.output && (
          <pre dir="ltr" className="mt-1 whitespace-pre text-foreground/85">
            <span className="sr-only">Output: </span>
            {step.io.output}
          </pre>
        )}
      </div>
    </div>
  );
}

function ChangeReview({ change, live, onApprove, onReject }: { change: ProposedChange; live: boolean; onApprove: () => void; onReject: (note: string) => void }) {
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState("");
  const rejectRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (noting) noteRef.current?.focus({ preventScroll: true });
  }, [noting]);
  const cancel = () => {
    setNoting(false);
    setNote("");
    requestAnimationFrame(() => rejectRef.current?.focus({ preventScroll: true }));
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    onReject(note.trim());
  };
  return (
    <div className="mb-2 mt-0.5 px-2 @min-[520px]:pl-[34px]" data-su-m="arrive">
      <p className="mb-2 text-[12.5px] leading-5 text-muted-foreground">{change.summary}</p>
      <div className="overflow-hidden rounded-[10px] bg-background shadow-[0_0_0_1px_var(--border)] dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]">
        <DiffView files={change.files} />
        <div className="border-t border-border px-3 py-2.5">
          {noting ? (
            <form onSubmit={send} className="flex flex-wrap items-center gap-2">
              <Input
                ref={noteRef}
                size="sm"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    cancel();
                  }
                }}
                placeholder="What should change?"
                aria-label="Note for the agent"
                className="min-w-0 flex-1 basis-48"
              />
              <div className="flex shrink-0 gap-2 @max-[519px]:w-full @max-[519px]:[&>*]:flex-1">
                <Button size="sm" variant="secondary" onClick={cancel}>
                  Cancel
                </Button>
                <Button size="sm" type="submit">
                  Send back
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="min-w-0 flex-1 basis-48 text-[12.5px] leading-5 text-muted-foreground">{live ? "The agent waits for your decision." : "Files stay untouched until you approve."}</p>
              <div className="flex shrink-0 gap-2 @max-[519px]:w-full @max-[519px]:[&>*]:flex-1">
                <Button ref={rejectRef} size="sm" variant="secondary" onClick={() => setNoting(true)}>
                  Reject
                </Button>
                <Button size="sm" icon={<Check />} onClick={onApprove}>
                  Approve
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DiffView({ files }: { files: ChangedFile[] }) {
  const id = useId();
  const [active, setActive] = useState(0);
  const current = Math.min(active, files.length - 1);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = files.length;
    const to = e.key === "ArrowRight" ? (current + 1) % n : e.key === "ArrowLeft" ? (current - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    setActive(to);
    tabs.current[to]?.focus();
  };
  return (
    <div>
      <div role="tablist" aria-label="Changed files" className="flex gap-1 overflow-x-auto border-b border-border p-1.5 [scrollbar-width:none]">
        {files.map((f, i) => {
          const t = tally(f);
          const on = i === current;
          return (
            <button
              key={f.path}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={on}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={on ? 0 : -1}
              title={f.path}
              onClick={() => setActive(i)}
              onKeyDown={move}
              className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-[7px] px-2 py-1 font-mono text-[12px] leading-5 transition-colors", on ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}
            >
              <span className="max-w-48 truncate">{f.path.slice(f.path.lastIndexOf("/") + 1)}</span>
              <span className="tabular-nums text-emerald-700 dark:text-emerald-400">+{t.add}</span>
              {t.del > 0 && <span className="tabular-nums text-red-700 dark:text-red-400">−{t.del}</span>}
              <span className="sr-only">, {t.add} added, {t.del} removed</span>
            </button>
          );
        })}
      </div>
      <div className="grid [&>*]:[grid-area:1/1]">
        {files.map((f, i) => {
          const on = i === current;
          return (
            <div
              key={f.path}
              id={`${id}-panel-${i}`}
              role="tabpanel"
              aria-labelledby={`${id}-tab-${i}`}
              aria-label={f.path}
              inert={!on}
              tabIndex={on ? 0 : -1}
              className={cn("min-w-0 overflow-x-auto py-1.5 font-mono text-[12px] leading-5 outline-none transition-opacity focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none", on ? "opacity-100 duration-160" : "pointer-events-none opacity-0 duration-100")}
            >
              <div className="min-w-max">
                {f.lines.map((l, k) => (
                  <div key={k} className={cn("grid grid-cols-[2.75rem_1.25rem_1fr] pr-4", l.type === "add" && "bg-emerald-500/10 dark:bg-emerald-400/10", l.type === "del" && "bg-red-500/10 dark:bg-red-400/10")}>
                    <span aria-hidden="true" className="select-none pr-2 text-right tabular-nums text-muted-foreground/70">
                      {l.type === "del" ? l.old : (l.new ?? l.old)}
                    </span>
                    <span aria-hidden="true" className={cn("select-none", l.type === "add" ? "text-emerald-700 dark:text-emerald-400" : l.type === "del" ? "text-red-700 dark:text-red-400" : "text-transparent")}>
                      {l.type === "add" ? "+" : l.type === "del" ? "−" : " "}
                    </span>
                    <span className="whitespace-pre">
                      {l.type !== "ctx" && <span className="sr-only">{l.type === "add" ? "Added: " : "Removed: "}</span>}
                      {l.text || " "}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ResultFiles({ files }: { files: { path: string; additions: number; deletions: number }[] }) {
  const add = files.reduce((n, f) => n + f.additions, 0);
  const del = files.reduce((n, f) => n + f.deletions, 0);
  return (
    <div className="mt-3">
      <div className="mb-1.5 flex items-center justify-between text-[12.5px] leading-5 text-muted-foreground">
        <span>
          {files.length} file{files.length === 1 ? "" : "s"} changed
        </span>
        <span className="font-mono text-[12px] tabular-nums" aria-label={`${add} lines added, ${del} removed`}>
          <span className="text-emerald-700 dark:text-emerald-400">+{add}</span> <span className="text-red-700 dark:text-red-400">−{del}</span>
        </span>
      </div>
      <ul className="overflow-hidden rounded-[10px] shadow-[0_0_0_1px_var(--border)]">
        {files.map((f) => {
          const total = f.additions + f.deletions;
          const green = total ? Math.round((f.additions / total) * 5) : 0;
          const red = total ? 5 - green : 0;
          return (
            <li key={f.path} className="flex min-w-0 items-center gap-2.5 border-b border-border px-3 py-2 last:border-b-0">
              <FileCode aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate font-mono text-[12px] leading-5" title={f.path}>
                {f.path}
              </span>
              <span className="shrink-0 font-mono text-[12px] tabular-nums" aria-label={`${f.additions} added, ${f.deletions} removed`}>
                <span className="text-emerald-700 dark:text-emerald-400">+{f.additions}</span>
                {f.deletions > 0 && <span className="text-red-700 dark:text-red-400"> −{f.deletions}</span>}
              </span>
              <span aria-hidden="true" className="flex shrink-0 gap-0.5 @max-[519px]:hidden">
                {Array.from({ length: 5 }, (_, k) => (
                  <span key={k} className={cn("size-2 rounded-[2px]", k < green ? "bg-emerald-600 dark:bg-emerald-400" : k < green + red ? "bg-red-600 dark:bg-red-400" : "bg-muted")} />
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The closing message: every word laid out at once, revealed a few at a time so nothing reflows. */
function Streamed({ text, reduced }: { text: string; reduced: boolean }) {
  const words = useMemo(() => text.split(/(\s+)/), [text]);
  const count = words.length;
  const [shown, setShown] = useState(reduced ? count : 0);
  useEffect(() => {
    if (reduced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reduced motion shows the whole message at once
      setShown(count);
      return;
    }
    setShown(0);
    const t = setInterval(() => {
      setShown((n) => {
        const next = Math.min(count, n + WORDS_PER_TICK * 2);
        if (next >= count) clearInterval(t);
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(t);
  }, [count, reduced, text]);
  return (
    <p className="text-[13.5px] leading-[22px]">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <span key={i} className={cn("transition-opacity duration-150 motion-reduce:transition-none", i < shown ? "opacity-100" : "opacity-0")}>
            {w}
          </span>
        ))}
      </span>
    </p>
  );
}

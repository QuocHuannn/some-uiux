"use client";

/**
 * AiWorkflow: a short automation as one card. Steps sit on a single rail (a trigger, an AI step, actions and at most
 * one branch, last), each a compact row with a neutral app glyph, its title and a muted detail. Test run walks the
 * rail: the connector to the next step fills, the step shows Running with its activity line, then its result opens
 * under the title (fields, a label with a confidence and a reason, a posted message, a created record or text) and
 * the run moves on. A branch picks its path from the result and its tabs follow. A failure stops the run on that step
 * with the reason and Retry. Steps are added from a searchable menu and removed in place.
 * Nothing loops: one run per press, or one run when the card first scrolls into view with `autoRun`.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { AI_WORKFLOW_APPS, Alert, Check, Cross, Dot, Play, Plus, Retry, Search, StopGlyph, type AiWorkflowAppId } from "./ai-workflow-glyphs";

export { AI_WORKFLOW_APPS, type AiWorkflowAppId } from "./ai-workflow-glyphs";

/* ── Types ── */

export type AiWorkflowApp = AiWorkflowAppId | { name: string; icon: ReactNode };

/** What a step hands on, shown under its title once it ran. */
export type AiWorkflowResult =
  | { type: "fields"; fields: { label: string; value: string }[] }
  | { type: "label"; label: string; tone?: "neutral" | "success" | "warning" | "danger"; confidence?: number; reason?: string }
  | { type: "route"; pathId: string; note?: string }
  | { type: "message"; to: string; text: string }
  | { type: "record"; ref: string; title: string; meta?: string }
  | { type: "text"; text: string };

export interface AiWorkflowPath {
  id: string;
  label: string;
  steps: AiWorkflowStep[];
}

export interface AiWorkflowStep {
  id: string;
  kind: "trigger" | "ai" | "action" | "branch";
  app: AiWorkflowApp;
  title: string;
  /** Muted context after the title: an address, a rule, a channel. */
  detail?: string;
  /** The line shown while it runs, e.g. "Reading the order". Default "Working". */
  activity?: string;
  /** Branch only: the paths, in tab order. A flow holds one branch at most, placed at the end of the top-level list. */
  paths?: AiWorkflowPath[];
  /** For the built-in simulation (no `runStep`): what a test run returns, how long it takes, or the error it fails with. */
  sample?: { result?: AiWorkflowResult; ms?: number; error?: string };
}

/** An entry of the add menu: a step without its id. */
export type AiWorkflowTemplate = Omit<AiWorkflowStep, "id">;

export interface AiWorkflowRunContext {
  signal: AbortSignal;
  /** Results of the steps that already ran in this test, by step id. */
  results: Record<string, AiWorkflowResult>;
  /** 1 for the first try, 2 after one Retry, … */
  attempt: number;
}

export interface AiWorkflowRunEnd {
  status: "passed" | "failed" | "stopped";
  /** Sum of the finished steps' times. */
  ms: number;
  results: Record<string, AiWorkflowResult>;
  failedStepId?: string;
}

export interface AiWorkflowProps {
  title: string;
  description?: string;
  /** The steps, controlled. Without onStepsChange, edits made in the card are not kept. */
  steps?: AiWorkflowStep[];
  /** Starting steps when uncontrolled. [] shows the triggers of the catalog to start from. */
  defaultSteps?: AiWorkflowStep[];
  onStepsChange?: (steps: AiWorkflowStep[]) => void;
  /** The add menu. Default: a small set of neutral triggers, AI steps, actions and a branch. [] hides the menu. */
  catalog?: AiWorkflowTemplate[];
  /**
   * Your executor for a single step: resolve with its result, or reject and the step shows the error's message as
   * the reason. For a branch, resolve with { type: "route", pathId } to choose the path. When it is missing, Test run
   * plays each step's `sample` and says it is simulated.
   */
  runStep?: (step: AiWorkflowStep, context: AiWorkflowRunContext) => Promise<AiWorkflowResult | void>;
  onRunEnd?: (end: AiWorkflowRunEnd) => void;
  /** Shows three placeholder rows instead of the steps; nothing can run or be added meanwhile. */
  loading?: boolean;
  /** Shows the add menu and the remove buttons. Default true. Triggers are never removable. */
  editable?: boolean;
  /**
   * Simulation only: one test run when the card first comes into view, unless someone touched it already. A press,
   * key or focus inside the card during that run finishes it at once. It is not announced.
   */
  autoRun?: boolean;
  className?: string;
}

type StepStatus = "idle" | "running" | "done" | "failed";
interface StepRun {
  status: StepStatus;
  ms?: number;
  result?: AiWorkflowResult;
  error?: string;
  /** The result arrived during this visit: its words fade in once. */
  fresh?: boolean;
}
type RunState = "idle" | "running" | "passed" | "failed" | "stopped";

/* ── Defaults ── */

const KIND_LABEL: Record<AiWorkflowStep["kind"], string> = { trigger: "Trigger", ai: "AI step", action: "Action", branch: "Branch" };

export const AI_WORKFLOW_CATALOG: AiWorkflowTemplate[] = [
  { kind: "trigger", app: "form", title: "When a form is sent", detail: "Any form on your site" },
  { kind: "trigger", app: "mail", title: "When an email arrives", detail: "In a shared inbox" },
  { kind: "trigger", app: "calendar", title: "Every weekday morning", detail: "At 8:00 local time" },
  { kind: "trigger", app: "webhook", title: "When a webhook is called", detail: "POST from your app" },
  { kind: "ai", app: "ai", title: "Summarize with AI", detail: "Three short lines", activity: "Summarizing" },
  { kind: "ai", app: "ai", title: "Sort with AI", detail: "Into labels you choose", activity: "Choosing a label" },
  { kind: "ai", app: "ai", title: "Draft a reply with AI", detail: "In your tone", activity: "Writing" },
  { kind: "action", app: "sheet", title: "Add a spreadsheet row", detail: "One row per run" },
  { kind: "action", app: "chat", title: "Post in team chat", detail: "To a channel" },
  { kind: "action", app: "phone", title: "Send a text message", detail: "To one number" },
  { kind: "action", app: "doc", title: "Append to a document", detail: "At the end" },
  {
    kind: "branch",
    app: "branch",
    title: "Split on a condition",
    detail: "Two paths",
    paths: [
      { id: "yes", label: "Matches", steps: [] },
      { id: "no", label: "Otherwise", steps: [] },
    ],
  },
];

const TRAVEL = 260;
const BEAT = 140;

const appOf = (app: AiWorkflowApp) => (typeof app === "string" ? AI_WORKFLOW_APPS[app] : app);

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** 420 → "420ms", 1830 → "1.8s". */
const formatMs = (ms: number) => (ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`);

/** The steps a run walks: the top level, then the chosen path of the branch. */
function flowOf(steps: AiWorkflowStep[], pathOf: Record<string, string>): AiWorkflowStep[] {
  const out: AiWorkflowStep[] = [];
  for (const s of steps) {
    out.push(s);
    if (s.kind === "branch" && s.paths?.length) out.push(...(s.paths.find((p) => p.id === pathOf[s.id]) ?? s.paths[0]).steps);
  }
  return out;
}

function sleep(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  if (signal.aborted) {
    reject(signal.reason);
    return promise;
  }
  const t = setTimeout(resolve, ms);
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(t);
      reject(signal.reason);
    },
    { once: true },
  );
  return promise;
}

function useReduced() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read after mount so the server render matches
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/* ── Bits ── */

function AppTile({ app, kind }: { app: AiWorkflowApp; kind: AiWorkflowStep["kind"] }) {
  const a = appOf(app);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative z-[1] grid size-5 shrink-0 place-items-center rounded-[6px] [&_svg]:size-3.5",
        kind === "ai"
          ? "bg-[color-mix(in_srgb,var(--primary)_12%,var(--card))] text-primary shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_22%,transparent)]"
          : "bg-card text-foreground/80 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]",
      )}
    >
      {a.icon}
    </span>
  );
}

/** Words that fade in a few at a time the first time a result shows; the full text is in the DOM from the start. */
function Stream({ text, fresh }: { text: string; fresh: boolean }) {
  if (!fresh) return <>{text}</>;
  const words = text.split(/(\s+)/);
  return (
    <>
      {words.map((w, i) => (
        <span key={i} className="motion-safe:animate-[su-ai-workflow-word_220ms_var(--su-ease-out)_both]" style={{ animationDelay: `${Math.min(900, Math.floor(i / 6) * 70)}ms` }}>
          {w}
        </span>
      ))}
    </>
  );
}

const TONE: Record<NonNullable<Extract<AiWorkflowResult, { type: "label" }>["tone"]>, string> = {
  neutral: "bg-muted-foreground",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
};

function ResultView({ result, fresh, paths }: { result: AiWorkflowResult; fresh: boolean; paths?: AiWorkflowPath[] }) {
  const box = "mt-1.5 min-w-0 text-[12.5px] leading-5 text-muted-foreground [overflow-wrap:anywhere]";
  switch (result.type) {
    case "fields":
      return (
        <dl className={cn(box, "grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3")}>
          {result.fields.map((f) => (
            <div key={f.label} className="contents">
              <dt className="text-muted-foreground">{f.label}</dt>
              <dd className="truncate text-foreground/85">{f.value}</dd>
            </div>
          ))}
        </dl>
      );
    case "label":
      return (
        <div className={box}>
          <span className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-5 items-center gap-1.5 rounded-full px-2 text-[12px] font-medium text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]">
              <span aria-hidden="true" className={cn("size-1.5 rounded-full", TONE[result.tone ?? "neutral"])} />
              {result.label}
            </span>
            {result.confidence !== undefined && <span className="font-mono text-[11.5px] tabular-nums">{Math.round(result.confidence * 100)}% sure</span>}
          </span>
          {result.reason && (
            <p className="mt-1 text-foreground/80">
              <Stream text={result.reason} fresh={fresh} />
            </p>
          )}
        </div>
      );
    case "route": {
      const label = paths?.find((p) => p.id === result.pathId)?.label ?? result.pathId;
      return (
        <p className={box}>
          Took “{label}”{result.note ? `: ${result.note}` : ""}
        </p>
      );
    }
    case "message":
      return (
        <div className={box}>
          <span className="font-medium text-foreground/85">{result.to}</span>
          <p className="text-foreground/80">
            <Stream text={result.text} fresh={fresh} />
          </p>
        </div>
      );
    case "record":
      return (
        <p className={box}>
          <span className="mr-1.5 font-mono text-[11.5px] text-foreground/70">{result.ref}</span>
          <span className="text-foreground/85">{result.title}</span>
          {result.meta && <span className="block">{result.meta}</span>}
        </p>
      );
    case "text":
      return (
        <p className={cn(box, "text-foreground/80")}>
          <Stream text={result.text} fresh={fresh} />
        </p>
      );
  }
}

/** The status at the right of a row: nothing until it runs, then Running, the time with a check, or Failed. */
function StatusSlot({ run }: { run?: StepRun }) {
  const s = run?.status ?? "idle";
  return (
    <span className="flex h-6 w-[4.25rem] shrink-0 items-center justify-end gap-1 text-[12px] tabular-nums">
      {s === "running" && (
        <span key="r" className="flex items-center gap-1 text-primary motion-safe:animate-[su-ai-workflow-swap_160ms_var(--su-ease-out)_both]">
          <Spinner label="" className="size-3" />
          <span className="text-muted-foreground">Running</span>
        </span>
      )}
      {s === "done" && (
        <span key="d" className="flex items-center gap-1 text-muted-foreground motion-safe:animate-[su-ai-workflow-swap_160ms_var(--su-ease-out)_both]">
          <span className="text-emerald-600 dark:text-emerald-400">
            <Check />
          </span>
          {run?.ms !== undefined && formatMs(run.ms)}
        </span>
      )}
      {s === "failed" && (
        <span key="f" className="flex items-center gap-1 text-red-600 motion-safe:animate-[su-ai-workflow-swap_160ms_var(--su-ease-out)_both] dark:text-red-400">
          <Alert />
          Failed
        </span>
      )}
    </span>
  );
}

/* ── Add menu ── */

function AddMenu({ templates, onAdd, disabled, label, target, focusKey }: { templates: AiWorkflowTemplate[]; onAdd: (t: AiWorkflowTemplate) => void; disabled: boolean; label: string; target?: string; focusKey: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const q = query.trim().toLowerCase();
  const shown = q ? templates.filter((t) => `${t.title} ${t.detail ?? ""} ${appOf(t.app).name} ${KIND_LABEL[t.kind]}`.toLowerCase().includes(q)) : templates;
  const at = Math.min(active, Math.max(0, shown.length - 1));
  const trigger = useRef<HTMLButtonElement>(null);
  const pick = (t: AiWorkflowTemplate | undefined) => {
    if (!t) return;
    // The panel leaves with the pick: focus goes back to Add step, as it does on Escape.
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
    onAdd(t);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!shown.length) return;
      setActive((at + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length);
    } else if (e.key === "Home" || e.key === "End") {
      if (!shown.length || query) return;
      e.preventDefault();
      setActive(e.key === "Home" ? 0 : shown.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(shown[at]);
    } else if (!query && /^[1-9]$/.test(e.key) && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      pick(shown[Number(e.key) - 1]);
    }
  };
  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        // While a test runs the menu stays shut (the button says so with aria-disabled).
        if (v && disabled) return;
        setOpen(v);
        if (v) {
          setQuery("");
          setActive(0);
        }
      }}
      side="top"
      align="end"
      aria-label={target ? `Add a step to the “${target}” path` : "Add a step"}
      className="w-[min(20rem,calc(100vw-2rem))] p-0"
      trigger={
        <Button ref={trigger} variant="ghost" size="sm" icon={<Plus />} aria-disabled={disabled || undefined} data-focus-key={focusKey} className="-mr-1.5 max-w-[60%] text-muted-foreground [&>span:last-of-type]:truncate">
          {label}
        </Button>
      }
    >
      {target && <p className="border-b px-3 pt-2 pb-1.5 text-[11.5px] text-muted-foreground">Goes on the “{target}” path</p>}
      <div className="flex items-center gap-2 border-b px-3">
        <span aria-hidden="true" className="text-muted-foreground">
          <Search />
        </span>
        <input
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={shown.length ? `${listId}-${at}` : undefined}
          aria-label="Find a step"
          placeholder="Find a step"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKey}
          className="h-10 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
        />
      </div>
      <ul id={listId} role="listbox" aria-label="Steps" className="max-h-[min(18rem,50vh)] overflow-y-auto p-1">
        {shown.map((t, i) => (
          <li
            key={`${t.kind}-${t.title}`}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === at}
            onPointerMove={() => i !== at && setActive(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(t)}
            className={cn("flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5", i === at && "bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)]")}
          >
            <AppTile app={t.app} kind={t.kind} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] text-foreground">{t.title}</span>
              <span className="block truncate text-[11.5px] text-muted-foreground">
                {KIND_LABEL[t.kind]}
                {t.detail ? ` · ${t.detail}` : ""}
              </span>
            </span>
            {!q && i < 9 && (
              <kbd aria-hidden="true" className="font-mono text-[11px] text-muted-foreground">
                {i + 1}
              </kbd>
            )}
          </li>
        ))}
        {!shown.length && <li className="px-2 py-3 text-center text-[12.5px] text-muted-foreground">No step matches “{query.trim()}”</li>}
      </ul>
    </Popover>
  );
}

/* ── Branch tabs ── */

function PathTabs({ paths, value, onChange, label, disabled }: { paths: AiWorkflowPath[]; value: string; onChange: (id: string) => void; label: string; disabled: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const at = Math.max(0, paths.findIndex((p) => p.id === value));
  const move = (i: number) => {
    if (disabled) return;
    const n = (i + paths.length) % paths.length;
    onChange(paths[n].id);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} className="mt-1.5 inline-flex max-w-full flex-wrap gap-1">
      {paths.map((p, i) => (
        <button
          key={p.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={i === at}
          tabIndex={i === at ? 0 : -1}
          onClick={() => !disabled && onChange(p.id)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowDown") move(at + 1);
            else if (e.key === "ArrowLeft" || e.key === "ArrowUp") move(at - 1);
            else if (e.key === "Home") move(0);
            else if (e.key === "End") move(paths.length - 1);
            else return;
            e.preventDefault();
          }}
          className={cn(
            "h-6 max-w-full truncate rounded-md px-2 text-[12px] transition-[background-color,color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
            i === at
              ? "bg-card text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent),0_1px_1px_rgb(0_0_0/0.04)]"
              : "text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] hover:text-foreground",
            focusRing,
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

/* ── AiWorkflow ── */

let seq = 0;

/** A short automation as one card: steps on a rail, a test run that walks them, and an add menu. */
export function AiWorkflow({
  title,
  description,
  steps: stepsProp,
  defaultSteps = [],
  onStepsChange,
  catalog = AI_WORKFLOW_CATALOG,
  runStep,
  onRunEnd,
  loading = false,
  editable = true,
  autoRun = false,
  className,
}: AiWorkflowProps) {
  const [own, setOwn] = useState(defaultSteps);
  const steps = stepsProp ?? own;
  const setSteps = (next: AiWorkflowStep[]) => {
    if (stepsProp === undefined) setOwn(next);
    onStepsChange?.(next);
  };
  const reduced = useReduced();
  const [pathOf, setPathOf] = useState<Record<string, string>>({});
  const [runs, setRuns] = useState<Record<string, StepRun>>({});
  const [runState, setRunState] = useState<RunState>("idle");
  const [said, setSaid] = useState("");
  const [failedId, setFailedId] = useState<string | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const runBtn = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const runRef = useRef<{ ctrl: AbortController; auto: boolean } | null>(null);
  // The latest props and state for the async run, which outlives the render that started it.
  const latest = useRef({ steps, pathOf, runStep, onRunEnd, reduced, runs });
  useLayoutEffect(() => {
    latest.current = { steps, pathOf, runStep, onRunEnd, reduced, runs };
  });
  useEffect(() => () => runRef.current?.ctrl.abort(), []);

  const flow = flowOf(steps, pathOf);
  const rows = useMotionList(flow, (s) => s.id);
  const simulated = !runStep;
  const running = runState === "running";
  const total = Object.values(runs).reduce((sum, r) => sum + (r.status === "done" ? (r.ms ?? 0) : 0), 0);
  const titleId = useId();
  // New steps: this card's id plus a counter, so two cards on a page never hand out the same step id.
  const uid = useId().replace(/:/g, "");

  /** Walks the flow from step `from` (0, or the failed step on Retry), keeping earlier results. */
  const run = useCallback(async (from: number, auto: boolean, attempt = 1) => {
    runRef.current?.ctrl.abort();
    const ctrl = new AbortController();
    runRef.current = { ctrl, auto };
    const { signal } = ctrl;
    const say = (text: string) => !auto && setSaid(text);
    const L = () => latest.current;
    let list = flowOf(L().steps, L().pathOf);
    const keep: Record<string, StepRun> = {};
    const results: Record<string, AiWorkflowResult> = {};
    for (const s of list.slice(0, from)) {
      const r = L().runs[s.id];
      if (r?.status !== "done") continue;
      keep[s.id] = { ...r, fresh: false };
      if (r.result) results[s.id] = r.result;
    }
    setRuns(keep);
    setFailedId(null);
    setRunState("running");
    say(from ? `Retrying ${list[from]?.title}` : `Test run started${L().runStep ? "" : " with sample data"}`);
    let spent = Object.values(keep).reduce((sum, r) => sum + (r.ms ?? 0), 0);
    let at = from;
    try {
      for (let i = from; i < list.length; i++) {
        const step = list[i];
        at = i;
        // The connector to this step fills first (it is drawn filled once the step has a state).
        if (i > 0 && !L().reduced) {
          setRuns((all) => ({ ...all, [step.id]: { status: "idle" } }));
          await sleep(TRAVEL, signal);
        }
        setRuns((all) => ({ ...all, [step.id]: { status: "running" } }));
        const t0 = performance.now();
        let result: AiWorkflowResult | undefined;
        let ms: number;
        const exec = L().runStep;
        if (exec) {
          result = (await exec(step, { signal, results: { ...results }, attempt: i === from ? attempt : 1 })) ?? undefined;
          if (signal.aborted) return;
          ms = performance.now() - t0;
        } else {
          ms = step.sample?.ms ?? 700;
          await sleep(ms, signal);
          if (step.sample?.error && !(i === from && attempt > 1)) throw new Error(step.sample.error);
          result = step.sample?.result;
        }
        spent += ms;
        if (result) results[step.id] = result;
        setRuns((all) => ({ ...all, [step.id]: { status: "done", ms, result, fresh: true } }));
        say(`${step.title}: done in ${formatMs(ms)}`);
        if (step.kind === "branch" && step.paths?.length) {
          const pathId = result?.type === "route" && step.paths.some((p) => p.id === result.pathId) ? result.pathId : (L().pathOf[step.id] ?? step.paths[0].id);
          setPathOf((p) => ({ ...p, [step.id]: pathId }));
          list = [...list.slice(0, i + 1), ...(step.paths.find((p) => p.id === pathId)?.steps ?? [])];
        }
        await sleep(BEAT, signal);
      }
      if (signal.aborted) return;
      runRef.current = null;
      setRunState("passed");
      say(`All steps passed${L().runStep ? "" : ". This was a sample run; no app was contacted"}`);
      L().onRunEnd?.({ status: "passed", ms: spent, results });
    } catch (err) {
      if (signal.aborted) return;
      const step = list[at];
      const message = err instanceof Error ? err.message : String(err);
      runRef.current = null;
      setRuns((all) => ({ ...all, [step.id]: { status: "failed", error: message } }));
      setFailedId(step.id);
      setRunState("failed");
      say(`${step.title} failed: ${message}`);
      L().onRunEnd?.({ status: "failed", ms: spent, results, failedStepId: step.id });
    }
  }, []);

  const doneResults = () => Object.fromEntries(Object.entries(runs).flatMap(([id, r]) => (r.status === "done" && r.result ? [[id, r.result]] : [])));
  const stop = () => {
    const r = runRef.current;
    if (!r) return;
    r.ctrl.abort();
    runRef.current = null;
    setRuns((all) => Object.fromEntries(Object.entries(all).filter(([, v]) => v.status === "done")));
    setRunState("stopped");
    setSaid("Test run stopped");
    latest.current.onRunEnd?.({ status: "stopped", ms: total, results: doneResults() });
  };

  /** An auto run that someone interrupts jumps to its end at once (simulation only). */
  const finishNow = () => {
    const r = runRef.current;
    if (!r?.auto) return;
    r.ctrl.abort();
    runRef.current = null;
    const next: Record<string, StepRun> = { ...runs };
    let list = flowOf(steps, pathOf);
    const paths = { ...pathOf };
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (next[s.id]?.status === "done") continue;
      if (s.sample?.error) {
        next[s.id] = { status: "failed", error: s.sample.error };
        setRuns(next);
        setFailedId(s.id);
        setRunState("failed");
        return;
      }
      next[s.id] = { status: "done", ms: s.sample?.ms ?? 700, result: s.sample?.result };
      const res = s.sample?.result;
      if (s.kind === "branch" && s.paths?.length) {
        const pathId = res?.type === "route" && s.paths.some((p) => p.id === res.pathId) ? res.pathId : (paths[s.id] ?? s.paths[0].id);
        paths[s.id] = pathId;
        list = [...list.slice(0, i + 1), ...(s.paths.find((p) => p.id === pathId)?.steps ?? [])];
      }
    }
    setPathOf(paths);
    setRuns(next);
    setRunState("passed");
  };

  /* Auto run: once, when the card is first in view, unless someone touched it first. */
  const touched = useRef(false);
  const autoDone = useRef(false);
  const filled = steps.length > 0;
  useEffect(() => {
    const el = rootRef.current;
    if (!autoRun || runStep || loading || !filled || !el || autoDone.current || touched.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || autoDone.current || touched.current || document.hidden) return;
        autoDone.current = true;
        io.disconnect();
        void run(0, true);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [autoRun, runStep, loading, filled, run]);
  const touch = () => {
    touched.current = true;
    finishNow();
  };

  /* Editing */
  const resetRun = () => {
    runRef.current?.ctrl.abort();
    runRef.current = null;
    setRuns({});
    setFailedId(null);
    setRunState("idle");
  };
  const focusAfter = useRef<string | null>(null);
  useLayoutEffect(() => {
    const key = focusAfter.current;
    if (!key) return;
    focusAfter.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-focus-key="${key}"]`)?.focus();
  });
  const branch = steps[steps.length - 1]?.kind === "branch" ? steps[steps.length - 1] : undefined;
  const add = (t: AiWorkflowTemplate) => {
    const id = `${t.kind}-${uid}-${++seq}`;
    const step: AiWorkflowStep = { ...t, id, paths: t.paths?.map((p) => ({ ...p, id: `${p.id}-${seq}`, steps: [] })) };
    resetRun();
    if (branch?.paths?.length) {
      const pid = pathOf[branch.id] ?? branch.paths[0].id;
      setSteps([...steps.slice(0, -1), { ...branch, paths: branch.paths.map((p) => (p.id === pid ? { ...p, steps: [...p.steps, step] } : p)) }]);
    } else setSteps([...steps, step]);
    setSaid(`Added: ${t.title}`);
  };
  const remove = (id: string) => {
    const at = flow.findIndex((s) => s.id === id);
    const gone = flow[at];
    // Focus: the next removable step's remove button, else the previous one's, else Add step.
    const removable = (s: AiWorkflowStep | undefined) => s && s.kind !== "trigger" && !(gone?.kind === "branch" && branch?.paths?.some((p) => p.steps.includes(s)));
    const after = flow.slice(at + 1).find(removable) ?? [...flow.slice(0, at)].reverse().find(removable);
    focusAfter.current = after ? `remove-${after.id}` : "add";
    resetRun();
    const strip = (list: AiWorkflowStep[]): AiWorkflowStep[] =>
      list.filter((s) => s.id !== id).map((s) => (s.paths ? { ...s, paths: s.paths.map((p) => ({ ...p, steps: strip(p.steps) })) } : s));
    setSteps(strip(steps));
    if (gone) setSaid(`Removed: ${gone.title}`);
  };
  const startWith = (t: AiWorkflowTemplate) => {
    focusAfter.current = "add";
    add(t);
  };

  const templates = catalog.filter((t) => t.kind !== "trigger" && !(t.kind === "branch" && branch));
  const triggers = catalog.filter((t) => t.kind === "trigger");
  const failedStep = failedId ? flow.find((s) => s.id === failedId) : undefined;
  const reached = flow.filter((s) => runs[s.id] && runs[s.id].status !== "idle").length;

  const footer = (() => {
    if (loading) return { icon: <Spinner label="" className="size-3.5" />, text: "Loading the workflow" };
    if (running) return { icon: <Spinner label="" className="size-3.5 text-primary" />, text: `Testing · step ${Math.max(1, reached)} of ${flow.length}` };
    if (runState === "passed")
      return { icon: <span className="text-emerald-600 dark:text-emerald-400"><Check /></span>, text: `${plural(flow.length, "step")} passed in ${formatMs(total)}${simulated ? " · sample run" : ""}` };
    if (runState === "failed") return { icon: <span className="text-red-600 dark:text-red-400"><Alert /></span>, text: `Stopped at “${failedStep?.title ?? "a step"}”` };
    if (runState === "stopped") return { icon: <span className="text-muted-foreground"><StopGlyph /></span>, text: "Test stopped" };
    return { icon: <span className="text-muted-foreground"><Dot /></span>, text: steps.length ? "Not tested yet" : "No steps yet" };
  })();

  return (
    <section
      ref={rootRef}
      aria-labelledby={titleId}
      aria-busy={running || loading || undefined}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
      onFocusCapture={touch}
      className={cn(
        "@container w-full max-w-[40rem] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <header className="flex items-center gap-3 border-b border-[color-mix(in_srgb,var(--foreground)_7%,transparent)] px-4 py-3">
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="truncate text-[14px] font-medium leading-5 text-foreground">
            {title}
          </h3>
          {description && <p className="truncate text-[12.5px] leading-5 text-muted-foreground">{description}</p>}
        </div>
        <Button
          ref={runBtn}
          size="sm"
          variant={running ? "secondary" : "primary"}
          icon={running ? <StopGlyph /> : <Play />}
          aria-disabled={loading || !steps.length || undefined}
          onClick={() => {
            if (loading || !steps.length) return;
            if (running) stop();
            else void run(0, false);
          }}
          className="min-w-[5.75rem] shrink-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        >
          {running ? "Stop" : "Test run"}
        </Button>
      </header>

      {loading ? (
        <ul aria-hidden="true" className="flex flex-col gap-4 px-4 py-4">
          {[64, 48, 56].map((w) => (
            <li key={w} className="flex items-center gap-3">
              <span className="size-5 animate-pulse rounded-[6px] bg-muted motion-reduce:animate-none" />
              <span className="h-2.5 animate-pulse rounded-full bg-muted motion-reduce:animate-none" style={{ width: `${w}%` }} />
            </li>
          ))}
        </ul>
      ) : !steps.length ? (
        <div className="px-4 py-4">
          <p className="text-[13px] font-medium text-foreground">Choose what starts it</p>
          {editable && triggers.length ? (
            <ul className="mt-2 flex flex-col gap-1">
              {triggers.map((t) => (
                <li key={t.title}>
                  <button
                    type="button"
                    onClick={() => startWith(t)}
                    className={cn(
                      "-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)]",
                      focusRing,
                    )}
                  >
                    <AppTile app={t.app} kind={t.kind} />
                    <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">{t.title}</span>
                    {t.detail && <span className="hidden shrink-0 text-[12px] text-muted-foreground @md:block">{t.detail}</span>}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-[12.5px] text-muted-foreground">This workflow has no steps.</p>
          )}
        </div>
      ) : (
        <ol ref={listRef} aria-label="Steps" className="px-4 pt-3 pb-1">
          {rows.map((row, i) => {
            const step = row.item;
            const r = runs[step.id];
            const status = r?.status ?? "idle";
            const next = rows[i + 1];
            const last = !next;
            const nextReached = next && runs[next.item.id] !== undefined;
            const inPath = branch?.paths?.some((p) => p.steps.some((s) => s.id === step.id));
            const pid = step.kind === "branch" && step.paths?.length ? (pathOf[step.id] ?? step.paths[0].id) : undefined;
            const canRemove = editable && step.kind !== "trigger";
            const app = appOf(step.app);
            const words = status === "done" ? `Done in ${formatMs(r?.ms ?? 0)}` : status === "failed" ? "Failed" : status === "running" ? "Running" : "";
            return (
              <RowShell key={row.key} row={row} inert={row.exiting || undefined} className="group/step relative">
                <div className="relative flex gap-3 pb-3">
                  {/* The rail: a hairline down to the next step, filled once the run reaches it. */}
                  {!last && (
                    <span aria-hidden="true" className="absolute top-6 bottom-0.5 left-[9.5px] w-px overflow-hidden bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)]">
                      <span
                        className={cn(
                          "block h-full w-full origin-top bg-primary transition-transform ease-(--su-ease-inout) motion-reduce:transition-none",
                          nextReached ? "scale-y-100" : "scale-y-0",
                        )}
                        style={{ transitionDuration: `${TRAVEL}ms` }}
                      />
                    </span>
                  )}
                  <span className="pt-0.5">
                    <AppTile app={step.app} kind={step.kind} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-h-6 items-start gap-2">
                      <p className="min-w-0 flex-1 pt-0.5 text-[13px] leading-5">
                        <span className="font-medium text-foreground">{step.title}</span>
                        <span className="sr-only">
                          , {app.name}
                          {inPath ? `, on the ${branch?.paths?.find((p) => p.steps.some((s) => s.id === step.id))?.label} path` : ""}
                          {words ? `, ${words}` : ""}
                        </span>
                        {step.detail && status !== "running" && <span className="block truncate text-[12.5px] text-muted-foreground @md:ml-2 @md:inline">{step.detail}</span>}
                        {status === "running" && (
                          <span className="block text-[12.5px] text-muted-foreground @md:ml-2 @md:inline">
                            <ShimmerText text={step.activity ?? "Working"} />
                          </span>
                        )}
                      </p>
                      <StatusSlot run={r} />
                      {canRemove && (
                        <button
                          type="button"
                          data-focus-key={`remove-${step.id}`}
                          aria-label={`Remove ${step.title}`}
                          aria-disabled={running || undefined}
                          onClick={() => !running && remove(step.id)}
                          className={cn(
                            "-mr-1 grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground transition-[opacity,background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground aria-disabled:cursor-not-allowed",
                            "[@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/step:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:focus:opacity-100",
                            focusRing,
                          )}
                        >
                          <Cross />
                        </button>
                      )}
                      {/* Keeps every status in one column when some steps (the trigger) cannot be removed. */}
                      {editable && !canRemove && <span aria-hidden="true" className="-mr-1 size-6 shrink-0" />}
                    </div>
                    {step.kind === "branch" && step.paths && pid && (
                      <PathTabs paths={step.paths} value={pid} disabled={running} label={`${step.title}: path to show`} onChange={(id) => setPathOf((p) => ({ ...p, [step.id]: id }))} />
                    )}
                    {status === "done" && r?.result && <ResultView result={r.result} fresh={Boolean(r.fresh) && !reduced} paths={step.paths} />}
                    {status === "failed" && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <p className="min-w-0 flex-[1_1_12rem] text-[12.5px] leading-5 text-red-700 [overflow-wrap:anywhere] dark:text-red-300">{r?.error}</p>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Retry />}
                          aria-label={`Retry ${step.title}`}
                          onClick={() => {
                            // Retry leaves with the failure: the run button (now Stop) keeps focus.
                            runBtn.current?.focus();
                            void run(flow.findIndex((s) => s.id === step.id), false, 2);
                          }}
                        >
                          Retry
                        </Button>
                      </div>
                    )}
                    {step.kind === "branch" && pid && !step.paths?.find((p) => p.id === pid)?.steps.length && (
                      <p className="mt-1.5 text-[12.5px] text-muted-foreground">Nothing on this path yet.</p>
                    )}
                  </div>
                </div>
              </RowShell>
            );
          })}
        </ol>
      )}

      <footer className="flex min-h-11 items-center gap-2 border-t border-[color-mix(in_srgb,var(--foreground)_7%,transparent)] px-4 py-2">
        <span key={`${runState}-${loading}`} className="flex min-w-0 flex-1 items-center gap-2 text-[12.5px] text-muted-foreground motion-safe:animate-[su-ai-workflow-swap_160ms_var(--su-ease-out)_both]">
          <span className="flex shrink-0">{footer.icon}</span>
          <span className="truncate tabular-nums">{footer.text}</span>
        </span>
        {editable && !loading && templates.length > 0 && steps.length > 0 && (
          <AddMenu
            templates={templates}
            onAdd={add}
            disabled={running}
            focusKey="add"
            label="Add step"
            target={branch?.paths?.length ? (branch.paths.find((p) => p.id === pathOf[branch.id]) ?? branch.paths[0]).label : undefined}
          />
        )}
      </footer>
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </section>
  );
}

export default AiWorkflow;

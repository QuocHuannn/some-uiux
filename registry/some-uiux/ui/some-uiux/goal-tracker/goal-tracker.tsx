"use client";
/**
 * Goal Tracker: one team's goals for a cycle. Each objective opens into its key results, with an owner, a confidence
 * read as an icon and a word, and a bar that runs from the start value to the target (so a falling target such as a
 * cost or a wait needs nothing special). Press a key result and its check-in folds open beneath: a new value with a live
 * preview of the progress it would give, the owner's confidence and a note. Saving tweens the bar, shows the change
 * beside the percentage and lets the objective bar follow a beat later. A switcher steps between a closed cycle (final
 * scores, read only), the current one and the next (draft goals).
 *
 * With the sample data a check-in is acted out once, when the card first appears in a visible tab; any press, key or
 * focus inside the card ends that for good, and the act never announces anything.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Fold, MotionStyle, TickNumber } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Input } from "../input";
import { SegmentedControl } from "../segmented-control";
import { Textarea } from "../textarea";
import {
  CONFIDENCE_LABEL,
  CONFIDENCES,
  SAMPLE_SCRIPT,
  cycleProgress,
  formatGoalDelta,
  formatGoalValue,
  keyResultProgress,
  objectiveConfidence,
  objectiveProgress,
  parseGoalValue,
  sampleGoalCycles,
  type GoalCheckIn,
  type GoalConfidence,
  type GoalCycle,
  type GoalKeyResult,
  type GoalObjective,
} from "./goal-tracker-data";

export type { GoalCheckIn, GoalConfidence, GoalCycle, GoalCycleStatus, GoalKeyResult, GoalObjective, GoalPerson } from "./goal-tracker-data";
export { cycleProgress, formatGoalValue, keyResultProgress, objectiveConfidence, objectiveProgress, parseGoalValue, sampleGoalCycles } from "./goal-tracker-data";

export interface GoalTrackerProps {
  /** Cycles, oldest first. Read once on mount; after that the card keeps its own copy and saves land in it. Default: the sample team. */
  cycles?: GoalCycle[];
  title?: string;
  /** The cycle shown (controlled). Pair with onCycleChange. */
  cycleId?: string;
  /** The cycle shown first. Default the one whose status is "current". */
  defaultCycleId?: string;
  onCycleChange?: (cycleId: string) => void;
  /** Objectives open at first. Default the one with the most key results due for a check-in. */
  defaultExpanded?: string[];
  /**
   * Saves a check-in. The card updates once it resolves; a rejection keeps the form open with the message and Retry.
   * Cancel or Escape aborts the signal. Left out, nothing is stored and the card says so.
   */
  onCheckIn?: (checkIn: GoalCheckIn, signal: AbortSignal) => Promise<void> | void;
  /** Acts out one sample check-in on first appearance. Only with the sample data; default on without onCheckIn, never under reduced motion. */
  autoPlay?: boolean;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-4 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);
const CONF_ICON: Record<GoalConfidence, ReactNode> = {
  "on-track": (
    <svg {...S} className="size-3.5 flex-none">
      <circle cx="8" cy="8" r="6.25" />
      <path d="m5.4 8.2 1.8 1.8 3.4-3.6" />
    </svg>
  ),
  "at-risk": (
    <svg {...S} className="size-3.5 flex-none">
      <path d="M8 1.9 14.6 13.6H1.4Z" />
      <path d="M8 6.4v3M8 11.6v.1" />
    </svg>
  ),
  "off-track": (
    <svg {...S} className="size-3.5 flex-none">
      <circle cx="8" cy="8" r="6.25" />
      <path d="m5.8 5.8 4.4 4.4M10.2 5.8l-4.4 4.4" />
    </svg>
  ),
};
const CONF_STATE = { "on-track": "finished", "at-risk": "blocked", "off-track": "failed" } as const;
const CONF_FILL: Record<GoalConfidence, string> = {
  "on-track": "bg-emerald-500 dark:bg-emerald-400",
  "at-risk": "bg-amber-500 dark:bg-amber-400",
  "off-track": "bg-red-500 dark:bg-red-400",
};

function Confidence({ value, className }: { value: GoalConfidence; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap", STATE_TEXT[CONF_STATE[value]], className)}>
      {CONF_ICON[value]}
      {CONFIDENCE_LABEL[value]}
    </span>
  );
}

/**
 * A wrapping line of short facts with a dot between them. Each fact carries its dot on its left inside a clipped box
 * shifted left by one gap, so a fact that wraps to a new line never starts with a stray dot.
 */
function Meta({ items }: { items: ReactNode[] }) {
  return (
    <span className="flex min-w-0 overflow-hidden text-[12px] text-muted-foreground">
      <span className="-ml-3 flex min-w-0 flex-wrap items-center gap-y-0.5">
        {items.filter(Boolean).map((item, i) => (
          <span key={i} className="relative inline-flex min-w-0 items-center pl-3">
            <span aria-hidden="true" className="absolute left-[4px]">
              ·
            </span>
            {item}
          </span>
        ))}
      </span>
    </span>
  );
}

/** A progress bar that slides its fill (transform only). `filled` false holds it empty until the card is first seen. */
function Bar({ value, tone, filled, delay = 0, draft }: { value: number; tone: GoalConfidence; filled: boolean; delay?: number; draft?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("relative block h-1.5 w-full overflow-hidden rounded-full", draft ? "border border-dashed border-border" : "bg-muted")}>
      {!draft && (
        <span
          className={cn("absolute inset-0 rounded-full transition-transform duration-[560ms] ease-(--su-ease-out) motion-reduce:transition-none", CONF_FILL[tone])}
          style={{ transform: `translateX(${filled ? (value - 1) * 100 : -100}%)`, transitionDelay: `${delay}ms` }}
        />
      )}
    </span>
  );
}

const pct = (n: number) => Math.round(n * 100);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const STATUS_WORD = { done: "Closed", current: "Now", next: "Next" } as const;
/** A second press this soon after Save turned into Retry is the same double click. */
const SWAP_GUARD_MS = 450;

interface FormState {
  krId: string;
  value: string;
  confidence: GoalConfidence;
  note: string;
  invalid: string;
  phase: "editing" | "saving" | "failed";
  failure: string;
  /** Opened by the sample script; the reader has not touched it yet. */
  scripted: boolean;
}

type Focus = { kind: "kr"; id: string } | { kind: "value" } | { kind: "switch" } | null;

function findKr(cycle: GoalCycle | undefined, krId: string): { objective: GoalObjective; kr: GoalKeyResult } | null {
  for (const objective of cycle?.objectives ?? []) {
    const kr = objective.keyResults.find((k) => k.id === krId);
    if (kr) return { objective, kr };
  }
  return null;
}

export function GoalTracker(props: GoalTrackerProps) {
  // Data that comes after the sample starts afresh.
  return <GoalTrackerView key={props.cycles ? "data" : "sample"} {...props} />;
}

function GoalTrackerView({ cycles = sampleGoalCycles, title = "Team goals", cycleId: cycleProp, defaultCycleId, onCycleChange, defaultExpanded, onCheckIn, autoPlay, className }: GoalTrackerProps) {
  const uid = useId();
  const [data, setData] = useState(cycles);
  // Goals that come after mount, or change outside, replace the ones here.
  const [given, setGiven] = useState(cycles);
  if (given !== cycles && JSON.stringify(given) !== JSON.stringify(cycles)) {
    setGiven(cycles);
    setData(cycles);
  }
  const [ownCycle, setOwnCycle] = useState(defaultCycleId);
  const startId = defaultCycleId ?? cycles.find((c) => c.status === "current")?.id ?? cycles[cycles.length - 1]?.id ?? "";
  const cycleId = cycleProp ?? ownCycle ?? startId;
  const cycleIndex = Math.max(0, data.findIndex((c) => c.id === cycleId));
  const cycle = data[cycleIndex];
  // Null until the goals are there, which can be after mount.
  const [ownExpanded, setExpanded] = useState<Set<string> | null>(() => (defaultExpanded ? new Set(defaultExpanded) : null));
  const startExpanded = useMemo(() => {
    const start = cycles.find((c) => c.id === startId) ?? cycles[cycles.length - 1];
    let best: GoalObjective | undefined;
    let most = 0;
    for (const o of start?.objectives ?? []) {
      const due = o.keyResults.filter((k) => k.due).length;
      if (due > most) [best, most] = [o, due];
    }
    return new Set(best ? [best.id] : start?.objectives[0] ? [start.objectives[0].id] : []);
  }, [cycles, startId]);
  const expanded = ownExpanded ?? startExpanded;
  // Once the first cycle is there, what is open stays open when the numbers change.
  if ((ownCycle === undefined || !ownExpanded) && cycles.some((c) => c.id === startId && (defaultCycleId !== undefined || c.status === "current"))) {
    setOwnCycle(ownCycle ?? startId);
    setExpanded(expanded);
  }
  const [form, setForm] = useState<FormState | null>(null);
  const [deltas, setDeltas] = useState<Record<string, { text: string; n: number }>>({});
  const [say, setSay] = useState("");
  const [footnote, setFootnote] = useState("");
  // 0 until the reader first switches cycles, so the list does not slide in on mount.
  const [dir, setDir] = useState<-1 | 0 | 1>(0);
  const [playing, setPlaying] = useState(true);
  const [step, setStep] = useState(0);

  const root = useRef<HTMLElement>(null);
  const switchRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const krButtons = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocus = useRef<Focus>(null);
  const attempt = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const failedAt = useRef(0);
  const deltaCount = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (inView && !seen) setSeen(true);
  }, [inView, seen]);
  const simulated = !onCheckIn;
  const scriptOn = (autoPlay ?? simulated) && cycles === sampleGoalCycles && playing && !reduced;
  const live = scriptOn && seen && inView && visible;

  useEffect(() => {
    const ts = timers.current;
    return () => {
      controller.current?.abort();
      ts.forEach(clearTimeout);
    };
  }, []);
  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  };

  // Focus moves after the render that mounts its target, and only while focus is in the card (or fell to the page).
  useLayoutEffect(() => {
    const f = pendingFocus.current;
    if (!f) return;
    pendingFocus.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && !root.current?.contains(active)) return;
    if (f.kind === "kr") krButtons.current.get(f.id)?.focus();
    else if (f.kind === "value") {
      valueRef.current?.focus();
      valueRef.current?.select();
    } else switchRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  });

  const stopScript = () => {
    if (!playing) return;
    setPlaying(false);
    // The reader takes over whatever the script left open; nothing of theirs is thrown away.
    setForm((f) => (f && f.scripted ? { ...f, scripted: false } : f));
  };

  const totals = useMemo(() => {
    const due = cycle?.status === "current" ? cycle.objectives.flatMap((o) => o.keyResults.filter((k) => k.due).map((k) => ({ o, k }))) : [];
    return { overall: cycle ? cycleProgress(cycle) : 0, due };
  }, [cycle]);

  const cancelForm = (focusKr: boolean) => {
    if (!form) return;
    attempt.current++;
    controller.current?.abort();
    controller.current = null;
    if (focusKr) pendingFocus.current = { kind: "kr", id: form.krId };
    setForm(null);
  };

  const openForm = (krId: string, { scripted = false } = {}) => {
    const hit = findKr(cycle, krId);
    if (!hit || cycle?.status !== "current") return;
    if (form?.krId === krId) {
      if (!scripted) cancelForm(true);
      return;
    }
    attempt.current++;
    controller.current?.abort();
    controller.current = null;
    if (!expanded.has(hit.objective.id)) setExpanded(new Set(expanded).add(hit.objective.id));
    setForm({ krId, value: hit.kr.current.toFixed(hit.kr.decimals ?? 0), confidence: hit.kr.confidence, note: "", invalid: "", phase: "editing", failure: "", scripted });
    if (!scripted) pendingFocus.current = { kind: "value" };
  };

  const toggleObjective = (id: string) => {
    const closing = expanded.has(id);
    if (closing && form && cycle?.objectives.find((o) => o.id === id)?.keyResults.some((k) => k.id === form.krId)) cancelForm(false);
    const next = new Set(expanded);
    if (closing) next.delete(id);
    else next.add(id);
    setExpanded(next);
  };

  const changeCycle = (id: string) => {
    if (id === cycleId) return;
    const next = data.findIndex((c) => c.id === id);
    setDir(next >= cycleIndex ? 1 : -1);
    cancelForm(false);
    if (cycleProp === undefined) setOwnCycle(id);
    onCycleChange?.(id);
    const c = data[next];
    if (c) setSay(`${c.label}, ${STATUS_WORD[c.status].toLowerCase()}: ${plural(c.objectives.length, "objective", "objectives")}${c.status === "next" ? ", drafts" : `, ${pct(cycleProgress(c))}% overall`}.`);
  };

  // A controlled cycle change that pulls the list out from under focus hands focus to the switcher.
  const shownCycle = useRef(cycleId);
  useLayoutEffect(() => {
    if (shownCycle.current === cycleId) return;
    shownCycle.current = cycleId;
    if (document.activeElement === document.body) pendingFocus.current = { kind: "switch" };
    attempt.current++;
    controller.current?.abort();
    controller.current = null;
    setForm(null);
  }, [cycleId]);

  const save = async (auto = false) => {
    if (!form || !cycle || form.phase === "saving") return;
    if (!auto && form.phase === "failed" && performance.now() - failedAt.current < SWAP_GUARD_MS) return;
    const hit = findKr(cycle, form.krId);
    if (!hit) return;
    const { objective, kr } = hit;
    const value = parseGoalValue(form.value, kr);
    if (Number.isNaN(value)) {
      setForm({ ...form, invalid: "Enter a number, like " + formatGoalValue(kr.current, { ...kr, prefix: "", unit: "" }) + "." });
      if (!auto) pendingFocus.current = { kind: "value" };
      return;
    }
    const rounded = Number(value.toFixed(kr.decimals ?? 0));
    const checkIn: GoalCheckIn = {
      cycleId: cycle.id,
      keyResultId: kr.id,
      objectiveId: objective.id,
      value: rounded,
      confidence: form.confidence,
      note: form.note.trim(),
      previous: { value: kr.current, confidence: kr.confidence },
    };
    const mine = ++attempt.current;
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    // Confidence disables while saving: a Cmd+Enter from inside it hands focus to the Save button, which stays focusable.
    if (!auto && submitRef.current && submitRef.current.form?.contains(document.activeElement) && document.activeElement?.closest('[role="radiogroup"]')) submitRef.current.focus();
    setForm({ ...form, invalid: "", phase: "saving", failure: "" });
    try {
      if (onCheckIn) await onCheckIn(checkIn, c.signal);
      else {
        const { promise, resolve } = Promise.withResolvers<void>();
        later(resolve, 750);
        await promise;
      }
      if (mine !== attempt.current || c.signal.aborted) return;
    } catch (e) {
      if (mine !== attempt.current || c.signal.aborted) return;
      failedAt.current = performance.now();
      setForm((f) => (f && f.krId === kr.id ? { ...f, phase: "failed", failure: e instanceof Error && e.message ? e.message : "The check-in did not reach the server." } : f));
      return;
    }
    controller.current = null;
    const updated: GoalKeyResult = { ...kr, current: rounded, confidence: form.confidence, updated: "just now", due: false };
    const nextObjective: GoalObjective = { ...objective, keyResults: objective.keyResults.map((k) => (k.id === kr.id ? updated : k)) };
    setData((all) => all.map((cy) => (cy.id !== cycle.id ? cy : { ...cy, objectives: cy.objectives.map((o) => (o.id === objective.id ? nextObjective : o)) })));
    setForm(null);
    const delta = formatGoalDelta(kr.current, rounded, kr);
    if (delta) {
      const n = ++deltaCount.current;
      setDeltas((d) => ({ ...d, [kr.id]: { text: delta, n } }));
      later(
        () =>
          setDeltas((d) => {
            if (d[kr.id]?.n !== n) return d;
            const rest = { ...d };
            delete rest[kr.id];
            return rest;
          }),
        2800,
      );
    }
    setFootnote(`Saved: ${kr.title}${simulated ? " (demo, not stored)" : ""}`);
    if (!auto) {
      pendingFocus.current = { kind: "kr", id: kr.id };
      setSay(
        `Saved. ${kr.title} is at ${formatGoalValue(rounded, kr)}, ${pct(keyResultProgress(updated))}% of the way, ${CONFIDENCE_LABEL[form.confidence].toLowerCase()}. ${objective.title} is at ${pct(objectiveProgress(nextObjective))}%.${simulated ? " Simulated: nothing was stored." : ""}`,
      );
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    stopScript();
    void save();
  };

  // The sample script: one check-in, a step at a time, paused while off screen or in a hidden tab.
  const SCRIPT_STEPS = 9;
  useEffect(() => {
    if (!live || step >= SCRIPT_STEPS) return;
    const s = SAMPLE_SCRIPT;
    const words = s.note.split(" ");
    const actions: [number, () => void][] = [
      [1300, () => openForm(s.keyResultId, { scripted: true })],
      [650, () => setForm((f) => f && { ...f, value: s.value.slice(0, 1) })],
      [180, () => setForm((f) => f && { ...f, value: s.value })],
      [520, () => setForm((f) => f && { ...f, confidence: s.confidence })],
      [480, () => setForm((f) => f && { ...f, note: words.slice(0, 2).join(" ") })],
      [160, () => setForm((f) => f && { ...f, note: words.slice(0, 4).join(" ") })],
      [160, () => setForm((f) => f && { ...f, note: s.note })],
      [620, () => void save(true)],
      [0, () => setPlaying(false)],
    ];
    const [ms, run] = actions[step]!;
    const t = setTimeout(() => {
      run();
      setStep((n) => n + 1);
    }, ms);
    return () => clearTimeout(t);
    // The script reads the latest form through the setters; re-running on every form change would restart a step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, step]);

  const onRootKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && form) {
      e.preventDefault();
      cancelForm(true);
    }
  };

  const status = cycle?.status ?? "current";
  const dueCount = totals.due.length;

  const renderForm = (objective: GoalObjective, kr: GoalKeyResult) => {
    if (!form || form.krId !== kr.id) return null;
    const saving = form.phase === "saving";
    const typed = parseGoalValue(form.value, kr);
    const preview = Number.isNaN(typed) ? null : pct(keyResultProgress({ ...kr, current: typed }));
    const id = `${uid}-${kr.id}`;
    return (
      <form
        aria-label={`Check in on ${kr.title}`}
        onSubmit={submit}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            stopScript();
            void save();
          }
        }}
        className="mx-3 mb-2.5 flex flex-col gap-3 rounded-xl border border-border/80 bg-muted/35 p-3 @[480px]/goals:ml-9"
      >
        <div className="grid gap-3 @[480px]/goals:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] @[480px]/goals:items-end">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={`${id}-value`} className="text-[12.5px] font-medium text-muted-foreground">
              New value
            </label>
            <Input
              ref={valueRef}
              id={`${id}-value`}
              size="sm"
              inputMode="decimal"
              autoComplete="off"
              value={form.value}
              readOnly={saving}
              invalid={!!form.invalid}
              aria-invalid={!!form.invalid || undefined}
              aria-describedby={`${id}-hint${form.invalid ? ` ${id}-err` : ""}`}
              prefix={kr.prefix}
              suffix={kr.unit?.trim()}
              onChange={(e) => setForm({ ...form, value: e.target.value, invalid: "", scripted: false })}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <span id={`${id}-conf`} className="text-[12.5px] font-medium text-muted-foreground">
              Confidence
            </span>
            <SegmentedControl
              aria-label="Confidence"
              size="sm"
              disabled={saving}
              value={form.confidence}
              onValueChange={(v) => setForm({ ...form, confidence: v as GoalConfidence, scripted: false })}
              options={CONFIDENCES.map((c) => ({ value: c, label: <Confidence value={c} className="text-[12px]" /> }))}
              className="w-full"
            />
          </div>
        </div>
        <div className="-mt-1 flex flex-col gap-0.5">
          <p id={`${id}-hint`} className="text-[12px] leading-[1.4] text-muted-foreground tabular-nums [overflow-wrap:anywhere]">
            Was {formatGoalValue(kr.current, kr)}, target {formatGoalValue(kr.target, kr)}
            {preview !== null && <span className="text-foreground"> · this makes it {preview}%</span>}
          </p>
          {form.invalid && (
            <p id={`${id}-err`} className="text-[12px] font-medium text-destructive">
              {form.invalid}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-note`} className="text-[12.5px] font-medium text-muted-foreground">
            Note <span className="font-normal">(optional)</span>
          </label>
          <Textarea id={`${id}-note`} rows={2} value={form.note} readOnly={saving} placeholder="What moved it, or what is in the way" onChange={(e) => setForm({ ...form, note: e.target.value, scripted: false })} />
        </div>
        <div className="flex flex-col gap-2 @[420px]/goals:flex-row @[420px]/goals:items-center @[420px]/goals:justify-between">
          <p role="alert" className="min-w-0 text-[12.5px] font-medium text-destructive [overflow-wrap:anywhere] empty:hidden">
            {form.phase === "failed" ? `Not saved. ${form.failure}` : ""}
          </p>
          <div className="flex gap-2 @[420px]/goals:ml-auto [&>button]:flex-1 @[420px]/goals:[&>button]:flex-none">
            <Button type="button" variant="ghost" size="sm" onClick={() => cancelForm(true)}>
              Cancel
            </Button>
            <Button ref={submitRef} type="submit" size="sm" loading={saving} className="min-w-[7.5rem]">
              {form.phase === "failed" ? "Retry" : saving ? "Saving" : "Save check-in"}
            </Button>
          </div>
        </div>
        <span className="sr-only">Objective: {objective.title}.</span>
      </form>
    );
  };

  const krRow = (objective: GoalObjective, kr: GoalKeyResult) => {
    const p = keyResultProgress(kr);
    const open = form?.krId === kr.id;
    const delta = deltas[kr.id];
    const valueText = status === "next" ? `from ${formatGoalValue(kr.start, kr)} to ${formatGoalValue(kr.target, kr)}` : `${formatGoalValue(kr.current, kr)}, target ${formatGoalValue(kr.target, kr)}`;
    const shortValue = status === "next" ? `Start ${formatGoalValue(kr.start, kr)} · target ${formatGoalValue(kr.target, kr)}` : `${formatGoalValue(kr.current, kr)} → ${formatGoalValue(kr.target, kr)}`;
    // The change after a save: beside the percentage where the column has room, in the meta line on narrow cards.
    const deltaChip = (where: string) =>
      delta && (
        <span key={delta.n} className={cn("animate-[su-goal-tracker-delta_2800ms_var(--su-ease-out)_both] whitespace-nowrap text-[11.5px] font-medium text-foreground/70 tabular-nums motion-reduce:animate-none", where)}>
          {delta.text}
        </span>
      );
    const body = (
      <>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-[13.5px] leading-[1.35] [overflow-wrap:anywhere]">{kr.title}</span>
          <Meta
            items={[
              status !== "next" && <Confidence value={kr.confidence} />,
              <span key="value" className="tabular-nums [overflow-wrap:anywhere]">{shortValue}</span>,
              status === "current" && (kr.due || kr.updated) && <span className={cn("whitespace-nowrap", kr.due && STATE_TEXT.blocked)}>{kr.due ? "Due this week" : kr.updated}</span>,
              delta && deltaChip("@[480px]/goals:hidden"),
            ]}
          />
        </span>
        <span className="flex w-full flex-col items-end gap-1.5 pt-0.5">
          <span className="flex min-h-5 items-center gap-1.5 text-[13px] font-medium">
            {deltaChip("hidden @[480px]/goals:inline")}
            {status !== "next" && <TickNumber value={seen ? pct(p) : 0} format={(n) => `${Math.round(n)}%`} ms={560} />}
          </span>
          <Bar value={p} tone={kr.confidence} filled={seen} draft={status === "next"} />
        </span>
      </>
    );
    const grid = "grid w-full grid-cols-[minmax(0,1fr)_4.5rem] items-start gap-x-3 py-2.5 pr-4 pl-4 text-left @[480px]/goals:grid-cols-[minmax(0,1fr)_8rem] @[480px]/goals:pl-10";
    return (
      <li key={kr.id} className="flex flex-col">
        {status === "current" ? (
          <button
            type="button"
            ref={(el) => {
              if (el) krButtons.current.set(kr.id, el);
              else krButtons.current.delete(kr.id);
            }}
            aria-expanded={open}
            aria-label={`${kr.title}: ${valueText}, ${pct(p)}%, ${CONFIDENCE_LABEL[kr.confidence].toLowerCase()}${kr.due ? ", check-in due" : ""}. Check in`}
            onClick={() => {
              stopScript();
              openForm(kr.id);
            }}
            className={cn(grid, "cursor-pointer rounded-lg transition-colors duration-(--su-dur-fast) [@media(hover:hover)]:hover:bg-muted/45 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", open && "bg-muted/45")}
          >
            {body}
          </button>
        ) : (
          <div className={grid} aria-label={`${kr.title}: ${valueText}${status === "done" ? `, final ${pct(p)}%` : ", draft"}`} role="group">
            {body}
          </div>
        )}
        <Fold open={open}>{renderForm(objective, kr)}</Fold>
      </li>
    );
  };

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-title`}
      onPointerDownCapture={stopScript}
      onKeyDownCapture={stopScript}
      onFocusCapture={stopScript}
      onKeyDown={onRootKey}
      className={cn(
        "@container/goals w-full max-w-[640px] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <MotionStyle />
      <header className="flex items-start justify-between gap-4 px-4 pt-4 pb-3 @[480px]/goals:px-5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 id={`${uid}-title`} className="text-[15px] font-semibold tracking-[-0.01em] [overflow-wrap:anywhere]">
            {title}
          </h3>
          <p className="text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">
            {cycle?.detail ?? cycle?.label}
            {cycle && (
              <span className="whitespace-nowrap">
                {" · "}
                {plural(cycle.objectives.length, "objective", "objectives")}
              </span>
            )}
          </p>
        </div>
        {cycle && status !== "next" && (
          <p className="flex flex-none flex-col items-end leading-none">
            <span className="text-[22px] font-semibold tracking-[-0.02em]">
              <TickNumber value={seen ? pct(totals.overall) : 0} format={(n) => `${Math.round(n)}%`} ms={560} />
            </span>
            <span className="mt-1 text-[11.5px] text-muted-foreground">{status === "done" ? "final" : "overall"}</span>
          </p>
        )}
      </header>

      {data.length > 1 && (
        <div ref={switchRef} className="px-4 pb-3 @[480px]/goals:px-5">
          <SegmentedControl
            aria-label="Cycle"
            size="sm"
            value={cycleId}
            onValueChange={changeCycle}
            options={data.map((c) => ({
              value: c.id,
              label: (
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  {c.label}
                  <span className="hidden text-muted-foreground @[400px]/goals:inline">{STATUS_WORD[c.status]}</span>
                </span>
              ),
            }))}
            className="w-full @[480px]/goals:w-auto"
          />
        </div>
      )}

      <div
        key={cycleId}
        style={{ "--su-goal-shift": `${dir * 8}px` } as CSSProperties}
        className={cn("border-t border-border/80", dir !== 0 && "animate-[su-goal-tracker-in_220ms_var(--su-ease-out)_both] motion-reduce:animate-none")}
      >
        {!cycle || cycle.objectives.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13px] text-muted-foreground">No goals in this cycle yet.</p>
        ) : (
          <ul aria-label={`Objectives, ${cycle.label}`} className="divide-y divide-border/70">
            {cycle.objectives.map((o) => {
              const open = expanded.has(o.id);
              const p = objectiveProgress(o);
              const conf = objectiveConfidence(o);
              const bodyId = `${uid}-${o.id}-body`;
              return (
                <li key={o.id} className="flex flex-col py-1">
                  <h4 className="contents">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={bodyId}
                      onClick={() => {
                        stopScript();
                        toggleObjective(o.id);
                      }}
                      className={cn(
                        "grid w-full cursor-pointer grid-cols-[1rem_minmax(0,1fr)_4.5rem] items-start gap-x-2.5 px-4 py-2.5 text-left @[480px]/goals:grid-cols-[1rem_minmax(0,1fr)_8rem] @[480px]/goals:gap-x-3",
                        "rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      )}
                    >
                      <span className="mt-0.5 text-muted-foreground">
                        <Chevron open={open} />
                      </span>
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="text-[14px] font-medium leading-[1.35] [overflow-wrap:anywhere]">{o.title}</span>
                        <Meta
                          items={[
                            <span key="owner" className="inline-flex min-w-0 items-center gap-1.5">
                              <Avatar label={o.owner.name} src={o.owner.avatar} size="xs" shape="circle" decorative />
                              <span className="hidden truncate @[380px]/goals:inline">{o.owner.name}</span>
                              <span className="sr-only @[380px]/goals:hidden">{o.owner.name}</span>
                            </span>,
                            status === "next" ? <span>{plural(o.keyResults.length, "key result", "key results")}</span> : <Confidence value={conf} />,
                          ]}
                        />
                      </span>
                      <span className="flex w-full flex-col items-end gap-1.5 pt-0.5">
                        <span className="text-[13px] font-medium">
                          {status === "next" ? <span className="text-muted-foreground">Draft</span> : <TickNumber value={seen ? pct(p) : 0} format={(n) => `${Math.round(n)}%`} ms={560} />}
                        </span>
                        <Bar value={p} tone={conf} filled={seen} delay={140} draft={status === "next"} />
                      </span>
                    </button>
                  </h4>
                  <Fold open={open}>
                    <ul id={bodyId} aria-label={`Key results for ${o.title}`} className="flex flex-col pb-1">
                      {o.keyResults.map((kr) => krRow(o, kr))}
                    </ul>
                  </Fold>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-border/80 bg-muted/20 px-4 py-3 @[480px]/goals:px-5">
        <p className="min-w-0 text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">
          {status === "done"
            ? "Final scores. This cycle is closed."
            : status === "next"
              ? "Draft goals. Check-ins open when the cycle starts."
              : footnote || (dueCount ? `${plural(dueCount, "key result needs", "key results need")} a check-in this week` : "Every key result is checked in this week")}
        </p>
        {status === "current" && (
          <Button
            size="sm"
            variant="secondary"
            aria-disabled={dueCount === 0 || undefined}
            onClick={() => {
              const next = totals.due[0];
              if (!next) return;
              stopScript();
              // The footer only ever opens: a second press goes back to the open check-in instead of closing it.
              if (form?.krId === next.k.id) {
                valueRef.current?.focus();
                valueRef.current?.select();
                return;
              }
              openForm(next.k.id);
            }}
            className={cn("flex-none", dueCount === 0 && "cursor-default opacity-60")}
          >
            {dueCount ? `Check in (${dueCount})` : "All checked in"}
          </Button>
        )}
      </footer>
      <p aria-live="polite" className="sr-only">
        {say}
      </p>
    </section>
  );
}

export default GoalTracker;

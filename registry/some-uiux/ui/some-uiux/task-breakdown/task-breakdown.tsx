"use client";
/**
 * Task Breakdown: one sentence of goal becomes a plan. Press Plan it and the drafted tasks land one by one, each with a
 * working-day estimate, an owner and what it needs first. Every row carries a small bar on a shared timeline, so the
 * plan reads as a schedule: tasks that can run side by side overlap, the longest chain of dependencies is drawn solid,
 * and a line marks the deadline. The summary above says when it ships and how many working days are spare or short,
 * and it all updates as people reorder (drag the grip or use the arrow keys), edit or rewrite a task. Create issues
 * then files the tasks in your tracker one by one, with each key landing on its row and a retry for any that fail.
 *
 * Requests take an AbortSignal and are aborted on Stop and unmount; the reveal timer and the simulated delays are
 * cleared too. With no props the sample plans itself once when it first comes on screen, quietly.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MotionStyle, RowShell, SwapText, useFlip, useMotionList } from "@/lib/some-uiux/motion";
import { useInView, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Input } from "../input";
import { Spinner } from "../spinner";
import { ShimmerText } from "../text-animation/shimmer-text";
import {
  SAMPLE_DEADLINE,
  SAMPLE_GOAL,
  SAMPLE_PEOPLE,
  SAMPLE_REWRITES,
  SAMPLE_START,
  SAMPLE_TASKS,
  clampEstimate,
  days,
  outOfOrder,
  schedulePlan,
  shortDate,
  type IssueRef,
  type PlanTask,
  type TaskPatch,
  type TaskRewrite,
  type PlanPerson,
} from "./task-breakdown-data";

export type { IssueRef, PlanSchedule, ScheduledTask, PlanTask, PlanPerson, TaskPatch, TaskRewrite } from "./task-breakdown-data";
export { addWorkdays, outOfOrder, schedulePlan, workdaysBetween } from "./task-breakdown-data";

export interface TaskBreakdownProps {
  /** The goal in the field at first. */
  defaultGoal?: string;
  /** A plan to open with: the card starts ready and does not plan by itself. */
  defaultPlan?: PlanTask[];
  /** Who can own a task: matched by each task's owner id. */
  people?: PlanPerson[];
  /** Your planner: the goal goes in, a list of tasks comes back and lands row by row. Stop aborts it. Without it only the sample goal is planned, and your own card shows defaultPlan without the goal field. */
  draftPlan?: (goal: string, signal: AbortSignal) => Promise<PlanTask[]>;
  /** A second opinion on one task. Whatever fields come back replace the task's; its id never changes. Without it only the sample can be rewritten. */
  rewriteTask?: (request: TaskRewrite, signal: AbortSignal) => Promise<TaskPatch>;
  /** Files a single task in your tracker; the card walks the list top to bottom. A failure leaves that row with its message and Retry. Without it only the sample creates issues, with invented keys. */
  fileIssue?: (task: PlanTask, signal: AbortSignal) => Promise<IssueRef>;
  /** Your tracker's name, used in the button and messages. Default "the tracker". */
  trackerName?: string;
  /** First working day, ISO. Weekends are skipped. */
  startDate?: string;
  /** Ship-by day, ISO. */
  deadline?: string;
  /** Shown in the footer as the drafting model, when given. */
  model?: string;
  /** Plans once when first on screen. Default true without defaultPlan. */
  autoStart?: boolean;
  onPlanChange?: (tasks: PlanTask[]) => void;
  /** All tasks are filed: issue refs by task id. */
  onFiled?: (issues: Record<string, IssueRef>) => void;
  className?: string;
}

type Phase = "idle" | "planning" | "revealing" | "ready";
type IssueState = { state: "creating" } | { state: "done"; ref: IssueRef } | { state: "failed"; error: string };

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Glyph = {
  spark: (
    <svg {...S}>
      <path d="M8 2.25c.35 2.6 1.15 3.4 3.75 3.75C9.15 6.35 8.35 7.15 8 9.75 7.65 7.15 6.85 6.35 4.25 6 6.85 5.65 7.65 4.85 8 2.25Z" />
      <path d="M12.25 9.5c.15 1.1.55 1.5 1.5 1.65-.95.15-1.35.55-1.5 1.6-.15-1.05-.55-1.45-1.5-1.6.95-.15 1.35-.55 1.5-1.65Z" />
    </svg>
  ),
  stop: (
    <svg {...S}>
      <rect x="4.5" y="4.5" width="7" height="7" rx="1.25" fill="currentColor" stroke="none" />
    </svg>
  ),
  grip: (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="6" cy="4" r="1.1" />
      <circle cx="10" cy="4" r="1.1" />
      <circle cx="6" cy="8" r="1.1" />
      <circle cx="10" cy="8" r="1.1" />
      <circle cx="6" cy="12" r="1.1" />
      <circle cx="10" cy="12" r="1.1" />
    </svg>
  ),
  rewrite: (
    <svg {...S}>
      <path d="M2.75 8a5.25 5.25 0 0 1 9-3.7L13.25 6" />
      <path d="M13.25 2.75V6H10" />
      <path d="M13.25 8a5.25 5.25 0 0 1-9 3.7L2.75 10" />
      <path d="M2.75 13.25V10H6" />
    </svg>
  ),
  edit: (
    <svg {...S}>
      <path d="m10.25 3.25 2.5 2.5L6 12.5l-3.25.75L3.5 10Z" />
    </svg>
  ),
  warn: (
    <svg {...S} className="size-3.5 flex-none">
      <path d="M8 1.9 14.6 13.6H1.4Z" />
      <path d="M8 6.4v3M8 11.6v.1" />
    </svg>
  ),
  ok: (
    <svg {...S} className="size-3.5 flex-none">
      <circle cx="8" cy="8" r="6.25" />
      <path d="m5.4 8.2 1.8 1.8 3.4-3.6" />
    </svg>
  ),
  ticket: (
    <svg {...S}>
      <path d="M2.75 5.25V4a1 1 0 0 1 1-1h8.5a1 1 0 0 1 1 1v1.25a1.75 1.75 0 0 0 0 3.5V12a1 1 0 0 1-1 1h-8.5a1 1 0 0 1-1-1V8.75a1.75 1.75 0 0 0 0-3.5Z" />
    </svg>
  ),
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** Rows land this far apart while a plan is revealed. */
const REVEAL_MS = 230;
/** A second press this soon after Plan it turned into Stop (or back) is the same double click. */
const SWAP_GUARD_MS = 500;
const SKELETON_ROWS = 5;

/** Any working day: only the lengths are read when a date is missing. */
const ANY_DAY = "2026-01-05";

export function TaskBreakdown(props: TaskBreakdownProps) {
  // The sample goal is planned by a script when no data is given. Your own goal, tasks and issues need your handlers, and
  // your planner never gets the sample goal.
  const data = orSample(props, { defaultGoal: SAMPLE_GOAL, defaultPlan: undefined, draftPlan: undefined, people: SAMPLE_PEOPLE, startDate: SAMPLE_START, deadline: SAMPLE_DEADLINE });
  return <TaskBreakdownView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function TaskBreakdownView({ data, sample }: { data: TaskBreakdownProps; sample: boolean }) {
  const canPlan = sample || !!data.draftPlan;
  // A plan of your own is never rewritten or filed by the script.
  const canRewrite = sample || !!data.rewriteTask;
  const canFile = sample || !!data.fileIssue;
  const {
    defaultGoal = "",
    defaultPlan,
    people = NONE,
    draftPlan,
    rewriteTask,
    fileIssue,
    trackerName = "the tracker",
    startDate,
    deadline,
    model,
    autoStart,
    onPlanChange,
    onFiled,
    className,
  } = data;
  const uid = useId();
  const [goal, setGoal] = useState(defaultGoal);
  const [tasks, setTasksState] = useState<PlanTask[]>(defaultPlan ?? []);
  const [phase, setPhaseState] = useState<Phase>(defaultPlan?.length ? "ready" : "idle");
  // The phase as of the last change, for handlers and cleanups that outlive the render that read it.
  const phaseRef = useRef(phase);
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const [goalError, setGoalError] = useState("");
  const [planError, setPlanError] = useState("");
  const [editing, setEditing] = useState<{ id: string; title: string; estimate: string; error: string } | null>(null);
  const [rewriting, setRewriting] = useState<Set<string>>(() => new Set());
  const [issues, setIssues] = useState<Record<string, IssueState>>({});
  const [sending, setSending] = useState(false);
  const [say, setSay] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  // Rows whose Retry is in flight: the button stays (spinning) so focus has somewhere to be.
  const [retrying, setRetrying] = useState<Set<string>>(() => new Set());

  const root = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const goalRef = useRef<HTMLInputElement>(null);
  const editTitleRef = useRef<HTMLInputElement>(null);
  const tasksRef = useRef(tasks);
  const controllers = useRef(new Map<string, AbortController>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const reveal = useRef<ReturnType<typeof setInterval> | null>(null);
  const runId = useRef(0);
  const swapGuard = useRef(false);
  const pendingFocus = useRef<string | null>(null);
  const rewriteCount = useRef(new Map<string, number>());
  const userStarted = useRef(false);
  const autoRan = useRef(false);
  const detachDrag = useRef<(() => void) | null>(null);
  const drag = useRef<{ id: string; pointerId: number; grabY: number; startY: number; y: number; from: number; moved: boolean } | null>(null);

  const inView = useInView(root, "0px");
  const reduced = useReducedMotion();
  const simulated = !draftPlan;
  const shouldAutoStart = canPlan && !!defaultGoal.trim() && (autoStart ?? !defaultPlan?.length);
  const busy = phase === "planning" || phase === "revealing";

  useFlip(listRef, { selector: ":scope > [data-su-flip]" });
  const rows = useMotionList(tasks, (t) => t.id);

  // Without both dates only the order and the lengths are known: no calendar days, nothing late.
  const dated = !!startDate && !!deadline;
  const schedule = useMemo(() => {
    const s = schedulePlan(tasks, startDate ?? ANY_DAY, deadline ?? ANY_DAY);
    return startDate && deadline ? s : { ...s, window: Math.ceil(s.length), spare: 0 };
  }, [tasks, startDate, deadline]);
  const late = useMemo(() => outOfOrder(tasks), [tasks]);
  const ownerOf = (id?: string) => people.find((o) => o.id === id);
  const position = (id: string) => tasks.findIndex((t) => t.id === id) + 1;
  // The shared timeline spans the plan or the deadline, whichever is longer.
  const span = Math.max(schedule.window, Math.ceil(schedule.length), 1);

  useEffect(() => {
    const all = controllers.current;
    const ts = timers.current;
    const run = runId;
    const guard = swapGuard;
    const detach = detachDrag;
    return () => {
      detach.current?.();
      all.forEach((c) => c.abort());
      ts.forEach(clearTimeout);
      ts.clear();
      guard.current = false;
      clearInterval(reveal.current ?? undefined);
      // A plan cut off by an unmount (or a development remount) may run again on the next mount.
      if (phaseRef.current === "planning" || phaseRef.current === "revealing") {
        run.current++;
        phaseRef.current = "idle";
        autoRan.current = false;
      }
    };
  }, []);

  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  };
  const wait = (ms: number, signal: AbortSignal) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    later(resolve, ms);
    signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    return promise;
  };
  const armGuard = () => {
    swapGuard.current = true;
    later(() => (swapGuard.current = false), SWAP_GUARD_MS);
  };

  const setTasks = (next: PlanTask[], report = true) => {
    tasksRef.current = next;
    setTasksState(next);
    if (report) onPlanChange?.(next);
  };

  useLayoutEffect(() => {
    const key = pendingFocus.current;
    if (!key) return;
    pendingFocus.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && !root.current?.contains(active)) return;
    if (key === "goal") goalRef.current?.focus();
    else if (key === "edit-title") editTitleRef.current?.focus();
    else root.current?.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(key)}"]`)?.focus();
  });

  /* ── Planning ── */

  const stopReveal = () => {
    if (reveal.current) clearInterval(reveal.current);
    reveal.current = null;
  };

  const plan = async (auto = false) => {
    if (phaseRef.current === "planning" || phaseRef.current === "revealing" || swapGuard.current || sending) return;
    const text = goal.trim();
    if (!text) {
      setGoalError("Write the goal first, in one sentence.");
      pendingFocus.current = "goal";
      return;
    }
    if (!auto) userStarted.current = true;
    setGoalError("");
    setPlanError("");
    setEditing(null);
    setIssues({});
    armGuard();
    const mine = ++runId.current;
    // Rewrites and retries still in flight belong to the old plan: drop them so they cannot land on the new rows.
    for (const [key, ctl] of controllers.current) {
      if (key === "plan" || key === "send") continue;
      ctl.abort();
      controllers.current.delete(key);
    }
    setRewriting(new Set());
    setRetrying(new Set());
    controllers.current.get("plan")?.abort();
    const c = new AbortController();
    controllers.current.set("plan", c);
    const before = tasksRef.current;
    // Rows about to be replaced: focus inside the list moves to the goal first.
    if (listRef.current?.contains(document.activeElement)) goalRef.current?.focus();
    setTasks([], false);
    setPhase("planning");
    if (!auto) setSay(`Planning${simulated ? " (simulated)" : ""}.`);
    let draft: PlanTask[];
    try {
      draft = draftPlan ? await draftPlan(text, c.signal) : (await wait(reduced ? 300 : 900, c.signal), SAMPLE_TASKS);
    } catch (e) {
      if (mine !== runId.current || c.signal.aborted) return;
      setTasks(before, false);
      setPhase(before.length ? "ready" : "idle");
      setPlanError(e instanceof Error && e.message ? e.message : "The plan could not be drafted.");
      return;
    }
    if (mine !== runId.current || c.signal.aborted) return;
    controllers.current.delete("plan");
    const finish = () => {
      stopReveal();
      setPhase("ready");
      onPlanChange?.(tasksRef.current);
      if (!auto) {
        const s = schedulePlan(draft, startDate ?? ANY_DAY, deadline ?? ANY_DAY);
        setSay(`${plural(draft.length, "task", "tasks")} drafted, ${days(s.effort)} of work.${!dated ? "" : ` Done by ${shortDate(s.shipDate)}, ${s.spare >= 0 ? `${plural(s.spare, "working day", "working days")} spare` : `${plural(-s.spare, "working day", "working days")} late`}.`}`);
      }
    };
    if (reduced || draft.length === 0) {
      setTasks(draft, false);
      finish();
      return;
    }
    setPhase("revealing");
    let n = 0;
    stopReveal();
    reveal.current = setInterval(() => {
      if (mine !== runId.current) return stopReveal();
      n++;
      setTasks(draft.slice(0, n), false);
      if (n >= draft.length) finish();
    }, REVEAL_MS);
  };

  const stop = () => {
    if (swapGuard.current) return;
    armGuard();
    runId.current++;
    controllers.current.get("plan")?.abort();
    stopReveal();
    setTasks([], false);
    setPhase("idle");
    setSay("Stopped. Nothing was drafted.");
  };

  // The sample plans itself once, quietly, the first time it is on screen.
  useEffect(() => {
    if (!shouldAutoStart || autoRan.current || !inView || userStarted.current) return;
    autoRan.current = true;
    void plan(true);
    // plan reads the latest state through refs; this only waits for the first view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, shouldAutoStart]);

  /* ── Editing, moving, rewriting ── */

  const move = (id: string, to: number, announce = true) => {
    const list = tasksRef.current;
    const from = list.findIndex((t) => t.id === id);
    const target = Math.max(0, Math.min(list.length - 1, to));
    if (from < 0 || from === target) return;
    const next = [...list];
    const [t] = next.splice(from, 1);
    next.splice(target, 0, t!);
    setTasks(next);
    if (announce) setSay(`Moved ${t!.title} to position ${target + 1} of ${next.length}.`);
  };

  const gripKey = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const i = tasksRef.current.findIndex((t) => t.id === id);
    const to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: tasksRef.current.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    move(id, to);
  };

  const onGripDown = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0 || sending || busy) return;
    const row = (e.currentTarget.closest("[data-su-flip]") as HTMLElement | null) ?? null;
    if (!row) return;
    e.preventDefault();
    const listTop = listRef.current?.getBoundingClientRect().top ?? 0;
    drag.current = { id, pointerId: e.pointerId, grabY: e.clientY - listTop - row.offsetTop, startY: e.clientY, y: e.clientY, from: tasksRef.current.findIndex((t) => t.id === id), moved: false };
    // Window listeners, not pointer capture: React moves the row's DOM node as the order changes, which drops capture.
    detachDrag.current?.();
    window.addEventListener("pointermove", onGripMove);
    window.addEventListener("pointerup", onGripUp);
    window.addEventListener("pointercancel", onGripUp);
    detachDrag.current = () => {
      window.removeEventListener("pointermove", onGripMove);
      window.removeEventListener("pointerup", onGripUp);
      window.removeEventListener("pointercancel", onGripUp);
      detachDrag.current = null;
    };
  };

  const placeDragged = () => {
    const d = drag.current;
    const list = listRef.current;
    if (!d || !list) return;
    const row = list.querySelector<HTMLElement>(`[data-row="${CSS.escape(d.id)}"]`);
    if (!row) return;
    const top = list.getBoundingClientRect().top;
    row.style.transform = `translateY(${d.y - top - d.grabY - row.offsetTop}px)`;
  };

  function onGripMove(e: PointerEvent) {
    const d = drag.current;
    const list = listRef.current;
    if (!d || d.pointerId !== e.pointerId || !list) return;
    d.y = e.clientY;
    if (!d.moved && Math.abs(e.clientY - d.startY) < 4) return;
    if (!d.moved) {
      d.moved = true;
      setDragId(d.id);
    }
    // The dragged row's centre against the other rows' centres decides its slot.
    const top = list.getBoundingClientRect().top;
    const self = list.querySelector<HTMLElement>(`[data-row="${CSS.escape(d.id)}"]`);
    const centre = d.y - top - d.grabY + (self?.offsetHeight ?? 0) / 2;
    let slot = 0;
    for (const el of list.querySelectorAll<HTMLElement>(":scope > [data-row]")) {
      if (el.dataset.row === d.id) continue;
      if (el.offsetTop + el.offsetHeight / 2 < centre) slot++;
    }
    if (slot !== tasksRef.current.findIndex((t) => t.id === d.id)) move(d.id, slot, false);
    placeDragged();
  }

  // After a live reorder the dragged row has a new layout slot: keep it under the pointer in the same frame.
  useLayoutEffect(() => {
    if (drag.current?.moved) placeDragged();
  }, [tasks]);

  function onGripUp(e: PointerEvent) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    detachDrag.current?.();
    drag.current = null;
    setDragId(null);
    const row = listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(d.id)}"]`);
    if (row) {
      const from = row.style.transform;
      row.style.transform = "";
      if (from && !reduced && typeof row.animate === "function") row.animate([{ transform: from }, { transform: "none" }], { duration: 180, easing: "cubic-bezier(.22,1,.36,1)" });
    }
    const at = tasksRef.current.findIndex((t) => t.id === d.id);
    if (d.moved && at !== d.from) setSay(`Moved ${tasksRef.current[at]!.title} to position ${at + 1} of ${tasksRef.current.length}.`);
  }

  const startEdit = (t: PlanTask) => {
    setEditing({ id: t.id, title: t.title, estimate: String(t.estimate), error: "" });
    pendingFocus.current = "edit-title";
  };
  const cancelEdit = () => {
    if (!editing) return;
    pendingFocus.current = `edit-${editing.id}`;
    setEditing(null);
  };
  const saveEdit = () => {
    if (!editing) return;
    const title = editing.title.trim();
    const n = Number(editing.estimate.replace(",", "."));
    if (!title) return setEditing({ ...editing, error: "The task needs a title." });
    if (!Number.isFinite(n) || n <= 0) return setEditing({ ...editing, error: "Use working days, like 1.5." });
    const estimate = clampEstimate(n);
    setTasks(tasksRef.current.map((t) => (t.id === editing.id ? { ...t, title, estimate } : t)));
    pendingFocus.current = `edit-${editing.id}`;
    setSay(`Task ${position(editing.id)} saved, ${days(estimate)}.`);
    setEditing(null);
  };

  const rewrite = async (t: PlanTask) => {
    if (rewriting.has(t.id) || sending) return;
    const key = `rewrite-${t.id}`;
    controllers.current.get(key)?.abort();
    const c = new AbortController();
    controllers.current.set(key, c);
    setRewriting((s) => new Set(s).add(t.id));
    setSay(`Rewriting task ${position(t.id)}${rewriteTask ? "" : " (simulated)"}.`);
    try {
      let patch: TaskPatch;
      if (rewriteTask) patch = await rewriteTask({ task: t, goal, plan: tasksRef.current }, c.signal);
      else {
        await wait(reduced ? 250 : 800, c.signal);
        const options = SAMPLE_REWRITES[t.id] ?? [{ title: `${t.title} (narrower scope)`, estimate: clampEstimate(t.estimate * 0.75) }];
        const n = rewriteCount.current.get(t.id) ?? 0;
        rewriteCount.current.set(t.id, n + 1);
        patch = n % 2 === 0 ? options[0]! : { title: SAMPLE_TASKS.find((s) => s.id === t.id)?.title ?? t.title, estimate: SAMPLE_TASKS.find((s) => s.id === t.id)?.estimate ?? t.estimate };
      }
      if (c.signal.aborted) return;
      setTasks(tasksRef.current.map((x) => (x.id === t.id ? { ...x, ...patch, id: x.id, estimate: clampEstimate(patch.estimate ?? x.estimate) } : x)));
      setSay(`Task ${position(t.id)} rewritten.`);
    } catch (e) {
      if (c.signal.aborted) return;
      setSay(`Task ${position(t.id)} could not be rewritten. ${e instanceof Error ? e.message : ""}`.trim());
    } finally {
      if (controllers.current.get(key) === c) controllers.current.delete(key);
      setRewriting((s) => {
        const n = new Set(s);
        n.delete(t.id);
        return n;
      });
    }
  };

  /* ── Issues ── */

  const fileOne = async (t: PlanTask, index: number, signal: AbortSignal): Promise<IssueRef | null> => {
    setIssues((m) => ({ ...m, [t.id]: { state: "creating" } }));
    try {
      const ref = fileIssue ? await fileIssue(t, signal) : (await wait(reduced ? 150 : 420, signal), { key: `EXP-${101 + index}`, url: `#EXP-${101 + index}` });
      if (signal.aborted) return null;
      setIssues((m) => ({ ...m, [t.id]: { state: "done", ref } }));
      return ref;
    } catch (e) {
      if (signal.aborted) return null;
      setIssues((m) => ({ ...m, [t.id]: { state: "failed", error: e instanceof Error && e.message ? e.message : "Not created." } }));
      return null;
    }
  };

  const issuesRef = useRef(issues);
  useEffect(() => {
    issuesRef.current = issues;
  }, [issues]);

  const report = (all: Record<string, IssueState>) => {
    const list = tasksRef.current;
    const done = list.filter((t) => all[t.id]?.state === "done");
    if (done.length === list.length && list.length) {
      const refs: Record<string, IssueRef> = {};
      for (const t of list) {
        const s = all[t.id];
        if (s?.state === "done") refs[t.id] = s.ref;
      }
      onFiled?.(refs);
      setSay(`${plural(list.length, "issue", "issues")} created in ${trackerName}.${fileIssue ? "" : " Simulated: nothing was filed."}`);
    } else setSay(`${done.length} of ${list.length} created. ${plural(list.length - done.length, "task", "tasks")} failed; use Retry on ${list.length - done.length === 1 ? "its row" : "their rows"}.`);
  };

  const sendAll = async () => {
    if (!canFile || sending || busy || swapGuard.current || tasksRef.current.length === 0) return;
    setEditing(null);
    setSending(true);
    setSay(`Creating ${plural(tasksRef.current.length, "issue", "issues")} in ${trackerName}.`);
    const c = new AbortController();
    controllers.current.set("send", c);
    const result: Record<string, IssueState> = { ...issuesRef.current };
    for (const [i, t] of tasksRef.current.entries()) {
      if (result[t.id]?.state === "done") continue;
      const ref = await fileOne(t, i, c.signal);
      if (c.signal.aborted) return;
      result[t.id] = ref ? { state: "done", ref } : { state: "failed", error: "" };
    }
    controllers.current.delete("send");
    setSending(false);
    armGuard();
    report(result);
  };

  const retryOne = async (t: PlanTask) => {
    const key = `issue-${t.id}`;
    if (retrying.has(t.id)) return;
    const c = new AbortController();
    controllers.current.set(key, c);
    setRetrying((s) => new Set(s).add(t.id));
    const ref = await fileOne(t, tasksRef.current.findIndex((x) => x.id === t.id), c.signal);
    if (c.signal.aborted) return;
    controllers.current.delete(key);
    setRetrying((s) => {
      const n = new Set(s);
      n.delete(t.id);
      return n;
    });
    // The Retry button leaves with a success: its row's issue link takes focus.
    if (ref && document.activeElement?.getAttribute("data-focus-key") === `retry-${t.id}`) pendingFocus.current = `link-${t.id}`;
    report({ ...issuesRef.current, [t.id]: ref ? { state: "done", ref } : { state: "failed", error: "" } });
  };

  /* ── Render ── */

  const created = tasks.filter((t) => issues[t.id]?.state === "done").length;
  const allCreated = tasks.length > 0 && created === tasks.length;
  const locked = sending || allCreated;
  const shipLabel = schedule.spare >= 0 ? `Done by ${shortDate(schedule.shipDate)} · ${plural(schedule.spare, "day", "days")} to spare` : `Done by ${shortDate(schedule.shipDate)} · ${plural(-schedule.spare, "day", "days")} over`;
  const deadlineX = (schedule.window / span) * 100;
  const iconBtn = cn("grid size-7 flex-none cursor-pointer place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) [&_svg]:size-3.5 not-disabled:hover:bg-muted not-disabled:hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:size-9", focusRing);

  const meta = (t: PlanTask): ReactNode[] => {
    const deps = t.after.map(position).filter((p) => p > 0);
    const out: ReactNode[] = [];
    if (late[t.id])
      out.push(
        <span key="late" className={cn("inline-flex items-center gap-1 whitespace-nowrap font-medium", STATE_TEXT.blocked)}>
          {Glyph.warn}
          Needs {late[t.id]!.join(", ")} first
        </span>,
      );
    else if (deps.length) out.push(<span key="deps" className="whitespace-nowrap">Needs {deps.sort((a, b) => a - b).join(", ")}</span>);
    const issue = issues[t.id];
    if (issue?.state === "creating")
      out.push(
        <span key="issue" className={cn("inline-flex items-center gap-1 whitespace-nowrap", STATE_TEXT.busy)}>
          <Spinner className="size-3" label="" />
          Creating
        </span>,
      );
    else if (issue?.state === "done")
      out.push(
        <a
          key="issue"
          data-focus-key={`link-${t.id}`}
          href={issue.ref.url}
          target={issue.ref.url.startsWith("#") ? undefined : "_blank"}
          rel="noreferrer"
          className={cn("inline-flex items-center gap-1 rounded-[4px] font-medium whitespace-nowrap text-foreground underline-offset-2 hover:underline", focusRing)}
        >
          <span className={STATE_TEXT.finished}>{Glyph.ok}</span>
          {issue.ref.key}
        </a>,
      );
    else if (issue?.state === "failed")
      out.push(
        <span key="issue" className={cn("inline-flex items-center gap-1 font-medium [overflow-wrap:anywhere]", STATE_TEXT.failed)}>
          {Glyph.warn}
          {issue.error || "Not created"}
        </span>,
      );
    return out;
  };

  return (
    <section
      ref={root}
      aria-label={canPlan ? undefined : goal || "Plan"}
      aria-labelledby={canPlan ? `${uid}-label` : undefined}
      className={cn(
        "@container/plan w-full max-w-[640px] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <MotionStyle />
      {!canPlan && goal && <h3 className="border-b border-border/80 px-4 py-3 text-[14px] font-semibold [overflow-wrap:anywhere] @[480px]/plan:px-5">{goal}</h3>}
      {canPlan && <form
        className="flex flex-col gap-1.5 border-b border-border/80 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) stop();
          else void plan();
        }}
      >
        <label id={`${uid}-label`} htmlFor={`${uid}-goal`} className="sr-only">
          Goal to plan
        </label>
        <div className="flex items-center gap-2">
          <Input
            ref={goalRef}
            id={`${uid}-goal`}
            icon={Glyph.spark}
            value={goal}
            placeholder="What should be done, and by when?"
            invalid={!!goalError}
            aria-describedby={goalError || planError ? `${uid}-goal-err` : undefined}
            readOnly={busy}
            onChange={(e) => {
              setGoal(e.target.value);
              if (goalError) setGoalError("");
            }}
            className="min-w-0 flex-1"
          />
          <Button type="submit" icon={busy ? Glyph.stop : undefined} variant={busy ? "secondary" : "primary"} disabled={sending} className="flex-none @[440px]/plan:min-w-[6.5rem]">
            <SwapText value={busy}>{busy ? "Stop" : tasks.length ? "Plan again" : "Plan it"}</SwapText>
          </Button>
        </div>
        {(goalError || planError) && (
          <p id={`${uid}-goal-err`} role="alert" className="px-1 text-[12.5px] font-medium text-destructive [overflow-wrap:anywhere]">
            {goalError || `Could not plan. ${planError}`}
          </p>
        )}
      </form>}

      <div className="flex flex-col gap-2 px-4 pt-3 pb-2.5 @[480px]/plan:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[13px]">
          <span className="text-muted-foreground">
            {phase === "planning" ? (
              <ShimmerText text="Drafting tasks" className="text-[13px]" />
            ) : (
              <>
                <SwapText value={tasks.length} className="font-semibold text-foreground tabular-nums">
                  {plural(tasks.length, "task", "tasks")}
                </SwapText>
                {", "}
                <SwapText value={schedule.effort} className="font-semibold text-foreground tabular-nums">
                  {Number(schedule.effort.toFixed(1))}
                </SwapText>{" "}
                working days in all
              </>
            )}
          </span>
          {dated && tasks.length > 0 && phase !== "planning" && (
            <span className={cn("inline-flex items-center gap-1 font-medium", schedule.spare >= 0 ? STATE_TEXT.finished : STATE_TEXT.failed)}>
              {schedule.spare >= 0 ? Glyph.ok : Glyph.warn}
              <SwapText value={shipLabel}>{shipLabel}</SwapText>
            </span>
          )}
        </div>
        {dated && <div className="relative flex items-center justify-between text-[11.5px] text-muted-foreground tabular-nums" aria-label={`Timeline from ${shortDate(startDate)} to the ${shortDate(deadline)} deadline${tasks.length ? `; the plan ends ${shortDate(schedule.shipDate)}` : ""}`} role="img">
          <span>{shortDate(startDate)}</span>
          <span className="absolute -translate-x-full pr-1 whitespace-nowrap" style={{ left: `${deadlineX}%` }}>
            Due {shortDate(deadline)}
          </span>
        </div>}
        {dated && <div aria-hidden="true" className="relative h-1.5 rounded-full bg-muted">
          <span
            className={cn("absolute inset-y-0 left-0 w-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", schedule.spare >= 0 ? "bg-foreground/80" : "bg-red-500 dark:bg-red-400")}
            style={{ transform: `scaleX(${tasks.length ? Math.min(1, schedule.length / span) : 0})` }}
          />
          <span className="absolute -inset-y-1 w-px bg-foreground/60" style={{ left: `${deadlineX}%` }} />
        </div>}
      </div>

      <div className="relative border-t border-border/80" aria-busy={busy || undefined}>
        {phase === "planning" || (phase === "idle" && tasks.length === 0) ? (
          <ul aria-hidden="true" className="flex flex-col py-1.5">
            {Array.from({ length: SKELETON_ROWS }, (_, i) => (
              <li key={i} className="flex h-12 items-center gap-3 px-4 @[480px]/plan:px-5">
                <span className="h-2.5 w-4 rounded bg-muted" />
                <span className={cn("h-2.5 rounded bg-muted", phase === "planning" && "animate-pulse motion-reduce:animate-none")} style={{ width: `${[62, 48, 70, 54, 40][i]}%` }} />
                <span className="ml-auto h-2.5 w-8 rounded bg-muted" />
              </li>
            ))}
            {phase === "idle" && <li className="absolute inset-0 grid place-items-center px-6 text-center text-[13px] text-muted-foreground">{canPlan ? "Write a goal and press Plan it. Nothing is filed until you choose to." : "No tasks yet."}</li>}
          </ul>
        ) : (
          <ol ref={listRef} aria-label="Tasks" className={cn("relative flex flex-col py-1.5", dragId && "select-none")} style={{ minHeight: phase === "revealing" ? `${SKELETON_ROWS * 3}rem` : undefined }}>
            {rows.map((row) => {
              const t = row.item;
              const i = tasks.findIndex((x) => x.id === t.id);
              const n = i + 1;
              const s = schedule.tasks[t.id];
              const owner = ownerOf(t.owner);
              const isEditing = editing?.id === t.id;
              const isRewriting = rewriting.has(t.id);
              const issue = issues[t.id];
              const metaItems = row.exiting ? [] : meta(t);
              return (
                <RowShell
                  key={row.key}
                  row={row}
                  data-su-flip={dragId === t.id || row.exiting ? undefined : t.id}
                  data-row={t.id}
                  aria-busy={isRewriting || undefined}
                  className={cn("relative", dragId === t.id && "z-10")}
                  innerClassName={cn("rounded-xl transition-[background-color,box-shadow] duration-(--su-dur-fast)", dragId === t.id && "bg-card shadow-[0_6px_20px_rgb(0_0_0/0.12),0_0_0_1px_var(--border)]")}
                >
                  {isEditing ? (
                    <form
                      className="mx-2 my-1 flex flex-col gap-2 rounded-xl border border-border/80 bg-muted/35 p-2.5"
                      aria-label={`Edit task ${n}`}
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveEdit();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          e.stopPropagation();
                          cancelEdit();
                        }
                      }}
                    >
                      <div className="flex flex-col gap-2 @[440px]/plan:flex-row">
                        <Input ref={editTitleRef} size="sm" aria-label={`Title of task ${n}`} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value, error: "" })} className="min-w-0 flex-1" />
                        <Input size="sm" aria-label={`Estimate of task ${n} in working days`} inputMode="decimal" value={editing.estimate} suffix="days" onChange={(e) => setEditing({ ...editing, estimate: e.target.value, error: "" })} className="@[440px]/plan:w-28" />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p role="alert" className="min-w-0 text-[12px] font-medium text-destructive empty:hidden">
                          {editing.error}
                        </p>
                        <div className="ml-auto flex gap-1.5">
                          <Button type="button" size="sm" variant="ghost" onClick={cancelEdit}>
                            Cancel
                          </Button>
                          <Button type="submit" size="sm">
                            Save
                          </Button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div className="grid grid-cols-[1.75rem_1rem_minmax(0,1fr)_auto] items-start gap-x-2 py-2 pr-2 pl-2 @[480px]/plan:pr-3 @[560px]/plan:grid-cols-[1.75rem_1rem_minmax(0,1fr)_7.5rem_auto]">
                      <button
                        type="button"
                        data-focus-key={`grip-${t.id}`}
                        aria-label={`Task ${n} of ${tasks.length}: ${t.title}. Move with arrow up and down`}
                        aria-describedby={`${uid}-move-hint`}
                        disabled={locked || busy}
                        onKeyDown={(e) => gripKey(e, t.id)}
                        onPointerDown={(e) => onGripDown(e, t.id)}
                        className={cn(iconBtn, "touch-none", dragId === t.id ? "cursor-grabbing" : "cursor-grab")}
                      >
                        {Glyph.grip}
                      </button>
                      <span className="pt-1 text-right text-[12px] text-muted-foreground tabular-nums">{n}</span>
                      <span className="flex min-w-0 flex-col gap-0.5 pt-[3px]">
                        <span className={cn("text-[13.5px] leading-[1.4] [overflow-wrap:anywhere]", isRewriting && "opacity-60")}>
                          {isRewriting ? <ShimmerText text={t.title} className="text-[13.5px]" /> : <SwapText value={t.title}>{t.title}</SwapText>}
                        </span>
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-muted-foreground empty:hidden">
                          {/* On narrow cards the estimate and owner move here so the title keeps its width. */}
                          <span className="inline-flex items-center gap-1.5 font-medium text-foreground tabular-nums @[440px]/plan:hidden">
                            {days(t.estimate)}
                            {owner && <Avatar label={owner.name} src={owner.avatar} size="xs" shape="circle" />}
                          </span>
                          {metaItems}
                        </span>
                      </span>
                      {/* The row's bar on the shared timeline; the deadline line runs through every row. */}
                      <span aria-hidden="true" className="relative mt-2.5 hidden h-2 @[560px]/plan:block">
                        <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border/70" />
                        {dated && <span className="absolute -inset-y-1.5 w-px bg-foreground/35" style={{ left: `${deadlineX}%` }} />}
                        {s && (
                          <span
                            className={cn("absolute inset-y-0 rounded-full transition-[left,width] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", s.critical ? "bg-foreground/80" : "bg-foreground/25", s.end > schedule.window && "bg-red-500 dark:bg-red-400")}
                            style={{ left: `${(s.start / span) * 100}%`, width: `max(4px, ${((s.end - s.start) / span) * 100}%)` }}
                          />
                        )}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="hidden w-9 pt-px text-right text-[12.5px] font-medium tabular-nums @[440px]/plan:inline">
                          <SwapText value={t.estimate}>{days(t.estimate)}</SwapText>
                        </span>
                        {owner ? <Avatar label={owner.name} src={owner.avatar} size="sm" shape="circle" className="mx-1 hidden @[440px]/plan:inline-flex" /> : <span className="mx-1 hidden size-6 @[440px]/plan:block" />}
                        {issue?.state === "failed" || retrying.has(t.id) ? (
                          <Button size="xs" variant="secondary" loading={retrying.has(t.id)} data-focus-key={`retry-${t.id}`} onClick={() => void retryOne(t)} aria-label={`Retry creating task ${n}`}>
                            Retry
                          </Button>
                        ) : (
                          <>
                            {/* aria-disabled while rewriting: a disabled button would drop the focus it has just been pressed with. */}
                            {canRewrite && <button type="button" className={cn(iconBtn, isRewriting && "cursor-progress opacity-40")} aria-label={`Rewrite task ${n}`} aria-disabled={isRewriting || undefined} disabled={locked || busy} onClick={() => void rewrite(t)}>
                              {Glyph.rewrite}
                            </button>}
                            <button type="button" data-focus-key={`edit-${t.id}`} className={iconBtn} aria-label={`Edit task ${n}`} disabled={locked || busy || isRewriting} onClick={() => startEdit(t)}>
                              {Glyph.edit}
                            </button>
                          </>
                        )}
                      </span>
                    </div>
                  )}
                </RowShell>
              );
            })}
          </ol>
        )}
        <p id={`${uid}-move-hint`} className="sr-only">
          Arrow up and down move the task, Home and End move it to the top or the bottom.
        </p>
      </div>

      <footer className="flex flex-col gap-2.5 border-t border-border/80 bg-muted/20 px-4 py-3 @[480px]/plan:flex-row @[480px]/plan:items-center @[480px]/plan:justify-between @[480px]/plan:px-5">
        <p className="min-w-0 text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">
          {allCreated
            ? `${plural(tasks.length, "issue", "issues")} in ${trackerName}`
            : sending
              ? `Creating ${created + 1} of ${tasks.length}`
              : created > 0
                ? `${created} of ${tasks.length} created`
                : model
                  ? `Drafted with ${model}. Check it before filing.`
                  : canFile ? "A draft. Nothing is filed until you create issues." : "A draft. Edits stay on this card."}
        </p>
        {canFile && <Button
          variant={allCreated ? "secondary" : "primary"}
          icon={allCreated ? Glyph.ok : Glyph.ticket}
          loading={sending}
          aria-disabled={tasks.length === 0 || busy || allCreated || undefined}
          onClick={() => void sendAll()}
          className={cn("flex-none", (tasks.length === 0 || busy) && "cursor-not-allowed opacity-55", allCreated && "cursor-default")}
        >
          <SwapText value={`${allCreated}-${sending}-${tasks.length}`}>{allCreated ? "Issues created" : sending ? "Creating" : created > 0 ? `Create ${tasks.length - created} more` : tasks.length ? `Create ${plural(tasks.length, "issue", "issues")}` : "Create issues"}</SwapText>
        </Button>}
      </footer>
      <p aria-live="polite" className="sr-only">
        {say}
      </p>
    </section>
  );
}

export default TaskBreakdown;

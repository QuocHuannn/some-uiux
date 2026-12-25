"use client";
/** @registry name="todo-list" type="ui" title="Todo List" description="An agent's running to-do list: the task in progress reads as it runs, finished ones strike through and settle into a Done group, failed ones keep their reason, new ones flash in, and the whole list folds to one line." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/todo-list.tsx @ec26e44,
// with the settle-into-Done behaviour and the "while it runs" wording from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/ai-todo.tsx @ade00ed.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Fold, MotionStyle, RowShell, useMotionList, usePlay } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type TodoStatus = "pending" | "active" | "done" | "failed" | "cancelled";

export interface TodoItem {
  /** Stable across updates. */
  id: string;
  /** The task, e.g. "Add the proration line". */
  text: string;
  /** How it reads while it runs, e.g. "Adding the proration line". Default: the text. */
  activeText?: string;
  status: TodoStatus;
  /** One line under the task. Hidden once it is cancelled. */
  description?: string;
  /** Why it failed or was cancelled, shown under it. */
  reason?: string;
}

export interface TodoListProps {
  items: TodoItem[];
  /** Heading. Default "To-dos". */
  title?: ReactNode;
  /** The list's version, when the agent rewrites it: shown as "rev 3". */
  revision?: number;
  /** Open tasks shown before "Show N more". The running and failed tasks always show. Default: all. */
  maxVisible?: number;
  /** Move finished tasks into a Done group below the open ones. Default true. */
  groupDone?: boolean;
  /** How long a finished task stays struck through in place before it moves to Done, in ms. Default 700. */
  settleMs?: number;
  /** The Done group starts open. Default false. */
  defaultDoneOpen?: boolean;
  /** The list starts open; closed, the header shows the running task. Default true. */
  defaultOpen?: boolean;
  /** Shown when there are no tasks. */
  empty?: ReactNode;
  className?: string;
}

/** The length of su-m-flash. */
const FLASH_MS = 600;
const WORD: Record<TodoStatus, string> = { pending: "To do", active: "In progress", done: "Done", failed: "Failed", cancelled: "Cancelled" };

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function StatusIcon({ status }: { status: TodoStatus }) {
  const play = usePlay(status, (prev, next) => (prev === next ? undefined : next === "done" ? "draw" : next === "failed" ? "shake" : undefined));
  const box = "flex size-4 items-center justify-center rounded-[5px] border";
  return (
    <span key={status} data-su-m={play} role="img" aria-label={WORD[status]} className="flex h-5 w-4 flex-none items-center justify-center">
      {status === "active" ? (
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 animate-spin text-primary motion-reduce:animate-none">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2" />
          <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : status === "done" ? (
        <span className={cn(box, "border-transparent bg-foreground/[0.08] text-foreground/70")}>
          <svg {...S} strokeWidth={2} className="size-3">
            <path d="m3.75 8.4 2.75 2.75 5.75-6.4" pathLength={1} className="su-m-stroke" />
          </svg>
        </span>
      ) : status === "failed" ? (
        <span className={cn(box, "border-red-600/30 bg-red-500/[0.08] text-red-700 dark:border-red-400/30 dark:text-red-400")}>
          <svg {...S} strokeWidth={2} className="size-3">
            <path d="m4.5 4.5 7 7m0-7-7 7" pathLength={1} className="su-m-stroke" />
          </svg>
        </span>
      ) : status === "cancelled" ? (
        <span className={cn(box, "border-foreground/20 text-muted-foreground")}>
          <svg {...S} strokeWidth={2} className="size-3">
            <path d="M4.5 8h7" />
          </svg>
        </span>
      ) : (
        <span className={cn(box, "border-foreground/25")} />
      )}
    </span>
  );
}

const isFinished = (t: TodoItem) => t.status === "done" || t.status === "cancelled";

/**
 * Finished tasks stay where they are, struck through, for `ms`, then count as settled and move to Done. Tasks finished
 * when the list mounts start settled; a task that leaves "done" or "cancelled" is unsettled at once.
 */
function useSettled(items: TodoItem[], ms: number, on: boolean): ReadonlySet<string> {
  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set(items.filter(isFinished).map((t) => t.id)));
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  if (on && items.some((t) => settled.has(t.id) && !isFinished(t))) {
    const next = new Set(settled);
    for (const t of items) if (!isFinished(t)) next.delete(t.id);
    setSettled(next);
  }

  useEffect(() => {
    if (!on) return;
    const live = timers.current;
    for (const t of items) {
      if (isFinished(t)) {
        if (settled.has(t.id) || live.has(t.id)) continue;
        live.set(
          t.id,
          setTimeout(() => {
            live.delete(t.id);
            setSettled((s) => new Set(s).add(t.id));
          }, ms),
        );
      } else {
        const timer = live.get(t.id);
        if (timer) {
          clearTimeout(timer);
          live.delete(t.id);
        }
      }
    }
  }, [items, settled, ms, on]);

  useEffect(() => {
    const live = timers.current;
    return () => live.forEach(clearTimeout);
  }, []);

  return settled;
}

const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} strokeWidth={1.5} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 4 4 4-4 4" />
  </svg>
);

function Row({ item }: { item: TodoItem }) {
  const running = item.status === "active";
  const struck = item.status === "done" || item.status === "cancelled";
  const note = item.status === "failed" || item.status === "cancelled" ? item.reason : item.description;
  return (
    <div className="flex items-start gap-2.5 py-1 text-[13.5px]">
      <StatusIcon status={item.status} />
      <div className="min-w-0 flex-1 leading-5 break-words">
        <span
          className={cn(
            "transition-colors duration-(--su-dur) motion-reduce:transition-none",
            running && "font-medium text-foreground",
            item.status === "pending" && "text-foreground/80",
            struck && "text-muted-foreground line-through decoration-foreground/30 decoration-[1.5px]",
            item.status === "failed" && "text-red-700 dark:text-red-400",
          )}
        >
          {running ? (item.activeText ?? item.text) : item.text}
        </span>
        {note ? <p className="mt-0.5 text-[12px] leading-4 text-muted-foreground">{note}</p> : null}
      </div>
    </div>
  );
}

/** An agent's to-do list, live: the running task, the ones left, the ones that failed, and a Done group. */
export function TodoList({ items, title = "To-dos", revision, maxVisible, groupDone = true, settleMs = 700, defaultDoneOpen = false, defaultOpen = true, empty = "No to-dos yet.", className }: TodoListProps) {
  const settled = useSettled(items, settleMs, groupDone);
  const [open, setOpen] = useState(defaultOpen);
  const [doneOpen, setDoneOpen] = useState(defaultDoneOpen);
  const [expanded, setExpanded] = useState(false);
  const bodyId = useId();
  const doneId = useId();
  const headingId = useId();

  const counted = items.filter((t) => t.status !== "cancelled");
  const doneCount = counted.filter((t) => t.status === "done").length;
  const total = counted.length;
  const running = items.find((t) => t.status === "active");
  const finished = total > 0 && items.every(isFinished);
  const failed = items.filter((t) => t.status === "failed").length;

  const inDone = (t: TodoItem) => groupDone && settled.has(t.id) && isFinished(t);
  const left = items.filter((t) => !inDone(t));
  const done = items.filter(inDone);

  // Fold the open list past maxVisible, but never hide the running or a failed task.
  const limit = maxVisible === undefined ? left.length : Math.max(0, Math.floor(maxVisible));
  const foldable = left.filter((t, i) => i >= limit && t.status !== "active" && t.status !== "failed");
  const shownLeft = expanded ? left : left.filter((t) => !foldable.includes(t));

  const leftRows = useMotionList(shownLeft, (t) => t.id);
  const doneRows = useMotionList(done, (t) => t.id);

  // Tasks added after mount flash once, for as long as the flash plays.
  const [known, setKnown] = useState<ReadonlySet<string>>(() => new Set(items.map((t) => t.id)));
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const added = items.filter((t) => !known.has(t.id)).map((t) => t.id);
  if (added.length) {
    setKnown(new Set([...known, ...added]));
    setFresh(new Set([...fresh, ...added]));
  }
  useEffect(() => {
    if (!fresh.size) return;
    const t = setTimeout(() => setFresh(new Set()), FLASH_MS);
    return () => clearTimeout(t);
  }, [fresh]);

  // One polite line when the running task changes, a task fails, or the list ends.
  const announce = finished ? `All ${total} to-dos done.` : [running && `Now: ${running.activeText ?? running.text}.`, failed && `${failed} failed.`].filter(Boolean).join(" ");

  const pct = total ? (doneCount / total) * 100 : 0;

  return (
    <section data-slot="todo-list" aria-labelledby={headingId} className={cn("min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)} data-state={finished ? "done" : "running"}>
      <MotionStyle />
      <h3 id={headingId} className="m-0">
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)} className={cn("flex w-full cursor-pointer items-center gap-2.5 px-4 py-3 text-left hover:bg-foreground/[0.025]", focusRing, "focus-visible:-outline-offset-2")}>
          <Chevron open={open} />
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-medium">{title}</span>
            {!open && running ? <span className="block truncate text-[12.5px] font-normal text-muted-foreground">{running.activeText ?? running.text}</span> : null}
          </span>
          {total ? (
            <span className="flex-none font-mono text-[12px] text-muted-foreground tabular-nums">
              <span className="sr-only">{`${doneCount} of ${total} done${revision !== undefined ? `, revision ${revision}` : ""}`}</span>
              <span aria-hidden="true">
                {doneCount}/{total}
                {revision !== undefined ? ` · rev ${revision}` : ""}
              </span>
            </span>
          ) : null}
        </button>
      </h3>
      {total ? (
        <div aria-hidden="true" className="mx-4 mb-3 h-1 overflow-hidden rounded-full bg-foreground/[0.07]">
          <div className={cn("h-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", finished ? "bg-emerald-500" : "bg-primary")} style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
      ) : null}
      <Fold open={open}>
        <div id={bodyId} className={cn("px-4 pb-3", !total && "-mt-1")}>
          {items.length === 0 ? (
            <p className="py-2 text-[13px] text-muted-foreground">{empty}</p>
          ) : (
            <>
              {leftRows.length ? (
                <ul aria-label="Open" className="flex flex-col">
                  {leftRows.map((row) => (
                    <RowShell key={row.key} row={row} data-status={row.item.status} innerClassName={cn(fresh.has(row.key) && "su-m-flash -mx-1.5 px-1.5")}>
                      <Row item={row.item} />
                    </RowShell>
                  ))}
                </ul>
              ) : finished ? (
                <p className="py-1 text-[13px] text-emerald-700 dark:text-emerald-400">All done.</p>
              ) : null}
              {foldable.length ? (
                <button type="button" aria-expanded={expanded} onClick={() => setExpanded((e) => !e)} className={cn("mt-1 -ml-1.5 rounded-md px-1.5 py-1 text-[12.5px] font-medium text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground", focusRing)}>
                  {expanded ? "Show less" : `Show ${foldable.length} more`}
                </button>
              ) : null}
              {groupDone && done.length ? (
                <div className="mt-2 border-t border-border pt-2">
                  <button type="button" aria-expanded={doneOpen} aria-controls={doneId} onClick={() => setDoneOpen((o) => !o)} className={cn("-ml-1.5 flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[12.5px] font-medium text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground", focusRing)}>
                    <Chevron open={doneOpen} />
                    Done
                    <span className="tabular-nums">{done.length}</span>
                  </button>
                  <Fold open={doneOpen}>
                    <ul id={doneId} aria-label="Done" className="flex flex-col pt-1">
                      {doneRows.map((row) => (
                        <RowShell key={row.key} row={row} data-status={row.item.status}>
                          <Row item={row.item} />
                        </RowShell>
                      ))}
                    </ul>
                  </Fold>
                </div>
              ) : null}
            </>
          )}
        </div>
      </Fold>
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </section>
  );
}

export default TodoList;

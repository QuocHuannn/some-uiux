"use client";
/** @registry name="checkpoint-history" type="ui" title="Checkpoint History" description="A compact restore-point rail for a chat thread: where the run is now, the checkpoints before it to restore and the ones after it to redo, an inline question that says what will be undone, and a pending and failed state." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/checkpoint-history.tsx @ec26e44.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface HistoryCheckpoint {
  id: string;
  /** What the agent had just done, e.g. "Added the proration line". */
  label: string;
  /** When, as you want it read, e.g. "14:32" or "2 min ago". */
  at: string;
  /** Machine-readable time for the <time> element, e.g. an ISO string. */
  dateTime?: string;
  /** Files changed at this checkpoint. */
  files?: number;
}

export interface CheckpointHistoryProps {
  /** Oldest first. */
  checkpoints: HistoryCheckpoint[];
  /** Where the run is now (controlled). Default: the latest. */
  currentId?: string;
  defaultCurrentId?: string;
  /** Move the run to a checkpoint, after the inline question. Return a promise to show it pending; throw to show the message. Without it the rail only shows. */
  onRestore?: (id: string) => void | Promise<void>;
  /** Called once a restore went through, with the new current checkpoint. */
  onCurrentChange?: (id: string) => void;
  /** Heading. Default "Checkpoints". */
  title?: ReactNode;
  className?: string;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The restore points of a run, oldest first, with Restore before the current one and Redo after it. */
export function CheckpointHistory({ checkpoints, currentId, defaultCurrentId, onRestore, onCurrentChange, title = "Checkpoints", className }: CheckpointHistoryProps) {
  // Set only by a restore: until then the latest checkpoint is current, so checkpoints the agent adds later become current too.
  const [own, setOwn] = useState<string | undefined>(defaultCurrentId);
  const current = currentId ?? own ?? checkpoints.at(-1)?.id;
  const currentIndex = checkpoints.findIndex((c) => c.id === current);
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const headingId = useId();
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  const itemRefs = useRef(new Map<string, HTMLLIElement>());
  const confirmRef = useRef<HTMLButtonElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (asking) confirmRef.current?.focus();
  }, [asking]);

  const cancel = (id: string) => {
    setAsking(null);
    requestAnimationFrame(() => rowRefs.current.get(id)?.focus());
  };

  // The question unmounts with its focused button: focus goes to the row's button (pending, still focusable), then to
  // the restored row on success or back to its button on failure.
  const restore = async (target: HistoryCheckpoint) => {
    setAsking(null);
    setError(null);
    setPending(target.id);
    requestAnimationFrame(() => rowRefs.current.get(target.id)?.focus());
    try {
      await onRestore?.(target.id);
      if (!alive.current) return;
      setOwn(target.id);
      onCurrentChange?.(target.id);
      setSaid(`Restored to ${target.label}.`);
      requestAnimationFrame(() => itemRefs.current.get(target.id)?.focus());
    } catch (e) {
      if (!alive.current) return;
      setError(e instanceof Error ? e.message : "The restore did not go through.");
      requestAnimationFrame(() => rowRefs.current.get(target.id)?.focus());
    } finally {
      if (alive.current) setPending(null);
    }
  };

  return (
    <section data-slot="checkpoint-history" aria-labelledby={headingId} aria-busy={pending ? true : undefined} className={cn("min-w-0 rounded-[14px] border border-border bg-card p-2 text-card-foreground", className)}>
      <div className="flex items-baseline justify-between gap-3 px-2 pt-1 pb-1.5">
        <h3 id={headingId} className="text-[13.5px] font-medium">
          {title}
        </h3>
        <span className="text-[12px] text-muted-foreground tabular-nums">{plural(checkpoints.length, "checkpoint")}</span>
      </div>
      {checkpoints.length === 0 ? (
        <p className="px-2 pb-2 text-[13px] text-muted-foreground">The agent has not saved a checkpoint yet.</p>
      ) : (
        <ol className="flex flex-col">
          {checkpoints.map((c, i) => {
            const isCurrent = c.id === current;
            const ahead = currentIndex >= 0 && i > currentIndex;
            const isAsking = asking === c.id;
            const isPending = pending === c.id;
            const undoes = currentIndex - i;
            const redoes = i - currentIndex;
            const verb = ahead ? "Redo" : "Restore";
            const last = i === checkpoints.length - 1;
            return (
              <li
                key={c.id}
                ref={(el) => {
                  if (el) itemRefs.current.set(c.id, el);
                  else itemRefs.current.delete(c.id);
                }}
                tabIndex={-1}
                aria-current={isCurrent ? "step" : undefined}
                className={cn("group relative flex gap-3 rounded-[10px] px-2 py-1.5", isCurrent ? "bg-foreground/[0.05]" : "hover:bg-foreground/[0.03]", focusRing)}
              >
                {/* The rail: a dot per checkpoint, joined by a line. */}
                <span aria-hidden="true" className="relative flex w-3 flex-none justify-center pt-[7px]">
                  {!last ? <span className={cn("absolute top-[15px] -bottom-[13px] w-px", i + 1 <= currentIndex ? "bg-foreground/25" : "bg-foreground/10")} /> : null}
                  <span className={cn("relative size-2 rounded-full", isCurrent ? "bg-primary ring-4 ring-primary/15" : ahead ? "border border-foreground/30 bg-card" : "bg-foreground/35")} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className={cn("line-clamp-2 text-[13px] leading-5 break-words", isCurrent && "font-medium", ahead && "text-muted-foreground")} title={c.label}>
                        {c.label}
                      </p>
                      <p className="font-mono text-[11.5px] leading-4 text-muted-foreground tabular-nums">
                        {c.dateTime ? <time dateTime={c.dateTime}>{c.at}</time> : c.at}
                        {c.files !== undefined ? ` · ${plural(c.files, "file")}` : ""}
                        {ahead ? " · undone" : ""}
                      </p>
                    </div>
                    {isCurrent ? (
                      <span className="mt-0.5 flex-none rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">Current</span>
                    ) : onRestore && !isAsking ? (
                      <Button
                        ref={(el: HTMLButtonElement | null) => {
                          if (el) rowRefs.current.set(c.id, el);
                          else rowRefs.current.delete(c.id);
                        }}
                        variant="ghost"
                        size="xs"
                        loading={isPending}
                        disabled={pending !== null && !isPending}
                        aria-label={`${verb} to ${c.label}`}
                        onClick={() => {
                          if (pending) return;
                          setError(null);
                          setAsking(c.id);
                        }}
                        className={cn("flex-none transition-opacity", !isPending && "pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus:opacity-100")}
                        icon={
                          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-3", ahead && "-scale-x-100")}>
                            <path d="M3 3.5v3.25h3.25" />
                            <path d="M3.4 6.6A5 5 0 1 1 3.5 10" />
                          </svg>
                        }
                      >
                        {isPending ? (ahead ? "Redoing" : "Restoring") : verb}
                      </Button>
                    ) : null}
                  </div>
                  {isAsking ? (
                    <div
                      role="group"
                      aria-label={`${verb} to ${c.label}?`}
                      className="mt-2 rounded-[10px] border border-border bg-background p-2.5"
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          cancel(c.id);
                        }
                      }}
                    >
                      <p className="text-[12.5px] leading-[18px] text-muted-foreground">
                        {ahead ? `Brings back ${plural(redoes, "later checkpoint")}, up to this one.` : `Undoes ${plural(undoes, "later checkpoint")}. You can redo them from here until the agent changes something.`}
                      </p>
                      <div className="mt-2 flex justify-end gap-1.5">
                        <Button variant="ghost" size="xs" onClick={() => cancel(c.id)}>
                          Cancel
                        </Button>
                        <Button ref={confirmRef} variant="primary" size="xs" onClick={() => void restore(c)}>
                          {verb}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {error ? (
        <p role="alert" className="mx-2 mt-1.5 mb-1 rounded-md bg-red-500/[0.08] px-2.5 py-1.5 text-[12.5px] text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </section>
  );
}

export default CheckpointHistory;

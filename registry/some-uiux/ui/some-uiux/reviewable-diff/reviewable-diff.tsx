"use client";
/** @registry name="reviewable-diff" type="ui" title="Reviewable Diff" description="An agent's edits as a review to finish: every change in every file accepted or rejected, a count of what is left, Next unreviewed, accept or reject a whole file or the rest, and Apply once everything is decided, with a pending, failed and applied state." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/reviewable-diff.tsx @ec26e44.
// The diff drawing is the kit's own Inline Diff (DiffBody).

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DiffBody, VIEW_OPTIONS, countOps, diffLines, parsePatch, toHunks, type DiffOp, type DiffView, type Hunk, type HunkDecision } from "@/components/ui/some-uiux/diff/inline-diff";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface ReviewFile {
  path: string;
  /** The file before and after the agent's edit. */
  before?: string;
  after?: string;
  /** Or a one-file unified diff. */
  patch?: string;
  /** One line under the path: why the agent changed it. */
  note?: ReactNode;
}

/** Decisions by file path, then by change (hunk) index. */
export type ReviewDecisions = Record<string, Record<number, HunkDecision>>;

export interface ReviewResult {
  path: string;
  accepted: number[];
  rejected: number[];
}

export interface ReviewableDiffProps {
  files: ReviewFile[];
  /** Controlled decisions. Without them they are kept inside. */
  decisions?: ReviewDecisions;
  defaultDecisions?: ReviewDecisions;
  onDecisionsChange?: (decisions: ReviewDecisions) => void;
  /** Apply the review. Return a promise to show it pending; throw to show the message. Without it there is no Apply. */
  onApply?: (result: ReviewResult[]) => void | Promise<void>;
  /** Apply only once every change is decided. Default true; false applies the accepted ones and leaves the rest. */
  requireAll?: boolean;
  view?: DiffView;
  /** Default "unified". */
  defaultView?: DiffView;
  onViewChange?: (view: DiffView) => void;
  /** Lines kept around each change. Default 3. */
  context?: number;
  /** Heading. Default "Review changes". */
  title?: ReactNode;
  className?: string;
}

interface FileRows {
  path: string;
  note?: ReactNode;
  hunks: Hunk[];
  folds?: DiffOp[][];
  added: number;
  removed: number;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("shrink-0 text-muted-foreground transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);

/** Every change an agent made, to accept or reject one by one, then apply. */
export function ReviewableDiff({ files, decisions, defaultDecisions, onDecisionsChange, onApply, requireAll = true, view, defaultView = "unified", onViewChange, context = 3, title = "Review changes", className }: ReviewableDiffProps) {
  const rows = useMemo<FileRows[]>(
    () =>
      files.map((f) => {
        const { hunks, folds } = f.patch !== undefined ? { hunks: parsePatch(f.patch), folds: undefined } : toHunks(diffLines(f.before ?? "", f.after ?? ""), context);
        const { added, removed } = countOps(hunks);
        return { path: f.path, note: f.note, hunks, folds, added, removed };
      }),
    [files, context],
  );
  const [own, setOwn] = useState<ReviewDecisions>(defaultDecisions ?? {});
  const current = decisions ?? own;
  const [ownView, setOwnView] = useState<DiffView>(defaultView);
  const shownView = view ?? ownView;
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());
  const [phase, setPhase] = useState<"review" | "applying" | "applied">("review");
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState<{ accepted: number; rejected: number } | null>(null);
  const headingId = useId();
  const root = useRef<HTMLElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const total = rows.reduce((n, r) => n + r.hunks.length, 0);
  let accepted = 0;
  let rejected = 0;
  for (const r of rows)
    for (let i = 0; i < r.hunks.length; i++) {
      const d = current[r.path]?.[i];
      if (d === "accept") accepted++;
      else if (d === "reject") rejected++;
    }
  const reviewed = accepted + rejected;
  const left = total - reviewed;
  const locked = phase !== "review";

  const commit = (next: ReviewDecisions) => {
    if (decisions === undefined) setOwn(next);
    onDecisionsChange?.(next);
    setError(null);
  };
  const decide = (path: string, index: number, d: HunkDecision | null) => {
    const file = { ...current[path] };
    if (d) file[index] = d;
    else delete file[index];
    commit({ ...current, [path]: file });
  };
  /** Accept or reject every undecided change, in one file or all of them. */
  const decideRest = (d: HunkDecision, only?: string) => {
    const next: ReviewDecisions = { ...current };
    for (const r of rows) {
      if (only && r.path !== only) continue;
      const file = { ...next[r.path] };
      r.hunks.forEach((_, i) => {
        if (!file[i]) file[i] = d;
      });
      next[r.path] = file;
    }
    commit(next);
  };

  /** Open the file of the first undecided change after the focus, then focus its Accept. */
  const nextUnreviewed = () => {
    const list = rows.flatMap((r) => r.hunks.map((_, i) => ({ path: r.path, i }))).filter(({ path, i }) => !current[path]?.[i]);
    const first = list[0];
    if (!first) return;
    if (closed.has(first.path)) setClosed((s) => new Set([...s].filter((p) => p !== first.path)));
    requestAnimationFrame(() => {
      const file = root.current?.querySelector<HTMLElement>(`[data-review-file="${CSS.escape(first.path)}"]`);
      const btn = file?.querySelector<HTMLButtonElement>(`button[aria-label="Accept change ${first.i + 1}"]`);
      btn?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      btn?.focus({ preventScroll: true });
    });
  };

  const apply = async () => {
    if (!onApply) return;
    const result: ReviewResult[] = rows.map((r) => ({
      path: r.path,
      accepted: r.hunks.flatMap((_, i) => (current[r.path]?.[i] === "accept" ? [i] : [])),
      rejected: r.hunks.flatMap((_, i) => (current[r.path]?.[i] === "reject" ? [i] : [])),
    }));
    setPhase("applying");
    setError(null);
    try {
      await onApply(result);
      if (!alive.current) return;
      setApplied({ accepted, rejected });
      setPhase("applied");
    } catch (e) {
      if (!alive.current) return;
      setError(e instanceof Error ? e.message : "The changes could not be applied.");
      setPhase("review");
    }
  };

  const pct = total ? (reviewed / total) * 100 : 0;

  return (
    <section ref={root} data-slot="reviewable-diff" aria-labelledby={headingId} aria-busy={phase === "applying" || undefined} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <header className="flex flex-col gap-2.5 border-b border-border px-4 pt-3 pb-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="min-w-0 flex-auto">
            <h3 id={headingId} className="text-[13.5px] font-medium">
              {title}
            </h3>
            <p className="text-[12.5px] text-muted-foreground tabular-nums">
              {plural(rows.length, "file")} · {plural(total, "change")}
              {reviewed ? ` · ${accepted} accepted, ${rejected} rejected` : ""}
            </p>
          </div>
          <SegmentedControl
            aria-label="Diff view"
            size="sm"
            value={shownView}
            onValueChange={(v) => {
              setOwnView(v as DiffView);
              onViewChange?.(v as DiffView);
            }}
            options={VIEW_OPTIONS}
          />
        </div>
        <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-foreground/[0.07]">
          <div className={cn("h-full origin-left rounded-full transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", left === 0 && total ? "bg-emerald-500" : "bg-primary")} style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
      </header>

      {rows.length === 0 ? (
        <p className="px-4 py-6 text-center text-[13px] text-muted-foreground">No changes to review.</p>
      ) : (
        <div className={cn("flex flex-col", locked && "pointer-events-none opacity-60")} inert={locked || undefined}>
          {rows.map((r) => {
            const open = !closed.has(r.path);
            const done = r.hunks.filter((_, i) => current[r.path]?.[i]).length;
            const bodyId = `${headingId}-${r.path}`;
            return (
              <div key={r.path} data-review-file={r.path} className="border-b border-border last:border-b-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 bg-muted/30 py-1.5 pr-3 pl-1.5">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={bodyId}
                    onClick={() =>
                      setClosed((s) => {
                        const next = new Set(s);
                        if (next.has(r.path)) next.delete(r.path);
                        else next.add(r.path);
                        return next;
                      })
                    }
                    className={cn("flex min-w-0 flex-[1_1_12rem] cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-left hover:bg-foreground/[0.04]", focusRing)}
                  >
                    <Chevron open={open} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-[12.5px]">{r.path}</span>
                      {r.note ? <span className="block truncate text-[12px] text-muted-foreground">{r.note}</span> : null}
                    </span>
                  </button>
                  <span className="inline-flex gap-1.5 text-[12px] tabular-nums">
                    <span className="sr-only">{`${r.added} added, ${r.removed} removed`}</span>
                    <span aria-hidden="true" className="text-emerald-700 dark:text-emerald-400">
                      +{r.added}
                    </span>
                    <span aria-hidden="true" className="text-red-700 dark:text-red-400">
                      −{r.removed}
                    </span>
                  </span>
                  <span className={cn("text-[12px] tabular-nums", done === r.hunks.length ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
                    {done}/{r.hunks.length} reviewed
                  </span>
                  {done < r.hunks.length ? (
                    <span className="ml-auto flex gap-1">
                      <Button variant="ghost" size="xs" onClick={() => decideRest("reject", r.path)} aria-label={`Reject the rest of ${r.path}`}>
                        Reject file
                      </Button>
                      <Button variant="secondary" size="xs" onClick={() => decideRest("accept", r.path)} aria-label={`Accept the rest of ${r.path}`}>
                        Accept file
                      </Button>
                    </span>
                  ) : null}
                </div>
                <Fold open={open}>
                  <div id={bodyId}>
                    <DiffBody hunks={r.hunks} folds={r.folds} view={shownView} decisions={current[r.path] ?? {}} onDecide={(i, d) => decide(r.path, i, d)} className="border-t border-border" />
                  </div>
                </Fold>
              </div>
            );
          })}
        </div>
      )}

      {error ? (
        <p role="alert" className="mx-4 mt-3 rounded-md bg-red-500/[0.08] px-3 py-2 text-[12.5px] text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}

      {total > 0 ? (
        <footer className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-2.5">
          {phase === "applied" && applied ? (
            <p className="flex items-center gap-2 text-[13px] text-emerald-700 dark:text-emerald-400">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
                <path d="m3.75 8.4 2.75 2.75 5.75-6.4" />
              </svg>
              Applied {plural(applied.accepted, "change")}
              {applied.rejected ? `, rejected ${applied.rejected}` : ""}.
            </p>
          ) : (
            <>
              <span className="mr-auto text-[12.5px] text-muted-foreground tabular-nums">{left ? `${left} of ${total} left to review` : "All reviewed"}</span>
              {left ? (
                <>
                  <Button variant="ghost" size="sm" onClick={nextUnreviewed} disabled={locked}>
                    Next unreviewed
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => decideRest("reject")} disabled={locked}>
                    Reject rest
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => decideRest("accept")} disabled={locked}>
                    Accept rest
                  </Button>
                </>
              ) : null}
              {onApply ? (
                <Button variant="primary" size="sm" loading={phase === "applying"} disabled={(requireAll && left > 0) || reviewed === 0} onClick={() => void apply()}>
                  {phase === "applying" ? "Applying" : accepted ? `Apply ${plural(accepted, "change")}` : "Apply"}
                </Button>
              ) : null}
            </>
          )}
        </footer>
      ) : null}
      <span role="status" aria-live="polite" className="sr-only">
        {phase === "applied" && applied ? `Applied ${plural(applied.accepted, "change")}.` : left === 0 && total ? "All changes reviewed." : ""}
      </span>
    </section>
  );
}

export default ReviewableDiff;

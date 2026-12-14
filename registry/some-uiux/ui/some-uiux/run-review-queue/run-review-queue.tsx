"use client";
/**
 * RunReviewQueue: a queue where a person grades agent runs. The transcript and its tool calls, good or bad in one
 * key, error labels and the answer the agent should have given. Graded runs export as eval cases, so every bad
 * answer becomes a test.
 *
 * Keys: J / K move, 1 grades good (and opens the next ungraded run), 2 grades bad, E edits the ideal answer.
 * Controlled with `reviews` + `onReviewChange`, or let the block keep them (`defaultReviews`).
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { TagGroup } from "@/components/ui/some-uiux/tag";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { ToolCallGroup } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import type { Actor } from "@/lib/some-uiux/types";
import { DEFAULT_LABELS, ago, duration, reviewProgress, toEvalCases, type EvalCase, type Grade, type ReviewLabel, type ReviewRun, type Reviews, type RunReview } from "./run-review-queue-utils";

export * from "./run-review-queue-utils";

export interface RunReviewQueueProps {
  /** The runs in queue order. */
  runs: ReviewRun[];
  /** Reviews by run id. Pass them to control them. */
  reviews?: Reviews;
  /** Or let the block keep them, starting from these. */
  defaultReviews?: Reviews;
  /** Every change: a grade, a label, the ideal answer. Save it on your side. */
  onReviewChange?: (runId: string, review: RunReview) => void;
  /** The error labels for a bad run. */
  labels?: ReviewLabel[];
  /** Adds Export to the header. A rejection shows its message. */
  onExport?: (cases: EvalCase[]) => Promise<unknown> | void;
  /** The heading. Default "Review queue". */
  title?: string;
  /** Fixes the clock, for tests and screenshots. */
  now?: number;
  /** Replaces the nothing-to-review state. */
  empty?: ReactNode;
  /** Sets the height too: the default is h-[38rem]. */
  className?: string;
}

const G = { viewBox: "-3 -3 30 30", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ThumbUp = ({ className }: { className?: string }) => (
  <svg {...G} className={cn("shrink-0", className)}>
    <rect x="2" y="10" width="5" height="12" fill="currentColor" stroke="none" />
    <path d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
  </svg>
);
const ThumbDown = ({ className }: { className?: string }) => (
  <svg {...G} className={cn("shrink-0", className)}>
    <rect x="17" y="2" width="5" height="12" fill="currentColor" stroke="none" />
    <path d="M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" />
  </svg>
);
const Pending = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-muted-foreground">
    <circle cx="8" cy="8" r="5.75" strokeDasharray="2 2.35" />
  </svg>
);
const Chevron = ({ up }: { up?: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={up ? "m4 10 4-4 4 4" : "m4 6 4 4 4-4"} />
  </svg>
);

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Where the grade shows in the list. */
function gradeMark(g: Grade | undefined) {
  return g === "up" ? <ThumbUp className="text-emerald-600 dark:text-emerald-400" /> : g === "down" ? <ThumbDown className="text-red-600 dark:text-red-400" /> : <Pending />;
}

export function RunReviewQueue({ runs, reviews: controlled, defaultReviews, onReviewChange, labels = DEFAULT_LABELS, onExport, title = "Review queue", now: fixedNow, empty, className }: RunReviewQueueProps) {
  const uid = useId();
  const [own, setOwn] = useState<Reviews>(defaultReviews ?? {});
  const reviews = controlled ?? own;
  const [activeId, setActiveId] = useState<string | undefined>(runs[0]?.id);
  const [editing, setEditing] = useState<{ draft: string } | null>(null);
  const [announce, setAnnounce] = useState("");
  const [exporting, setExporting] = useState(false);
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [sheet, setSheet] = useState(false);
  const [tick, setTick] = useState<number | null>(null);
  const clock = fixedNow ?? tick;
  const agoText = (at: number) => (clock === null ? "" : ago(at, clock));
  const listRef = useRef<HTMLDivElement>(null);
  const ideaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (fixedNow !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setTick(Date.now());
    const t = setInterval(() => setTick(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [fixedNow]);

  const ids = useMemo(() => runs.map((r) => r.id), [runs]);
  const index = Math.max(0, ids.indexOf(activeId ?? ""));
  const run = runs[index];
  const review: RunReview = (run && reviews[run.id]) || {};
  const progress = useMemo(() => reviewProgress(ids, reviews), [ids, reviews]);
  const cases = useMemo(() => toEvalCases(runs, reviews, labels), [runs, reviews, labels]);

  // The run list changed under the selection: keep a valid one.
  useEffect(() => {
    if (runs.length && !runs.some((r) => r.id === activeId)) setActiveId(runs[0]!.id);
  }, [runs, activeId]);

  const rowId = (id: string) => `${uid}-r-${id}`;

  const patch = (runId: string, change: Partial<RunReview>) => {
    const next: RunReview = { ...reviews[runId], ...change };
    if (controlled === undefined) setOwn((s) => ({ ...s, [runId]: next }));
    onReviewChange?.(runId, next);
    setNote(null);
    return next;
  };

  /** Writing an ideal answer or picking a label means the run was bad. */
  const asBad = (): Partial<RunReview> => (review.grade === "down" ? {} : { grade: "down" });

  const select = (id: string) => {
    if (id === activeId) return;
    // Never lose typed work: moving on keeps the answer that was being written.
    if (editing && run) {
      const draft = editing.draft.trim();
      if (draft !== (review.ideal ?? "")) patch(run.id, { ideal: draft || undefined, ...(draft ? asBad() : {}) });
      setEditing(null);
    }
    setActiveId(id);
    setAnnounce(`${runs.find((r) => r.id === id)?.title ?? ""}. Run ${ids.indexOf(id) + 1} of ${runs.length}.`);
    requestAnimationFrame(() => document.getElementById(rowId(id))?.scrollIntoView?.({ block: "nearest" }));
  };

  const move = (d: number) => {
    if (!runs.length) return;
    const to = runs[Math.min(runs.length - 1, Math.max(0, index + d))];
    if (to) select(to.id);
  };

  const grade = (g: Grade) => {
    if (!run || review.grade === g) return;
    const change: Partial<RunReview> = g === "up" ? { grade: "up", labels: undefined } : { grade: "down" };
    patch(run.id, change);
    const after = { ...reviews, [run.id]: { ...review, ...change } };
    const p = reviewProgress(ids, after);
    if (g === "up") {
      // The next ungraded run, after this one first.
      const order = [...runs.slice(index + 1), ...runs.slice(0, index)];
      const next = order.find((r) => !after[r.id]?.grade);
      setAnnounce(`Graded good. ${p.graded} of ${p.total} graded.${next ? ` Next: ${next.title}` : ""}`);
      if (next) setActiveId(next.id);
      if (next) requestAnimationFrame(() => document.getElementById(rowId(next.id))?.scrollIntoView?.({ block: "nearest" }));
    } else setAnnounce(`Graded bad. ${p.graded} of ${p.total} graded.`);
  };

  const beginEdit = () => {
    if (!run) return;
    setEditing({ draft: review.ideal ?? "" });
    requestAnimationFrame(() => ideaRef.current?.focus());
  };
  const saveEdit = () => {
    if (!run || !editing) return;
    const draft = editing.draft.trim();
    if (draft !== (review.ideal ?? "")) {
      patch(run.id, { ideal: draft || undefined, ...(draft ? asBad() : {}) });
      setAnnounce(draft ? "Ideal answer saved." : "Ideal answer cleared.");
    }
    setEditing(null);
  };
  const setLabels = (picked: string[]) => {
    if (!run) return;
    patch(run.id, { labels: picked.length ? picked : undefined, ...asBad() });
  };

  const doExport = useCallback(async () => {
    if (!onExport || !cases.length) return;
    setExporting(true);
    setNote(null);
    try {
      await onExport(cases);
      const text = `Exported ${plural(cases.length, "eval case", "eval cases")}.`;
      setNote({ kind: "ok", text });
      setAnnounce(text);
    } catch (e) {
      const text = e instanceof Error && e.message ? e.message : "The export failed. Your reviews are kept; try again.";
      setNote({ kind: "error", text });
      setAnnounce(text);
    } finally {
      setExporting(false);
    }
  }, [onExport, cases]);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, select, [contenteditable='true']")) return;
    const inList = !!t.closest("[data-run-list]");
    const k = e.key;
    const handled = () => e.preventDefault();
    if (k === "j" || k === "J" || (inList && k === "ArrowDown")) {
      handled();
      move(1);
    } else if (k === "k" || k === "K" || (inList && k === "ArrowUp")) {
      handled();
      move(-1);
    } else if (inList && k === "Home") {
      handled();
      move(-index);
    } else if (inList && k === "End") {
      handled();
      move(runs.length - index);
    } else if (k === "1") {
      handled();
      grade("up");
    } else if (k === "2") {
      handled();
      grade("down");
    } else if (k === "e" || k === "E") {
      handled();
      beginEdit();
    }
  };

  /* ── Pieces ── */

  const progressBar = (
    <span aria-hidden="true" className="relative h-1 w-20 flex-none overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)]">
      <span
        className="absolute inset-0 rounded-full bg-[color:var(--su-accent,var(--primary))] transition-[translate] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none"
        style={{ translate: `${(progress.total ? progress.graded / progress.total : 0) * 100 - 100}% 0` }}
      />
    </span>
  );

  const rows = (where: "list" | "sheet") =>
    runs.map((r, i) => {
      const g = reviews[r.id]?.grade;
      const on = r.id === run?.id;
      const labelCount = reviews[r.id]?.labels?.length ?? 0;
      return (
        <div
          key={r.id}
          id={where === "list" ? rowId(r.id) : `${rowId(r.id)}-sheet`}
          role="option"
          aria-selected={on}
          aria-label={`${r.title}, ${r.agent}, ${g === "up" ? "graded good" : g === "down" ? "graded bad" : "not graded"}, ${i + 1} of ${runs.length}`}
          onClick={() => {
            select(r.id);
            if (where === "sheet") setSheet(false);
          }}
          className={cn("mx-1.5 flex cursor-default items-start gap-2.5 rounded-[10px] px-2 py-2 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", on ? "bg-muted/80" : "hover:bg-muted/45")}
        >
          <span className="mt-px">{gradeMark(g)}</span>
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate text-[13.5px] leading-snug", g ? "text-muted-foreground" : "font-medium text-foreground")}>{r.title}</span>
            <span className="block truncate text-[12.5px] text-muted-foreground">
              {r.agent} · {agoText(r.createdAt)}
              {labelCount ? ` · ${plural(labelCount, "label", "labels")}` : ""}
            </span>
          </span>
        </div>
      );
    });

  const actors = useMemo<Actor[]>(() => {
    const seen = new Map<string, Actor>();
    for (const t of run?.turns ?? []) for (const s of t.tools ?? []) if (!seen.has(s.to)) seen.set(s.to, { id: s.to, type: "tool", label: s.to });
    return [...seen.values()];
  }, [run]);

  const meta = run ? [run.agent, run.model, agoText(run.createdAt) || undefined, run.durationMs !== undefined ? duration(run.durationMs) : undefined, run.costUsd !== undefined ? `$${run.costUsd.toFixed(3)}` : undefined].filter(Boolean) : [];

  const gradeRow = (
    <div role="group" aria-label="Grade" className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        aria-pressed={review.grade === "up"}
        aria-keyshortcuts="1"
        onClick={() => grade("up")}
        icon={<ThumbUp />}
        iconRight={<Kbd size="sm" className="pointer-coarse:hidden">1</Kbd>}
        className={cn(review.grade === "up" && "bg-emerald-500/10 text-emerald-700 shadow-[0_0_0_1px_rgb(16_185_129/0.3)] dark:bg-emerald-400/10 dark:text-emerald-300")}
      >
        Good
      </Button>
      <Button
        variant="secondary"
        size="sm"
        aria-pressed={review.grade === "down"}
        aria-keyshortcuts="2"
        onClick={() => grade("down")}
        icon={<ThumbDown />}
        iconRight={<Kbd size="sm" className="pointer-coarse:hidden">2</Kbd>}
        className={cn(review.grade === "down" && "bg-red-500/10 text-red-700 shadow-[0_0_0_1px_rgb(239_68_68/0.3)] dark:bg-red-400/10 dark:text-red-300")}
      >
        Bad
      </Button>
      <span className="text-[12.5px] text-muted-foreground">{review.grade === "down" ? "What went wrong?" : review.grade === "up" ? "Marked good." : "Grade this run."}</span>
    </div>
  );

  const detailsBlock = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <span id={`${uid}-labels`} className="text-[12px] font-medium text-muted-foreground">
          Error labels
        </span>
        <TagGroup
          aria-label="Error labels"
          size="sm"
          selectionMode="multiple"
          items={labels.map((l) => ({ id: l.id, label: l.label, textValue: l.label }))}
          value={review.labels ?? []}
          onValueChange={setLabels}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-ideal`} className="text-[12px] font-medium text-muted-foreground">
          Ideal answer
        </label>
        {editing ? (
          <div className="flex flex-col gap-2">
            <Textarea
              id={`${uid}-ideal`}
              ref={ideaRef}
              minRows={3}
              value={editing.draft}
              placeholder="What the agent should have answered"
              onChange={(e) => setEditing({ draft: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  setEditing(null);
                } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  saveEdit();
                }
              }}
            />
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={saveEdit} iconRight={<Kbd size="sm" tone="inverse">⌘↵</Kbd>}>
                Save answer
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : review.ideal ? (
          <div className="flex items-start gap-2">
            <p id={`${uid}-ideal`} className="line-clamp-3 min-w-0 flex-1 text-[13px] leading-relaxed whitespace-pre-wrap">
              {review.ideal}
            </p>
            <Button size="xs" variant="ghost" aria-keyshortcuts="e" onClick={beginEdit} iconRight={<Kbd size="sm" className="pointer-coarse:hidden">E</Kbd>}>
              Edit
            </Button>
          </div>
        ) : (
          <div>
            <Button id={`${uid}-ideal`} size="sm" variant="ghost" className="px-1" aria-keyshortcuts="e" onClick={beginEdit} iconRight={<Kbd size="sm" className="pointer-coarse:hidden">E</Kbd>}>
              Write the ideal answer
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  const message = note ?? (onExport && progress.needIdeal ? { kind: "ok" as const, text: `${plural(progress.needIdeal, "bad run needs", "bad runs need")} an ideal answer before ${progress.needIdeal === 1 ? "it" : "they"} can be exported.` } : null);

  return (
    <div className={cn("@container/review relative flex h-[38rem] min-w-0 flex-col overflow-hidden rounded-[14px] border bg-card text-foreground", className)} onKeyDown={onKeyDown}>
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3.5 py-2.5">
        <h2 className="m-0 text-[14px] font-semibold tracking-tight">{title}</h2>
        <span className="flex-1" />
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="text-[12.5px] text-muted-foreground tabular-nums">
            <span className="@2xl/review:hidden">
              {progress.graded}/{progress.total}
            </span>
            <span className="hidden @2xl/review:inline">
              {progress.graded} of {progress.total} graded
              {progress.good ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-emerald-700 dark:text-emerald-300">{progress.good} good</span>
                </>
              ) : null}
              {progress.bad ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-red-700 dark:text-red-300">{progress.bad} bad</span>
                </>
              ) : null}
            </span>
          </span>
          <span role="progressbar" aria-label="Runs graded" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.graded} aria-valuetext={`${progress.total ? Math.round((progress.graded / progress.total) * 100) : 0}%`} className="flex">
            {progressBar}
          </span>
        </div>
        {onExport ? (
          <Button variant="secondary" size="sm" disabled={!cases.length} loading={exporting} onClick={doExport}>
            {cases.length ? `Export ${plural(cases.length, "case", "cases")}` : "Export"}
          </Button>
        ) : null}
      </div>
      {message ? (
        <p role={message.kind === "error" ? "alert" : undefined} className={cn("m-0 border-b px-3.5 py-1.5 text-[12.5px]", message.kind === "error" ? "text-red-700 dark:text-red-300" : "text-muted-foreground")}>
          {message.text}
        </p>
      ) : null}

      {!run ? (
        <div className="grid flex-1 place-items-center p-6 text-[13px] text-muted-foreground">{empty ?? "Nothing to review."}</div>
      ) : (
        <>
          <div className="flex items-center gap-2 border-b px-3.5 py-3 @2xl/review:hidden">
            <Button variant="secondary" size="sm" aria-haspopup="dialog" onClick={() => setSheet(true)}>
              All runs
            </Button>
            <span className="min-w-0 flex-1 truncate text-[12.5px] text-muted-foreground">
              Run {index + 1} of {runs.length}
            </span>
            <Button variant="ghost" size="sm" aria-label="Previous run" aria-keyshortcuts="k" disabled={index === 0} onClick={() => move(-1)} icon={<Chevron up />} />
            <Button variant="ghost" size="sm" aria-label="Next run" aria-keyshortcuts="j" disabled={index === runs.length - 1} onClick={() => move(1)} icon={<Chevron />} />
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-1 @2xl/review:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
            <div
              ref={listRef}
              data-run-list=""
              role="listbox"
              tabIndex={0}
              aria-label="Runs to review"
              aria-activedescendant={rowId(run.id)}
              className={cn("group/list hidden min-h-0 overflow-y-auto overscroll-contain border-r py-1 outline-none focus-visible:[box-shadow:inset_0_0_0_2px_var(--ring)] @2xl/review:block")}
            >
              {rows("list")}
            </div>
            <section aria-label={run.title} className="flex min-h-0 min-w-0 flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
                <article className="flex flex-col gap-4">
                  <header className="flex flex-col gap-1">
                    <h3 className="m-0 text-[16px] leading-snug font-semibold tracking-tight">{run.title}</h3>
                    <p className="m-0 flex flex-wrap gap-x-2 text-[12.5px] text-muted-foreground">
                      {meta.map((m, i) => (
                        <span key={i} className="contents">
                          {i > 0 ? <span aria-hidden="true">·</span> : null}
                          <span className={cn(i >= 2 && "tabular-nums")}>{m}</span>
                        </span>
                      ))}
                    </p>
                  </header>
                  <ol className="m-0 flex list-none flex-col gap-4 p-0" aria-label="Transcript">
                    {run.turns.map((t, i) => (
                      <li key={i} className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-medium text-muted-foreground">{t.role === "user" ? "User" : run.agent}</span>
                        {t.role === "user" ? (
                          <p className="m-0 rounded-xl bg-muted/60 px-3 py-2 text-[13.5px] leading-relaxed whitespace-pre-wrap">{t.text}</p>
                        ) : (
                          <>
                            {t.tools?.length ? <ToolCallGroup spans={t.tools} actors={actors} now={clock ?? undefined} /> : null}
                            {t.text ? <p className="m-0 text-[13.5px] leading-relaxed whitespace-pre-wrap">{t.text}</p> : null}
                          </>
                        )}
                      </li>
                    ))}
                  </ol>
                </article>
              </div>
              <div className="flex flex-none flex-col border-t bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))]">
                <div className="order-2 border-t px-4 py-3 @2xl/review:order-1 @2xl/review:border-t-0 @2xl/review:pb-0">{gradeRow}</div>
                <div className="order-1 px-4 pt-3 pb-5 @2xl/review:order-2 @2xl/review:pb-3">{detailsBlock}</div>
              </div>
            </section>
          </div>
        </>
      )}

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announce}
      </div>
      <span className="sr-only">{run ? `Run ${index + 1} of ${runs.length}. Keys: J and K move, 1 grades good, 2 grades bad, E edits the ideal answer.` : ""}</span>

      <Sheet side="bottom" open={sheet} onOpenChange={setSheet} title="All runs" description={`${progress.graded} of ${progress.total} graded`} bodyClassName="px-0 py-1">
        <div data-run-list="" role="listbox" aria-label="All runs" aria-activedescendant={run ? `${rowId(run.id)}-sheet` : undefined} tabIndex={0} className={cn("outline-none", focusRing)}>
          {rows("sheet")}
        </div>
      </Sheet>
    </div>
  );
}

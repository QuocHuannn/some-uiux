"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import type { ImportAdapter, ImportPlan, ImportResult, JobProgress, NotImported, UndoPreview, UndoReport } from "../import-core";
import { PHASE_TEXT, confirmRows, confirmSummary, errorFileName, leftOutLine, notImported, nounOf, resultHeadline, rowsOf, undoEffects, writing, type JobState } from "./import-job-utils";

export * from "./import-job-utils";

/**
 * Import Job: the end of an import. A confirm with the same numbers as the review, the job with its phase, progress
 * and cancel, a result that leads with what failed and offers the error file, and an undo that says what it will
 * remove, put back and keep before you confirm.
 */
export interface ImportJobProps {
  /** start, progress, result, and optionally cancel, previewUndo and undo. memoryImportAdapter is a working one in memory. */
  adapter: ImportAdapter;
  /** From buildPlan: the writes and the totals. */
  plan: ImportPlan;
  /** The file name, for the copy and the error file's name. Default "the file". */
  source?: string;
  /** What is imported. Default ["contact", "contacts"]. */
  noun?: [string, string];
  /** The policy and the owner method, under the confirm. */
  details?: string[];
  /** Builds the CSV of rows not imported. errorFile(table, rows) from import-core keeps the original columns and adds the reason. */
  errorFile?: (rows: NotImported[]) => string;
  /** confirm, running, result, undone. */
  onStateChange?: (state: JobState) => void;
  onResult?: (result: ImportResult) => void;
  onUndone?: (report: UndoReport) => void;
  /** Shows Open the contacts on the result and Back to the contacts after an undo. */
  onOpen?: () => void;
  /** false drops the block's own heading on the running and undone states, for a page whose header already says it. Default true. */
  title?: boolean;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const card = "overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]";
const POLL = 250;

/** Save text as a file in the browser. */
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

export function ImportJob({ adapter, plan, source = "the file", noun = ["contact", "contacts"], details = [], errorFile, onStateChange, onResult, onUndone, onOpen, title = true, className }: ImportJobProps) {
  const [state, setState] = useState<JobState>("confirm");
  const [job, setJob] = useState<string | null>(null);
  const [progress, setProgress] = useState<JobProgress>({ phase: "queued", done: 0, total: writing(plan) });
  const [result, setResult] = useState<ImportResult | null>(null);
  const [report, setReport] = useState<UndoReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [undoOpen, setUndoOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const ids = useId();

  const go = useCallback(
    (next: JobState) => {
      setState(next);
      onStateChange?.(next);
    },
    [onStateChange],
  );

  // Focus follows the state: a keyboard user lands on the heading of what they are now looking at.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus();
  }, [state]);

  const begin = async () => {
    setError(null);
    setStarting(true);
    try {
      const id = await adapter.start(plan, { source });
      setProgress({ phase: "queued", done: 0, total: writing(plan) });
      setJob(id);
      go("running");
    } catch (e) {
      setError(message(e, "The import could not start."));
    } finally {
      setStarting(false);
    }
  };

  // Poll the job until it is done, then fetch the result.
  useEffect(() => {
    if (state !== "running" || !job) return;
    let alive = true;
    const tick = async () => {
      try {
        const p = await adapter.progress(job);
        if (!alive) return;
        setProgress(p);
        if (p.phase === "failed") {
          setError(p.error ?? "The import failed.");
          go("confirm");
          return;
        }
        if (p.phase === "done" || p.phase === "cancelled") {
          const r = await adapter.result(job);
          if (!alive) return;
          setResult(r);
          go("result");
          onResult?.(r);
          return;
        }
        timer = setTimeout(tick, POLL);
      } catch (e) {
        if (!alive) return;
        setError(message(e, "Lost contact with the import."));
        go("confirm");
      }
    };
    let timer = setTimeout(tick, 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // The callbacks are read when they fire; the job id is what restarts the polling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, job, adapter]);

  const cancel = async () => {
    if (job && adapter.cancel) await adapter.cancel(job).catch(() => undefined);
  };

  const rowsNot = result ? notImported(result) : [];
  const total = writing(plan);

  return (
    <div className={cn("w-full text-[13.5px] text-foreground", className)}>
      {/* Phase changes and the finish are announced politely; a failure is announced by its alert. */}
      <div aria-live="polite" className="sr-only">
        {state === "running" && PHASE_TEXT[progress.phase]}
        {state === "result" && result && resultHeadline(result, noun, total)}
        {state === "undone" && report && "The import was undone."}
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-3.5 py-2.5 text-red-800 dark:text-red-200">
          {error}
        </p>
      )}

      {state === "confirm" && (
        <section className={card} aria-labelledby={`${ids}-h`}>
          <h2 id={`${ids}-h`} ref={heading} tabIndex={-1} className="px-5 pt-[15px] pb-3.5 text-[14px] leading-5 font-semibold outline-none">
            Ready to import
          </h2>
          <dl>
            {confirmRows(plan, noun).map((r) => (
              <div key={r.key} className="grid grid-cols-[81px_minmax(0,1fr)] items-baseline gap-x-0 gap-y-0.5 border-t px-5 py-2.5 sm:grid-cols-[81px_minmax(0,1fr)_auto]">
                <dt className="text-muted-foreground">{r.label}</dt>
                <dd className="font-medium">{r.value}</dd>
                {r.note && <dd className="col-span-2 text-right text-[12.5px] text-muted-foreground sm:col-span-1">{r.note}</dd>}
              </div>
            ))}
          </dl>
          {(details.length > 0 || plan.tag) && (
            <div className="space-y-1 border-t bg-[color-mix(in_srgb,var(--muted)_40%,var(--card))] px-5 py-3 text-[13px] text-muted-foreground">
              {details.map((d) => (
                <p key={d}>{d}</p>
              ))}
              {plan.tag && <p>Every imported contact is tagged “{plan.tag}”, so you can find this batch later.</p>}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3 border-t px-5 py-3 sm:flex-nowrap">
            <p className="min-w-0 text-[12.5px] text-muted-foreground">{confirmSummary(plan)}</p>
            <Button className="flex-none" loading={starting} disabled={total === 0} onClick={begin}>
              Import {nounOf(total, noun)}
            </Button>
          </div>
        </section>
      )}

      {state === "running" && (
        <section className={cn(card, "px-5 py-5")} aria-labelledby={`${ids}-h`} aria-busy="true">
          <h2 id={`${ids}-h`} ref={heading} tabIndex={-1} className={cn("outline-none", title ? "text-[14px] leading-5 font-semibold" : "sr-only")}>
            Importing {nounOf(total, noun)}
          </h2>
          <div className={cn("flex items-center justify-between gap-3 text-[13px]", title && "mt-3")}>
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <Spinner label="" className="size-3.5" />
              {PHASE_TEXT[progress.phase]}…
            </span>
            <span className="tabular-nums text-muted-foreground">
              {progress.done.toLocaleString("en-US")} of {progress.total.toLocaleString("en-US")}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Import progress"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            aria-valuetext={`${progress.done} of ${progress.total}`}
            className="mt-2.5 h-2 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-foreground transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
          </div>
          <p className="mt-3 text-[12.5px] text-muted-foreground">You can leave this page open; nothing is lost if you wait.</p>
          {adapter.cancel && (
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={cancel}>
                Cancel import
              </Button>
            </div>
          )}
        </section>
      )}

      {state === "result" && result && (
        <section className="flex flex-col gap-4" aria-labelledby={`${ids}-h`}>
          {rowsNot.length > 0 && (
            <div role={result.failed.length ? "alert" : undefined} className="overflow-hidden rounded-2xl border border-amber-500/30 bg-amber-500/[0.06]">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <h2 className="text-[14px] leading-5 font-semibold">{leftOutLine(rowsNot.length)}</h2>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                    {[result.failed.length > 0 && `${rowsOf(result.failed.length)} ${result.cancelled ? "not written" : "refused"}`, result.skipped.length > 0 && `${rowsOf(result.skipped.length)} skipped`, result.held.length > 0 && `${rowsOf(result.held.length)} held`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {errorFile && (
                  <Button variant="secondary" size="sm" onClick={() => download(errorFileName(source), errorFile(rowsNot))}>
                    Download error file
                  </Button>
                )}
              </div>
              <ul className="border-t border-amber-500/20 px-5 py-3 text-[12.5px]">
                {rowsNot.slice(0, 5).map((r) => (
                  <li key={`${r.line}-${r.reason}`} className="py-0.5">
                    <span className="text-muted-foreground">Row {r.line}</span> · {r.reason}
                  </li>
                ))}
                {rowsNot.length > 5 && <li className="py-0.5 text-muted-foreground">and {rowsOf(rowsNot.length - 5)} more, all in the error file</li>}
              </ul>
            </div>
          )}
          <div className={cn(card, "px-5 py-5")}>
            <h2 id={`${ids}-h`} ref={heading} tabIndex={-1} className="flex items-center gap-2 text-[14px] leading-5 font-semibold outline-none">
              <svg {...svg} strokeWidth="1.8" className={cn("size-4", result.cancelled ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400")}>
                <path d={result.cancelled ? "M5 3.5v9M11 3.5v9" : "m3.4 8.4 3 3 6.2-6.6"} />
              </svg>
              {resultHeadline(result, noun, total)}
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {[result.created > 0 && `${nounOf(result.created, noun)} created`, result.updated > 0 && `${nounOf(result.updated, noun)} updated`].filter(Boolean).join(" · ") || "Nothing was written"}
              {result.cancelled ? ". What was written stays written." : "."}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {onOpen && <Button onClick={onOpen}>Open the {noun[1]}</Button>}
              {adapter.undo && (result.created > 0 || result.updated > 0) && (
                <Button variant="secondary" onClick={() => setUndoOpen(true)}>
                  Undo this import
                </Button>
              )}
            </div>
          </div>
        </section>
      )}

      {state === "undone" && (
        <section className={cn(card, "px-5 py-5")} aria-labelledby={`${ids}-h`}>
          <h2 id={`${ids}-h`} ref={heading} tabIndex={-1} className={cn("outline-none", title ? "text-[14px] leading-5 font-semibold" : "sr-only")}>
            Import undone
          </h2>
          <p className={cn("text-[13px] text-muted-foreground", title && "mt-1")}>
            {report ? [report.removed > 0 && `${nounOf(report.removed, noun)} removed`, report.restored > 0 && `${nounOf(report.restored, noun)} put back`, report.kept > 0 && `${nounOf(report.kept, noun)} kept`].filter(Boolean).join(" · ") || "Nothing was changed." : null}
          </p>
          {onOpen && (
            <div className="mt-4">
              <Button onClick={onOpen}>Back to the {noun[1]}</Button>
            </div>
          )}
        </section>
      )}

      {adapter.undo && job && (
        <UndoDialog
          open={undoOpen}
          adapter={adapter}
          job={job}
          noun={noun}
          onClose={() => setUndoOpen(false)}
          onDone={(r) => {
            setUndoOpen(false);
            setReport(r);
            go("undone");
            onUndone?.(r);
          }}
        />
      )}
    </div>
  );
}

/* ── Undo ── */

function UndoDialog({ open, adapter, job, noun, onClose, onDone }: { open: boolean; adapter: ImportAdapter; job: string; noun: [string, string]; onClose: () => void; onDone: (r: UndoReport) => void }) {
  const [preview, setPreview] = useState<UndoPreview | null>(null);
  const [removeEdited, setRemoveEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Each opening asks afresh; closing keeps the last answer on screen while the dialog leaves.
  const [asked, setAsked] = useState<{ adapter: ImportAdapter; job: string } | null>(null);
  if (open && (asked?.adapter !== adapter || asked.job !== job)) {
    setAsked({ adapter, job });
    setPreview(null);
    setError(null);
    setRemoveEdited(false);
  } else if (!open && asked) setAsked(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    (adapter.previewUndo ? adapter.previewUndo(job) : Promise.resolve<UndoPreview>({ remove: 0, restore: 0, edited: { created: 0, updated: 0 } }))
      .then((p) => alive && setPreview(p))
      .catch((e: unknown) => alive && setError(message(e, "Could not check what an undo would do.")));
    return () => {
      alive = false;
    };
  }, [open, adapter, job]);

  const confirm = async () => {
    if (!adapter.undo) return;
    setBusy(true);
    setError(null);
    try {
      onDone(await adapter.undo(job, { removeEdited }));
    } catch (e) {
      setError(message(e, "The undo failed. Nothing was changed."));
    } finally {
      setBusy(false);
    }
  };

  const edited = preview ? preview.edited.created + preview.edited.updated : 0;
  const effects: ReactNode[] = preview ? undoEffects(preview, removeEdited, noun) : [];
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !busy && onClose()}
      title="Undo this import?"
      description="Here is what will happen before you confirm."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Keep the import
          </Button>
          <Button variant="destructive" loading={busy} disabled={!preview} onClick={confirm}>
            Undo import
          </Button>
        </>
      }
    >
      {error && (
        <p role="alert" className="mb-2 text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      {!preview && !error ? (
        <p role="status" className="flex items-center gap-2 py-2 text-muted-foreground">
          <Spinner label="" className="size-3.5" />
          Checking what an undo would do…
        </p>
      ) : (
        preview && (
          <div className="pb-2">
            <ul className="list-disc space-y-1 pl-5">
              {effects.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
            {edited > 0 && <Checkbox className="mt-3" label={`Also remove the ${edited === 1 ? "contact" : `${edited} contacts`} edited since`} checked={removeEdited} onChange={(e) => setRemoveEdited(e.target.checked)} />}
          </div>
        )
      )}
    </Dialog>
  );
}

"use client";
/** @registry name="enrich-column" type="ui" title="Enrich Column" description="An AI column for a table: one prompt is run for every row, a few rows at a time. Each cell queues, shimmers with what the model is doing, then lands on an answer with a link to where it came from, or on a failure you can retry. Stop cancels the run, editing the prompt runs the column again, and a footer counts what is filled and what failed." */

/*
 * Enrich Column. A small worker pool: rows wait in a queue and at most `concurrency` requests are in flight, each
 * started 140ms after the last so the column fills from the top. Every request owns an AbortController; Stop, a new
 * run, a retry of the same row or unmounting aborts it. Workers read rows, prompt and the callback through refs, so
 * editing the column mid-run never acts on stale input. Cell changes go through one patch that updates a ref mirror,
 * React state and onCellChange in that order (callbacks never run inside a state updater).
 */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input, Textarea } from "@/components/ui/some-uiux/input";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";

export interface EnrichColumnRow {
  id: string;
  name: string;
  /** A second line under the name, such as a domain. Hidden on narrow tables. */
  detail?: string;
  /** A 16px glyph or logo before the name. */
  logo?: ReactNode;
}

export interface EnrichColumnDefinition {
  name: string;
  prompt: string;
}

export type EnrichColumnStatus = "idle" | "queued" | "running" | "done" | "failed";

export interface EnrichColumnCell {
  status: EnrichColumnStatus;
  value?: string;
  source?: { label: string; href: string };
  /** Why it failed. */
  error?: string;
  /** What the model is doing right now, shown with a shimmer. */
  activity?: string;
}

export interface EnrichColumnContext {
  prompt: string;
  column: EnrichColumnDefinition;
  signal: AbortSignal;
  /** 1 on the first try of this row, 2 on its first retry… */
  attempt: number;
  /** Replaces the shimmering label of this cell, e.g. "Reading the pricing page". */
  setActivity: (text: string) => void;
}

export interface EnrichColumnProps {
  /** The table's name in the top bar. */
  title: string;
  rows: EnrichColumnRow[];
  /** Header of the first column. Default "Name". */
  rowLabel?: string;
  /** The AI column on first render. The person can rename it and edit the prompt from its header. */
  defaultColumn: EnrichColumnDefinition;
  /** Called when an edited column is saved; saving runs every row again. */
  onColumnChange?: (column: EnrichColumnDefinition) => void;
  /** Fills one cell. Resolve with the value (and a source), or throw an Error whose message becomes the failure reason. Honour the signal. */
  enrich: (row: EnrichColumnRow, context: EnrichColumnContext) => Promise<{ value: string; source?: { label: string; href: string } }>;
  /** Values you already have, keyed by row id. */
  initialCells?: Record<string, EnrichColumnCell>;
  /** Requests in flight at once. Default 2. */
  concurrency?: number;
  /** Starts a run by itself the first time the table becomes visible, provided every cell is still empty. Default false. */
  autoRun?: boolean;
  /** The model in the footer. null hides it. */
  model?: { name: string; detail?: string; mark?: ReactNode } | null;
  /** Lets the person rename the AI column and change its prompt. Default true. */
  editable?: boolean;
  /** A short note after the row count, such as "sample data". */
  note?: string;
  /** Adds "Simulated, nothing was sent" to announcements. */
  simulated?: boolean;
  /** Called after every cell change (queued, running, done, failed, stopped). */
  onCellChange?: (row: EnrichColumnRow, cell: EnrichColumnCell) => void;
  /** Called with every cell once a run settles. */
  onRunComplete?: (cells: Record<string, EnrichColumnCell>) => void;
  className?: string;
}

/** Counts for the footer and the final announcement. */
export function tally(rows: EnrichColumnRow[], cells: Record<string, EnrichColumnCell>): { done: number; failed: number; busy: number } {
  let done = 0;
  let failed = 0;
  let busy = 0;
  for (const r of rows) {
    const s = cells[r.id]?.status;
    if (s === "done") done++;
    else if (s === "failed") failed++;
    else if (s === "queued" || s === "running") busy++;
  }
  return { done, failed, busy };
}

const STAGGER = 140;
const IDLE: EnrichColumnCell = { status: "idle" };

export function EnrichColumn({
  title,
  rows,
  rowLabel = "Name",
  defaultColumn,
  onColumnChange,
  enrich,
  initialCells,
  concurrency = 2,
  autoRun = false,
  model,
  editable = true,
  note,
  simulated = false,
  onCellChange,
  onRunComplete,
  className,
}: EnrichColumnProps) {
  const [column, setColumn] = useState(defaultColumn);
  const [cells, setCells] = useState<Record<string, EnrichColumnCell>>(() => initialCells ?? {});
  const [live, setLive] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(defaultColumn);
  const editBtn = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const formId = useId();

  // The pool. Everything a worker reads lives in refs, kept current after each render.
  const cellsRef = useRef(cells);
  const latest = useRef({ rows, column, enrich, concurrency, onCellChange, onRunComplete, simulated });
  useEffect(() => {
    latest.current = { rows, column, enrich, concurrency, onCellChange, onRunComplete, simulated };
  });
  const queue = useRef<string[]>([]);
  const inflight = useRef(new Map<string, AbortController>());
  const attempts = useRef(new Map<string, number>());
  const lastStart = useRef(0);
  const runActive = useRef(false);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const patch = (id: string, cell: EnrichColumnCell) => {
    cellsRef.current = { ...cellsRef.current, [id]: cell };
    setCells(cellsRef.current);
    const row = latest.current.rows.find((r) => r.id === id);
    if (row) latest.current.onCellChange?.(row, cell);
  };

  const settleIfIdle = () => {
    if (!runActive.current || inflight.current.size || queue.current.length) return;
    runActive.current = false;
    const t = tally(latest.current.rows, cellsRef.current);
    setLive(`Run finished: ${t.done} of ${latest.current.rows.length} filled${t.failed ? `, ${t.failed} failed` : ""}.${latest.current.simulated ? " Simulated, nothing was sent." : ""}`);
    latest.current.onRunComplete?.(cellsRef.current);
  };

  const start = (id: string) => {
    const ctl = new AbortController();
    inflight.current.set(id, ctl);
    const now = performance.now();
    const at = Math.max(now, lastStart.current + STAGGER);
    lastStart.current = at;
    const t = setTimeout(async () => {
      timers.current.delete(t);
      if (ctl.signal.aborted) return;
      const row = latest.current.rows.find((r) => r.id === id);
      const col = latest.current.column;
      const attempt = (attempts.current.get(id) ?? 0) + 1;
      attempts.current.set(id, attempt);
      const prev = cellsRef.current[id] ?? IDLE;
      patch(id, { ...prev, status: "running", activity: "Working", error: undefined });
      try {
        if (!row) throw new Error("This row was removed.");
        const result = await latest.current.enrich(row, {
          prompt: col.prompt,
          column: col,
          signal: ctl.signal,
          attempt,
          setActivity: (text) => {
            if (!ctl.signal.aborted && cellsRef.current[id]?.status === "running") patch(id, { ...cellsRef.current[id], activity: text });
          },
        });
        if (ctl.signal.aborted) return;
        patch(id, { status: "done", value: result.value, source: result.source });
      } catch (err) {
        if (ctl.signal.aborted) return;
        patch(id, { ...(cellsRef.current[id] ?? IDLE), status: "failed", activity: undefined, error: err instanceof Error ? err.message : String(err) });
      } finally {
        if (inflight.current.get(id) === ctl) inflight.current.delete(id);
        pump();
        settleIfIdle();
      }
    }, at - now);
    timers.current.add(t);
  };

  const pump = () => {
    while (inflight.current.size < Math.max(1, latest.current.concurrency) && queue.current.length) start(queue.current.shift()!);
  };

  /** Puts a cell back at rest: its last value if it had one, otherwise not run. */
  const rest = (id: string) => {
    const c = cellsRef.current[id];
    patch(id, c?.value !== undefined ? { status: "done", value: c.value, source: c.source } : IDLE);
  };

  const cancel = (id: string) => {
    inflight.current.get(id)?.abort();
    inflight.current.delete(id);
    queue.current = queue.current.filter((q) => q !== id);
  };

  const enqueue = (ids: string[]) => {
    for (const id of ids) {
      cancel(id);
      queue.current.push(id);
      patch(id, { ...(cellsRef.current[id] ?? IDLE), status: "queued", activity: undefined, error: undefined });
    }
    runActive.current = true;
    pump();
  };

  const runAll = (announce = true) => {
    enqueue(latest.current.rows.map((r) => r.id));
    if (announce) setLive(`Running ${latest.current.column.name} for ${latest.current.rows.length} rows.${latest.current.simulated ? " Simulated, nothing was sent." : ""}`);
  };

  const stop = () => {
    const busy = [...queue.current, ...inflight.current.keys()];
    for (const id of busy) {
      cancel(id);
      rest(id);
    }
    runActive.current = false;
    const t = tally(latest.current.rows, cellsRef.current);
    setLive(`Stopped. ${t.done} of ${latest.current.rows.length} filled.`);
  };

  const runOne = (row: EnrichColumnRow, retry: boolean) => {
    enqueue([row.id]);
    setLive(`${retry ? "Retrying" : "Running"} ${row.name}.`);
  };

  // Unmount: abort everything and drop pending starts.
  useEffect(() => {
    const flight = inflight.current;
    const pending = timers.current;
    return () => {
      for (const c of flight.values()) c.abort();
      for (const t of pending) clearTimeout(t);
    };
  }, []);

  // Auto run once, the first time the table is in view, when nothing has a value yet.
  const root = useRef<HTMLElement>(null);
  const filled = rows.length > 0;
  useEffect(() => {
    const el = root.current;
    if (!autoRun || !filled || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      if (!Object.values(cellsRef.current).some((c) => c.value !== undefined || c.status !== "idle")) runAll();
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [autoRun, filled]); // eslint-disable-line react-hooks/exhaustive-deps

  const openEditor = () => {
    setDraft(column);
    setEditing(true);
    requestAnimationFrame(() => nameInput.current?.focus());
  };
  const closeEditor = () => {
    setEditing(false);
    requestAnimationFrame(() => editBtn.current?.focus());
  };
  const save = () => {
    const next = { name: draft.name.trim() || column.name, prompt: draft.prompt.trim() || column.prompt };
    setColumn(next);
    latest.current.column = next;
    onColumnChange?.(next);
    setEditing(false);
    requestAnimationFrame(() => editBtn.current?.focus());
    runAll(false);
    setLive(`Saved ${next.name}. Running it for ${rows.length} rows.`);
  };
  const editorKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeEditor();
    } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      save();
    }
  };

  const t = tally(rows, cells);
  const running = t.busy > 0;
  const anyValue = rows.some((r) => cells[r.id]?.value !== undefined || cells[r.id]?.status === "failed");

  return (
    <section ref={root} aria-label={title} className={cn("@container w-full max-w-[760px] overflow-hidden rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 @min-[440px]:px-5">
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          <h3 className="truncate text-[15px] font-semibold">{title}</h3>
          <span className="shrink-0 text-[12.5px] text-muted-foreground">
            {rows.length} {rows.length === 1 ? "row" : "rows"}
            {note ? ` · ${note}` : ""}
          </span>
        </div>
        {running ? (
          <Button variant="secondary" size="sm" onClick={stop} icon={<StopGlyph />}>
            Stop
          </Button>
        ) : (
          <Button variant="primary" size="sm" onClick={() => runAll()} disabled={rows.length === 0} icon={anyValue ? <RetryGlyph /> : <SparkGlyph />}>
            {anyValue ? "Refresh column" : "Run column"}
          </Button>
        )}
      </header>

      <Fold open={editing}>
        <div id={formId} role="group" aria-label={`Edit ${column.name}`} onKeyDown={editorKey} className="grid gap-3 border-t border-border bg-muted/40 px-4 py-3 @min-[440px]:px-5">
          <Field label="Column name" id={`${formId}-name`}>
            <Input id={`${formId}-name`} ref={nameInput} size="sm" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
          </Field>
          <Field label="Prompt" id={`${formId}-prompt`} hint="Runs once for every row. Ctrl or ⌘ + Enter saves and runs.">
            <Textarea id={`${formId}-prompt`} value={draft.prompt} rows={2} onChange={(e) => setDraft((d) => ({ ...d, prompt: e.target.value }))} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={closeEditor}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={save}>
              Save and run
            </Button>
          </div>
        </div>
      </Fold>

      <div className="max-h-[520px] overflow-y-auto border-t border-border">
        <table className="w-full table-fixed border-collapse text-[13.5px]">
          <thead className="sticky top-0 z-10 bg-card">
            <tr className="border-b border-border">
              <th scope="col" className="w-[40%] px-3 py-2.5 text-start align-middle text-[12.5px] font-normal text-muted-foreground @min-[440px]:w-[36%] @min-[440px]:px-5 @min-[560px]:w-[30%]">
                {rowLabel}
              </th>
              <th scope="col" className="border-s border-border px-3 py-2 text-start align-middle font-normal">
                <div className="flex items-center gap-2">
                  <SparkGlyph className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-foreground">{column.name}</p>
                    <p className="truncate text-[12px] text-muted-foreground">{column.prompt}</p>
                  </div>
                  {editable && (
                    <Button ref={editBtn} variant="ghost" size="sm" aria-label={`Edit ${column.name}`} aria-expanded={editing} aria-controls={formId} onClick={() => (editing ? closeEditor() : openEditor())} icon={<PencilGlyph />} />
                  )}
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={2} className="px-5 py-8 text-center text-[13px] text-muted-foreground">
                  No rows to enrich yet.
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <Row key={row.id} row={row} cell={cells[row.id] ?? IDLE} onRun={runOne} />
            ))}
          </tbody>
        </table>
      </div>

      <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border px-4 py-2.5 text-[12.5px] text-muted-foreground @min-[440px]:px-5">
        {model !== null && model && (
          <span className="flex min-w-0 items-center gap-1.5">
            <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 text-primary [&_svg]:size-3.5">
              {model.mark ?? <SparkGlyph />}
            </span>
            <span className="truncate text-foreground">{model.name}</span>
            {model.detail && <span className="truncate @max-[559px]:hidden">· {model.detail}</span>}
          </span>
        )}
        <span className="ms-auto flex items-center gap-3 tabular-nums">
          <span>
            {t.done} of {rows.length} done
          </span>
          {t.failed > 0 && (
            <span className="flex items-center gap-1 text-destructive">
              <AlertGlyph className="size-3.5" />
              {t.failed} failed
            </span>
          )}
        </span>
      </footer>
      <p className="sr-only" role="status" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

function Row({ row, cell, onRun }: { row: EnrichColumnRow; cell: EnrichColumnCell; onRun: (row: EnrichColumnRow, retry: boolean) => void }) {
  const href = cell.source ? safeHref(cell.source.href) : undefined;
  return (
    <tr className={cn("group border-b border-border last:border-b-0", cell.status === "failed" && "bg-destructive/[0.05]")}>
      <th scope="row" className="px-3 py-2.5 text-start align-middle font-normal @min-[440px]:px-5">
        <div className="flex min-w-0 items-center gap-2 @min-[440px]:gap-2.5">
          {row.logo && (
            <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">
              {row.logo}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium @max-[439px]:line-clamp-2 @max-[439px]:whitespace-normal @max-[439px]:break-words @max-[439px]:hyphens-auto" title={row.name}>
              {row.name}
            </p>
            {row.detail && <p className="truncate text-[12px] text-muted-foreground @max-[559px]:hidden">{row.detail}</p>}
          </div>
        </div>
      </th>
      <td className="border-s border-border px-3 py-2 align-middle">
        <div className="flex min-h-9 items-center gap-2">
          <span key={cell.status} className="flex min-w-0 flex-1 animate-[su-enrich-column-swap_160ms_var(--su-ease-out)_both] items-center gap-2 motion-reduce:animate-none">
            <CellBody cell={cell} />
          </span>
          <span className="flex shrink-0 items-center gap-0.5">
            {cell.status === "done" && href && (
              <a
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                title={cell.source!.label}
                aria-label={`Source for ${row.name}: ${cell.source!.label}, opens in a new tab`}
                className={cn("inline-flex h-7 items-center gap-1 rounded-[7px] px-1.5 text-[12px] text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
              >
                <span className="max-w-[9rem] truncate @max-[559px]:hidden">{cell.source!.label}</span>
                <ArrowGlyph />
              </a>
            )}
            {cell.status === "failed" ? (
              <Button variant="ghost" size="sm" onClick={() => onRun(row, true)} icon={<RetryGlyph />} aria-label={`Retry ${row.name}`}>
                <span className="@max-[439px]:sr-only">Retry</span>
              </Button>
            ) : (
              (cell.status === "idle" || cell.status === "done") && (
                <Button variant="ghost" size="sm" onClick={() => onRun(row, false)} aria-label={`Run ${row.name}`} icon={<PlayGlyph />} className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100" />
              )
            )}
          </span>
        </div>
      </td>
    </tr>
  );
}

function CellBody({ cell }: { cell: EnrichColumnCell }) {
  switch (cell.status) {
    case "queued":
      return (
        <>
          <ClockGlyph className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate text-muted-foreground">Queued</span>
        </>
      );
    case "running":
      return (
        <>
          <Spinner className="size-3.5 shrink-0 text-primary" label="Working" />
          <ShimmerText text={cell.activity ?? "Working"} className="truncate text-foreground" />
        </>
      );
    case "done":
      return (
        <>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 shrink-0 text-primary">
            <path d="M3.5 8.5l3 3 6-7" pathLength={1} className="[stroke-dasharray:1] animate-[su-enrich-column-tick_240ms_var(--su-ease-out)_both] motion-reduce:animate-none" />
          </svg>
          <span className="truncate @max-[439px]:line-clamp-2 @max-[439px]:whitespace-normal" title={cell.value}>
            {cell.value}
          </span>
        </>
      );
    case "failed":
      return (
        <>
          <AlertGlyph className="size-3.5 shrink-0 text-destructive" />
          <span className="shrink-0 font-medium text-destructive">Failed</span>
          {cell.error && <span className="truncate text-[12.5px] text-muted-foreground @max-[439px]:sr-only">{cell.error}</span>}
        </>
      );
    default:
      return <span className="truncate text-muted-foreground">Not run yet</span>;
  }
}

function SparkGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M8 1.5c.4 3.3 1.6 5.6 6.5 6.5-4.9.9-6.1 3.2-6.5 6.5-.4-3.3-1.6-5.6-6.5-6.5 4.9-.9 6.1-3.2 6.5-6.5z" />
    </svg>
  );
}

function StopGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="4" y="4" width="8" height="8" rx="1.5" />
    </svg>
  );
}

function RetryGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.8 8a5.2 5.2 0 1 0 1.6-3.8M2.8 2.5v2.8h2.8" />
    </svg>
  );
}

function PlayGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M5 3.6v8.8a.6.6 0 0 0 .9.5l6.6-4.4a.6.6 0 0 0 0-1L5.9 3.1a.6.6 0 0 0-.9.5z" />
    </svg>
  );
}

function PencilGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.5 2.8l2.7 2.7-7.7 7.7H2.8v-2.7zM9 4.3l2.7 2.7" />
    </svg>
  );
}

function ArrowGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
      <path d="M5.5 10.5l5-5M6 5.5h4.5V10" />
    </svg>
  );
}

function ClockGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 5v3l2 1.3" />
    </svg>
  );
}

function AlertGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.8v3.6M8 11h.01" />
    </svg>
  );
}

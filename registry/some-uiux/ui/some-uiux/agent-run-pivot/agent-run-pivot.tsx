"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { ThinkingState } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { CollapseIcon, DownloadIcon, ExpandIcon, SwapIcon } from "./pivot-icons";
import { PivotBuilder, PivotFields, PivotWells } from "./pivot-builder";
import { HEAT_GRADIENT, PivotTable } from "./pivot-table";
import type { InterpretKeywordsOptions } from "./interpret-keywords";
import {
  columnGroupCount,
  computePivot,
  describeLayout,
  dimensionValues,
  EMPTY_LAYOUT,
  isDimension,
  isEmptyLayout,
  normalizeLayout,
  pivotToCsv,
  recordsAt,
  swapAxes,
  type CellAction,
  type PivotField,
  type PivotFieldWithOptions,
  type PivotFilter,
  type PivotLayout,
  type PivotRecord,
} from "./pivot-engine";

export type { CellAction, PivotAgg, PivotField, PivotFilter, PivotFormat, PivotLayout, PivotRecord, PivotValue } from "./pivot-engine";
export { interpretKeywords } from "./interpret-keywords";

export interface AgentRunPivotProps {
  /** One object per run. Dimension fields are read as text, measures as numbers. */
  records: PivotRecord[];
  fields: PivotField[];
  /** Pass it with `onLayoutChange` to control the pivot. An unknown field or a misplaced one is dropped. */
  layout?: PivotLayout;
  /** The starting layout when you do not control it. Default empty. */
  defaultLayout?: PivotLayout;
  /** Runs after every move, aggregation change, filter, Swap, Clear and Ask result. */
  onLayoutChange?: (layout: PivotLayout) => void;
  /** Turns a question into a layout (your model). Without it the Ask row is hidden. It runs only on Ask, never while typing. */
  interpret?: (text: string, fields: PivotFieldWithOptions[], signal: AbortSignal) => Promise<Partial<PivotLayout> | null | undefined>;
  /** A deterministic reader used when `interpret` gives nothing (see `interpretKeywords`). */
  interpretKeywords?: (text: string, fields: PivotFieldWithOptions[], options?: InterpretKeywordsOptions) => PivotLayout | null;
  /** Example questions under the input. Clicking one fills the input and does not run. */
  suggestions?: string[];
  /** "Filter to this" (applied for you, then reported) and "Open runs" (reported with the records, the row and column path and the filters). Without it Open runs is hidden. */
  onCellAction?: (action: CellAction) => void;
  /** The name of the CSV that Export CSV saves, without the extension. Default "agent-run-pivot". */
  fileName?: string;
  title?: string;
  description?: string;
  /** Low to High shading on the deepest rows. Default true. */
  heat?: boolean;
  /** Table height in px before it scrolls. Default 420. */
  maxHeight?: number;
  className?: string;
}

const CAPTION = "Agent runs";
const NO_TABLE = "I could not turn that into a table. Try naming a measure and a field, like cost by model.";
const FAILED = "Something went wrong. Try again.";

type Phase = "idle" | "thinking" | "error" | "done";

const STEPS = [
  { id: "read", kind: "think", title: "Reading your question", status: "done" },
  { id: "choose", kind: "step", title: "Choosing rows, columns and values", status: "running" },
] as const;

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function AgentRunPivot({
  records,
  fields,
  layout: controlled,
  defaultLayout,
  onLayoutChange,
  interpret,
  interpretKeywords,
  suggestions,
  onCellAction,
  fileName = "agent-run-pivot",
  title,
  description,
  heat = true,
  maxHeight = 420,
  className,
}: AgentRunPivotProps) {
  const [own, setOwn] = useState<PivotLayout>(() => normalizeLayout(defaultLayout ?? EMPTY_LAYOUT, fields));
  const layout = useMemo(() => normalizeLayout(controlled ?? own, fields), [controlled, own, fields]);
  const dimValues = useMemo(() => dimensionValues(records, fields), [records, fields]);
  const fieldsWithOptions = useMemo<PivotFieldWithOptions[]>(() => fields.map((f) => (isDimension(f) ? { ...f, options: dimValues[f.id] } : f)), [fields, dimValues]);

  const [preview, setPreview] = useState<PivotLayout | null>(null);
  const [status, setStatus] = useState("");
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [expanded, setExpanded] = useState(false);

  // Ask
  const askId = useId();
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [note, setNote] = useState("");
  const abort = useRef<AbortController | null>(null);
  const undo = useRef<PivotLayout | null>(null);

  const commit = useCallback(
    (next: PivotLayout, message: string) => {
      const clean = normalizeLayout(next, fields);
      if (controlled === undefined) setOwn(clean);
      onLayoutChange?.(clean);
      setStatus(message);
    },
    [controlled, fields, onLayoutChange],
  );
  /** A change the person made by hand: it also drops the Ask result note. */
  const change = useCallback(
    (next: PivotLayout, message: string) => {
      commit(next, message);
      if (phase === "done") {
        setPhase("idle");
        setNote("");
      }
    },
    [commit, phase],
  );

  const model = useMemo(() => computePivot(records, fields, preview ?? layout, { heat }), [records, fields, preview, layout, heat]);
  const caption = `${CAPTION}: ${describeLayout(preview ?? layout, fields)}`;
  const groups = columnGroupCount(model);
  const summary = `${model.recordCount.toLocaleString("en-US")} runs, ${model.rowCount} rows${groups ? `, ${groups} column groups` : ""}`;

  // Announce the table a drop would give, once per preview.
  const [previewed, setPreviewed] = useState({ preview, rows: model.rowCount, groups });
  if (previewed.preview !== preview || previewed.rows !== model.rowCount || previewed.groups !== groups) {
    setPreviewed({ preview, rows: model.rowCount, groups });
    if (preview) setStatus(`Preview: ${model.rowCount} rows, ${groups} column groups.`);
  }

  // Groups open again when the rows change.
  const rowsKey = layout.rows.join(",");
  const [openedFor, setOpenedFor] = useState(rowsKey);
  if (openedFor !== rowsKey) {
    setOpenedFor(rowsKey);
    setCollapsed(new Set());
  }
  const groupKeys = useMemo(() => model.rows.filter((r) => !r.leaf).map((r) => r.key), [model.rows]);

  /* ── Ask ── */
  const reader = interpret ?? null;
  const run = async () => {
    const q = text.trim();
    if (!q || !reader) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setPhase("thinking");
    setNote("");
    setStatus("Thinking.");
    const before = layout;
    try {
      let answer: Partial<PivotLayout> | null | undefined = await reader(q, fieldsWithOptions, ctrl.signal);
      if (ctrl.signal.aborted) return;
      if (!answer || isEmptyLayout(normalizeLayout({ ...EMPTY_LAYOUT, ...answer }, fields))) answer = interpretKeywords?.(q, fieldsWithOptions, { values: dimValues });
      const next = normalizeLayout({ ...EMPTY_LAYOUT, ...answer }, fields);
      if (!answer || isEmptyLayout(next)) {
        setPhase("error");
        setNote(NO_TABLE);
        setStatus(NO_TABLE);
        return;
      }
      undo.current = before;
      commit(next, "");
      const said = `Pivoted: ${describeLayout(next, fields)}.`;
      setPhase("done");
      setNote(said);
      setStatus(said);
    } catch {
      if (ctrl.signal.aborted) return;
      setPhase("error");
      setNote(FAILED);
      setStatus(FAILED);
    } finally {
      if (abort.current === ctrl) abort.current = null;
    }
  };
  const stop = () => {
    abort.current?.abort();
    abort.current = null;
    setPhase("idle");
    setStatus("Stopped.");
  };
  useEffect(() => () => abort.current?.abort(), []);

  /* ── Cell actions ── */
  const onCell = (type: "filter" | "open-runs", rowPath: string[], columnPath: string[]) => {
    const rowP = rowPath.map((value, i) => ({ field: model.rowFields[i].id, value }));
    const colP = columnPath.map((value, i) => ({ field: model.columnFields[i].id, value }));
    const matching = recordsAt(model, rowPath, columnPath);
    let filters: PivotFilter[] = layout.filters;
    if (type === "filter") {
      const cell = [...rowP, ...colP];
      filters = [...layout.filters.filter((f) => !cell.some((c) => c.field === f.field)), ...cell.map((c) => ({ field: c.field, include: [c.value] }))];
      commit({ ...layout, filters }, "Filtered to this cell.");
    }
    onCellAction?.({ type, records: matching, rowPath: rowP, columnPath: colP, filters });
  };

  /* ── Expand (full screen) ── */
  const card = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [placeholder, setPlaceholder] = useState(0);
  useEffect(() => {
    const d = dialog.current;
    if (expanded && d && !d.open) d.showModal();
  }, [expanded]);
  const expand = (on: boolean) => {
    if (on) setPlaceholder(card.current?.offsetHeight ?? 0);
    setExpanded(on);
  };

  const empty = isEmptyLayout(layout);
  const hasTable = model.values.length > 0;
  const showAsk = Boolean(interpret);
  const busy = phase === "thinking";

  const body = (
    <PivotBuilder layout={layout} fields={fields} dimValues={dimValues} onChange={change} onPreview={setPreview}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {title && <h3 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h3>}
          {description && <p className={cn("text-[13px] text-muted-foreground", title && "mt-0.5")}>{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="secondary" size="sm" icon={<SwapIcon />} disabled={!layout.rows.length && !layout.columns.length} onClick={() => change(swapAxes(layout), "Rows and columns swapped.")}>
            Swap
          </Button>
          <Button variant="secondary" size="sm" disabled={empty} onClick={() => change(EMPTY_LAYOUT, "Cleared.")}>
            Clear
          </Button>
          <Button variant="secondary" size="sm" icon={<DownloadIcon />} disabled={!hasTable} onClick={() => download(fileName, pivotToCsv(model))}>
            Export CSV
          </Button>
          <Button variant="secondary" size="sm" icon={expanded ? <CollapseIcon /> : <ExpandIcon />} onClick={() => expand(!expanded)}>
            {expanded ? "Close" : "Expand"}
          </Button>
        </div>
      </header>

      {showAsk && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void run();
          }}
        >
          <label htmlFor={`${askId}-ask`} className="text-[12.5px] font-medium text-muted-foreground">
            Ask to pivot
          </label>
          <div className="flex flex-wrap gap-2">
            <Input
              id={`${askId}-ask`}
              className="min-w-0 flex-1 basis-60"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask: cost by model per week, only failed runs"
              autoComplete="off"
              aria-describedby={`${askId}-note`}
            />
            {busy ? (
              <Button variant="secondary" onClick={stop}>
                Stop
              </Button>
            ) : (
              <Button type="submit" variant="primary" disabled={!text.trim()}>
                {phase === "error" ? "Try again" : "Ask"}
              </Button>
            )}
          </div>
          {!busy && !!suggestions?.length && (
            <ul className="flex flex-wrap gap-x-1.5 gap-y-[9px] pt-0.5 pb-px">
              {suggestions.map((s) => (
                <li key={s} className="flex">
                  <button
                    type="button"
                    onClick={() => setText(s)}
                    className={cn("h-6 rounded-full border border-border px-2.5 text-[12.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", focusRing)}
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div id={`${askId}-note`} aria-live="polite" className="empty:hidden">
            {busy ? (
              <ThinkingState variant="compact" status="thinking" steps={[...STEPS]} />
            ) : phase === "error" ? (
              <p role="alert" className="text-[13px] text-red-700 dark:text-red-300">
                {note}
              </p>
            ) : phase === "done" ? (
              <p className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
                <span>{note}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!undo.current) return;
                    commit(undo.current, "Restored the previous layout.");
                    setPhase("idle");
                    setNote("");
                  }}
                  className={cn("rounded-[4px] text-foreground underline underline-offset-2", focusRing)}
                >
                  Undo
                </button>
              </p>
            ) : null}
          </div>
        </form>
      )}

      <div className={cn("grid gap-4 @3xl:grid-cols-[15rem_minmax(0,1fr)]", expanded ? "min-h-0 flex-1 @3xl:items-stretch" : "@3xl:items-start")}>
        <PivotFields />
        <div className={cn("flex min-w-0 flex-col gap-4", expanded && "min-h-0")}>
          <PivotWells />
          <div className={cn("flex flex-col gap-2", expanded && "min-h-0 flex-1")}>
            {hasTable ? (
              <PivotTable
                model={model}
                caption={caption}
                maxHeight={expanded ? undefined : maxHeight}
                collapsed={collapsed}
                onToggle={(k) =>
                  setCollapsed((prev) => {
                    const next = new Set(prev);
                    if (!next.delete(k)) next.add(k);
                    return next;
                  })
                }
                onExpandAll={() => setCollapsed(new Set())}
                onCollapseAll={() => setCollapsed(new Set(groupKeys))}
                canOpenRuns={Boolean(onCellAction)}
                onCellAction={onCell}
              />
            ) : (
              <div className="grid place-items-center rounded-lg border border-dashed px-10 py-6 text-center text-[13px] text-muted-foreground">
                <p>Drop a measure into Values to see numbers, then group them with a dimension in Rows or Columns.</p>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-border bg-muted/30 px-3 py-1.5 text-[12.5px] text-muted-foreground">
              <p>{summary}</p>
              {hasTable && model.legend && (
                <span className="flex items-center gap-1.5" aria-hidden="true">
                  {model.legend}
                  <span className="ml-1">Low</span>
                  <span className="h-2 w-20 rounded-full border border-border" style={{ backgroundImage: HEAT_GRADIENT }} />
                  <span>High</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </PivotBuilder>
  );

  const shell = "@container flex flex-col gap-4 border border-border bg-background p-4 text-foreground";
  if (!expanded) {
    return (
      <div ref={card} className={cn(shell, "rounded-xl", className)}>
        {body}
      </div>
    );
  }
  return (
    <>
      <div className="rounded-xl border border-dashed border-border bg-muted/20" aria-hidden="true" style={{ height: placeholder }} />
      <dialog
        ref={dialog}
        aria-label={`${title ?? CAPTION}, expanded`}
        onCancel={(e) => {
          e.preventDefault();
          expand(false);
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0 backdrop:bg-black/50"
      >
        <div className={cn(shell, "m-3 h-[calc(100dvh-1.5rem)] rounded-xl shadow-2xl")}>{body}</div>
      </dialog>
    </>
  );
}

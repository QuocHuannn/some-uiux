"use client";
/**
 * DocumentExtract: typed fields read from a document, each linked to where it came from. A viewer on one side,
 * Fields, JSON and Schema on the other. Values stream in from your `extract` call with a confidence; hovering a
 * value lights its box on the page and the other way round; anything doubtful carries a reason and a Confirm or Edit
 * step before Accept all.
 *
 * You bring the model call (`extract`, an async iterable of events) and, for the page, `renderPage` or a whole
 * `renderViewer`. Nothing here reads a PDF.
 */
import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import {
  buildRecord,
  columnsOf,
  fieldOf,
  flagReason,
  formatValue,
  isUsage,
  percent,
  rowsOf,
  toJsonSchema,
  typeValue,
  type Checks,
  type ColumnKind,
  type Entry,
  type ExtractDocument,
  type ExtractEvent,
  type ExtractSchema,
  type ExtractState,
  type FieldDef,
  type TypedRecord,
} from "./document-extract-utils";

export * from "./document-extract-utils";

export interface DocumentExtractProps {
  /** The document: its name for the header and the number of pages (default 1). */
  document: ExtractDocument;
  /** What to read. */
  schema: ExtractSchema;
  /** Your model call. Yield an event as each value is read; honour `signal`; throw to show the error state. */
  extract: (doc: ExtractDocument, schema: ExtractSchema, signal: AbortSignal) => AsyncIterable<ExtractEvent>;
  /** The page content. It is drawn at `pageAspect` with the highlight layer over it. */
  renderPage?: (page: number) => ReactNode;
  /** Replaces the whole viewer. Put `overlay` inside your page element, which needs position: relative. */
  renderViewer?: (view: { page: number; pages: number; overlay: ReactNode }) => ReactNode;
  /** A value below this confidence is flagged. Default 0.85. */
  threshold?: number;
  /** Checks across values, run when the extraction finishes. */
  checks?: Checks;
  /** The typed record, when the person presses Accept all. */
  onAccept?: (record: TypedRecord) => void;
  /** The typed record, on a confirm, an edit, and when a run ends. */
  onChange?: (record: TypedRecord) => void;
  /** Neutral footer text, such as a model name. */
  model?: string;
  /** The currency amounts are shown in. Default "USD". */
  currency?: string;
  /** The page width over its height. Default 0.77. */
  pageAspect?: number;
  className?: string;
}

type Phase = "idle" | "running" | "done" | "error" | "stopped";

const G = { viewBox: "0 0 16 16", width: 14, height: 14, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "flex-none" } as const;
const CheckCircle = ({ className }: { className?: string }) => (
  <svg {...G} className={cn("flex-none", className)}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="m5.6 8.2 1.6 1.6 3.2-3.4" />
  </svg>
);
const AlertCircle = ({ className }: { className?: string }) => (
  <svg {...G} className={cn("flex-none", className)}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3.2M8 10.6v.1" />
  </svg>
);
const CrossCircle = ({ className }: { className?: string }) => (
  <svg {...G} className={cn("flex-none", className)}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="m6 6 4 4M10 6l-4 4" />
  </svg>
);
const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg {...G} width={16} height={16}>
    <path d={dir === "left" ? "m9.5 3.5-4.5 4.5 4.5 4.5" : "m6.5 3.5 4.5 4.5-4.5 4.5"} />
  </svg>
);

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const RISE = "motion-safe:animate-[su-rise_var(--su-dur)_var(--su-ease-out)]";
const BOX = "pointer-events-auto absolute cursor-pointer rounded-[3px] border transition-[background-color,border-color] duration-(--su-dur-fast) ease-(--su-ease-out)";

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export function DocumentExtract({ document: doc, schema, extract, renderPage, renderViewer, threshold = 0.85, checks, onAccept, onChange, model, currency = "USD", pageAspect = 0.77, className }: DocumentExtractProps) {
  const baseId = useId();
  const pages = Math.max(1, doc.pages ?? 1);
  const [phase, setPhase] = useState<Phase>("idle");
  const [values, setValues] = useState<Record<string, Entry>>({});
  const valuesRef = useRef<Record<string, Entry>>({});
  const [cross, setCross] = useState<Record<string, string>>({});
  const [cost, setCost] = useState<number | undefined>();
  const [elapsed, setElapsed] = useState<number | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [accepted, setAccepted] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ path: string; draft: string } | null>(null);
  const [page, setPage] = useState(1);
  const ctrlRef = useRef<AbortController | null>(null);
  const callbacks = useRef({ extract, checks, onChange, onAccept });
  useEffect(() => {
    callbacks.current = { extract, checks, onChange, onAccept };
  });

  const fields = schema.fields;
  const active = hover ?? focus;
  // A value on another page brings that page up, once: the pager still works while it stays lit.
  const [lastActive, setLastActive] = useState(active);
  if (active !== lastActive) {
    setLastActive(active);
    const p = active ? values[active]?.source?.page : undefined;
    if (p && p !== page) setPage(p);
  }

  useEffect(() => () => ctrlRef.current?.abort(), []);

  const kindOf = useCallback(
    (path: string): ColumnKind => {
      const f = fieldOf(schema, path);
      if (!f) return "text";
      if (f.kind !== "table") return f.kind;
      const col = path.split(".")[2];
      return columnsOf(f).find((c) => c.id === col)?.kind ?? "text";
    },
    [schema],
  );

  const stateOf = useCallback((v: Record<string, Entry>): ExtractState => ({ schema, currency, values: v, record: buildRecord(schema, v) }), [schema, currency]);

  const start = useCallback(async () => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    valuesRef.current = {};
    setValues({});
    setCross({});
    setCost(undefined);
    setElapsed(undefined);
    setError(undefined);
    setAccepted(false);
    setReviewing(false);
    setEditing(null);
    setPhase("running");
    const t0 = performance.now();
    const current = () => ctrlRef.current === ctrl;
    try {
      for await (const ev of callbacks.current.extract(doc, schema, ctrl.signal)) {
        if (ctrl.signal.aborted || !current()) break;
        if (isUsage(ev)) {
          setCost(ev.usage.cost);
          continue;
        }
        const next = { ...valuesRef.current, [ev.path]: { path: ev.path, value: ev.value, confidence: ev.confidence, source: ev.source, reason: ev.reason } };
        valuesRef.current = next;
        setValues(next);
      }
    } catch (e) {
      if (!current() || ctrl.signal.aborted) return;
      setElapsed(performance.now() - t0);
      setError(e instanceof Error && e.message ? e.message : "The extraction failed. Nothing was lost; try again.");
      setPhase("error");
      return;
    }
    if (!current()) return;
    setElapsed(performance.now() - t0);
    if (ctrl.signal.aborted) {
      setPhase("stopped");
      return;
    }
    const state = stateOf(valuesRef.current);
    setCross(callbacks.current.checks?.(state) ?? {});
    setPhase("done");
    callbacks.current.onChange?.(state.record);
  }, [doc, schema, stateOf]);

  const stop = useCallback(() => {
    if (phase !== "running") return;
    ctrlRef.current?.abort();
    setElapsed(undefined);
    setPhase("stopped");
  }, [phase]);

  const onRootKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && phase === "running") {
      e.preventDefault();
      stop();
    }
  };

  /* ── What is flagged ── */

  const flagOf = useCallback(
    (path: string): string | undefined => {
      const e = values[path];
      if (!e || phase === "running") return undefined;
      return flagReason(e, kindOf(path), threshold, cross[path]);
    },
    [values, kindOf, threshold, cross, phase],
  );

  /** Fields that need a check, in schema order, with the first flagged path of each. */
  const flagged = useMemo(() => {
    const out: { field: FieldDef; path: string }[] = [];
    for (const f of fields) {
      const paths = f.kind === "table" ? Object.keys(values).filter((p) => p.startsWith(`${f.id}.`)) : [f.id];
      const hit = paths.find((p) => flagOf(p));
      if (hit) out.push({ field: f, path: hit });
    }
    return out;
  }, [fields, values, flagOf]);

  const readCount = fields.filter((f) => Object.keys(values).some((p) => p === f.id || p.startsWith(`${f.id}.`))).length;
  const missingRequired = phase === "done" ? fields.filter((f) => f.required && (f.kind === "table" ? !rowsOf(values, f.id).length : values[f.id]?.value == null || values[f.id]?.value === "")).length : 0;

  /* ── Decisions ── */

  const commit = (next: Record<string, Entry>) => {
    valuesRef.current = next;
    setValues(next);
    callbacks.current.onChange?.(buildRecord(schema, next));
  };

  const confirm = (path: string) => {
    const e = values[path];
    if (!e) return;
    setReviewing(true);
    commit({ ...values, [path]: { ...e, decision: "confirmed" } });
  };

  const beginEdit = (path: string) => {
    const e = values[path];
    if (!e) return;
    setReviewing(true);
    setEditing({ path, draft: e.value === null ? "" : formatValue(kindOf(path), e.value, currency) });
  };

  const saveEdit = () => {
    if (!editing) return;
    const e = values[editing.path];
    if (!e) return;
    const kind = kindOf(editing.path);
    const draft = editing.draft.trim();
    const unchanged = (draft === "" ? null : typeValue(kind, draft)) === typeValue(kind, e.value);
    commit({ ...values, [editing.path]: unchanged ? { ...e, decision: e.decision ?? "confirmed" } : { ...e, value: draft === "" ? null : draft, decision: "edited", original: e.decision === "edited" ? e.original : e.value } });
    const path = editing.path;
    setEditing(null);
    requestAnimationFrame(() => globalThis.document.getElementById(`${baseId}-${path}`)?.focus());
  };

  const acceptAll = () => {
    const next: Record<string, Entry> = {};
    for (const [p, e] of Object.entries(values)) next[p] = e.decision ? e : { ...e, decision: "confirmed" };
    valuesRef.current = next;
    setValues(next);
    setAccepted(true);
    setEditing(null);
    const record = buildRecord(schema, next);
    callbacks.current.onChange?.(record);
    callbacks.current.onAccept?.(record);
  };

  const review = () => {
    setReviewing(true);
    const order = flagged.map((f) => f.path);
    if (!order.length) return;
    const from = focus ? order.findIndex((p) => p === focus || fieldOf(schema, p)?.id === fieldOf(schema, focus)?.id) : -1;
    const next = order[(from + 1) % order.length]!;
    const el = globalThis.document.getElementById(`${baseId}-${next}`);
    el?.focus();
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  /* ── The page ── */

  const overlay = (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {Object.values(values)
        .filter((e) => e.source && e.source.page === page)
        .map((e) => {
          const s = e.source!;
          const on = active === e.path;
          const flag = !!flagOf(e.path);
          return (
            <div
              key={e.path}
              data-source={e.path}
              onMouseEnter={() => setHover(e.path)}
              onMouseLeave={() => setHover((h) => (h === e.path ? null : h))}
              onClick={() => globalThis.document.getElementById(`${baseId}-${e.path}`)?.focus()}
              className={cn(BOX, on ? "border-sky-600 bg-sky-300/40" : flag ? "border-amber-600/70 bg-amber-500/10" : "border-neutral-500/30 bg-transparent hover:border-sky-600/60")}
              style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%` }}
            />
          );
        })}
    </div>
  );

  const viewer = renderViewer ? (
    renderViewer({ page, pages, overlay })
  ) : (
    <div>
      {pages > 1 ? (
        <div className="mb-2 flex items-center justify-between text-[13px] text-muted-foreground">
          <span>
            Page {page} of {pages}
          </span>
          <span className="flex items-center gap-1">
            <Button size="xs" variant="ghost" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} icon={<Chevron dir="left" />} />
            <Button size="xs" variant="ghost" aria-label="Next page" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} icon={<Chevron dir="right" />} />
          </span>
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <div className="relative mx-auto w-full max-w-[34rem] min-w-[22.5rem] overflow-hidden rounded-md border border-border bg-white" style={{ aspectRatio: `${pageAspect} / 1` }}>
          <div className="absolute inset-0 [container-type:inline-size]">{renderPage?.(page)}</div>
          {overlay}
        </div>
      </div>
    </div>
  );

  /* ── Header, rows, footer ── */

  const n = fields.length;
  const status: ReactNode =
    phase === "running" ? (
      <>
        <Spinner label="" className="size-3.5" />
        <span className="tabular-nums">
          Extracting {readCount} of {n}
        </span>
      </>
    ) : phase === "done" ? (
      <>
        <CheckCircle className="text-emerald-600 dark:text-emerald-400" />
        <span className="tabular-nums">
          {accepted ? "Accepted" : "Extracted"} {plural(n, "field", "fields")}
        </span>
      </>
    ) : phase === "error" ? (
      <>
        <CrossCircle className="text-red-600 dark:text-red-400" />
        <span>{error}</span>
      </>
    ) : phase === "stopped" ? (
      <span className="tabular-nums">
        Stopped at {readCount} of {n}
      </span>
    ) : (
      <span className="tabular-nums">{plural(n, "field", "fields")} to read</span>
    );

  const action =
    phase === "running" ? (
      <Button size="sm" variant="secondary" onClick={stop}>
        Stop
      </Button>
    ) : phase === "error" ? (
      <Button size="sm" onClick={start}>
        Retry
      </Button>
    ) : phase === "done" || phase === "stopped" ? (
      <Button size="sm" variant="ghost" onClick={start}>
        Extract again
      </Button>
    ) : (
      <Button size="sm" onClick={start}>
        Extract
      </Button>
    );

  const renderRow = (f: FieldDef) => {
    const e = values[f.id];
    const showAll = phase === "idle";
    const kind = f.kind as ColumnKind;
    if (!e) {
      if (phase === "error" || phase === "stopped") return null;
      const missing = phase === "done";
      return (
        <li className={cn("px-3 py-2.5", missing && RISE)} aria-hidden={showAll || phase === "running" || undefined}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 @md:grid-cols-[8rem_minmax(0,1fr)_auto]">
            <span className="col-span-2 text-[13px] text-muted-foreground @md:col-span-1">{f.label}</span>
            {phase === "running" ? <span className="h-3 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" /> : <span className="text-[13px] text-muted-foreground">{missing ? "Not found" : "Not read yet"}</span>}
            <span />
          </div>
        </li>
      );
    }
    const reason = flagOf(f.id);
    const text = e.value === null || e.value === "" ? null : formatValue(kind, e.value, currency);
    const isEditing = editing?.path === f.id;
    const decisionLabel = e.decision === "edited" ? "Edited" : e.decision === "confirmed" ? "Confirmed" : null;
    const lit = active === f.id;
    return (
      <li
        id={`${baseId}-${f.id}`}
        tabIndex={0}
        aria-label={`${f.label}: ${text ?? "not found"}, ${percent(e.confidence)} confidence${reason ? ", needs a check" : ""}${decisionLabel ? `, ${decisionLabel.toLowerCase()}` : ""}`}
        onMouseEnter={() => setHover(f.id)}
        onMouseLeave={() => setHover((h) => (h === f.id ? null : h))}
        onFocus={() => setFocus(f.id)}
        onBlur={() => setFocus((p) => (p === f.id ? null : p))}
        className={cn("group/row rounded-lg px-3 py-2.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid", RISE, (lit || isEditing) && "bg-muted/60")}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 @md:grid-cols-[8rem_minmax(0,1fr)_auto]">
          <span className="col-span-2 text-[13px] text-muted-foreground @md:col-span-1">{f.label}</span>
          <span className="min-w-0 text-[14px] leading-5 font-normal break-words">
            <span className={cn(text === null && "text-muted-foreground", (kind === "code" || kind === "id") && text !== null && "font-mono text-[13px]", (kind === "date" || kind === "amount") && "tabular-nums")}>{text ?? "Not found"}</span>
            {e.decision === "edited" && e.original !== undefined ? <span className="ml-2 text-[13px] text-muted-foreground">was {e.original === null || e.original === "" ? "empty" : formatValue(kind, e.original, currency)}</span> : null}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap text-muted-foreground">
            {decisionLabel ? (
              <>
                <CheckCircle className="text-emerald-600 dark:text-emerald-400" />
                {decisionLabel}
              </>
            ) : (
              <>
                {reason ? <AlertCircle className="text-amber-600 dark:text-amber-400" /> : <CheckCircle className="text-emerald-600 dark:text-emerald-400" />}
                <span className="tabular-nums">{percent(e.confidence)}</span>
              </>
            )}
          </span>
        </div>
        {isEditing ? (
          <div className="mt-1.5">
            <div className="flex items-center gap-1.5">
              <input
                autoFocus
                aria-label={`Edit ${f.label}`}
                value={editing.draft}
                onChange={(ev) => setEditing({ path: f.id, draft: ev.target.value })}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter") {
                    ev.preventDefault();
                    saveEdit();
                  } else if (ev.key === "Escape") {
                    ev.preventDefault();
                    ev.stopPropagation();
                    setEditing(null);
                    requestAnimationFrame(() => globalThis.document.getElementById(`${baseId}-${f.id}`)?.focus());
                  }
                }}
                className={cn("h-8 min-w-0 flex-1 rounded-lg border bg-background px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring", (kind === "code" || kind === "id") && "font-mono")}
              />
              <Button size="xs" onClick={saveEdit}>
                Save
              </Button>
              <Button size="xs" variant="quiet" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : reason ? (
          <div className="mt-1.5 flex flex-col gap-2 @md:flex-row @md:items-center @md:justify-between">
            <p className="min-w-0 text-[13px] leading-[18px] text-muted-foreground">{reason}</p>
            <div className="flex flex-none items-center gap-1.5">
              <Button size="xs" variant="secondary" aria-label={`Confirm ${f.label}`} onClick={() => confirm(f.id)}>
                Confirm
              </Button>
              <Button size="xs" variant="quiet" aria-label={`Edit ${f.label}`} onClick={() => beginEdit(f.id)}>
                Edit
              </Button>
            </div>
          </div>
        ) : accepted || e.decision ? (
          <div className="mt-0 hidden justify-end group-focus-within/row:flex group-hover/row:flex">
            <Button size="xs" variant="quiet" aria-label={`Edit ${f.label}`} onClick={() => beginEdit(f.id)}>
              Edit
            </Button>
          </div>
        ) : null}
      </li>
    );
  };

  const renderTable = (f: FieldDef) => {
    const rows = rowsOf(values, f.id);
    const cols = columnsOf(f);
    if (!rows.length && (phase === "error" || phase === "stopped")) return null;
    if (!rows.length && phase !== "running" && phase !== "done") {
      return renderRow(f);
    }
    if (!rows.length) {
      return (
        <li className="px-3 py-2.5" aria-hidden={phase === "running" || undefined}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 @md:grid-cols-[8rem_minmax(0,1fr)_auto]">
            <span className="col-span-2 text-[13px] text-muted-foreground @md:col-span-1">{f.label}</span>
            {phase === "running" ? <span className="h-3 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" /> : <span className="text-[13px] text-muted-foreground">Not found</span>}
            <span />
          </div>
        </li>
      );
    }
    const flaggedCells = cols.flatMap((c) => rows.map((r) => ({ path: `${f.id}.${r}.${c.id}`, row: r, col: c }))).filter((x) => flagOf(x.path));
    const width = (kind: ColumnKind | undefined, i: number) => (i === 0 ? undefined : kind === "amount" ? "6rem" : kind === "date" ? "6.5rem" : kind === "id" || kind === "code" ? "9rem" : "3rem");
    return (
      <li className="px-3 py-2.5">
        <p className="text-[13px] text-muted-foreground">{f.label}</p>
        <div className="mt-1.5">
          <table className="w-full table-fixed border-collapse text-[14px]">
            <caption className="sr-only">{f.label}</caption>
            <colgroup>
              {cols.map((c, i) => (
                <col key={c.id} style={{ width: width(c.kind, i) }} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b border-border text-left text-[13px] font-normal text-muted-foreground">
                {cols.map((c) => (
                  <th key={c.id} scope="col" className={cn("py-1.5 pr-3 font-normal whitespace-nowrap", (c.kind === "amount") && "text-right")}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r} className={cn("border-b border-border last:border-b-0", RISE)}>
                  {cols.map((c) => {
                    const path = `${f.id}.${r}.${c.id}`;
                    const e = values[path];
                    const kind = c.kind ?? "text";
                    const text = e ? formatValue(kind, e.value, currency) : "";
                    const cellFlag = !!flagOf(path);
                    const isEditing = editing?.path === path;
                    return (
                      <td key={c.id} className={cn("py-1 pr-1", kind === "amount" && "text-right whitespace-nowrap")}>
                        {e && isEditing ? (
                          <input
                            autoFocus
                            aria-label={`Edit ${f.label}, row ${r + 1}, ${c.label}`}
                                        value={editing.draft}
                            onChange={(ev) => setEditing({ path, draft: ev.target.value })}
                            onKeyDown={(ev) => {
                              if (ev.key === "Enter") {
                                ev.preventDefault();
                                saveEdit();
                              } else if (ev.key === "Escape") {
                                ev.preventDefault();
                                ev.stopPropagation();
                                setEditing(null);
                              }
                            }}
                            className={cn("h-7 w-full min-w-0 rounded-md border bg-background px-1.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring", kind === "amount" && "text-right")}
                          />
                        ) : e ? (
                          <span
                            id={`${baseId}-${path}`}
                            tabIndex={0}
                            title={text}
                            aria-label={`${f.label}, row ${r + 1}, ${c.label}: ${text}${cellFlag ? ", needs a check" : ""}`}
                            onMouseEnter={() => setHover(path)}
                            onMouseLeave={() => setHover((h) => (h === path ? null : h))}
                            onFocus={() => setFocus(path)}
                            onBlur={() => setFocus((p) => (p === path ? null : p))}
                            onDoubleClick={() => beginEdit(path)}
                            onKeyDown={(ev) => {
                              if (ev.key === "Enter") {
                                ev.preventDefault();
                                beginEdit(path);
                              }
                            }}
                            className={cn(
                              "inline-flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-1 outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/60",
                              focusRing,
                              active === path && "bg-muted/60",
                              cellFlag && "text-amber-700 dark:text-amber-400",
                            )}
                          >
                            <span className="min-w-0 truncate">
                              <span className={cn((kind === "amount" || kind === "date") && "tabular-nums", (kind === "code" || kind === "id") && "font-mono text-[13px]")}>{text}</span>
                            </span>
                          </span>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {flaggedCells.map(({ path, row, col }) => (
            <div key={path} className="mt-1.5 flex flex-col gap-2 px-1.5 @md:flex-row @md:items-center @md:justify-between">
              <p className="flex min-w-0 items-center gap-1.5 text-[13px] leading-[18px] text-muted-foreground">
                <AlertCircle className="text-amber-600 dark:text-amber-400" />
                <span>
                  Row {row + 1}, {col.label}: {flagOf(path)}
                </span>
              </p>
              <div className="flex flex-none items-center gap-1.5">
                <Button size="xs" variant="secondary" aria-label={`Confirm row ${row + 1}, ${col.label}`} onClick={() => confirm(path)}>
                  Confirm
                </Button>
                <Button size="xs" variant="quiet" aria-label={`Edit row ${row + 1}, ${col.label}`} onClick={() => beginEdit(path)}>
                  Edit
                </Button>
              </div>
            </div>
          ))}
        </div>
      </li>
    );
  };

  const record = useMemo(() => buildRecord(schema, values), [schema, values]);
  const needs = flagged.length;
  const reviewBar =
    phase === "done" ? (
      <div className={cn("mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border border-border px-3 py-2.5", RISE)}>
        <p className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
          {accepted ? (
            "All fields are accepted. Edit any value to change it again."
          ) : needs ? (
            <>
              <AlertCircle className="text-amber-600 dark:text-amber-400" />
              {needs === 1 ? "1 field needs a check" : `${needs} fields need a check`}
            </>
          ) : (
            <>
              <CheckCircle className="text-emerald-600 dark:text-emerald-400" />
              Nothing left to check.
            </>
          )}
        </p>
        {accepted ? null : (
          <div className="flex items-center gap-1.5">
            {needs ? (
              <Button size="xs" variant="secondary" onClick={review}>
                {reviewing ? "Next" : "Review"}
              </Button>
            ) : null}
            <Button size="xs" onClick={acceptAll}>
              Accept all
            </Button>
          </div>
        )}
      </div>
    ) : null;

  const footer = [model, cost !== undefined ? `$${cost.toFixed(3)}` : undefined, elapsed !== undefined ? seconds(elapsed) : undefined].filter(Boolean).join(" · ");

  return (
    <section aria-label={`Extract from ${doc.name}`} onKeyDown={onRootKey} className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <header className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3 @xl:px-5">
        <div className="min-w-0">
          <h3 className="m-0 truncate text-[14px] leading-5 font-medium tracking-[-0.01em]">{doc.name}</h3>
          <p role="status" className="m-0 mt-0.5 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
            {status}
          </p>
        </div>
        <div className="flex flex-none items-center gap-2">{action}</div>
        {phase === "running" ? (
          <div aria-hidden="true" className="absolute inset-x-0 -bottom-px h-[3px] bg-border">
            <div className="h-full bg-foreground transition-[width] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none" style={{ width: `${(readCount / Math.max(1, n)) * 100}%` }} />
          </div>
        ) : null}
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)] @3xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 border-b border-border bg-muted/40 p-4 @3xl:border-r @3xl:border-b-0 @xl:p-5">
          <div className="@3xl:sticky @3xl:top-4">{viewer}</div>
        </div>
        <div className="flex min-w-0 flex-col px-4 pt-2 pb-4 @xl:px-5">
          <Tabs defaultValue="fields" size="sm">
            <TabsList aria-label="Result">
              <TabsTrigger value="fields">Fields</TabsTrigger>
              <TabsTrigger value="json">JSON</TabsTrigger>
              <TabsTrigger value="schema">Schema</TabsTrigger>
            </TabsList>
            <TabsContent value="fields" className="pt-3">
              {reviewBar}
              <ul className="m-0 flex list-none flex-col p-0" aria-label={phase === "idle" ? "Fields to extract" : "Extracted fields"}>
                {fields.map((f) => (
                  <Fragment key={f.id}>{f.kind === "table" ? renderTable(f) : renderRow(f)}</Fragment>
                ))}
              </ul>
              {missingRequired ? <p className="sr-only">{plural(missingRequired, "required field was", "required fields were")} not found.</p> : null}
            </TabsContent>
            <TabsContent value="json" className="pt-3">
              <pre dir="ltr" tabIndex={0} aria-label="Extracted record as JSON" className="m-0 max-h-[28rem] overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-[12.5px] leading-5 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
                {JSON.stringify(record, null, 2)}
              </pre>
            </TabsContent>
            <TabsContent value="schema" className="pt-3">
              <pre dir="ltr" tabIndex={0} aria-label="Schema as JSON Schema" className="m-0 max-h-[28rem] overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-[12.5px] leading-5 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
                {JSON.stringify(toJsonSchema(doc, schema), null, 2)}
              </pre>
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-[13px] text-muted-foreground @xl:px-5">
        <span className="tabular-nums">{footer}</span>
        <span>Values are read by a model. Check anything flagged.</span>
      </footer>
    </section>
  );
}

"use client";
/** @registry name="request-logs" type="block" title="Request logs" description="The page an API dashboard opens when someone asks what happened to a request: traffic bars with release marks, a drag to zoom, filter chips with and or logic and a query line, a table that draws only the rows in view, and a sheet with the headers and body plus a Replay that can be cancelled." */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Empty } from "@/components/ui/some-uiux/empty";
import { FilterChips, type FilterField } from "@/components/ui/some-uiux/filter-chips";
import { Input } from "@/components/ui/some-uiux/input";
import { JsonInspector } from "@/components/ui/some-uiux/json-inspector/json-inspector";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import {
  LATENCY_LABELS,
  bucketRange,
  bucketReadout,
  bucketize,
  extent,
  formatCount,
  formatLatency,
  formatQuery,
  formatRange,
  fullTime,
  hhmm,
  hhmmss,
  logStats,
  matchesLog,
  parseQuery,
  pathPattern,
  statsLine,
  statusTone,
  toCurl,
  zoomOut,
  type Bucket,
  type LogFilter,
  type LogMode,
  type ReleaseMarker,
  type RequestLog,
  type TimeRange,
} from "./request-logs-utils";

export * from "./request-logs-utils";

export interface ReplayResult {
  statusCode?: number;
  latencyMs?: number;
}

export interface RequestLogsProps {
  logs: RequestLog[];
  releases?: ReleaseMarker[];
  range?: TimeRange | null;
  defaultRange?: TimeRange | null;
  onRangeChange?: (range: TimeRange | null) => void;
  filter?: LogFilter;
  defaultFilter?: LogFilter;
  onFilterChange?: (filter: LogFilter) => void;
  mode?: LogMode;
  defaultMode?: LogMode;
  onModeChange?: (mode: LogMode) => void;
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (id: string | null) => void;
  /** Adds Replay to the sheet. The signal aborts on Cancel, when another replay starts and on unmount; a late answer is dropped. Throw to show the message and Replay again. */
  onReplay?: (log: RequestLog, signal: AbortSignal) => Promise<ReplayResult | void>;
  /** Written before the path in Copy as cURL. */
  origin?: string;
  /** Bars across the strip. */
  buckets?: number;
  /** Height of the log table in px. Only the rows in view are drawn. */
  tableHeight?: number;
  title?: ReactNode;
  description?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const ROW_H = 32;
const OVERSCAN = 6;
const SERIES = [
  { key: "ok", label: "2xx and 3xx", color: "color-mix(in srgb, var(--foreground) 24%, var(--card))" },
  { key: "client", label: "4xx", color: "var(--color-amber-500)" },
  { key: "server", label: "5xx", color: "var(--color-red-500)" },
];
const HAIRLINE = "[border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]";
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

/** A controlled prop with an uncontrolled fallback: `value` wins when it is not undefined. */
function useControllable<T>(value: T | undefined, fallback: T, onChange?: (next: T) => void): [T, (next: T) => void] {
  const [inner, setInner] = useState<T>(fallback);
  const current = value !== undefined ? value : inner;
  const set = useCallback(
    (next: T) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set];
}

const Glyph = ({ d, className, fill }: { d: string; className?: string; fill?: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5", className)} fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const SearchIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="size-3.5">
    <circle cx="7" cy="7" r="4" />
    <path d="m10 10 3 3" />
  </svg>
);
const FlagIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3" fill="currentColor">
    <path d="M4 2.5a.75.75 0 0 1 .75.75v.3c.9-.5 1.9-.55 3 0 1.2.6 2.3.55 3.5-.1.5-.27 1 .09 1 .65v4.9c0 .27-.14.52-.37.65-1.4.8-2.8.88-4.2.17-.9-.45-1.7-.45-2.93.1V13.5a.75.75 0 0 1-1.5 0V3.25A.75.75 0 0 1 4 2.5Z" />
  </svg>
);

const sizeText = (b?: number) => (b === undefined ? null : b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1)} KB`);

export function RequestLogs({
  logs,
  releases = [],
  range: rangeProp,
  defaultRange = null,
  onRangeChange,
  filter: filterProp,
  defaultFilter = {},
  onFilterChange,
  mode: modeProp,
  defaultMode = "all",
  onModeChange,
  selected: selectedProp,
  defaultSelected = null,
  onSelect,
  onReplay,
  origin = "",
  buckets: bucketCount = 48,
  tableHeight = 360,
  title = "Request logs",
  description = "Every request your API served, newest first.",
  headingLevel = 2,
  className,
}: RequestLogsProps) {
  const uid = useId();
  const [range, setRange] = useControllable<TimeRange | null>(rangeProp, defaultRange, onRangeChange);
  const [filter, setFilter] = useControllable<LogFilter>(filterProp, defaultFilter, onFilterChange);
  const [mode, setMode] = useControllable<LogMode>(modeProp, defaultMode, onModeChange);
  const [selected, setSelected] = useControllable<string | null>(selectedProp, defaultSelected, onSelect);

  const all = useMemo(() => extent(logs), [logs]);
  const view: TimeRange = range ?? all;

  // What the table, the bars and the count show: the range, then the filter.
  const inRange = useMemo(() => logs.filter((l) => l.at >= view.from && l.at <= view.to), [logs, view.from, view.to]);
  const matched = useMemo(() => inRange.filter((l) => matchesLog(l, filter, mode)), [inRange, filter, mode]);
  const rows = useMemo(() => [...matched].sort((a, b) => b.at - a.at), [matched]);
  const buckets = useMemo(() => bucketize(matched, view, bucketCount), [matched, view, bucketCount]);
  const peak = Math.max(1, ...buckets.map((b) => b.total));
  const stats = useMemo(() => logStats(matched), [matched]);
  const filtered = Object.values(filter).some((v) => v && v.length > 0);
  const countLine = statsLine(stats, filtered && stats.count > 0 ? inRange.length : undefined);

  const chartData = useMemo(() => buckets.map((b, i) => ({ t: String(i), ok: b.ok, client: b.client, server: b.server })), [buckets]);

  /* ── Filter chips and the query line ── */
  const fields = useMemo<FilterField[]>(() => {
    const present = (pick: (l: RequestLog) => string) => [...new Set(logs.map(pick))];
    const methods = present((l) => l.method).sort((a, b) => (METHODS.indexOf(a) + 1 || 99) - (METHODS.indexOf(b) + 1 || 99));
    const classes = ["2xx", "3xx", "4xx", "5xx"].filter((c) => logs.some((l) => String(Math.floor(l.status / 100)) === c[0]));
    const codes = present((l) => String(l.status)).filter((c) => c !== "200" && c !== "201" && c !== "204" && (Number(c) >= 400 || Number(c) < 200)).sort();
    const paths = present((l) => pathPattern(l.path)).sort();
    return [
      { id: "method", label: "Method", plural: "methods", options: (methods.length ? methods : METHODS).map((m) => ({ value: m, label: m })) },
      { id: "status", label: "Status", plural: "statuses", options: [...(classes.length ? classes : ["2xx", "4xx", "5xx"]), ...codes].map((s) => ({ value: s, label: s })) },
      { id: "path", label: "Path", plural: "paths", options: paths.map((p) => ({ value: p, label: p })) },
      { id: "latency", label: "Latency", plural: "ranges", options: Object.entries(LATENCY_LABELS).map(([value, label]) => ({ value, label })) },
    ];
  }, [logs]);

  const canonical = formatQuery(filter, mode);
  const [text, setText] = useState(canonical);
  const [queryError, setQueryError] = useState<string | null>(null);
  const lastCanonical = useRef(canonical);
  useEffect(() => {
    if (lastCanonical.current === canonical) return;
    lastCanonical.current = canonical;
    setText(canonical);
    setQueryError(null);
  }, [canonical]);

  const applyQuery = () => {
    const parsed = parseQuery(text);
    if (!parsed.ok) {
      setQueryError(parsed.error);
      return;
    }
    setQueryError(null);
    const nextMode = parsed.mode ?? mode;
    if (parsed.mode && parsed.mode !== mode) setMode(parsed.mode);
    setFilter(parsed.filter);
    setText(formatQuery(parsed.filter, nextMode));
  };
  const activeCount = Object.values(filter).filter((v) => v && v.length > 0).length;

  /* ── Bars: hover, drag and keys ── */
  const strip = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [sel, setSel] = useState<{ a: number; b: number } | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ a: number; moved: boolean } | null>(null);
  const n = buckets.length;

  const indexAt = (clientX: number) => {
    const r = strip.current?.getBoundingClientRect();
    if (!r || r.width === 0) return 0;
    return Math.max(0, Math.min(n - 1, Math.floor(((clientX - r.left) / r.width) * n)));
  };
  const zoomTo = (a: number, b: number) => {
    if (n === 0) return;
    setRange(bucketRange(buckets, a, b));
    setSel(null);
    setCursor(null);
  };
  const onStripDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || n === 0) return;
    const i = indexAt(e.clientX);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ a: i, moved: false });
    setSel({ a: i, b: i });
    setCursor(i);
  };
  const onStripMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const i = indexAt(e.clientX);
    setHover(i);
    if (!drag) return;
    if (i !== drag.a && !drag.moved) setDrag({ a: drag.a, moved: true });
    setSel({ a: drag.a, b: i });
    setCursor(i);
  };
  const onStripUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    setDrag(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    // The end is read here: the last move can arrive together with the release, before it is rendered. Without a selection,
    // Escape or Enter has already ended the drag.
    const end = indexAt(e.clientX);
    if (drag && sel && (drag.moved || end !== drag.a)) zoomTo(drag.a, end);
    else setSel(null);
  };
  const onStripKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (n === 0) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const from = cursor ?? (e.key === "ArrowRight" ? -1 : n);
      const next = Math.max(0, Math.min(n - 1, from + (e.key === "ArrowRight" ? 1 : -1)));
      setCursor(next);
      setSel((s) => (e.shiftKey && s ? { a: s.a, b: next } : { a: next, b: next }));
    } else if (e.key === "Enter" && sel) {
      e.preventDefault();
      zoomTo(sel.a, sel.b);
    } else if (e.key === "Escape" && sel) {
      e.preventDefault();
      e.stopPropagation();
      setSel(null);
      setCursor(null);
    }
  };

  const joined = (a: number, b: number): Bucket => {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const slice = buckets.slice(lo, hi + 1);
    return slice.reduce((acc, x) => ({ ...acc, to: x.to, ok: acc.ok + x.ok, client: acc.client + x.client, server: acc.server + x.server, total: acc.total + x.total }), { ...buckets[lo]!, ok: 0, client: 0, server: 0, total: 0 });
  };
  const readout = sel && n > 0 ? bucketReadout(joined(sel.a, sel.b)) : hover !== null && buckets[hover] ? bucketReadout(buckets[hover]!) : `Drag the bars to zoom. Peak ${peak}.`;
  const marks = releases.filter((r) => r.at >= view.from && r.at <= view.to);
  const span = Math.max(view.to - view.from, 1);

  /* ── Table ── */
  const scroller = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [focusRow, setFocusRow] = useState(0);
  const pendingFocus = useRef(false);
  const viewH = Math.max(tableHeight - ROW_H, ROW_H);
  const first = Math.max(0, Math.floor(scrollTop / ROW_H) - OVERSCAN);
  const last = Math.min(rows.length, Math.ceil((scrollTop + viewH) / ROW_H) + OVERSCAN);
  // A new range or filter starts at the top.
  const rowKey = rows.length ? rows[0]!.id + rows.length : "";
  const [shownRowKey, setShownRowKey] = useState(rowKey);
  if (rowKey !== shownRowKey) {
    setShownRowKey(rowKey);
    setScrollTop(0);
    setFocusRow(0);
  }
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [rowKey]);
  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    scroller.current?.querySelector<HTMLElement>(`tr[data-i="${focusRow}"]`)?.focus({ preventScroll: true });
  });

  const moveRow = (to: number) => {
    const el = scroller.current;
    if (!el || rows.length === 0) return;
    const i = Math.max(0, Math.min(rows.length - 1, to));
    const top = i * ROW_H;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + ROW_H > el.scrollTop + viewH) el.scrollTop = top + ROW_H - viewH;
    setScrollTop(el.scrollTop);
    setFocusRow(i);
    pendingFocus.current = true;
  };
  const onTableKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const page = Math.max(1, Math.floor(viewH / ROW_H) - 1);
    const map: Record<string, number> = { ArrowDown: focusRow + 1, ArrowUp: focusRow - 1, Home: 0, End: rows.length - 1, PageDown: focusRow + page, PageUp: focusRow - page };
    if (e.key in map) {
      e.preventDefault();
      moveRow(map[e.key]!);
    } else if ((e.key === "Enter" || e.key === " ") && rows[focusRow]) {
      e.preventDefault();
      setSelected(rows[focusRow]!.id);
    }
  };

  /* ── The sheet ── */
  const current = useMemo(() => (selected ? logs.find((l) => l.id === selected) ?? null : null), [logs, selected]);
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const titleId = `${uid}-title`;
  const readoutId = `${uid}-readout`;

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "flex min-w-0 flex-col rounded-2xl border border-border bg-card text-[13px] text-card-foreground shadow-xs dark:[background:color-mix(in_srgb,var(--card)_70%,var(--background))]",
        "[border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-4">
        <div className="min-w-0">
          <H id={titleId} className="text-[15px] font-semibold tracking-tight text-foreground">
            {title}
          </H>
          {description != null && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{description}</p>}
        </div>
        <div className="flex items-center gap-1.5">
          {range && (
            <>
              <span className="hidden text-[12px] text-muted-foreground tabular-nums sm:inline">{formatRange(range)}</span>
              <Button variant="secondary" size="sm" aria-label="Zoom out one step" icon={<Glyph d="M2.5 8h11M5 5.2 2.3 8 5 10.8M11 5.2 13.7 8 11 10.8" />} onClick={() => setRange(zoomOut(range, all))}>
                Zoom out
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setRange(null)}>
                Reset
              </Button>
            </>
          )}
        </div>
      </header>

      <div className="px-5 pt-3">
        <div
          ref={strip}
          role="group"
          tabIndex={0}
          aria-label="Traffic over time, by status class"
          aria-describedby={readoutId}
          onPointerDown={onStripDown}
          onPointerMove={onStripMove}
          onPointerUp={onStripUp}
          onPointerCancel={() => {
            setDrag(null);
            setSel(null);
          }}
          onPointerLeave={() => setHover(null)}
          onKeyDown={onStripKey}
          onBlur={() => {
            setCursor(null);
            if (!drag) setSel(null);
          }}
          className={cn("relative h-[104px] cursor-crosshair touch-pan-y rounded-lg select-none", focusRing)}
        >
          {hover !== null && !drag && n > 0 && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 rounded-md bg-foreground/[0.06]" style={{ left: `${(hover / n) * 100}%`, width: `${100 / n}%` }} />}
          {/* The chart only draws the bars: the strip is the one control (pointer and keys) and reads out each bucket, so
              the chart's own tab stop and point readout stay out of reach. */}
          <div className="pointer-events-none absolute inset-0" inert>
            <Chart type="bar" stacked bare legend={false} height={104} data={chartData} x="t" series={SERIES} label="Traffic over time, by status class" empty="" />
          </div>
          {sel && n > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 rounded-lg border border-foreground/25 bg-foreground/[0.08]"
              style={{ left: `${(Math.min(sel.a, sel.b) / n) * 100}%`, width: `${((Math.abs(sel.a - sel.b) + 1) / n) * 100}%` }}
            />
          )}
          {marks.map((r) => (
            <div key={r.id} data-mark="true" className="pointer-events-none absolute inset-y-0 w-px border-l border-dashed border-foreground/35" style={{ left: `${((r.at - view.from) / span) * 100}%` }}>
              <Tooltip content={r.label} description={fullTime(r.at)} className="pointer-events-auto">
                <button
                  type="button"
                  aria-label={`Release ${r.label} at ${hhmm(r.at)}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  className={cn("absolute -top-0.5 -left-px flex size-4 -translate-x-1/2 cursor-default items-center justify-center rounded-[5px] bg-card text-foreground/70 ring-1 ring-border hover:text-foreground", focusRing)}
                >
                  <FlagIcon />
                </button>
              </Tooltip>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex min-h-5 items-center justify-between gap-3 text-[11.5px] text-muted-foreground tabular-nums">
          <span>{hhmm(view.from)}</span>
          <span aria-live="off" className="min-w-0 truncate text-foreground/80">
            <span id={readoutId}>{readout}</span>
          </span>
          <span>{hhmm(view.to)}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 px-5 pt-3 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <FilterChips fields={fields} value={filter as Record<string, string[]>} onChange={(next) => setFilter(next as LogFilter)} collapsed aria-label="Filter requests" />
          {activeCount >= 2 && (
            <SegmentedControl
              aria-label="Combine fields"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as LogMode)}
              options={[
                { value: "all", label: "All" },
                { value: "any", label: "Any" },
              ]}
            />
          )}
        </div>
        <div className="flex flex-col gap-1">
          <Input
            size="sm"
            icon={<SearchIcon />}
            aria-label="Query"
            placeholder="method:GET,POST status:5xx latency:>500"
            spellCheck={false}
            autoComplete="off"
            value={text}
            invalid={queryError !== null}
            className="font-mono text-[12.5px]"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyQuery();
              }
            }}
          />
          {queryError && (
            <p role="alert" className="text-[12.5px] text-red-600 dark:text-red-400">
              {queryError}
            </p>
          )}
        </div>
        <p role="status" className="text-[12.5px] text-muted-foreground tabular-nums">
          {countLine}
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="flex items-center justify-center px-5" style={{ minHeight: 220 }}>
          <Empty size="sm" title="No requests yet" description="Requests appear here as your API serves them." />
        </div>
      ) : rows.length === 0 ? (
        <div className={cn("flex items-center justify-center border-t px-5", HAIRLINE)} style={{ minHeight: 220 }}>
          <Empty size="sm" title="No matching requests" description="Nothing in this range passes the filter. Widen the range or clear a filter." />
        </div>
      ) : (
        <div
          ref={scroller}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          onKeyDown={onTableKey}
          className={cn("overflow-auto overscroll-contain border-t", HAIRLINE)}
          style={{ height: tableHeight }}
        >
          <table className="w-full min-w-[420px] table-fixed border-separate border-spacing-0 text-[13px]" aria-rowcount={rows.length + 1} aria-label={`Requests, ${formatCount(inRange.length)} in range`}>
            <thead className="sticky top-0 z-10">
              <tr aria-rowindex={1}>
                <th scope="col" className="hidden h-8 w-[92px] bg-card px-3 text-left text-[11.5px] font-medium text-muted-foreground first:pl-5 last:pr-5 sm:table-cell">Time</th>
                <th scope="col" className="h-8 w-[60px] bg-card px-3 text-left text-[11.5px] font-medium text-muted-foreground first:pl-5 last:pr-5">Method</th>
                <th scope="col" className="h-8 bg-card px-3 text-left text-[11.5px] font-medium text-muted-foreground first:pl-5 last:pr-5">Path</th>
                <th scope="col" className="h-8 w-[64px] bg-card px-3 text-left text-[11.5px] font-medium text-muted-foreground first:pl-5 last:pr-5">Status</th>
                <th scope="col" className="h-8 w-[88px] bg-card px-3 text-right text-[11.5px] font-medium text-muted-foreground first:pl-5 last:pr-5">Latency</th>
              </tr>
            </thead>
            <tbody>
              {first > 0 && (
                <tr aria-hidden="true">
                  <td colSpan={5} style={{ height: first * ROW_H, padding: 0 }} />
                </tr>
              )}
              {rows.slice(first, last).map((log, k) => {
                const i = first + k;
                const td = cn("h-8 truncate border-t px-3 first:pl-5 last:pr-5", HAIRLINE);
                return (
                  <tr
                    key={log.id}
                    data-i={i}
                    aria-rowindex={i + 2}
                    aria-selected={selected === log.id}
                    tabIndex={i === focusRow ? 0 : -1}
                    onClick={() => {
                      setFocusRow(i);
                      setSelected(log.id);
                    }}
                    onFocus={() => setFocusRow(i)}
                    className="cursor-pointer transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.04] focus-visible:bg-foreground/[0.05] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-selected:bg-foreground/[0.06]"
                  >
                    <td className={cn(td, "hidden font-mono text-[12px] text-muted-foreground tabular-nums sm:table-cell")}>{hhmmss(log.at)}</td>
                    <td className={cn(td, "font-mono text-[12px] font-medium")}>{log.method}</td>
                    <td className={cn(td, "font-mono text-[12.5px]")} title={log.path}>
                      {log.path}
                    </td>
                    <td className={td}>
                      <Badge size="sm" tone={statusTone(log.status)} className="font-mono tabular-nums">
                        {log.status}
                      </Badge>
                    </td>
                    <td className={cn(td, "text-right tabular-nums", log.latencyMs >= 500 ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>{formatLatency(log.latencyMs)}</td>
                  </tr>
                );
              })}
              {last < rows.length && (
                <tr aria-hidden="true">
                  <td colSpan={5} style={{ height: (rows.length - last) * ROW_H, padding: 0 }} />
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <LogSheet log={current} origin={origin} onReplay={onReplay} onClose={() => setSelected(null)} />
    </section>
  );
}

/* ── Sheet ── */

type ReplayState = { phase: "idle" } | { phase: "running" } | { phase: "done"; message: string } | { phase: "failed"; message: string };

function LogSheet({ log, origin, onReplay, onClose }: { log: RequestLog | null; origin: string; onReplay?: RequestLogsProps["onReplay"]; onClose: () => void }) {
  // Keep the last log while the sheet slides out.
  const [shown, setShown] = useState<RequestLog | null>(log);
  if (log && log !== shown) setShown(log);
  const item = log ?? shown;

  const [replay, setReplay] = useState<ReplayState>({ phase: "idle" });
  const [copied, setCopied] = useState(false);
  const ctrl = useRef<AbortController | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const cancel = useCallback(() => {
    ctrl.current?.abort();
    ctrl.current = null;
  }, []);
  // Another log, a closed sheet or an unmount drops the replay in flight. The abort runs in the same commit as the
  // reset, so an answer that lands right then cannot show under the next log.
  const logId = log?.id;
  const [replayFor, setReplayFor] = useState(logId);
  if (logId !== replayFor) {
    setReplayFor(logId);
    setReplay({ phase: "idle" });
    setCopied(false);
  }
  useLayoutEffect(() => cancel(), [logId, cancel]);
  useEffect(
    () => () => {
      cancel();
      clearTimeout(copyTimer.current);
    },
    [cancel],
  );

  const run = async () => {
    if (!item || !onReplay) return;
    cancel();
    const mine = new AbortController();
    ctrl.current = mine;
    setReplay({ phase: "running" });
    try {
      const res = await onReplay(item, mine.signal);
      if (mine.signal.aborted) return;
      const parts = [res?.statusCode !== undefined ? String(res.statusCode) : null, res?.latencyMs !== undefined ? `in ${formatLatency(res.latencyMs)}` : null].filter(Boolean).join(" ");
      setReplay({ phase: "done", message: parts ? `Replayed: ${parts}` : "Replayed" });
    } catch (err) {
      if (mine.signal.aborted) return;
      setReplay({ phase: "failed", message: err instanceof Error ? err.message : "The replay failed." });
    } finally {
      if (ctrl.current === mine) ctrl.current = null;
    }
  };
  const cancelClick = () => {
    cancel();
    setReplay({ phase: "idle" });
  };
  const copy = async () => {
    if (!item) return;
    try {
      await navigator.clipboard.writeText(toCurl(item, origin));
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const bytes = item ? sizeText(item.bytes) : null;

  return (
    <Sheet
      open={log !== null}
      onOpenChange={(open) => !open && onClose()}
      title={item ? <span className="font-mono text-[14px]">{item.method} {item.path}</span> : "Request"}
      description={item ? `${fullTime(item.at)}${item.release ? ` · served by ${item.release}` : ""}` : undefined}
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          {onReplay && (
            <>
              <Button size="sm" loading={replay.phase === "running"} icon={replay.phase === "running" ? undefined : <Glyph d="M2.8 8a5.2 5.2 0 1 0 1.6-3.7M2.5 2.5v2.4h2.4" />} onClick={run}>
                {replay.phase === "running" ? "Replaying" : replay.phase === "idle" ? "Replay" : "Replay again"}
              </Button>
              {replay.phase === "running" && (
                <Button variant="ghost" size="sm" onClick={cancelClick}>
                  Cancel
                </Button>
              )}
            </>
          )}
          <Button variant="secondary" size="sm" icon={<Glyph d="M5.5 5.5h6v8h-6zM3.5 10.5v-8h6" />} onClick={copy}>
            {copied ? "Copied" : "Copy as cURL"}
          </Button>
          <span role="status" className={cn("ml-auto min-w-0 text-[12.5px] tabular-nums", replay.phase === "failed" ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
            {replay.phase === "done" || replay.phase === "failed" ? replay.message : ""}
          </span>
        </div>
      }
    >
      {item && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-muted-foreground tabular-nums">
            <Badge size="sm" tone={statusTone(item.status)} className="font-mono tabular-nums">
              {item.status}
            </Badge>
            <span>{formatLatency(item.latencyMs)}</span>
            {bytes && <span>{bytes}</span>}
          </div>
          <Tabs defaultValue="response" key={item.id}>
            <TabsList aria-label="Request or response">
              <TabsTrigger value="response">Response</TabsTrigger>
              <TabsTrigger value="request">Request</TabsTrigger>
            </TabsList>
            <TabsContent value="response">
              <Exchange kind="Response" headers={item.responseHeaders} body={item.responseBody} />
            </TabsContent>
            <TabsContent value="request">
              <Exchange kind="Request" headers={item.requestHeaders} body={item.requestBody} />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </Sheet>
  );
}

function Exchange({ kind, headers, body }: { kind: "Request" | "Response"; headers?: Record<string, string>; body?: unknown }) {
  const entries = Object.entries(headers ?? {});
  const hasBody = body !== undefined && body !== null && body !== "";
  return (
    <div className="flex flex-col gap-4 pt-3">
      <section aria-label={`${kind} headers`}>
        <h4 className="mb-1 text-[11.5px] font-medium text-muted-foreground">Headers</h4>
        {entries.length ? (
          <dl className="grid grid-cols-[minmax(0,max-content)_minmax(0,1fr)] gap-x-4 gap-y-1.5 py-1 text-[12.5px]" aria-label={`${kind} headers`}>
            {entries.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-mono text-muted-foreground">{k}</dt>
                <dd className="font-mono break-all text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="py-1 text-[12.5px] text-muted-foreground">No headers.</p>
        )}
      </section>
      <section aria-label={`${kind} body`}>
        <h4 className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">Body</h4>
        {!hasBody ? (
          <p className="text-[13px] text-muted-foreground">No body.</p>
        ) : typeof body === "string" ? (
          <CodeBlock code={body} language="text" />
        ) : (
          <JsonInspector bare value={body} label={`${kind} body`} height={280} />
        )}
      </section>
    </div>
  );
}

"use client";
/** @registry name="agent-event-log" type="ui" title="Agent Event Log" description="The raw events between an app and an agent session, newest at the bottom: sent and received arrows, timestamps, repeated deltas folded into one row, errors in red and announced, filters and search, payloads as JSON with copy, and Jump to latest." */
// Adapted from openai/openai-realtime-agents (MIT, © 2025 OpenAI) src/app/components/Events.tsx @94c9e91.

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Json } from "@/lib/some-uiux/json";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";

export type EventDirection = "client" | "server" | "system";

export interface AgentEvent {
  id: string;
  /** e.g. `session.update`, `response.audio.delta`. */
  name: string;
  direction: EventDirection;
  /** ms since epoch. */
  at: number;
  data?: unknown;
  /** Default: the name contains "error", or the payload has an `error` field. */
  error?: boolean;
}

export interface AgentEventLogProps {
  events: AgentEvent[];
  /** Heading. Default "Events". */
  title?: string;
  /** Height of the list in px. Default 360. */
  height?: number;
  /** "clock" (12:04:31.208) or "relative" to the first event (+1.234 s). Default "clock". */
  timeFormat?: "clock" | "relative";
  /** Fold runs of the same event in a row into one "× N" row. Default true. */
  collapseRepeats?: boolean;
  /** Keep the newest event in view until the reader scrolls up. Default true. */
  follow?: boolean;
  /** Shows Clear. */
  onClear?: () => void;
  /** Rows kept on screen; older ones are dropped with a note. Default 1000. */
  limit?: number;
  /** Shown when there are no events. */
  empty?: ReactNode;
  className?: string;
}

interface Run {
  key: string;
  first: AgentEvent;
  last: AgentEvent;
  count: number;
  error: boolean;
}

/** Whether an event is an error: its own flag, else its name or an `error` field in its payload. */
export function isErrorEvent(e: AgentEvent): boolean {
  if (e.error !== undefined) return e.error;
  if (/error/i.test(e.name)) return true;
  const d = e.data as { error?: unknown; response?: { status_details?: { error?: unknown } } } | null | undefined;
  return !!(d && typeof d === "object" && (d.error != null || d.response?.status_details?.error != null));
}

/** Consecutive events with the same name and direction become one run (when `collapse`); errors never merge. */
export function toRuns(events: AgentEvent[], collapse: boolean): Run[] {
  const out: Run[] = [];
  for (const e of events) {
    const error = isErrorEvent(e);
    const prev = out[out.length - 1];
    if (collapse && prev && !error && !prev.error && prev.last.name === e.name && prev.last.direction === e.direction) {
      prev.last = e;
      prev.count++;
    } else out.push({ key: e.id, first: e, last: e, count: 1, error });
  }
  return out;
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
/** 12:04:31.208 in local time. */
export const clockTime = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
};

const DIR: Record<EventDirection, { word: string; ink: string; glyph: ReactNode }> = {
  client: {
    word: "Sent",
    ink: "text-violet-700 dark:text-violet-300",
    glyph: (
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3">
        <path d="M8 3.5 13 11H3l5-7.5Z" fill="currentColor" />
      </svg>
    ),
  },
  server: {
    word: "Received",
    ink: "text-emerald-700 dark:text-emerald-400",
    glyph: (
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3">
        <path d="M8 12.5 3 5h10l-5 7.5Z" fill="currentColor" />
      </svg>
    ),
  },
  system: {
    word: "System",
    ink: "text-muted-foreground",
    glyph: (
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3">
        <circle cx="8" cy="8" r="2.5" fill="currentColor" />
      </svg>
    ),
  },
};

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const SearchGlyph = () => (
  <svg {...S} className="size-3.5 flex-none">
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3.5 3.5" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 4 4 4-4 4" />
  </svg>
);
const DownGlyph = () => (
  <svg {...S} className="size-3.5">
    <path d="M8 3v9.5m-3.75-3.75L8 12.5l3.75-3.75" />
  </svg>
);

function Payload({ run, timeOf }: { run: Run; timeOf: (ms: number) => string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const data = run.last.data;
  return (
    <div className="mr-3 mb-2 ml-[2.875rem] min-w-0 overflow-hidden rounded-[8px] border border-border bg-muted/40 dark:bg-muted/25">
      <div className="flex min-h-8 items-center gap-2 border-b border-border py-0.5 pr-1 pl-3 text-[12px] text-muted-foreground">
        <span className="min-w-0 break-all">
          <span className="font-mono text-foreground">{run.last.name}</span>
          <span aria-hidden="true"> · </span>
          {run.count > 1 ? `last of ${run.count}, ${timeOf(run.first.at)} – ${timeOf(run.last.at)}` : "payload"}
        </span>
        {data !== undefined && (
          <button
            type="button"
            onClick={async () => {
              try {
                await writeClipboard(typeof data === "string" ? data : JSON.stringify(data, null, 2));
              } catch {
                return;
              }
              setCopied(true);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setCopied(false), 1600);
            }}
            className={cn("ml-auto inline-flex h-6 min-w-[3.25rem] cursor-pointer items-center justify-center rounded-[6px] px-1.5 text-[12px] font-medium hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:h-8", focusRing)}
            aria-label={copied ? "Payload copied" : `Copy ${run.last.name} payload`}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      <pre dir="ltr" tabIndex={0} aria-label={`${run.last.name} payload`} className={cn("m-0 max-h-64 overflow-auto px-3 py-2 font-mono text-[12px] leading-[1.6] whitespace-pre-wrap break-words text-foreground", focusRing, "focus-visible:-outline-offset-2")}>
        {data === undefined ? <span className="text-muted-foreground">No payload</span> : <Json value={data} />}
      </pre>
    </div>
  );
}

const never = () => () => {};

/** The newest event that is an error. */
function lastErrorOf(events: AgentEvent[]): AgentEvent | undefined {
  for (let i = events.length - 1; i >= 0; i--) if (isErrorEvent(events[i]!)) return events[i];
}

/** A raw event log for an agent session. It only shows events; your client pushes them in as they happen. */
export function AgentEventLog({ events, title = "Events", height = 360, timeFormat = "clock", collapseRepeats = true, follow = true, onClear, limit = 1000, empty, className }: AgentEventLogProps) {
  const [dir, setDir] = useState<"all" | EventDirection>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const listRef = useRef<HTMLDivElement>(null);
  const stuck = useRef(true);
  const [away, setAway] = useState(false);
  const searchId = useId();

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => events.filter((e) => (dir === "all" || e.direction === dir) && (!q || e.name.toLowerCase().includes(q))), [events, dir, q]);
  const allRuns = useMemo(() => toRuns(filtered, collapseRepeats), [filtered, collapseRepeats]);
  const runs = allRuns.length > limit ? allRuns.slice(-limit) : allRuns;
  const dropped = allRuns.length - runs.length;
  const errors = events.filter(isErrorEvent).length;
  const t0 = events[0]?.at ?? 0;
  // Clock times are local, so the server (another time zone) prints none and the browser fills them in.
  const mounted = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const timeOf = (ms: number) => (timeFormat === "relative" ? `+${((ms - t0) / 1000).toFixed(3)} s` : mounted ? clockTime(ms) : "");
  const tailCount = runs[runs.length - 1]?.count ?? 0;

  // Unread count while the reader is scrolled away from the newest event.
  const [seen, setSeen] = useState(runs.length);
  if (follow && !away && seen !== runs.length) setSeen(runs.length);
  const fresh = Math.max(0, runs.length - seen);
  useEffect(() => {
    const el = listRef.current;
    if (el && follow && stuck.current) el.scrollTop = el.scrollHeight;
  }, [runs.length, follow, tailCount]);

  // Errors are announced; the stream is not.
  const [live, setLive] = useState("");
  const newestError = lastErrorOf(events);
  // An error that is already there at first is on screen, not news.
  const [heard, setHeard] = useState(newestError?.id);
  if (newestError && newestError.id !== heard) {
    setHeard(newestError.id);
    setLive(`Error event: ${newestError.name}`);
  }

  const toBottom = () => {
    const el = listRef.current;
    if (!el) return;
    stuck.current = true;
    setAway(false);
    // Instant: a smooth scroll would be overtaken by rows that keep arriving and stop short of the end.
    el.scrollTop = el.scrollHeight;
    setSeen(runs.length);
  };

  return (
    <section data-slot="agent-event-log" aria-label={title} className={cn("@container flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <header className="flex flex-col gap-2 border-b border-border bg-muted/40 px-3 py-2.5 @[30rem]:px-4">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="m-0 text-[13.5px] font-semibold">{title}</h3>
            <p className="m-0 mt-0.5 text-[12.5px] text-muted-foreground tabular-nums">
              {events.length} {events.length === 1 ? "event" : "events"}
              {errors > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-red-700 dark:text-red-400">{errors === 1 ? "1 error" : `${errors} errors`}</span>
                </>
              )}
            </p>
          </div>
          {onClear && events.length > 0 && (
            <button type="button" onClick={onClear} className={cn("inline-flex h-7 flex-none cursor-pointer items-center rounded-[8px] px-2 text-[12.5px] font-medium text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:h-9", focusRing)}>
              Clear
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            aria-label="Direction"
            size="sm"
            value={dir}
            onValueChange={(v) => setDir(v as typeof dir)}
            options={[
              { value: "all", label: "All" },
              { value: "client", label: "Sent" },
              { value: "server", label: "Received" },
            ]}
          />
          <label htmlFor={searchId} className="sr-only">
            Filter events by name
          </label>
          <div className="flex h-8 min-w-[10rem] flex-1 items-center gap-2 rounded-[8px] border border-border bg-background px-2.5 text-muted-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring focus-within:outline-solid pointer-coarse:h-10">
            <SearchGlyph />
            <input id={searchId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by name" autoComplete="off" spellCheck={false} className="h-full min-w-0 flex-1 bg-transparent font-mono text-[12.5px] text-foreground outline-none [&::-webkit-search-cancel-button]:hidden placeholder:font-sans placeholder:text-muted-foreground" />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear filter" className={cn("-mr-1 inline-flex size-6 flex-none cursor-pointer items-center justify-center rounded-[6px] text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:size-8", focusRing)}>
                <svg {...S} className="size-3.5">
                  <path d="m4.5 4.5 7 7m0-7-7 7" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </header>
      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
      <div className="relative">
        <div
          ref={listRef}
          style={{ height }}
          onScroll={(e) => {
            const el = e.currentTarget;
            const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
            stuck.current = atEnd;
            setAway(!atEnd);
            if (atEnd) setSeen(runs.length);
          }}
          className="overflow-y-auto overscroll-contain"
        >
          {events.length === 0 ? (
            <p className="m-0 px-4 py-10 text-center text-[13.5px] text-muted-foreground">{empty ?? "No events yet."}</p>
          ) : runs.length === 0 ? (
            <p className="m-0 px-4 py-10 text-center text-[13.5px] text-muted-foreground">No events match.</p>
          ) : (
            <>
              {dropped > 0 && <p className="m-0 border-b border-border px-4 py-2 text-center text-[12px] text-muted-foreground">{dropped} older rows not shown</p>}
              <ol aria-label={`${title}, oldest first`} className="m-0 list-none divide-y divide-border/70 p-0">
                {runs.map((r) => {
                  const d = DIR[r.last.direction];
                  const isOpen = open.has(r.key);
                  return (
                    <li key={r.key} className={cn(r.error && "bg-red-500/[0.05] dark:bg-red-400/[0.07]")}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpen((s) => {
                            const n = new Set(s);
                            if (!n.delete(r.key)) n.add(r.key);
                            return n;
                          })
                        }
                        className={cn("flex min-h-8 w-full cursor-pointer items-center gap-2 px-3 py-1 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.03] pointer-coarse:min-h-10", focusRing, "focus-visible:-outline-offset-2")}
                      >
                        <Chevron open={isOpen} />
                        <span className={cn("flex w-3 flex-none justify-center", d.ink)} title={d.word}>
                          {d.glyph}
                        </span>
                        <span className="sr-only">{d.word}: </span>
                        <span title={r.last.name} className={cn("min-w-0 flex-1 font-mono text-[12.5px] break-all @[30rem]:truncate", r.error ? "font-medium text-red-700 dark:text-red-300" : "text-foreground")}>
                          {r.last.name}
                          {r.error && <span className="sr-only">, error</span>}
                        </span>
                        {r.count > 1 && <span className="flex-none rounded-full bg-foreground/[0.06] px-1.5 font-mono text-[11px] leading-[18px] text-muted-foreground tabular-nums">×{r.count}</span>}
                        <time dateTime={new Date(r.last.at).toISOString()} className="flex-none font-mono text-[11.5px] text-muted-foreground tabular-nums">
                          {timeOf(r.last.at)}
                        </time>
                      </button>
                      {isOpen && <Payload run={r} timeOf={timeOf} />}
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>
        {away && runs.length > 0 && (
          <button type="button" onClick={toBottom} className={cn("absolute bottom-3 left-1/2 inline-flex h-7 -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-popover px-3 text-[12.5px] font-medium text-popover-foreground shadow-[0_4px_14px_rgb(0_0_0/0.12)] hover:bg-muted pointer-coarse:h-9", focusRing)}>
            <DownGlyph />
            {fresh > 0 ? `${fresh} new` : "Jump to latest"}
          </button>
        )}
      </div>
    </section>
  );
}

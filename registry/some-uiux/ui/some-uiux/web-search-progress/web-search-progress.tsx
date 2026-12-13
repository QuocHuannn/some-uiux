"use client";
/** @registry name="web-search-progress" type="ui" title="Web Search Progress" description="What a search-backed answer is doing while it looks things up: the queries it runs, a live count of sources found and read, each source as it arrives with a monogram instead of a favicon, then a one-line summary that folds open." */
/*
 * Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/web-search.tsx @ec26e44,
 * and ItzCrazyKns/Vane (MIT, © 2026 ItzCrazyKns) src/components/AssistantSteps.tsx @81b04e8 (query chips, found / reading steps, fold when done).
 */

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type SearchPhase = "searching" | "reading" | "done";
export type SearchSourceStatus = "found" | "reading" | "read" | "skipped";

export interface SearchQuery {
  id: string;
  text: string;
  /** Results it returned, once it has. */
  results?: number;
}

export interface SearchSource {
  id: string;
  title: string;
  url: string;
  status: SearchSourceStatus;
  /** Why it was skipped ("paywall", "duplicate"). */
  note?: string;
}

export interface WebSearchProgressProps {
  phase: SearchPhase;
  queries: SearchQuery[];
  sources: SearchSource[];
  /** How long the search took (ms), shown once it is done. */
  elapsedMs?: number;
  /** Open while working, folded when done (uncontrolled default). */
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Sources listed before "Show all". Default 6. */
  visible?: number;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  search: (
    <svg {...svg}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </svg>
  ),
  globe: (
    <svg {...svg}>
      <circle cx="8" cy="8" r="6" />
      <path d="M2 8h12M8 2c1.8 1.7 2.6 3.7 2.6 6S9.8 12.3 8 14M8 2C6.2 3.7 5.4 5.7 5.4 8s.8 4.3 2.6 6" />
    </svg>
  ),
  chevron: (
    <svg {...svg}>
      <path d="M6 4l4 4-4 4" />
    </svg>
  ),
  check: (
    <svg {...svg}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
  skip: (
    <svg {...svg}>
      <path d="M4 8h8" />
    </svg>
  ),
};

/** "docs.example.com" from a URL, without "www.". */
export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Text with a light band sweeping across it while `on` (su-shimmer; hidden with reduced motion). */
function Shimmer({ children, on }: { children: ReactNode; on: boolean }) {
  return (
    <span className="relative inline-block max-w-full min-w-0 overflow-hidden truncate align-bottom">
      {children}
      {on && <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-linear-to-r from-transparent via-[color-mix(in_srgb,var(--card)_70%,transparent)] to-transparent animate-[su-shimmer_1.8s_ease-in-out_infinite] motion-reduce:hidden" />}
    </span>
  );
}

function StatusMark({ status }: { status: SearchSourceStatus }) {
  if (status === "read") return <span className="grid size-4 flex-none place-items-center text-emerald-600 dark:text-emerald-400 [&>svg]:size-3.5">{I.check}</span>;
  if (status === "skipped") return <span className="grid size-4 flex-none place-items-center text-muted-foreground [&>svg]:size-3.5">{I.skip}</span>;
  if (status === "reading") return <span className="grid size-4 flex-none place-items-center"><span className="size-1.5 rounded-full bg-[color:var(--su-accent,var(--primary))] motion-safe:animate-[su-breathe-dot_1.2s_ease-in-out_infinite]" /></span>;
  return <span className="grid size-4 flex-none place-items-center"><span className="size-1.5 rounded-full bg-muted-foreground/40" /></span>;
}

const STATUS_TEXT: Record<SearchSourceStatus, string> = { found: "found", reading: "reading", read: "read", skipped: "skipped" };

/**
 * A collapsible search step for a chat reply. The header says what is happening now ("Searching 3 queries",
 * "Reading 4 of 11 sources", "Read 7 sources · 9s"); open, it shows the query chips and each source with its
 * status. Only phase changes are announced, not every source.
 */
export function WebSearchProgress({ phase, queries, sources, elapsedMs, defaultOpen, open: openProp, onOpenChange, visible = 6, className }: WebSearchProgressProps) {
  const [inner, setInner] = useState(defaultOpen ?? phase !== "done");
  const [lastPhase, setLastPhase] = useState(phase);
  const [all, setAll] = useState(false);
  // Uncontrolled: fold once the search is done, as the answer starts; open again when a new search starts.
  if (phase !== lastPhase) {
    setLastPhase(phase);
    if (openProp === undefined && phase === "done") setInner(false);
    if (lastPhase === "done") {
      setAll(false);
      if (openProp === undefined) setInner(true);
    }
  }
  const open = openProp ?? inner;
  const setOpen = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
  };
  const panelId = useId();

  const read = sources.filter((s) => s.status === "read").length;
  const considered = sources.filter((s) => s.status !== "skipped").length;
  const working = phase !== "done";
  const headline =
    phase === "searching"
      ? `Searching ${plural(queries.length, "query", "queries")}`
      : phase === "reading"
        ? `Reading ${read} of ${plural(considered, "source")}`
        : sources.length === 0
          ? "No sources found"
          : `Read ${plural(read, "source")}`;
  const meta = phase === "done" ? [plural(queries.length, "query", "queries"), elapsedMs !== undefined ? `${Math.max(1, Math.round(elapsedMs / 1000))}s` : null].filter(Boolean).join(" · ") : sources.length > 0 ? `${sources.length} found` : null;
  const shown = all ? sources : sources.slice(0, visible);

  return (
    <div data-slot="web-search-progress" data-phase={phase} className={cn("w-full text-[13px]", className)}>
      <span role="status" className="sr-only">
        {phase === "searching" ? "Searching the web" : phase === "reading" ? "Reading sources" : `Search done. ${headline}.`}
      </span>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="group -mx-1.5 flex h-8 max-w-[calc(100%+0.75rem)] min-w-0 items-center gap-2 rounded-lg px-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="grid size-4 flex-none place-items-center [&>svg]:size-3.5">{working ? I.search : I.globe}</span>
        <span className="min-w-0 truncate font-medium text-foreground/85">
          <Shimmer on={working}>{headline}</Shimmer>
        </span>
        {meta && <span className="flex-none font-mono text-[11.5px] tabular-nums">{meta}</span>}
        <span className={cn("grid size-4 flex-none place-items-center transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none [&>svg]:size-3", open && "rotate-90")}>{I.chevron}</span>
      </button>

      <div id={panelId} className={cn("grid transition-[grid-template-rows] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")} inert={!open}>
        <div className="min-h-0 overflow-hidden">
          <div className="ml-2 flex flex-col gap-2.5 border-l border-border py-2 pl-4">
            {queries.length > 0 && (
              <ul aria-label="Queries" className="flex flex-wrap gap-1.5">
                {queries.map((q) => (
                  <li key={q.id} className="inline-flex h-6 max-w-full min-w-0 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[12px] text-foreground/80 animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]">
                    <span className="flex-none text-muted-foreground [&>svg]:size-3">{I.search}</span>
                    <span className="truncate">{q.text}</span>
                    {q.results !== undefined && <span className="flex-none font-mono text-[11px] text-muted-foreground tabular-nums">{q.results}</span>}
                  </li>
                ))}
              </ul>
            )}
            {sources.length > 0 ? (
              <ol aria-label="Sources" className="-mx-2 flex flex-col">
                {shown.map((s) => {
                  const domain = domainOf(s.url);
                  return (
                    <li key={s.id} className="animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]">
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className={cn("flex min-h-8 min-w-0 items-center gap-2.5 rounded-lg px-2 py-1 transition-colors hover:bg-muted/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", s.status === "skipped" && "opacity-60")}
                      >
                        <span aria-hidden className="grid size-4 flex-none place-items-center rounded-[4px] bg-muted text-[9px] font-semibold text-muted-foreground uppercase">
                          {domain.charAt(0)}
                        </span>
                        <span className={cn("min-w-0 flex-1 truncate text-foreground/90", s.status === "skipped" && "line-through decoration-muted-foreground/60")}>{s.title}</span>
                        <span className="hidden max-w-[40%] flex-none truncate font-mono text-[11.5px] text-muted-foreground min-[440px]:inline">{s.note && s.status === "skipped" ? s.note : domain}</span>
                        <StatusMark status={s.status} />
                        <span className="sr-only">{`, ${domain}, ${STATUS_TEXT[s.status]}${s.note ? ` (${s.note})` : ""}, opens in a new tab`}</span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-muted-foreground">{working ? "Waiting for results…" : "The search returned nothing to read."}</p>
            )}
            {sources.length > visible && (
              <button type="button" onClick={() => setAll(!all)} className="w-fit rounded-[5px] px-0.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                {all ? "Show fewer" : `Show all ${sources.length}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default WebSearchProgress;

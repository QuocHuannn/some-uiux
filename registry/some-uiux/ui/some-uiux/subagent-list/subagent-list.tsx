"use client";
/** @registry name="subagent-list" type="ui" title="Subagent List" description="The helpers an agent started, as a flat list in the thread: what each is doing now, a progress bar, its time and tokens, Stop and Retry, and the lead agent waiting to merge their results." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/subagent-list.tsx @ec26e44;
// the folded header that counts stopped and failed helpers follows thread.aui.tsx @ac15104.

import { useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";

export type SubagentStatus = "queued" | "running" | "done" | "failed" | "stopped";

export interface Subagent {
  id: string;
  name: string;
  /** Shown small on the right: "Model S", "fast-2". */
  model?: string;
  status: SubagentStatus;
  /** 0 to 1. Without it a running agent shows a moving bar instead of a fill. */
  progress?: number;
  /** What it is doing right now: "Reading billing/invoice.ts". Shown while running. */
  activity?: ReactNode;
  /** The job it was given. Shown when the row is open. */
  task?: ReactNode;
  /** What it came back with (done) or why it stopped (failed, stopped). */
  result?: ReactNode;
  elapsedMs?: number;
  tokens?: number;
  /** In dollars. */
  cost?: number;
}

export interface SubagentListProps {
  agents: Subagent[];
  /** The agent that waits for the others and merges what they found. Shown under the list. */
  lead?: { name: string; model?: string; status: "waiting" | "running" | "done"; note?: ReactNode };
  title?: ReactNode;
  /** Stop a running or queued agent. Shows a Stop button on those rows. */
  onStop?: (id: string) => void;
  /** Run a failed or stopped agent again. Shows Retry on those rows. */
  onRetry?: (id: string) => void;
  /** Rows open at first. */
  defaultOpen?: string[];
  /**
   * The header folds the whole list away, keeping its counts; stopped and failed helpers are counted there in their
   * colours, so a problem shows while the list is folded. Default false.
   */
  collapsible?: boolean;
  /** Folded at first (collapsible only). Default false. */
  defaultCollapsed?: boolean;
  /** Controlled fold state (collapsible only). */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
}

const LABEL: Record<SubagentStatus, string> = { queued: "Queued", running: "Running", done: "Done", failed: "Failed", stopped: "Stopped" };

/** "8s", "1m 04s", "1h 02m". */
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

/** "940", "12.4k", "1.2M". */
export function formatTokens(n: number): string {
  if (n < 1000) return String(Math.round(n));
  // Below 999,500 so a value that rounds to 1000k is written 1M instead.
  if (n < 999_500) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

const money = (n: number) => (n > 0 && n < 0.01 ? "<$0.01" : `$${n.toFixed(2)}`);

function StatusGlyph({ status }: { status: SubagentStatus | "waiting" }) {
  const base = "size-4 shrink-0";
  if (status === "running")
    return (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn(base, "animate-spin text-foreground/70 motion-reduce:animate-none")}>
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.8" />
        <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  if (status === "done")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className={cn(base, "text-emerald-600 dark:text-emerald-400")}>
        <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.14" />
        <path d="M5 8.2l2 2 4-4.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (status === "failed")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className={cn(base, "text-red-600 dark:text-red-400")}>
        <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.14" />
        <path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  if (status === "stopped")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className={cn(base, "text-muted-foreground")}>
        <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <rect x="5.75" y="5.75" width="4.5" height="4.5" rx="0.8" fill="currentColor" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn(base, "text-muted-foreground")}>
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.4 2.2" />
    </svg>
  );
}

function Bar({ label, status, progress }: { label: string; status: SubagentStatus | "waiting"; progress?: number }) {
  const moving = (status === "running" && progress === undefined) || status === "waiting";
  const pct = status === "done" ? 100 : Math.round(Math.min(1, Math.max(0, progress ?? 0)) * 100);
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={moving ? undefined : pct}
      aria-valuetext={moving ? "In progress" : `${pct}%`}
      className="relative block h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.07] forced-colors:outline forced-colors:outline-1"
    >
      {moving ? (
        <span className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-foreground/45 animate-[su-subagent-sweep_1.6s_var(--su-ease-inout,ease-in-out)_infinite] motion-reduce:w-full motion-reduce:animate-none motion-reduce:bg-foreground/20" />
      ) : (
        <span
          className={cn(
            "block h-full origin-left rounded-full transition-transform duration-700 ease-(--su-ease-out) motion-reduce:transition-none forced-color-adjust-none",
            status === "done" ? "bg-emerald-500/80" : status === "failed" ? "bg-red-500/80" : status === "stopped" ? "bg-muted-foreground/50" : "bg-foreground/60",
          )}
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      )}
    </span>
  );
}

/** Stop and Retry share one slot; when the next status has no button there, the row's own toggle keeps the focus. */
function focusRowToggle(button: HTMLElement) {
  button.parentElement?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
}

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="M6 3.5L10.5 8 6 12.5" />
  </svg>
);

/**
 * The subagents a lead agent fanned out to, flat and compact for a chat thread. Each row says what the agent is
 * doing now, fills a bar, and shows its clock; a click opens the job it was given and what it came back with.
 * Status is a glyph and a word, never colour alone. The lead sits underneath, waiting until the others finish.
 */
export function SubagentList({ agents, lead, title = "Subagents", onStop, onRetry, defaultOpen = [], collapsible = false, defaultCollapsed = false, collapsed: collapsedProp, onCollapsedChange, className }: SubagentListProps) {
  const uid = useId();
  const [open, setOpen] = useState<string[]>(defaultOpen);
  const [ownCollapsed, setOwnCollapsed] = useState(defaultCollapsed);
  const folded = collapsible && (collapsedProp ?? ownCollapsed);
  const toggle = useRef<HTMLButtonElement>(null);
  const setFolded = (next: boolean) => {
    // A control inside the list that has focus would vanish with it: focus goes to the header button.
    if (next && toggle.current && document.activeElement !== toggle.current && toggle.current.closest("section")?.contains(document.activeElement)) toggle.current.focus();
    if (collapsedProp === undefined) setOwnCollapsed(next);
    onCollapsedChange?.(next);
  };
  const done = agents.filter((a) => a.status === "done").length;
  const failed = agents.filter((a) => a.status === "failed").length;
  const stopped = agents.filter((a) => a.status === "stopped").length;
  const active = agents.filter((a) => a.status === "running" || a.status === "queued").length;
  const tokens = agents.reduce((n, a) => n + (a.tokens ?? 0), 0);
  const cost = agents.reduce((n, a) => n + (a.cost ?? 0), 0);
  const summary = [`${done} of ${agents.length} done`];
  if (failed) summary.push(`${failed} failed`);

  const body = (
    <>
      {agents.length ? (
        <ul className="border-t">
          {agents.map((a) => {
            const isOpen = open.includes(a.id);
            const panel = `${uid}-${a.id}`;
            const canStop = onStop && (a.status === "running" || a.status === "queued");
            const canRetry = onRetry && (a.status === "failed" || a.status === "stopped");
            const line = a.status === "running" ? a.activity : a.status === "queued" ? "Waiting for a free slot" : a.status === "done" ? null : a.result;
            return (
              <li key={a.id} data-status={a.status} className="border-b last:border-b-0">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 px-4 pt-2.5 pb-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panel}
                    onClick={() => setOpen((o) => (o.includes(a.id) ? o.filter((x) => x !== a.id) : [...o, a.id]))}
                    className="flex min-h-6 w-full min-w-0 cursor-pointer items-center gap-2 rounded-md text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                  >
                    <StatusGlyph status={a.status} />
                    <span className={cn("min-w-0 truncate font-medium", (a.status === "queued" || a.status === "stopped") && "text-muted-foreground")}>{a.name}</span>
                    <span className="sr-only">, {LABEL[a.status]}</span>
                    <Chevron open={isOpen} />
                    <span className="ml-auto flex shrink-0 items-center gap-2 pl-1 text-[12px] text-muted-foreground tabular-nums">
                      {a.model ? <span className="hidden font-mono text-[11.5px] min-[420px]:inline">{a.model}</span> : null}
                      {a.elapsedMs !== undefined && a.status !== "queued" ? <span>{formatElapsed(a.elapsedMs)}</span> : null}
                    </span>
                  </button>
                  {canStop ? (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={(e) => {
                        // Without onRetry nothing takes this button's place: focus the row first.
                        if (!onRetry) focusRowToggle(e.currentTarget);
                        onStop(a.id);
                      }}
                      aria-label={`Stop ${a.name}`}
                      className="-my-1 -mr-1.5 text-muted-foreground"
                    >
                      Stop
                    </Button>
                  ) : canRetry ? (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={(e) => {
                        // Without onStop nothing takes this button's place once the helper runs again: focus the row first.
                        if (!onStop) focusRowToggle(e.currentTarget);
                        onRetry(a.id);
                      }}
                      aria-label={`Retry ${a.name}`}
                      className="-my-1 -mr-1.5"
                    >
                      Retry
                    </Button>
                  ) : (
                    <span />
                  )}
                  {line ? <span className={cn("col-span-2 block truncate pl-6 text-[12.5px]", a.status === "failed" ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>{line}</span> : null}
                  <span className="col-span-2 block pl-6">
                    <Bar label={`${a.name} progress`} status={a.status} progress={a.progress} />
                  </span>
                </div>
                <Fold open={isOpen}>
                  <div id={panel} role="region" aria-label={`${a.name} details`} className="grid gap-2 px-4 pb-3 pl-10 text-[12.5px]">
                    {a.task ? (
                      <p>
                        <span className="text-muted-foreground">Task </span>
                        <span className="text-foreground/90">{a.task}</span>
                      </p>
                    ) : null}
                    {a.status === "done" && a.result ? <p className="rounded-lg bg-muted/60 px-2.5 py-2 leading-relaxed text-foreground/90">{a.result}</p> : null}
                    <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-muted-foreground tabular-nums">
                      <span>{LABEL[a.status]}</span>
                      {a.model ? <span className="font-mono text-[11.5px] leading-[18px]">{a.model}</span> : null}
                      {a.tokens !== undefined ? <span>{formatTokens(a.tokens)} tokens</span> : null}
                      {a.cost !== undefined ? <span>{money(a.cost)}</span> : null}
                    </p>
                  </div>
                </Fold>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="border-t px-4 py-6 text-center text-[13px] text-muted-foreground">No subagents started yet.</p>
      )}
      {lead ? (
        <div className="flex flex-col gap-1.5 border-t bg-muted/30 px-4 pt-2.5 pb-3">
          <span className="flex min-w-0 items-center gap-2">
            <StatusGlyph status={lead.status === "waiting" ? "waiting" : lead.status} />
            <span className="min-w-0 truncate font-medium">{lead.name}</span>
            <span className="sr-only">, {lead.status === "waiting" ? "Waiting" : lead.status === "running" ? "Running" : "Done"}</span>
            {lead.model ? <span className="ml-auto hidden shrink-0 font-mono text-[11.5px] text-muted-foreground min-[420px]:inline">{lead.model}</span> : null}
          </span>
          <span className="truncate pl-6 text-[12.5px] text-muted-foreground">{lead.note ?? (lead.status === "waiting" ? (active ? `Waiting for ${active} more` : "Ready to merge") : lead.status === "running" ? "Merging the results" : "Merged")}</span>
          <span className="block pl-6">
            <Bar label={`${lead.name} progress`} status={lead.status === "waiting" ? "waiting" : lead.status} />
          </span>
        </div>
      ) : null}
    </>
  );

  return (
    <section data-slot="subagent-list" aria-labelledby={`${uid}-t`} className={cn("w-full max-w-md overflow-hidden rounded-2xl border bg-card text-[13.5px] text-card-foreground shadow-xs", className)}>
      {collapsible ? (
        <h3 className="text-[14px] leading-snug font-semibold tracking-tight">
          <button
            ref={toggle}
            type="button"
            aria-expanded={!folded}
            aria-controls={folded ? undefined : `${uid}-body`}
            onClick={() => setFolded(!folded)}
            className="flex w-full cursor-pointer flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 pt-3.5 pb-3 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <Chevron open={!folded} />
              <span id={`${uid}-t`} className="min-w-0">
                {title}
              </span>
            </span>
            <span className="ml-auto text-[12.5px] font-normal tracking-normal text-muted-foreground tabular-nums">
              {agents.length ? `${done} of ${agents.length} done` : null}
              {stopped ? (
                <>
                  {" · "}
                  <span className="text-amber-700 dark:text-amber-400">{stopped} stopped</span>
                </>
              ) : null}
              {failed ? (
                <>
                  {" · "}
                  <span className="text-red-600 dark:text-red-400">{failed} failed</span>
                </>
              ) : null}
              {tokens ? ` · ${formatTokens(tokens)} tokens` : ""}
              {cost ? ` · ${money(cost)}` : ""}
            </span>
          </button>
        </h3>
      ) : (
        <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-4 pt-3.5 pb-3">
          <h3 id={`${uid}-t`} className="text-[14px] leading-snug font-semibold tracking-tight">
            {title}
          </h3>
          <p className="text-[12.5px] text-muted-foreground tabular-nums">
            {agents.length ? summary.join(" · ") : null}
            {tokens ? ` · ${formatTokens(tokens)} tokens` : ""}
            {cost ? ` · ${money(cost)}` : ""}
          </p>
        </header>
      )}
      {collapsible ? (
        <Fold open={!folded}>
          <div id={`${uid}-body`}>{body}</div>
        </Fold>
      ) : (
        body
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {agents.length ? summary.join(", ") : ""}
      </span>
    </section>
  );
}

export default SubagentList;

"use client";
/** @registry name="automations" type="ui" title="Automations" description="Scheduled and triggered agent jobs as a managed list: what starts each one, the next run or the event it waits for, the last runs at a glance, Run now and an on/off switch, and a detail sheet with the instructions, the next three runs and the run history." */
// Adapted from All-Hands-AI/OpenHands (MIT, © 2025 OpenHands contributors) src/components/features/automations/{automation-card,automation-run-insights}.tsx @73d5cea
// and danny-avila/LibreChat (MIT, © 2026 LibreChat) client/src/components/Automations/{Row,Activity,RunNow}.tsx @0587a81. Rewritten for some-uiux.

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Switch } from "@/components/ui/some-uiux/switch";

export type AutomationTrigger =
  | { kind: "schedule"; /** "Every weekday at 9:00". */ summary: string; /** Formatted times; three are shown. */ next?: string[]; timezone?: string }
  | { kind: "event"; /** "When an issue is opened in platform". */ summary: string; /** Where the event comes from: "Issue tracker". */ source: string; /** "issue.opened". */ event: string; /** "label is bug". */ filter?: string }
  | { kind: "webhook"; summary: string; /** The endpoint, shown in full in the details. */ url?: string };

export type AutomationRunStatus = "succeeded" | "failed" | "skipped" | "running" | "halted";

export interface AutomationRun {
  id: string;
  /** When it started, formatted: "Today, 9:00", "2 h ago". */
  at: string;
  status: AutomationRunStatus;
  /** "2m 14s". */
  duration?: string;
  /** A word on the result: "Posted 12 rows", "Rate limited". */
  note?: string;
}

export interface Automation {
  id: string;
  name: string;
  /** The instructions the agent runs with. Two lines in the list, in full in the details. */
  prompt: string;
  /** The agent or profile it runs as. */
  agent?: string;
  trigger: AutomationTrigger;
  enabled: boolean;
  /** Newest first. The list shows the last eight as a strip. */
  runs?: AutomationRun[];
  /** Totals for the details: all runs, share that succeeded (0 to 1), average time. */
  stats?: { runs: number; successRate: number; averageDuration: string };
  /** Why it is off when it did not turn itself off: "Turned off after 3 failures in a row". */
  disabledReason?: string;
}

export interface AutomationsProps {
  automations: Automation[];
  onEnabledChange?: (id: string, enabled: boolean) => void;
  /** Shows Run now. A promise keeps the button busy; a rejection shows the reason. */
  onRunNow?: (id: string) => void | Promise<unknown>;
  /** Shows Halt on a running run in the details. */
  onHalt?: (id: string, runId: string) => void;
  /** In the row menu and the details; asks to confirm first. */
  onDelete?: (id: string) => void;
  /** Shows New automation. */
  onCreate?: () => void;
  /** The automation whose details are open. Controlled. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

type Filter = "all" | AutomationTrigger["kind"];

export const RUN_LABEL: Record<AutomationRunStatus, string> = { succeeded: "Succeeded", failed: "Failed", skipped: "Skipped", running: "Running", halted: "Halted" };
const KIND_LABEL: Record<AutomationTrigger["kind"], string> = { schedule: "Schedule", event: "Event", webhook: "Webhook" };

/** What the strip says for the last runs: "Last 8 runs: 6 succeeded, 1 failed, 1 skipped". */
export function runsSummary(runs: AutomationRun[]): string {
  if (!runs.length) return "No runs yet";
  const counts = new Map<AutomationRunStatus, number>();
  for (const r of runs) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
  const parts = (Object.keys(RUN_LABEL) as AutomationRunStatus[]).filter((s) => counts.get(s)).map((s) => `${counts.get(s)} ${RUN_LABEL[s].toLowerCase()}`);
  return `Last ${runs.length === 1 ? "run" : `${runs.length} runs`}: ${parts.join(", ")}`;
}

/** The line under a name: the trigger and, for a schedule that is on, its next run. */
export function triggerLine(a: Pick<Automation, "trigger" | "enabled">): string {
  const t = a.trigger;
  if (t.kind === "schedule") return a.enabled && t.next?.[0] ? `${t.summary} · next ${t.next[0]}` : t.summary;
  return t.summary;
}

const svg = (d: string[], w = 1.5) =>
  function Glyph({ className }: { className?: string }) {
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4", className)}>
        {d.map((p) => (
          <path key={p} d={p} />
        ))}
      </svg>
    );
  };
const ClockIcon = svg(["M8 4.5V8l2.2 1.4", "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12z"]);
const BoltIcon = svg(["M9 1.8L3.5 9H8l-1 5.2L12.5 7H8z"]);
const HookIcon = svg(["M6.2 5.2a2.2 2.2 0 1 1 3.4 1.9L11.4 11", "M4.9 9.4a2.2 2.2 0 1 0 2.2 3.1h4", "M11.3 12.5a2.2 2.2 0 1 0-.9-4.2"]);
const PlayIcon = svg(["M5 3.5v9l7.5-4.5z"]);
const SearchIcon = svg(["M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.4-3.4"]);
const PlusIcon = svg(["M8 3.5v9M3.5 8h9"], 1.6);
const DotsIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3.5" cy="8" r="1.1" />
    <circle cx="8" cy="8" r="1.1" />
    <circle cx="12.5" cy="8" r="1.1" />
  </svg>
);
const KIND_ICON = { schedule: ClockIcon, event: BoltIcon, webhook: HookIcon } as const;

function RunGlyph({ status, className }: { status: AutomationRunStatus; className?: string }) {
  const c = cn("size-3.5 shrink-0", className);
  if (status === "succeeded")
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn(c, "text-emerald-600 dark:text-emerald-400")}>
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    );
  if (status === "failed")
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className={cn(c, "text-red-600 dark:text-red-400")}>
        <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
      </svg>
    );
  if (status === "running")
    return (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn(c, "animate-spin text-sky-600 motion-reduce:animate-none dark:text-sky-400")}>
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.8" />
        <path d="M13.5 8A5.5 5.5 0 0 0 8 2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" className={cn(c, "text-muted-foreground")}>
      {status === "halted" ? <rect x="4.5" y="4.5" width="7" height="7" rx="1.2" /> : <path d="M3.5 8h9" />}
    </svg>
  );
}

const BAR: Record<AutomationRunStatus, string> = {
  succeeded: "h-4 bg-emerald-500/80",
  failed: "h-4 bg-red-500/85",
  skipped: "h-1.5 bg-muted-foreground/40",
  running: "h-4 bg-sky-500/70 animate-pulse motion-reduce:animate-none",
  halted: "h-2.5 bg-muted-foreground/60",
};

/** The last runs as bars, oldest on the left. Height and colour both say the result; the summary is read out. */
function RunStrip({ runs }: { runs: AutomationRun[] }) {
  const last = runs.slice(0, 8).reverse();
  return (
    <span role="img" aria-label={runsSummary(runs.slice(0, 8))} className="flex h-4 w-[60px] items-end gap-[3px]">
      {Array.from({ length: 8 - last.length }, (_, i) => (
        <span key={`e${i}`} className="h-1 w-1 flex-none rounded-full bg-foreground/10" />
      ))}
      {last.map((r) => (
        <span key={r.id} title={`${RUN_LABEL[r.status]}, ${r.at}`} className={cn("w-1 flex-none rounded-full", BAR[r.status])} />
      ))}
    </span>
  );
}

function errorText(e: unknown) {
  return e instanceof Error && e.message ? e.message : "The run could not start. Try again.";
}

function useRunNow(onRunNow: AutomationsProps["onRunNow"], announce: (s: string) => void) {
  const [pending, setPending] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = async (a: Automation) => {
    if (!onRunNow || pending.includes(a.id)) return;
    setErrors((x) => {
      const next = { ...x };
      delete next[a.id];
      return next;
    });
    setPending((p) => [...p, a.id]);
    try {
      await onRunNow(a.id);
      announce(`${a.name} started`);
    } catch (e) {
      setErrors((x) => ({ ...x, [a.id]: errorText(e) }));
      announce(`${a.name} did not start`);
    } finally {
      setPending((p) => p.filter((x) => x !== a.id));
    }
  };
  return { pending, errors, run };
}

/**
 * Agent jobs that run on their own: on a schedule, on an event from a connected tool, or on a webhook. The list
 * reads like a settings page: what starts each job, when it runs next, how its last eight runs went, and Run now
 * beside an on/off switch. Each row opens a sheet with the instructions, the next three runs, totals, and the run
 * history, where a running run can be halted.
 */
export function Automations({
  automations,
  onEnabledChange,
  onRunNow,
  onHalt,
  onDelete,
  onCreate,
  openId,
  defaultOpenId = null,
  onOpenChange,
  title = "Automations",
  description = "Agent jobs that start on a schedule or when something happens.",
  className,
}: AutomationsProps) {
  const uid = useId();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [ownOpen, setOwnOpen] = useState<string | null>(defaultOpenId);
  const [confirm, setConfirm] = useState<Automation | null>(null);
  const [announce, setAnnounce] = useState("");
  const { pending, errors, run } = useRunNow(onRunNow, setAnnounce);
  const current = openId === undefined ? ownOpen : openId;
  const open = automations.find((a) => a.id === current) ?? null;

  const setOpen = (id: string | null) => {
    if (openId === undefined) setOwnOpen(id);
    onOpenChange?.(id);
  };
  const toggle = (a: Automation, on: boolean) => {
    onEnabledChange?.(a.id, on);
    setAnnounce(`${a.name} turned ${on ? "on" : "off"}`);
  };

  const q = query.trim().toLowerCase();
  const shown = automations.filter((a) => (filter === "all" || a.trigger.kind === filter) && (!q || `${a.name} ${a.prompt} ${a.trigger.summary} ${a.agent ?? ""}`.toLowerCase().includes(q)));
  const count = (k: AutomationTrigger["kind"]) => automations.filter((a) => a.trigger.kind === k).length;
  const on = automations.filter((a) => a.enabled).length;
  const failing = automations.filter((a) => a.runs?.[0]?.status === "failed").length;

  return (
    <section aria-labelledby={`${uid}-t`} className={cn("overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="px-4 pt-4 pb-3 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id={`${uid}-t`} className="text-[15px] leading-6 font-semibold tracking-tight">
              {title}
            </h3>
            <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{description}</p>
          </div>
          {onCreate ? (
            <Button size="sm" icon={<PlusIcon />} onClick={onCreate} className="flex-none">
              New<span className="max-sm:sr-only"> automation</span>
            </Button>
          ) : null}
        </div>
        {automations.length ? (
          <>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted-foreground tabular-nums">
              <span>
                {on} of {automations.length} on
              </span>
              {failing ? <span className="text-red-700 dark:text-red-400">{failing} failed last time</span> : null}
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input size="sm" icon={<SearchIcon />} type="search" placeholder="Search automations" aria-label="Search automations" value={query} onChange={(e) => setQuery(e.target.value)} className="sm:max-w-60" />
              <div className="-mx-1 overflow-x-auto px-1 py-0.5 sm:ml-auto">
                <SegmentedControl
                  aria-label="Trigger"
                  size="sm"
                  value={filter}
                  onValueChange={(v) => setFilter(v as Filter)}
                  options={[
                    { value: "all", label: `All ${automations.length}` },
                    { value: "schedule", label: `Scheduled ${count("schedule")}` },
                    { value: "event", label: `Events ${count("event")}` },
                    { value: "webhook", label: `Webhooks ${count("webhook")}` },
                  ]}
                  className="min-w-max"
                />
              </div>
            </div>
          </>
        ) : null}
      </header>

      {!automations.length ? (
        <div className="border-t px-5 py-10 text-center">
          <p className="text-[14px] font-medium">No automations yet</p>
          <p className="mx-auto mt-1 max-w-xs text-[13px] text-muted-foreground">Give an agent a job and a schedule or an event, and it runs without you.</p>
          {onCreate ? (
            <Button variant="secondary" size="sm" icon={<PlusIcon />} className="mt-4" onClick={onCreate}>
              New automation
            </Button>
          ) : null}
        </div>
      ) : !shown.length ? (
        <div role="status" className="border-t px-5 py-10 text-center">
          <p className="text-[14px] font-medium">No automations match</p>
          <p className="mt-1 text-[13px] text-muted-foreground">Try another word or trigger.</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <ul className="border-t">
          {shown.map((a) => {
            const Icon = KIND_ICON[a.trigger.kind];
            const last = a.runs?.[0];
            return (
              <li key={a.id} className={cn("border-b last:border-b-0", !a.enabled && "bg-muted/30")}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-5">
                  <button type="button" onClick={() => setOpen(a.id)} aria-haspopup="dialog" className="flex min-w-0 flex-[1_1_100%] cursor-pointer items-start gap-3 rounded-md text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring focus-visible:outline-solid sm:flex-1">
                    <span className={cn("mt-0.5 grid size-8 flex-none place-items-center rounded-lg border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]", a.enabled ? "text-foreground" : "text-muted-foreground")}>
                      <Icon />
                      <span className="sr-only">{KIND_LABEL[a.trigger.kind]}: </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-[14px] leading-5 font-medium", !a.enabled && "text-muted-foreground")}>{a.name}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] leading-[18px] text-muted-foreground">{triggerLine(a)}</span>
                      {a.agent ? <span className="block truncate text-[12px] leading-[18px] text-muted-foreground">Runs as {a.agent}</span> : null}
                    </span>
                  </button>
                  <div className="ml-11 flex min-w-0 flex-1 items-center gap-3 sm:ml-0 sm:flex-none">
                    <span className="flex w-[176px] min-w-0 flex-col gap-1 max-sm:flex-1">
                      <RunStrip runs={a.runs ?? []} />
                      <span className={cn("flex min-w-0 items-center gap-1 text-[12px] leading-4", last?.status === "failed" ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>
                        {errors[a.id] ? (
                          <span role="alert" className="truncate text-red-700 dark:text-red-400">
                            {errors[a.id]}
                          </span>
                        ) : last ? (
                          <>
                            <RunGlyph status={last.status} className="size-3" />
                            <span className="truncate">
                              {RUN_LABEL[last.status]} · {last.at}
                            </span>
                          </>
                        ) : (
                          <span className="truncate">Never run</span>
                        )}
                      </span>
                    </span>
                    <span className="ml-auto flex flex-none items-center gap-2">
                      {onRunNow ? <Button variant="ghost" size="sm" icon={<PlayIcon />} aria-label={`Run ${a.name} now`} loading={pending.includes(a.id)} disabled={!a.enabled} onClick={() => void run(a)} /> : null}
                      {onEnabledChange ? <Switch checked={a.enabled} onCheckedChange={(v) => toggle(a, v)} aria-label={`${a.name} on`} /> : null}
                      <Menu
                        aria-label={`Actions for ${a.name}`}
                        align="end"
                        trigger={<Button variant="ghost" size="sm" aria-label={`More actions for ${a.name}`} icon={<DotsIcon />} className="text-muted-foreground" />}
                        items={[
                          { id: "a", items: [{ id: "open", label: "Open details" }, ...(onRunNow ? [{ id: "run", label: "Run now", disabled: !a.enabled }] : [])] },
                          ...(onDelete ? [{ id: "b", items: [{ id: "delete", label: "Delete", danger: true }] }] : []),
                        ]}
                        onSelect={(it) => {
                          if (it.id === "open") setOpen(a.id);
                          else if (it.id === "run") void run(a);
                          else if (it.id === "delete") setConfirm(a);
                        }}
                      />
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet
        open={!!open}
        onOpenChange={(v) => !v && setOpen(null)}
        size="lg"
        title={open?.name}
        description={open ? `${KIND_LABEL[open.trigger.kind]}${open.agent ? ` · runs as ${open.agent}` : ""}` : undefined}
        footer={
          open ? (
            <>
              {onDelete ? (
                <Button variant="ghost" onClick={() => setConfirm(open)} className="mr-auto text-red-700 dark:text-red-400">
                  Delete
                </Button>
              ) : null}
              {onRunNow ? (
                <Button icon={<PlayIcon />} loading={pending.includes(open.id)} disabled={!open.enabled} onClick={() => void run(open)}>
                  Run now
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {open ? <Details a={open} onToggle={onEnabledChange ? (v) => toggle(open, v) : undefined} onHalt={onHalt} error={errors[open.id]} /> : null}
      </Sheet>

      {onDelete ? (
        <Dialog
          open={!!confirm}
          onOpenChange={(v) => !v && setConfirm(null)}
          size="sm"
          title={`Delete ${confirm?.name ?? "automation"}?`}
          description="It stops running and its run history goes with it. This cannot be undone."
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  if (confirm) {
                    onDelete(confirm.id);
                    setAnnounce(`${confirm.name} deleted`);
                    if (current === confirm.id) setOpen(null);
                  }
                  setConfirm(null);
                }}
              >
                Delete
              </Button>
            </>
          }
        />
      ) : null}
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </section>
  );
}

const sectionTitle = "text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase";

function Details({ a, onToggle, onHalt, error }: { a: Automation; onToggle?: (on: boolean) => void; onHalt?: AutomationsProps["onHalt"]; error?: string }) {
  const t = a.trigger;
  const runs = a.runs ?? [];
  return (
    <div className="grid gap-5 pb-2 text-[13.5px]">
      <div className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5">
        <span className="min-w-0">
          <span className="block font-medium">{a.enabled ? "On" : "Off"}</span>
          <span className="block text-[12.5px] text-muted-foreground">{a.enabled ? (t.kind === "schedule" ? "Runs on its schedule." : "Runs on every matching event.") : (a.disabledReason ?? "Nothing runs until you turn it on.")}</span>
        </span>
        {onToggle ? <Switch checked={a.enabled} onCheckedChange={onToggle} aria-label={`${a.name} on`} /> : null}
      </div>
      {error ? (
        <p role="alert" className="text-[12.5px] text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}

      <div className="grid gap-1.5">
        <p className={sectionTitle}>Instructions</p>
        <p className="rounded-xl bg-muted/50 px-3 py-2.5 leading-relaxed whitespace-pre-line text-foreground/90">{a.prompt}</p>
      </div>

      <div className="grid gap-1.5">
        <p className={sectionTitle}>Trigger</p>
        <p>{t.summary}</p>
        {t.kind === "schedule" ? (
          <>
            {t.timezone ? <p className="text-[12.5px] text-muted-foreground">{t.timezone}</p> : null}
            {a.enabled && t.next?.length ? (
              <ul className="mt-1 grid gap-0.5 text-[13px] tabular-nums" aria-label="Next runs">
                {t.next.slice(0, 3).map((n) => (
                  <li key={n} className="flex items-center gap-2">
                    <ClockIcon className="size-3.5 text-muted-foreground" />
                    {n}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12.5px] text-muted-foreground">{a.enabled ? "The next run time is not known yet." : "Paused, nothing is scheduled."}</p>
            )}
          </>
        ) : t.kind === "event" ? (
          <dl className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px]">
            <dt className="text-muted-foreground">Source</dt>
            <dd>{t.source}</dd>
            <dt className="text-muted-foreground">Event</dt>
            <dd className="font-mono text-[12.5px]">{t.event}</dd>
            {t.filter ? (
              <>
                <dt className="text-muted-foreground">Only when</dt>
                <dd>{t.filter}</dd>
              </>
            ) : null}
          </dl>
        ) : t.url ? (
          <p className="font-mono text-[12.5px] break-all text-muted-foreground">{t.url}</p>
        ) : null}
      </div>

      {a.stats ? (
        <dl className="grid grid-cols-3 gap-2 rounded-xl border px-3 py-2.5">
          {[
            ["Runs", a.stats.runs.toLocaleString("en-US")],
            ["Succeeded", `${Math.round(a.stats.successRate * 100)}%`],
            ["Average", a.stats.averageDuration],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="truncate text-[12px] text-muted-foreground">{k}</dt>
              <dd className="mt-0.5 truncate font-medium tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="grid gap-1.5">
        <p className={sectionTitle}>Recent runs</p>
        {runs.length ? (
          <ul className="grid">
            {runs.map((r) => (
              <li key={r.id} className="flex items-center gap-2.5 border-t py-2 first:border-t-0">
                <RunGlyph status={r.status} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px]">
                    <span className={cn("font-medium", r.status === "failed" && "text-red-700 dark:text-red-400")}>{RUN_LABEL[r.status]}</span>
                    <span className="text-muted-foreground"> · {r.at}</span>
                  </span>
                  {r.note || r.duration ? <span className="block truncate text-[12.5px] text-muted-foreground tabular-nums">{[r.duration, r.note].filter(Boolean).join(" · ")}</span> : null}
                </span>
                {r.status === "running" && onHalt ? (
                  <Button variant="secondary" size="xs" onClick={() => onHalt(a.id, r.id)} aria-label={`Halt the run that started ${r.at}`}>
                    Halt
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-muted-foreground">No runs yet. Run it now to try it.</p>
        )}
      </div>
    </div>
  );
}

export default Automations;

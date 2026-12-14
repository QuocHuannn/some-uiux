"use client";
/** @registry name="activity-stack" type="ui" title="Activity stack" description="Several live agent activities in one place: a stack of capsules with the newest on top, one open at a time, a +N chip past the first few, and a finished capsule that dims and leaves." */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button } from "@/components/ui/some-uiux/button";
import { ActivityTicks, LiveActivity, formatClock, useElapsed, type ActivityState, type LiveActivityProps } from "@/components/ui/some-uiux/live-activity/live-activity";
import { BudgetRingActivity, BudgetTicksActivity, EtaActivity, HandoffActivity, RunProgressActivity, VoiceActivity, type BudgetRingActivityProps, type BudgetTicksActivityProps, type EtaActivityProps, type HandoffActivityProps, type RunProgressActivityProps, type VoiceActivityProps } from "../agent-activities/agent-activities";

export type OperationState = "queued" | "running" | "cancelling" | "done" | "failed" | "cancelled";
export type DismissReason = "timeout" | "user";

export interface OperationActivityProps extends Omit<LiveActivityProps, "title" | "subtitle" | "trailing" | "state" | "children" | "actions"> {
  title: ReactNode;
  /** The line under the title: a file name, a status. */
  message?: ReactNode;
  state: OperationState;
  /** { done, total } for a known amount, null when the total is not known. */
  progress?: { done: number; total: number } | null;
  /** Shown in red when the operation failed. */
  error?: ReactNode;
  /** Buttons for the state, in place of the defaults (Cancel, Dismiss). */
  actions?: ReactNode;
  /** The user pressed Dismiss ("user"), or the finished capsule left ("timeout"). */
  onDismiss?: (reason: DismissReason) => void;
  /** Overrides whether this counts as finished (dims, then leaves). */
  finished?: boolean;
  startedAt?: Date;
  finishedAt?: Date;
  onCancel?: () => void;
}

const EPOCH = new Date(0);
const OP_STATE: Record<OperationState, ActivityState> = { queued: "idle", running: "busy", cancelling: "busy", done: "finished", failed: "failed", cancelled: "idle" };
const OP_ACCENT: Partial<Record<OperationState, string>> = { cancelling: "var(--color-amber-500)", failed: "var(--color-red-500)", done: "var(--color-emerald-500)", cancelled: "var(--muted-foreground)" };

const Spin = () => (
  <svg viewBox="0 0 16 16" role="status" aria-label="Cancelling" className="size-4 animate-spin text-muted-foreground motion-reduce:animate-none">
    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
    <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** A plain background operation: an import, a sync, an export. */
export function OperationActivity({ title, message, state, progress, error, actions, onDismiss, onCancel, finished, startedAt, finishedAt, defaultExpanded, ...rest }: OperationActivityProps) {
  // The fallback start and end are read after mount: new Date() while rendering would not match the server HTML.
  const over = state === "done" || state === "failed" || state === "cancelled";
  const [mountedAt, setMountedAt] = useState<Date | null>(null);
  const [overAt, setOverAt] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- new Date() is read after mount so the server render matches
    setMountedAt(new Date());
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- new Date() is read after mount so the server render matches
    setOverAt(over ? new Date() : null);
  }, [over]);
  const start = startedAt ?? mountedAt;
  const end = over ? (finishedAt ?? overAt) : undefined;
  const timed = start !== null && end !== null;
  const ms = useElapsed(start ?? EPOCH, state === "running" || state === "cancelling", over ? (end ?? EPOCH) : undefined);
  const known = progress ?? null;
  const done = state === "done" ? (known?.total ?? 0) : state === "queued" ? 0 : (known?.done ?? 0);
  const trailing =
    known ? (
      <span className="inline-flex items-baseline gap-1">
        <AnimatedNumber value={done} />
        <span className="sr-only"> of </span>
        <span aria-hidden="true">/ {known.total.toLocaleString("en-US")}</span>
        {state === "cancelling" && <Spin />}
      </span>
    ) : state === "done" ? (
      "Done"
    ) : state === "failed" ? (
      "Failed"
    ) : (
      <span className="inline-flex items-center gap-1.5">
        {state === "cancelling" && <Spin />}
        {state === "queued" ? "Queued" : state === "cancelled" ? "Cancelled" : "Running"}
      </span>
    );
  const defaults =
    state === "running" || state === "queued" || state === "cancelling" ? (
      <Button size="sm" variant="destructive" className="rounded-full!" disabled={state === "cancelling"} onClick={onCancel}>
        Cancel
      </Button>
    ) : (
      <>
        {state === "failed" && (
          <>
            <Button size="sm" className="rounded-full!">
              Retry
            </Button>
            <Button size="sm" variant="ghost" className="rounded-full!">
              View log
            </Button>
          </>
        )}
        <Button size="sm" variant="ghost" className="rounded-full!" onClick={() => onDismiss?.("user")}>
          Dismiss
        </Button>
      </>
    );
  return (
    <LiveActivity {...rest} defaultExpanded={defaultExpanded} accent={rest.accent ?? OP_ACCENT[state]} dimmed={rest.dimmed ?? (state === "done" || state === "cancelled")} title={title} subtitle={message} trailing={trailing} state={OP_STATE[state]} actions={actions ?? defaults}>
      {known && <ActivityTicks value={known.total > 0 ? done / known.total : 0} color={OP_ACCENT[state] ?? "var(--su-accent, var(--primary))"} label="Progress" />}
      {error && state === "failed" && <p className="text-[13px] text-red-600 dark:text-red-400">{error}</p>}
      <p className="text-[12px] text-muted-foreground tabular-nums">{timed ? formatClock(ms) : ""}</p>
    </LiveActivity>
  );
}

/* ── The stack ── */

type Common = { id: string };
export type ActivityItem =
  | ({ kind: "run" } & Common & RunProgressActivityProps)
  | ({ kind: "eta" } & Common & EtaActivityProps)
  | ({ kind: "budget" } & Common & BudgetTicksActivityProps)
  | ({ kind: "ring" } & Common & BudgetRingActivityProps)
  | ({ kind: "voice" } & Common & VoiceActivityProps)
  | ({ kind: "handoff" } & Common & HandoffActivityProps)
  | ({ kind: "operation" } & Common & OperationActivityProps);

/** Whether an item counts as finished: it dims, then leaves. */
export function isFinished(item: ActivityItem): boolean {
  switch (item.kind) {
    case "run":
      return !!item.finished;
    case "eta":
      return item.etaMinutes <= 0;
    case "operation":
      return item.finished ?? (item.state === "done" || (item.state === "cancelled" && !item.actions));
    default:
      return false;
  }
}

function describe(item: ActivityItem): { title: string; state: string; failed: boolean } {
  const t = (v: unknown, d: string) => (typeof v === "string" ? v : d);
  switch (item.kind) {
    case "run":
      return { title: t(item.title, item.agent), state: item.finished ? "Done" : item.approval ? "Needs you" : "Running", failed: false };
    case "eta":
      return { title: t(item.title, item.agent), state: item.etaMinutes <= 0 ? "Done" : "Running", failed: false };
    case "budget":
      return { title: t(item.title, item.agent), state: item.used > item.budget ? "Over budget" : "Running", failed: item.used > item.budget };
    case "ring":
      return { title: t(item.title, item.agent), state: item.left <= 0 ? "Out of budget" : "Running", failed: item.left <= 0 };
    case "voice":
      return { title: t(item.title, item.agent), state: item.mode === "idle" ? "On hold" : item.mode === "speaking" ? "Speaking" : "Listening", failed: false };
    case "handoff":
      return { title: `Handoff to ${item.to}`, state: "Waiting", failed: false };
    case "operation":
      return { title: t(item.title, "Operation"), state: item.state[0].toUpperCase() + item.state.slice(1), failed: item.state === "failed" };
  }
}

export interface ActivityStackProps {
  /** Newest first. */
  items: readonly ActivityItem[];
  /** How many show before the +N chip. Default 3. */
  max?: number;
  expandedId?: string | null;
  defaultExpandedId?: string | null;
  onExpandedChange?: (id: string | null) => void;
  /** The surface of every capsule. */
  tone?: LiveActivityProps["tone"];
  /** A finished item dims, then onDismiss(id) fires after this long. 0 turns it off. Default 4000. */
  dismissAfterMs?: number;
  onDismiss?: (id: string) => void;
  /** The accessible name of the list. Default "Agent activities". */
  label?: string;
  /** Hold every dismiss timer while a capsule is open, hovered or focused. Default true. */
  pauseOnInteract?: boolean;
  /** Say "title: state" in a live region when an item arrives or changes state. Default false. */
  announce?: boolean;
  className?: string;
}

function Capsule({ item, open, onOpen, tone, dim, pulse }: { item: ActivityItem; open: boolean; onOpen: (open: boolean) => void; tone: ActivityStackProps["tone"]; dim: boolean; pulse: boolean }) {
  const { id: _id, kind: _kind, ...rest } = item as ActivityItem & { id: string; kind: string };
  void _id;
  void _kind;
  const shared = { tone, dimmed: dim, pulse, expanded: open, onExpandedChange: onOpen, className: "max-w-none" } as const;
  switch (item.kind) {
    case "run":
      return <RunProgressActivity {...(rest as RunProgressActivityProps)} {...shared} />;
    case "eta":
      return <EtaActivity {...(rest as EtaActivityProps)} {...shared} />;
    case "budget":
      return <BudgetTicksActivity {...(rest as BudgetTicksActivityProps)} {...shared} />;
    case "ring":
      return <BudgetRingActivity {...(rest as BudgetRingActivityProps)} tone={tone} dimmed={dim} pulse={pulse} className="max-w-none" />;
    case "voice":
      return <VoiceActivity {...(rest as VoiceActivityProps)} tone={tone} dimmed={dim} pulse={pulse} className="max-w-none" />;
    case "handoff":
      return <HandoffActivity {...(rest as HandoffActivityProps)} {...shared} />;
    case "operation":
      return <OperationActivity {...(rest as OperationActivityProps)} {...shared} />;
  }
}

/** Several live agent activities: newest on top, one open at a time, a +N chip past the first few, a finished one dims then leaves. */
export function ActivityStack({ items, max = 3, expandedId: expandedProp, defaultExpandedId = null, onExpandedChange, tone = "auto", dismissAfterMs = 4000, onDismiss, label = "Agent activities", pauseOnInteract = true, announce = false, className }: ActivityStackProps) {
  const [kept, setKept] = useState<string | null>(defaultExpandedId);
  const expandedId = expandedProp !== undefined ? expandedProp : kept;
  const setOpen = (id: string | null) => {
    if (expandedProp === undefined) setKept(id);
    onExpandedChange?.(id);
  };
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, max);
  const hidden = items.length - shown.length;
  const rows = useMotionList([...shown], (i) => i.id);

  // Dismiss timers: one clock, each finished item accumulates time except while held.
  const held = useRef(false);
  const [hold, setHold] = useState(false);
  held.current = hold;
  const spent = useRef(new Map<string, number>());
  const fired = useRef(new Set<string>());
  const latest = useRef({ items, expandedId, dismissAfterMs, onDismiss, pauseOnInteract });
  latest.current = { items, expandedId, dismissAfterMs, onDismiss, pauseOnInteract };
  useEffect(() => {
    const STEP = 200;
    const t = setInterval(() => {
      const c = latest.current;
      if (c.dismissAfterMs <= 0) return;
      const live = new Set<string>();
      for (const it of c.items) {
        if (!isFinished(it)) {
          spent.current.delete(it.id);
          fired.current.delete(it.id);
          continue;
        }
        live.add(it.id);
        if (fired.current.has(it.id)) continue;
        if (c.pauseOnInteract && (held.current || c.expandedId === it.id)) continue;
        const next = (spent.current.get(it.id) ?? 0) + STEP;
        spent.current.set(it.id, next);
        if (next >= c.dismissAfterMs) {
          fired.current.add(it.id);
          if (it.kind === "operation") it.onDismiss?.("timeout");
          c.onDismiss?.(it.id);
        }
      }
      for (const id of [...spent.current.keys()]) if (!live.has(id)) spent.current.delete(id);
    }, STEP);
    return () => clearInterval(t);
  }, []);

  // Announce.
  const [message, setMessage] = useState<{ text: string; assertive: boolean } | null>(null);
  const prev = useRef<Map<string, string> | null>(null);
  const sig = items.map((i) => `${i.id}:${describe(i).state}`).join("|");
  useEffect(() => {
    const now = new Map(items.map((i) => [i.id, describe(i).state]));
    if (announce && prev.current) {
      for (const it of items) {
        const d = describe(it);
        if (prev.current.get(it.id) !== d.state) {
          setMessage({ text: `${d.title}: ${d.state}`, assertive: d.failed });
          break;
        }
      }
    }
    prev.current = now;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, announce]);

  const interact = pauseOnInteract
    ? {
        onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && setHold(true),
        onPointerLeave: () => setHold(false),
        onFocus: () => setHold(true),
        onBlur: (e: React.FocusEvent) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setHold(false),
      }
    : {};

  return (
    <div className={cn("flex w-full max-w-sm flex-col gap-2", className)} {...interact}>
      <ul className="flex flex-col" aria-label={label}>
        {rows.map((row) => {
          const it = row.item;
          const dim = isFinished(it);
          return (
            <RowShell key={row.key} row={row} innerClassName="pb-2">
              <Capsule item={it} open={expandedId === it.id} onOpen={(o) => setOpen(o ? it.id : expandedId === it.id ? null : expandedId)} tone={tone} dim={dim} pulse={(it.kind === "run" && !!it.approval && !it.finished) || it.kind === "handoff"} />
            </RowShell>
          );
        })}
      </ul>
      {(hidden > 0 || all) && items.length > max && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="-mt-1 h-8 cursor-pointer self-center rounded-full px-3 text-[12.5px] font-medium text-muted-foreground tabular-nums shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground">
          {all ? "Show fewer" : `+${hidden} more`}
        </button>
      )}
      {announce && (
        <>
          <span className="sr-only" role="status" aria-live="polite">
            {message && !message.assertive ? message.text : ""}
          </span>
          <span className="sr-only" role="alert" aria-live="assertive">
            {message?.assertive ? message.text : ""}
          </span>
        </>
      )}
    </div>
  );
}

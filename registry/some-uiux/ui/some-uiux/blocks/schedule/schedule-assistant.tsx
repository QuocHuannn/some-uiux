"use client";
/** @registry name="schedule-assistant" type="block" title="Schedule Assistant" description="An agent that finds a meeting time and shows its work: the ask, its steps and tool calls, three ranked slots with a one-line reason and everyone's local time, the days it ruled out struck through, an approval before any invite goes out, and the event in the day's agenda. findSlots does the ranking across time zones; the block never reads a calendar or sends anything itself." */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import type { Actor, Approval, Span } from "@/lib/some-uiux/types";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Badge } from "@/components/ui/some-uiux/badge";
import { useZone } from "@/components/ui/some-uiux/calendar/calendar";
import { ToolCallGroup } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import { AgendaEventCard, type AgendaEvent, type AgendaPerson } from "@/components/ui/some-uiux/blocks/schedule/day-agenda";
import { CheckIcon, GlobeIcon, SparkIcon } from "./schedule-assistant-icons";
import { dayOf, eventsOn, instantClock, instantRange, localHourCycle, longDay, shortDay, type SlotConflict, type SlotProposal } from "./schedule-assistant-utils";

export { findSlots, instantClock, instantRange, shortDay, longDay } from "./schedule-assistant-utils";
export type { BusyBlock, FindSlotsOptions, Participant, SlotConflict, SlotProposal } from "./schedule-assistant-utils";
export type { AgendaEvent, AgendaPerson } from "@/components/ui/some-uiux/blocks/schedule/day-agenda";
export type AssistantStatus = "proposing" | "sent";

export interface ScheduleAssistantProps {
  /** What the person asked, shown as their message. */
  prompt?: string;
  /** The agent's steps, live or done (AgentPlan). */
  plan?: PlanStep[];
  /** The plan's heading. Default "Find a time". */
  planTitle?: string;
  /** Whether the plan starts folded. Default false. */
  planCollapsed?: boolean;
  /** Tool calls behind the steps, folded under the plan (ToolCallGroup). */
  tools?: Span[];
  actors?: Actor[];
  /** Ranked slots, best first: start, end, reason and each person's local time. findSlots makes them. */
  proposals: SlotProposal[];
  /** Times ruled out, struck through with the reason. Default []. */
  conflicts?: SlotConflict[];
  /** The picked slot's id. Default the first. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** What the approval asks, the invite preview, and the line once sent. */
  invite: (slot: SlotProposal) => { title: string; detail?: string; sent?: string };
  /** Control it to show the sent state; otherwise it moves on after onApprove. */
  status?: AssistantStatus;
  /** The person approved. Send the invites here. */
  onApprove?: (slot: SlotProposal) => void | Promise<unknown>;
  /** Declined. */
  onDeny?: (slot: SlotProposal) => void;
  /** Undo on the sent line. */
  onUndo?: (slot: SlotProposal) => void;
  /** The picked day's agenda beside the thread (from 760px), with the new event in it. */
  agenda?: AgendaEvent[];
  eventTitle?: string;
  people?: AgendaPerson[];
  /** The asker's IANA zone; slots are written in it. Default the viewer's, read after mount: server HTML shows UTC until then. */
  timeZone?: string;
  className?: string;
}

const ASSISTANT: Actor = { id: "assistant", type: "agent", label: "Assistant", root: true, icon: <SparkIcon /> };

const noSubscribe = () => () => {};
const serverHourCycle = () => "12" as const;

/** An agent that finds a meeting time and shows its work, then asks before any invite goes out. */
export function ScheduleAssistant({
  prompt,
  plan,
  planTitle = "Find a time",
  planCollapsed = false,
  tools,
  actors,
  proposals,
  conflicts = [],
  value,
  defaultValue,
  onValueChange,
  invite,
  status,
  onApprove,
  onDeny,
  onUndo,
  agenda = [],
  eventTitle = "Meeting",
  people,
  timeZone,
  className,
}: ScheduleAssistantProps) {
  const tz = useZone(timeZone);
  // The viewer's clock, 12 or 24 hours, is read after mount too: the server and the hydrating render write 12.
  const hc = useSyncExternalStore(noSubscribe, localHourCycle, serverHourCycle);
  const [ownValue, setOwnValue] = useState(defaultValue ?? proposals[0]?.id);
  const [ownState, setOwnState] = useState<"proposing" | "sent" | "denied">("proposing");
  const [collapsed, setCollapsed] = useState(planCollapsed);
  const [requestedAt, setRequestedAt] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setRequestedAt(Date.now()), []);
  const group = useRef<HTMLDivElement>(null);

  const state = status ?? ownState;
  const sent = state === "sent";
  const denied = state === "denied";
  const currentId = value ?? ownValue;
  const slot = proposals.find((p) => p.id === currentId) ?? proposals[0];

  // Once the invites are out the plan folds to its summary line.
  const [wasSent, setWasSent] = useState(false);
  if (sent !== wasSent) {
    setWasSent(sent);
    if (sent) setCollapsed(true);
  }

  const pick = (id: string) => {
    if (sent || denied) return;
    if (value === undefined) setOwnValue(id);
    onValueChange?.(id);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!d || sent || denied) return;
    e.preventDefault();
    const at = proposals.findIndex((p) => p.id === slot?.id);
    const next = proposals[(at + d + proposals.length) % proposals.length];
    if (!next) return;
    pick(next.id);
    group.current?.querySelector<HTMLButtonElement>(`[data-slot-id="${CSS.escape(next.id)}"]`)?.focus();
  };

  const approve = async () => {
    if (!slot) return;
    await onApprove?.(slot);
    if (status === undefined) setOwnState("sent");
  };

  const info = slot ? invite(slot) : undefined;
  const approvals: Approval[] = useMemo(
    () => (slot && info && state === "proposing" ? [{ id: `invite-${slot.id}`, actor: "assistant", title: info.title, detail: info.detail, requestedAt: requestedAt ?? 0 }] : []),
    [slot, info, state, requestedAt],
  );

  // The agenda of the picked day, with the new event as proposed, or as invited once sent.
  const day = slot ? dayOf(slot.start, tz) : undefined;
  const dayEvents = useMemo(() => {
    if (!slot || !day) return [];
    const mine = eventsOn(agenda, day, tz);
    if (denied) return mine;
    const created: AgendaEvent = {
      id: "assistant-new",
      title: eventTitle,
      start: slot.start,
      end: slot.end,
      status: sent ? "invited" : "proposed",
      people,
      note: sent && people?.length ? `${people.length} awaiting reply` : undefined,
    };
    return [...mine, created].sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [agenda, day, denied, eventTitle, people, sent, slot, tz]);

  const proposedCount = dayEvents.filter((e) => e.status === "proposed").length;
  const summary = `${dayEvents.length} ${dayEvents.length === 1 ? "event" : "events"}${proposedCount ? `, ${proposedCount} proposed` : ""}`;

  return (
    <section aria-label="Scheduling assistant" className={cn("@container/assist w-full overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <header className="flex items-center gap-2.5 border-b px-4 py-3.5 @[560px]/assist:px-5 @[560px]/assist:py-4">
        <span aria-hidden="true" className="grid size-[26px] flex-none place-items-center rounded-full bg-foreground text-background [&_svg]:size-[15px]">
          <SparkIcon />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-px">
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Scheduling assistant</h3>
          <p className="text-[12.5px] text-muted-foreground">Reads calendars. Sends nothing without you.</p>
        </div>
      </header>
      <div className="flex">
        <div className="flex min-w-0 flex-1 flex-col gap-3.5 p-4 @[560px]/assist:p-5">
          {prompt && <p className="ml-auto max-w-[85%] rounded-[14px] bg-muted px-3.5 py-2 text-[13.5px]">{prompt}</p>}
          {plan && <AgentPlan steps={plan} title={planTitle} collapsed={collapsed} onCollapsedChange={setCollapsed} />}
          {tools && tools.length > 0 && !sent && <ToolCallGroup spans={tools} actors={actors} />}
          <div className="flex items-baseline justify-between gap-3">
            <h4 className="text-[13.5px] font-semibold">
              {proposals.length} {proposals.length === 1 ? "slot" : "slots"} that work
            </h4>
            <span className="text-[12px] text-muted-foreground">Your time</span>
          </div>
          <div ref={group} role="radiogroup" aria-label="Proposed times" onKeyDown={onKeyDown} className="flex flex-col gap-2">
            {proposals.map((p, i) => {
              const on = p.id === slot?.id;
              const locked = sent || denied;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-disabled={locked || undefined}
                  tabIndex={on ? 0 : -1}
                  data-slot-id={p.id}
                  onClick={() => pick(p.id)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border bg-card p-3 text-left transition-[border-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
                    on ? "border-foreground shadow-[0_0_0_0.5px_var(--foreground)]" : "hover:border-foreground/30",
                    locked ? "cursor-default" : "cursor-pointer",
                    locked && !on && "opacity-55",
                    focusRing,
                  )}
                >
                  <span className={cn("grid size-[22px] flex-none place-items-center rounded-full text-[11.5px] font-semibold tabular-nums", on ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}>{i + 1}</span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex flex-col text-[13.5px] @[480px]/assist:flex-row @[480px]/assist:gap-1.5">
                      <span className="font-medium">{shortDay(p.start, tz)}</span>
                      <span className="text-muted-foreground tabular-nums">{instantRange(p.start, p.end, tz, hc)}</span>
                    </span>
                    <span className="text-[12.5px] text-muted-foreground">{p.reason}</span>
                    {p.local && p.local.length > 0 && (
                      <span className="flex items-center gap-1.5 pt-0.5 text-[12px] text-muted-foreground [&_svg]:size-3 [&_svg]:flex-none">
                        <GlobeIcon />
                        {p.local.map((l) => `${l.name} ${instantClock(p.start, l.timeZone, hc)}`).join(", ")}
                      </span>
                    )}
                  </span>
                  {on && (
                    <span aria-hidden="true" className="grid size-5 flex-none place-items-center rounded-full bg-foreground text-background [&_svg]:size-3">
                      <CheckIcon />
                    </span>
                  )}
                </button>
              );
            })}
            {conflicts.map((c) => (
              <div key={c.start.getTime()} className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2.5">
                <span aria-hidden="true" className="w-[22px] flex-none text-center text-[13px] text-muted-foreground/60">
                  –
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-px">
                  <span className="text-[13px] text-muted-foreground line-through decoration-muted-foreground/50">
                    <span className="sr-only">Ruled out:</span>
                    {shortDay(c.start, tz)}, {instantRange(c.start, c.end, tz, hc)}
                  </span>
                  <span className="text-[12.5px] text-muted-foreground">{c.reason}</span>
                </span>
                <Badge tone="danger" shape="pill" size="sm" className="flex-none">
                  Conflict
                </Badge>
              </div>
            ))}
          </div>
          {state === "proposing" && approvals.length > 0 && <ApprovalPrompt approvals={approvals} actors={[ASSISTANT]} history={0} live={false} className="pb-3" onDecision={(_, d) => (d === "approved" ? void approve() : slot && (onDeny?.(slot), status === undefined && setOwnState("denied")))} />}
          {denied && <p className="rounded-xl border border-dashed px-3 py-2.5 text-[12.5px] text-muted-foreground">Not sent. Pick another time, or ask again with more detail.</p>}
          {sent && slot && (
            <div role="status" className="flex items-center gap-2.5 rounded-xl bg-emerald-500/8 px-3 py-2.5 [&_svg]:size-4">
              <span className="flex-none text-emerald-600 dark:text-emerald-400">
                <CheckIcon />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-px">
                <span className="text-[13px] font-medium text-emerald-700 dark:text-emerald-300">{info?.sent ?? "Invites sent"}</span>
                <span className="text-[12.5px] text-muted-foreground">
                  {shortDay(slot.start, tz)}, {instantRange(slot.start, slot.end, tz, hc)}. Added to your agenda.
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  onUndo?.(slot);
                  if (status === undefined) setOwnState("proposing");
                }}
                className={cn("cursor-pointer rounded-[6px] px-1.5 py-1 text-[12.5px] font-medium hover:bg-emerald-500/10", focusRing)}
              >
                Undo
              </button>
            </div>
          )}
        </div>
        {slot && day && (
          <aside aria-label="Agenda" className="hidden w-[300px] flex-none flex-col gap-3 border-l p-5 @[760px]/assist:flex">
            <div className="flex flex-col gap-px">
              <h4 className="text-[13.5px] font-semibold">{longDay(slot.start, tz)}</h4>
              <p className="text-[12.5px] text-muted-foreground">{summary}</p>
            </div>
            <ol className="flex flex-col gap-2">
              {dayEvents.map((e) => (
                <li key={e.id} className="flex min-w-0">
                  <AgendaEventCard event={e} timeZone={tz} locale="en-US" hourCycle={hc} />
                </li>
              ))}
            </ol>
          </aside>
        )}
      </div>
    </section>
  );
}

export default ScheduleAssistant;

"use client";
/** @flow slug="find-a-time-across-zones" */

/**
 * Find a time across zones: the Schedule Assistant shows the ask, the agent's steps and tool calls, then three ranked
 * slots with everyone's local time and the days it ruled out; picking one opens the invite for approval beside that
 * day's agenda, and once sent the Day Agenda shows the meeting on your day. Rank the slots with `findSlots`, send the
 * invites in `onApprove` and take them back in `onUndo`. Steps and states: https://someuiux.ventrarocket.vn/flows/find-a-time-across-zones
 */
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Actor, Span } from "@/lib/some-uiux/types";
import type { PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { Button } from "@/components/ui/some-uiux/button";
import { useZone } from "@/components/ui/some-uiux/calendar/calendar";
import { wallTime } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { ScheduleAssistant, instantRange, longDay, shortDay, type AssistantStatus, type SlotConflict, type SlotProposal } from "@/components/ui/some-uiux/blocks/schedule/schedule-assistant";
import { DayAgenda, type AgendaEvent, type AgendaPerson } from "@/components/ui/some-uiux/blocks/schedule/day-agenda";

export type FindATimeAcrossZonesStage = "ask" | "approve" | "sent" | "agenda";

export interface FindATimeAcrossZonesFlowProps {
  /** What the person asked, shown as their message. */
  prompt: string;
  /** The agent's steps (AgentPlan). */
  plan?: PlanStep[];
  /** The plan's heading. Default "Find a time". */
  planTitle?: string;
  /** Tool calls behind the steps, folded under the plan. */
  tools?: Span[];
  actors?: Actor[];
  /** Ranked slots, best first, each with a reason and everyone's local time. `findSlots` makes them. */
  proposals: SlotProposal[];
  /** Times ruled out, struck through with the reason. */
  conflicts?: SlotConflict[];
  /** The asker's IANA zone; slots are written in it. Default the viewer's, read after mount: server HTML shows UTC until then. */
  timeZone?: string;
  /** The picked slot's id (controlled). Default the first proposal. */
  value?: string;
  defaultValue?: string;
  /** A slot was picked. From the ask, the flow moves to the approval. */
  onValueChange?: (id: string) => void;
  /** What the approval asks, the invite preview and the line once sent. Default: the event, its day and time. */
  invite?: (slot: SlotProposal) => { title: string; detail?: string; sent?: string };
  /** Control the sent line yourself; otherwise the flow shows it once `onApprove` resolves. */
  status?: AssistantStatus;
  /** The person approved: send the invites. The flow moves to Sent once this resolves; a rejection keeps the approval. */
  onApprove?: (slot: SlotProposal) => void | Promise<unknown>;
  /** The person declined: nothing goes out. */
  onDeny?: (slot: SlotProposal) => void;
  /** Undo on the sent line: take the invites back. The flow returns to the approval. */
  onUndo?: (slot: SlotProposal) => void;
  /** Your events, for the picked day beside the approval and for the agenda. The new meeting is added to them. */
  agenda?: AgendaEvent[];
  /** The new meeting's title. Default "Meeting". */
  eventTitle?: string;
  /** Who the meeting is with, for its avatars. */
  people?: AgendaPerson[];
  onEventClick?: (event: AgendaEvent) => void;
  /** Shown under the ask when no slot works for everyone. */
  empty?: ReactNode;
  locale?: string;
  hourCycle?: "12" | "24";
  /** Controlled stage. Leave it out and the flow keeps its own. */
  stage?: FindATimeAcrossZonesStage;
  defaultStage?: FindATimeAcrossZonesStage;
  onStageChange?: (stage: FindATimeAcrossZonesStage) => void;
  className?: string;
}

const CARD_FRAME = "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]";
const ACTION_MOTION = "transition-[background-color,color,box-shadow,transform] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] motion-reduce:transform-none";
const FOOT = "flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border/75 pt-3";

/** Ask for a time across zones, pick one of the ranked slots, approve the invites, see it on your day. */
export function FindATimeAcrossZonesFlow({
  prompt,
  plan,
  planTitle,
  tools,
  actors,
  proposals,
  conflicts,
  timeZone,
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
  onEventClick,
  empty,
  locale,
  hourCycle,
  stage: stageProp,
  defaultStage = "ask",
  onStageChange,
  className,
}: FindATimeAcrossZonesFlowProps) {
  const tz = useZone(timeZone);
  const [own, setOwn] = useState<FindATimeAcrossZonesStage>(defaultStage);
  const stage = stageProp ?? own;
  const go = (s: FindATimeAcrossZonesStage) => {
    setOwn(s);
    onStageChange?.(s);
  };
  const [ownValue, setOwnValue] = useState(defaultValue ?? proposals[0]?.id);
  const picked = value ?? ownValue;
  const slot = proposals.find((p) => p.id === picked) ?? proposals[0];
  // A fresh assistant after Undo, a decline or a failed send, so its own sent or declined line clears.
  const [round, setRound] = useState(0);
  const [declined, setDeclined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sent = stage === "sent" || stage === "agenda";

  const inviteOf =
    invite ??
    ((s: SlotProposal) => ({
      title: `Send invites for ${eventTitle}`,
      detail: `${eventTitle}, ${shortDay(s.start, tz)}, ${instantRange(s.start, s.end, tz, hourCycle ?? "12")}${people?.length ? `\nTo: ${people.map((p) => p.name).join(", ")}` : ""}`,
      sent: "Invites sent",
    }));

  const restart = (to: FindATimeAcrossZonesStage) => {
    setDeclined(false);
    setError(null);
    setRound((r) => r + 1);
    go(to);
  };

  if (stage === "agenda" && slot) {
    const w = wallTime(slot.start, tz);
    const created: AgendaEvent = { id: `invited-${slot.id}`, title: eventTitle, start: slot.start, end: slot.end, status: "invited", people, mine: true, note: people?.length ? `${people.length} awaiting reply` : undefined };
    return (
      <div className={cn("flex min-w-0 flex-col gap-3", className)}>
        <DayAgenda
          key={slot.id}
          events={[...agenda, created]}
          defaultValue={new Date(w.year, w.month - 1, w.day)}
          onEventClick={onEventClick}
          timeZone={tz}
          locale={locale}
          hourCycle={hourCycle}
          className={cn(CARD_FRAME, "[&_h3]:[overflow-wrap:anywhere] [&_p]:[overflow-wrap:anywhere]", "[&_ol_button]:focus-visible:outline-offset-[-2px] [&_ol_a]:focus-visible:outline-offset-[-2px]")}
        />
        <div className={FOOT}>
          <span className="min-w-0 text-[12.5px] text-muted-foreground tabular-nums [overflow-wrap:anywhere]">
            {eventTitle}, {shortDay(slot.start, tz)}, {instantRange(slot.start, slot.end, tz, hourCycle ?? "12")}
          </span>
          <Button variant="secondary" size="sm" className={cn("min-w-[9rem]", ACTION_MOTION)} onClick={() => go("sent")}>
            Back to the assistant
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", stage === "ask" && "max-w-[600px]", className)}>
      <ScheduleAssistant
        key={round}
        prompt={prompt}
        plan={plan}
        planTitle={planTitle}
        planCollapsed={sent}
        tools={tools}
        actors={actors}
        proposals={proposals}
        conflicts={conflicts}
        value={slot?.id}
        onValueChange={(id) => {
          if (value === undefined) setOwnValue(id);
          onValueChange?.(id);
          if (stage === "ask") go("approve");
        }}
        invite={inviteOf}
        status={status ?? (sent ? "sent" : undefined)}
        onApprove={async (s) => {
          setError(null);
          try {
            await onApprove?.(s);
            go("sent");
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not send the invites. Try again.");
            setRound((r) => r + 1);
          }
        }}
        onDeny={(s) => {
          setDeclined(true);
          onDeny?.(s);
        }}
        onUndo={(s) => {
          onUndo?.(s);
          restart("approve");
        }}
        agenda={agenda}
        eventTitle={eventTitle}
        people={people}
        timeZone={tz}
        className={cn(CARD_FRAME, "[&_h3]:[overflow-wrap:anywhere] [&_p]:[overflow-wrap:anywhere]")}
      />
      {proposals.length === 0 && (
        <p className="rounded-xl border border-dashed px-3 py-2.5 text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">{empty ?? "No time works for everyone in these days. Ask for another week, or a shorter meeting."}</p>
      )}
      {error && (
        <p role="alert" className="min-h-5 text-[12.5px] text-red-600 dark:text-red-400 [overflow-wrap:anywhere]">
          {error}
        </p>
      )}
      {declined && !sent && (
        <div className={FOOT}>
          <span className="min-w-0 text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">Nothing went out.</span>
          <Button variant="secondary" size="sm" className={cn("min-w-[7.5rem]", ACTION_MOTION)} onClick={() => restart("ask")}>
            Pick again
          </Button>
        </div>
      )}
      {sent && slot && (
        <div className={FOOT}>
          <span className="min-w-0 text-[12.5px] text-muted-foreground tabular-nums [overflow-wrap:anywhere]">On your day: {longDay(slot.start, tz)}</span>
          <Button variant="secondary" size="sm" className={cn("min-w-[7.5rem]", ACTION_MOTION)} onClick={() => go("agenda")}>
            Open your day
          </Button>
        </div>
      )}
    </div>
  );
}

export default FindATimeAcrossZonesFlow;

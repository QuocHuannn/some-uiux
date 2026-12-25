"use client";
/** @flow slug="morning-brief" */

/**
 * Morning brief: the Bot Roster with what each agent did and spent overnight and the autonomy switch, the Decision
 * Stack with the calls only you can make (Y, N or S), the Capability Ladder with the gaps the team is closing, then the
 * roster again once you are caught up. Wire `onDecide` to your agents (and remove the decision from `decisions`), and
 * `onAutonomyChange` to the team's policy. Steps and states: https://someuiux.ventrarocket.vn/flows/morning-brief
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { BotRoster, type TeamBot } from "@/components/ui/some-uiux/bot-roster/bot-roster";
import { DecisionStack, type Decision, type DecisionPick } from "@/components/ui/some-uiux/decision-stack/decision-stack";
import { CapabilityLadder, gapStatus, type Gap } from "@/components/ui/some-uiux/capability-ladder/capability-ladder";

export type MorningBriefStage = "brief" | "decide" | "gaps" | "done";

export interface MorningBriefFlowProps {
  /** The team: what each bot did and spent, and the bots on trial. */
  bots: TeamBot[];
  /** The autonomy switch, controlled. Leave it out and the flow keeps its own. */
  autonomy?: boolean;
  /** Default true. */
  defaultAutonomy?: boolean;
  onAutonomyChange?: (on: boolean) => void;
  /** The line under "Autonomy on". */
  autonomyNote?: ReactNode;
  /** Appended to the spend: "overnight", "today". Default "overnight". */
  period?: string;
  /** Money format for spend. Default US dollars. */
  formatMoney?: (n: number) => string;
  /** Makes each bot a button: open its page. */
  onBotClick?: (bot: TeamBot) => void;
  /** A small line over the headline: "Wednesday, 7:40". */
  date?: ReactNode;
  /** The brief's headline. Default "Morning. N calls for you." */
  headline?: ReactNode;
  /** The calls waiting on the person, first on top. Remove each one as it is decided (`applyDecision`). */
  decisions: Decision[];
  /** How many decisions the morning started with, so the tally reads 2 of 4 while the queue shrinks. Default the first length. */
  total?: number;
  /** A yes, no or later on the top card. Answering the last one moves the flow to the gaps. */
  onDecide?: (decision: Decision, choice: DecisionPick) => void | string | Promise<string | void>;
  /** What the team cannot do yet, each on the reuse, install, build, hire ladder. */
  gaps: Gap[];
  /** A line under an open gap's rungs, e.g. why a rung was skipped. */
  gapNote?: (gap: Gap) => ReactNode;
  /** The gaps open when the ladder shows. Default the first. */
  defaultOpenGaps?: string[];
  /** Controlled stage. Leave it out and the flow keeps its own. */
  stage?: MorningBriefStage;
  defaultStage?: MorningBriefStage;
  onStageChange?: (stage: MorningBriefStage) => void;
  className?: string;
}

const money = (n: number) => `$${n.toFixed(2)}`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const ACTION_MOTION = "transition-[background-color,color,box-shadow,transform] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] motion-reduce:transform-none";
const FOOT = "flex flex-wrap items-center gap-2";

/** Open the brief after a night of agent work, make the calls only you can make, check the gaps, get on with the day. */
export function MorningBriefFlow({
  bots,
  autonomy,
  defaultAutonomy = true,
  onAutonomyChange,
  autonomyNote,
  period = "overnight",
  formatMoney = money,
  onBotClick,
  date,
  headline,
  decisions,
  total: totalProp,
  onDecide,
  gaps,
  gapNote,
  defaultOpenGaps,
  stage: stageProp,
  defaultStage = "brief",
  onStageChange,
  className,
}: MorningBriefFlowProps) {
  const [own, setOwn] = useState<MorningBriefStage>(defaultStage);
  const stage = stageProp ?? own;
  const root = useRef<HTMLDivElement>(null);
  const advance = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(advance.current), []);
  const go = (s: MorningBriefStage, focusStack = false) => {
    clearTimeout(advance.current);
    setOwn(s);
    onStageChange?.(s);
    // Y, N and S answer while the stack has focus, so it takes focus when the person opens it.
    if (focusStack) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[aria-roledescription="decision stack"]')?.focus());
  };

  // The first gap is open once it is there, which can be after mount.
  const [openGaps, setOpenGaps] = useState(defaultOpenGaps);
  if (!openGaps && gaps[0]) setOpenGaps([gaps[0].id]);
  const [ownAutonomy, setOwnAutonomy] = useState(defaultAutonomy);
  const on = autonomy ?? ownAutonomy;
  const setAutonomy = (v: boolean) => {
    if (autonomy === undefined) setOwnAutonomy(v);
    onAutonomyChange?.(v);
  };

  // The most there were: decisions can come after mount, and leave as they are made.
  const [most, setMost] = useState(decisions.length);
  if (decisions.length > most) setMost(decisions.length);
  const total = Math.max(totalProp ?? most, decisions.length);
  const left = decisions.length;
  const decided = total - left;
  const closed = gaps.filter((g) => gapStatus(g).state === "closed").length;
  const needYou = gaps.filter((g) => gapStatus(g).state === "needs-you").length;
  const spend = bots.reduce((n, b) => n + (b.spend ?? 0), 0);
  const tally = [`${decided} of ${total} decided`, plural(closed, "gap closed", "gaps closed"), `${formatMoney(Math.round(spend * 100) / 100)} spent${period ? ` ${period}` : ""}`].join(" · ");

  const caughtUp = stage === "done";
  const title = caughtUp ? (left === 0 ? "All caught up." : `${plural(left, "call", "calls")} still waiting on you.`) : (headline ?? `Morning. ${plural(total, "call", "calls")} for you.`);

  const roster = (
    <BotRoster bots={bots} autonomy={on} onAutonomyChange={setAutonomy} autonomyNote={autonomyNote} period={period} formatMoney={formatMoney} onBotClick={onBotClick} className="[&_h3]:[overflow-wrap:anywhere]" />
  );

  return (
    <div ref={root} className={cn("flex min-w-0 flex-col gap-4", className)}>
      <header className="flex min-w-0 flex-col gap-1">
        {date && <p className="text-[12px] text-muted-foreground tabular-nums">{date}</p>}
        <h2 className="text-[17px] leading-tight font-semibold tracking-[-0.01em] text-balance [overflow-wrap:anywhere]">{title}</h2>
        <p className="text-[12px] text-muted-foreground tabular-nums [overflow-wrap:anywhere]">{tally}</p>
        {caughtUp && (
          <p className="pt-2 text-[12.5px] leading-[19px] text-muted-foreground [overflow-wrap:anywhere]">
            {left === 0 ? "Every call is made." : `${plural(left, "call waits", "calls wait")} for you.`} {needYou > 0 ? `${plural(needYou, "gap needs", "gaps need")} you.` : "No gap needs you."}{" "}
            {on ? "The team keeps working with autonomy on." : "With autonomy off, every action waits for your yes."}
          </p>
        )}
      </header>

      {stage === "brief" && (
        <>
          {roster}
          <div className={FOOT}>
            {left > 0 ? (
              <Button size="sm" className={ACTION_MOTION} onClick={() => go("decide", true)}>
                Review {plural(left, "decision", "decisions")}
              </Button>
            ) : (
              <Button size="sm" className={ACTION_MOTION} onClick={() => go("gaps")}>
                See the gaps
              </Button>
            )}
          </div>
        </>
      )}

      {stage === "decide" && (
        <>
          <BotRoster bots={bots} variant="strip" autonomy={on} onAutonomyChange={setAutonomy} />
          <DecisionStack
            decisions={decisions}
            total={total}
            onDecide={(d, c) => {
              const res = onDecide?.(d, c);
              // The last answer, settled at once: give the card a moment to leave, then show the gaps.
              if (res === undefined && c !== "later" && decisions.length === 1 && decisions[0]?.id === d.id) {
                clearTimeout(advance.current);
                advance.current = setTimeout(() => go("gaps"), 360);
              }
              return res;
            }}
            empty={
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-8 text-center">
                <p className="text-[13px] text-muted-foreground">Every call is made.</p>
                <Button variant="secondary" size="sm" className={ACTION_MOTION} onClick={() => go("gaps")}>
                  See the gaps
                </Button>
              </div>
            }
          />
          <div className={FOOT}>
            <Button variant="secondary" size="sm" className={ACTION_MOTION} onClick={() => go("brief")}>
              Back
            </Button>
            {left > 0 && (
              <Button variant="ghost" size="sm" className={ACTION_MOTION} onClick={() => go("gaps")}>
                Gaps first
              </Button>
            )}
          </div>
        </>
      )}

      {stage === "gaps" && (
        <>
          <CapabilityLadder gaps={gaps} open={openGaps ?? []} onOpenChange={setOpenGaps} note={gapNote} />
          <div className={FOOT}>
            {left > 0 && (
              <Button variant="secondary" size="sm" className={ACTION_MOTION} onClick={() => go("decide", true)}>
                {left} still waiting
              </Button>
            )}
            <Button size="sm" className={ACTION_MOTION} onClick={() => go("done")}>
              Done
            </Button>
          </div>
        </>
      )}

      {stage === "done" && (
        <>
          {roster}
          <div className={FOOT}>
            <Button variant="secondary" size="sm" className={ACTION_MOTION} onClick={() => go("brief")}>
              Back to the brief
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export default MorningBriefFlow;

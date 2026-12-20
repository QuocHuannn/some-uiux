"use client";

/**
 * The hero's departures board: today's agent runs as split-flap rows (time, run, where it is going, status) under a
 * board clock. While nobody touches the card, the clock moves a minute every few seconds and a few rows change on
 * cue; it pauses offscreen, in a hidden tab, while the pointer rests on the card and under reduced motion, and stops
 * for good once the visitor clicks, types or tabs into it. One run is held at the signal before a stop that moves
 * money: the visitor releases or stops it, the row flips, and the answer takes the focus.
 *
 * The flaps are decoration (aria-hidden); screen readers get the same departures as a table that is not live, so the
 * scripted changes never talk over the reader.
 */
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SplitFlapText } from "@/components/ui/some-uiux/split-flap-text/split-flap-text";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { cn } from "@/lib/some-uiux/utils";
import {
  BOARD_END,
  BOARD_MINUTE_MS,
  BOARD_SCRIPT,
  BOARD_START,
  BOARD_STATUS,
  DEPARTURES,
  HELD_REQUEST,
  RUN_TILES,
  STATUS_TILES,
  clockText,
  type BoardStatus,
} from "./timetable-landing-data";

export type HoldDecision = "release" | "stop";

const initialStatuses = () => Object.fromEntries(DEPARTURES.map((d) => [d.id, d.status])) as Record<string, BoardStatus>;
const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
const TILE = "bg-[var(--su-tt-tile)]";
const INK = "text-[var(--su-tt-board-ink)]";

export function DepartureBoard({ onDecision }: { onDecision?: (decision: HoldDecision) => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLParagraphElement>(null);
  const releaseRef = useRef<HTMLButtonElement>(null);
  const heldId = useId();
  const [minute, setMinute] = useState(BOARD_START);
  const [statuses, setStatuses] = useState(initialStatuses);
  const [decision, setDecision] = useState<{ choice: HoldDecision; at: number } | null>(null);
  const [touched, setTouched] = useState(false);
  const [hovered, setHovered] = useState(false);
  const inView = useInView(rootRef, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const running = !touched && !hovered && inView && visible && !reduced && minute < BOARD_END;

  // The board clock: one board minute per tick, applying the script's changes for that minute.
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => {
      const next = minute + 1;
      setMinute(next);
      const due = BOARD_SCRIPT.filter((s) => s.at === next);
      if (due.length) setStatuses((prev) => ({ ...prev, ...Object.fromEntries(due.map((s) => [s.id, s.status])) }));
    }, BOARD_MINUTE_MS);
    return () => clearTimeout(t);
  }, [running, minute]);

  const decide = (choice: HoldDecision) => {
    setTouched(true);
    setDecision({ choice, at: minute });
    setStatuses((prev) => ({ ...prev, [HELD_REQUEST.id]: choice === "release" ? "released" : "stopped" }));
    onDecision?.(choice);
    // The buttons unmount: the answer takes the focus.
    requestAnimationFrame(() => answerRef.current?.focus());
  };

  const holdAgain = () => {
    setDecision(null);
    setStatuses((prev) => ({ ...prev, [HELD_REQUEST.id]: "held" }));
    requestAnimationFrame(() => releaseRef.current?.focus());
  };

  const held = DEPARTURES.find((d) => d.id === HELD_REQUEST.id)!;

  return (
    <div
      ref={rootRef}
      onFocusCapture={() => setTouched(true)}
      onPointerDownCapture={() => setTouched(true)}
      onKeyDownCapture={() => setTouched(true)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="rounded-[22px] border border-[var(--border)] bg-card p-2 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_18px_40px_-24px_rgb(0_0_0/0.35)] sm:p-2.5"
    >
      {/* The board is always dark: the dark scope gives status colours their dark-ground shades. */}
      <div aria-hidden="true" className="dark rounded-[16px] bg-[var(--su-tt-board)] px-3 pt-3 pb-3.5 text-[var(--su-tt-board-ink)] sm:px-5 sm:pt-4 sm:pb-5">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-mono text-[10.5px] tracking-[0.18em] text-[var(--su-tt-board-muted)] uppercase">
            <span className="size-1.5 rounded-full bg-[var(--su-tt-board-line)]" />
            Departures · Central
          </p>
          <SplitFlapText text={clockText(minute)} length={5} label="" tileClassName={cn(TILE, "text-[var(--su-tt-board-line)]")} className="text-[15px] sm:text-[17px]" />
        </div>
        <div className="mt-3 grid grid-cols-[54px_87px_minmax(0,1fr)] items-center gap-x-2.5 gap-y-0 font-mono text-[9.5px] tracking-[0.16em] text-[var(--su-tt-board-muted)] uppercase sm:grid-cols-[62px_100px_minmax(0,1fr)_auto] sm:gap-x-4">
          <span>Time</span>
          <span>Run</span>
          <span className="hidden sm:block">Going to</span>
          <span className="justify-self-end">Status</span>
        </div>
        <ul className="mt-1.5 divide-y divide-[var(--su-tt-board-rule)] border-t border-[var(--su-tt-board-rule)]">
          {DEPARTURES.map((d) => {
            const s = BOARD_STATUS[statuses[d.id]];
            return (
              <li key={d.id} className="grid grid-cols-[54px_87px_minmax(0,1fr)] items-center gap-x-2.5 py-2 sm:grid-cols-[62px_100px_minmax(0,1fr)_auto] sm:gap-x-4 sm:py-2.5">
                <SplitFlapText text={d.time} length={5} label="" tileClassName={cn(TILE, INK)} className="row-start-1 text-[13px] sm:text-[15px]" />
                <SplitFlapText text={d.run} length={RUN_TILES} label="" tileClassName={cn(TILE, INK)} className="row-start-1 text-[13px] sm:text-[15px]" />
                <span className="col-span-3 col-start-1 row-start-2 truncate pt-1 pl-[64px] text-[11.5px] text-[var(--su-tt-board-muted)] sm:col-span-1 sm:col-start-3 sm:row-start-1 sm:pt-0 sm:pl-0 sm:text-[12.5px]">
                  {d.to}
                </span>
                <SplitFlapText
                  text={s.flap}
                  length={STATUS_TILES}
                  label=""
                  tileClassName={cn(TILE, STATE_TEXT[s.state])}
                  className="col-start-3 row-start-1 justify-self-end text-[12px] sm:col-start-4 sm:text-[15px]"
                />
              </li>
            );
          })}
        </ul>
      </div>

      <table className="sr-only">
        <caption>Departures at {clockText(minute)}</caption>
        <thead>
          <tr>
            <th scope="col">Time</th>
            <th scope="col">Run</th>
            <th scope="col">Going to</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {DEPARTURES.map((d) => (
            <tr key={d.id}>
              <td>{d.time}</td>
              <td>{titleCase(d.run)}</td>
              <td>{d.to}</td>
              <td>{BOARD_STATUS[statuses[d.id]].label}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="px-2.5 pt-3.5 pb-2.5 sm:px-3.5 sm:pt-4 sm:pb-3">
        {decision ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p ref={answerRef} tabIndex={-1} className="max-w-[46ch] text-[13.5px] leading-relaxed text-pretty outline-none">
              <span className={cn("font-medium", decision.choice === "release" ? STATE_TEXT.busy : STATE_TEXT.failed)}>
                {decision.choice === "release" ? `Released at ${clockText(decision.at)}.` : `Stopped at ${clockText(decision.at)}.`}
              </span>{" "}
              <span className="text-muted-foreground">
                {decision.choice === "release"
                  ? `${titleCase(held.run)} moves on to ${HELD_REQUEST.stop}, and its receipt names you as the person who let it through.`
                  : `${titleCase(held.run)} ends before ${HELD_REQUEST.stop}. Nothing was paid, and the first three stops stay saved for a replay.`}
              </span>
            </p>
            <Button variant="secondary" size="sm" onClick={holdAgain}>
              Hold it again
            </Button>
          </div>
        ) : (
          <div role="group" aria-labelledby={`${heldId}-ask`} aria-describedby={`${heldId}-why`}>
            <p className={cn("flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] uppercase", STATE_TEXT.blocked)}>
              <span className="size-1.5 rounded-full bg-current" />
              {titleCase(held.run)} · held before stop 4 of {held.stops}
            </p>
            <p id={`${heldId}-ask`} className="mt-2 text-[14.5px] leading-snug font-medium text-pretty">
              {HELD_REQUEST.ask}
            </p>
            <p id={`${heldId}-why`} className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              {HELD_REQUEST.why}
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <Button ref={releaseRef} onClick={() => decide("release")}>
                Release the run
              </Button>
              <Button variant="secondary" onClick={() => decide("stop")}>
                Stop it here
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

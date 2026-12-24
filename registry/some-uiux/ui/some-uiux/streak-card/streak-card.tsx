"use client";
/** @registry name="streak-card" type="ui" title="Streak Card" description="A streak summary card that encourages without pressure: the current run with rolling digits, where today stands (done, still open or a rest day), this week as rings, the longest run, a running total and the rest days in the bank as moons. A rest day can cover today in one press and be taken back; a short guide folds open. StreakBadge is the compact version for a header or profile: flame, count and unit, quiet grey while today is open." */
/* Adapted from trophyso/ui (MIT, © 2026 Trophy) apps/www/registry/trophy/ui/streak-card.tsx and streak-badge.tsx @bf4d489. */

import { useId, useMemo, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, Odometer } from "@/lib/some-uiux/motion";
import { StreakCalendar, useLocalToday, type StreakDayState } from "../streak-calendar/streak-calendar";
import { streakStats } from "../streak-calendar/streak-utils";

export type StreakUnit = "day" | "week" | "month";
export type StreakToday = "done" | "open" | "rest";

const plural = (n: number, unit: string) => `${unit}${n === 1 ? "" : "s"}`;
const intFormat = (n: number) => new Intl.NumberFormat("en-US").format(n);

/** A flame drawn for the kit, on a 16px grid. */
export const FlameGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M8.4 1.2c.3 2.1 1.9 3.2 3 4.7 1 1.4 1.5 2.7 1.2 4.3a5 5 0 0 1-9.6.6c-.4-1.5 0-3 .9-4.2.2 1 .8 1.8 1.6 2.2-.2-2.8 1-5.6 2.9-7.6Zm-.3 8.1c-.9.9-1.6 1.8-1.6 3a1.6 1.6 0 0 0 3.2.1c.1-1.1-.6-2-1.6-3.1Z" />
  </svg>
);
const MoonGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M10.9 11.6A5.25 5.25 0 0 1 6.4 2.75a5.25 5.25 0 1 0 6.85 6.85 5.24 5.24 0 0 1-2.35 2Z" />
  </svg>
);
const Chevron = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="m4 6 4 4 4-4" />
  </svg>
);

/* ------------------------------------------------------------------ StreakBadge */

export interface StreakBadgeProps {
  /** The current run. */
  count: number;
  /** What one step of the run is. Default "day". */
  unit?: StreakUnit;
  /** Where the current step stands: "done" lights the flame, "open" keeps it a quiet grey (never red), "rest" shows a moon. Default "done". */
  today?: StreakToday;
  /** "sm" is a pill for a header; "md" a tile for a profile. Default "sm". */
  size?: "sm" | "md";
  /** Replaces the words after the number ("day streak"). */
  caption?: string;
  className?: string;
}

/** A compact streak counter. Its spoken text is one phrase ("12-day streak, today done"); it never announces itself. */
export function StreakBadge({ count, unit = "day", today = "done", size = "sm", caption, className }: StreakBadgeProps) {
  const lit = today === "done" && count > 0;
  const step = unit === "day" ? "today" : `this ${unit}`;
  const spoken = `${count}-${unit} streak, ${step} ${today === "done" ? "done" : today === "rest" ? `is a rest ${unit}` : "still open"}`;
  const words = caption ?? `${unit} streak`;
  const glyph = today === "rest" ? <MoonGlyph className="size-full" /> : <FlameGlyph className="size-full" />;
  const tone = lit ? "text-orange-500 dark:text-orange-400" : today === "rest" ? "text-sky-600 dark:text-sky-300" : "text-muted-foreground/70";
  if (size === "md")
    return (
      <span className={cn("inline-flex w-36 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-4 py-4 text-center shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
        <MotionStyle />
        <span className="sr-only">{spoken}</span>
        <span aria-hidden="true" key={`${today}`} data-su-m={lit ? "pop" : undefined} className={cn("size-9", tone)}>
          {glyph}
        </span>
        <span aria-hidden="true" className="text-[30px] font-semibold leading-none tracking-tight tabular-nums">
          <Odometer value={count} format={intFormat} />
        </span>
        <span aria-hidden="true" className="text-[12px] text-muted-foreground">
          {words}
        </span>
      </span>
    );
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-card pl-2 pr-2.5 text-[12.5px] shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <MotionStyle />
      <span className="sr-only">{spoken}</span>
      <span aria-hidden="true" key={`${today}`} data-su-m={lit ? "pop" : undefined} className={cn("size-4", tone)}>
        {glyph}
      </span>
      <span aria-hidden="true" className="font-semibold tabular-nums">
        <Odometer value={count} format={intFormat} />
      </span>
      <span aria-hidden="true" className="text-muted-foreground">
        {words}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ StreakCard */

export interface StreakCardProps {
  /** Days with activity, "YYYY-MM-DD". */
  active: readonly string[];
  /** Days a rest day covered: they keep the run going without adding to it. */
  rest?: readonly string[];
  /** Today, "YYYY-MM-DD". Default: the reader's own date (useLocalToday), rolling over at their midnight. */
  today?: string;
  /** The card's heading. Default "Streak". */
  title?: string;
  /** Beside the heading: a button or link of your own, such as "Log today". */
  action?: ReactNode;
  /** A running total under the week, such as lessons finished. */
  total?: { value: number; label: string };
  /** Rest days in the bank (streak freezes): `left` of `max`, drawn as moons, with a line on how more are earned. */
  freezes?: { left: number; max: number; note?: ReactNode };
  /** Shows "Rest today" while today is open and a rest day is left, and "Undo rest day" while today is a rest day. The button keeps focus across the swap. */
  onRestToday?: (rest: boolean) => void;
  /** Passed to the week of rings: a press or Enter on a past day or today. */
  onDayClick?: (day: string, state: StreakDayState) => void;
  /** Words for the day states in the week of rings ("practised"). */
  labels?: Partial<Record<StreakDayState, string>>;
  /** The guide that folds open under the card. `false` hides it. Default: three lines in plain words. */
  guide?: readonly ReactNode[] | false;
  /** The guide's toggle. Default "How streaks work". */
  guideTitle?: string;
  /** A line of your own under the status, such as an encouragement. */
  children?: ReactNode;
  className?: string;
}

const NO_DAYS: readonly string[] = [];

const GUIDE = [
  "Do one thing on a day and that day counts toward your run.",
  "A rest day covers a day off without ending the run. It does not add to the count.",
  "When a run ends, your longest stays on record, and a new one starts the next day you show up.",
];

/**
 * The card works out the run itself (streakStats) and draws the week with StreakCalendar, so both read from the same
 * days. Today never ends a run: while it is open, yesterday's run is still the current one.
 */
export function StreakCard({ active, rest = NO_DAYS, today: todayProp, title = "Streak", action, total, freezes, onRestToday, onDayClick, labels, guide = GUIDE, guideTitle = "How streaks work", children, className }: StreakCardProps) {
  const uid = useId();
  const ownToday = useLocalToday(!todayProp);
  const today = todayProp ?? ownToday;
  const stats = useMemo(() => (today ? streakStats(active, rest, today) : null), [active, rest, today]);
  const state: StreakToday | null = !today ? null : stats?.doneToday ? "done" : rest.includes(today) ? "rest" : "open";
  const [guideOpen, setGuideOpen] = useState(false);

  const status = state === "done" ? "Today counts." : state === "rest" ? "Today is a rest day; your run is kept." : state === "open" ? (stats && stats.current > 0 ? "Today is still open; the run waits for you." : "Today is open; a new run starts whenever you do.") : "";
  const left = freezes ? Math.max(0, Math.min(freezes.left, freezes.max)) : 0;
  const showRest = !!onRestToday && !!freezes && (state === "rest" || (state === "open" && left > 0));

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("w-full min-w-0 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-5", className)}>
      <MotionStyle />
      <header className="flex min-h-8 items-center justify-between gap-3">
        <h3 id={`${uid}-title`} className="font-heading flex min-w-0 items-center gap-1.5 text-[14px] font-semibold">
          <span key={state ?? "none"} data-su-m={state === "done" ? "pop" : undefined} className={cn("size-[18px] flex-none", state === "done" ? "text-orange-500 dark:text-orange-400" : state === "rest" ? "text-sky-600 dark:text-sky-300" : "text-muted-foreground/70")}>
            {state === "rest" ? <MoonGlyph className="size-full" /> : <FlameGlyph className="size-full" />}
          </span>
          <span className="truncate">{title}</span>
        </h3>
        {action}
      </header>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <p className="flex items-baseline gap-1.5">
          <span className="sr-only">Current run: </span>
          <span className="text-[44px] font-semibold leading-none tracking-tight tabular-nums">{stats ? <Odometer value={stats.current} format={intFormat} /> : "–"}</span>
          <span className="text-[15px] text-muted-foreground">{stats ? plural(stats.current, "day") : ""}</span>
        </p>
      </div>
      <p className="mt-1.5 min-h-5 text-[13px] text-muted-foreground">{status}</p>
      {children && <div className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{children}</div>}

      <div className="mt-4">
        {today ? <StreakCalendar view="week" summary={false} today={today} active={active} rest={rest} onDayClick={onDayClick} labels={labels} label={title} /> : <div aria-hidden="true" className="h-[96px]" />}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-dashed border-border pt-4 sm:grid-cols-[1fr_1fr_auto]">
        <div className="min-w-0">
          <dt className="text-[12px] text-muted-foreground">Longest run</dt>
          <dd className="mt-0.5 text-[20px] font-semibold leading-tight tabular-nums">
            {stats ? intFormat(stats.longest) : "–"} <span className="text-[13px] font-normal text-muted-foreground">{stats ? plural(stats.longest, "day") : ""}</span>
          </dd>
        </div>
        {total && (
          <div className="min-w-0">
            <dt className="truncate text-[12px] text-muted-foreground">{total.label}</dt>
            <dd className="mt-0.5 text-[20px] font-semibold leading-tight tabular-nums">
              <Odometer value={total.value} format={intFormat} />
            </dd>
          </div>
        )}
        {freezes && (
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <dt className="text-[12px] text-muted-foreground">Rest days</dt>
            <dd className="mt-1 flex items-center gap-1">
              <span className="sr-only">{`${left} of ${freezes.max} left`}</span>
              {Array.from({ length: freezes.max }, (_, i) => (
                <span key={i} aria-hidden="true" className={cn("grid size-6 place-items-center rounded-full", i < left ? "bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300" : "border border-dashed border-border text-muted-foreground/50")}>
                  <MoonGlyph className="size-3.5" />
                </span>
              ))}
            </dd>
          </div>
        )}
      </dl>
      {freezes && (freezes.note || showRest) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="min-w-0 flex-1 basis-48 text-[12.5px] leading-relaxed text-muted-foreground">{freezes.note}</p>
          {showRest && (
            <button
              type="button"
              onClick={() => onRestToday!(state !== "rest")}
              className={cn("inline-flex h-7 flex-none select-none items-center gap-1.5 rounded-[8px] px-3 text-[12.5px] font-medium shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] transition-colors hover:bg-muted pointer-coarse:h-9", focusRing)}
            >
              <MoonGlyph className="size-3.5 text-sky-600 dark:text-sky-300" />
              {state === "rest" ? "Undo rest day" : "Rest today"}
            </button>
          )}
        </div>
      )}

      {guide !== false && guide.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <button
            type="button"
            aria-expanded={guideOpen}
            aria-controls={`${uid}-guide`}
            onClick={() => setGuideOpen((o) => !o)}
            className={cn("-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-[13px] font-medium transition-colors hover:bg-muted", focusRing)}
          >
            {guideTitle}
            <Chevron className={cn("size-4 flex-none text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", guideOpen && "rotate-180")} />
          </button>
          <div id={`${uid}-guide`}>
            <Fold open={guideOpen}>
              <ul className="grid gap-2 pb-1 pt-2">
                {guide.map((line, i) => (
                  <li key={i} className="flex gap-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
                    <span aria-hidden="true" className="mt-[7px] size-1.5 flex-none rounded-full bg-muted-foreground/50" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </Fold>
          </div>
        </div>
      )}
    </section>
  );
}

export default StreakCard;

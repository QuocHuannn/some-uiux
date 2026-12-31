"use client";
/** @registry part-of="booking-card" */

// Adapted from knowns-dev/knowns-ui (MIT, Copyright (c) 2026 Knowns Lab)
// registry/knowns/ui/knowns/blocks/schedule/booking-card.tsx at d30e80d.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, Fold, MOTION, MotionStyle, prefersReducedMotion, SwapText, usePlay } from "@/lib/some-uiux/motion";
import { Button } from "../../button";
import { Calendar, useToday } from "../../calendar/calendar";
import { clampDay, compareDay, monthGrid, moveFocus, sameDay } from "../../calendar/calendar-utils";
import { zoneLabel } from "../../calendar/calendar-zone";
import { Select } from "../../select";
import { Textarea } from "../../textarea";
import { TimeSlots, type TimeSlot } from "../../time-slots/time-slots";
import type { BookingStep } from "./booking-card";
import { Glyph, slotBox, startAt } from "./booking-card-parts";
import { dayLabel, formatDuration, RECURRENCES, type Recurrence } from "./schedule-utils";

/* The month folds to the week of the chosen day: the weeks slide up under the weekday names until that week is the first,
   and the card closes on it, so the day travels with the rest and stays in its column. The calendar stays the same
   calendar, and the other days of that week can still be picked. --weeks and --week come from the component; 64px are the
   month's name and the weekdays. Nothing slides before the first choice, so the page does not move as it loads. */
const CSS = `
.su-bk-cal { --row: 36px; display: grid; grid-template-rows: calc(64px + var(--weeks) * var(--row)); }
@media (pointer: coarse) { .su-bk-cal { --row: 40px; } }
.su-bk-cal > div { min-height: 0; overflow: hidden; }
.su-bk-cal > div > div { width: 100%; }
.su-bk-cal tbody { clip-path: inset(-4px); }
.su-bk-cal[data-live] { transition: grid-template-rows var(--su-dur-glide, 410ms) var(--su-ease-glide, ${EASE.glide}); }
.su-bk-cal[data-live] tbody { transition: transform var(--su-dur-glide, 410ms) var(--su-ease-glide, ${EASE.glide}), clip-path var(--su-dur-glide, 410ms) var(--su-ease-glide, ${EASE.glide}); }
.su-bk-cal[data-live] tbody tr { transition: opacity var(--su-dur, 180ms) var(--su-ease-out, ${EASE.out}); }
.su-bk-cal[data-week] { grid-template-rows: calc(64px + var(--row)); }
.su-bk-cal[data-week] tbody { transform: translateY(calc(var(--week) * var(--row) * -1)); clip-path: inset(calc(var(--week) * var(--row) - 4px) -4px -4px); }
.su-bk-cal[data-week] tbody tr:not(:has([aria-selected="true"])) { opacity: 0; visibility: hidden; }
.su-bk-cal[data-live][data-week] tbody tr:not(:has([aria-selected="true"])) { transition: opacity var(--su-dur, 180ms) var(--su-ease-out, ${EASE.out}), visibility var(--su-dur, 180ms); }
.su-bk-cal[data-week] button:not([data-day]) { visibility: hidden; }
@media (prefers-reduced-motion: reduce) { .su-bk-cal, .su-bk-cal tbody, .su-bk-cal tbody tr { transition: none !important; } }
`;

/** Every fold of the card runs on one clock, so a choice is a single movement. What leaves fades first, out of the way of what moves. */
const SETTLE = "[transition-duration:var(--su-dur-glide),var(--su-dur-fast)]! ease-(--su-ease-glide)!";
/** A glyph in the gutter, so every line of text in the card starts on the same rail. */
const LINE = "grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2.5";
const PRESS = "transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] motion-reduce:transform-none";

/** The first day of a week, as the calendar draws it. */
const monday = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className={LINE}>
      <span className="grid h-5 place-items-center text-muted-foreground [&_svg]:size-4">{icon}</span>
      <span className="min-w-0 text-muted-foreground tabular-nums [overflow-wrap:anywhere]">{children}</span>
    </div>
  );
}

export interface GuidedBookingProps {
  title: ReactNode;
  description?: ReactNode;
  day: Date | null;
  /** A day is chosen. Until then the card asks for one. */
  asked: boolean;
  onAsked: () => void;
  onPickDay: (day: Date) => void;
  slots: TimeSlot[];
  slot: TimeSlot | null;
  onPickTime: (slot: TimeSlot) => void;
  /** The chosen time in words, "10:30 to 11:15 AM". */
  range: string;
  repeatText: string;
  hostLine?: string;
  where?: { label: string; detail?: string };
  host?: { name: string };
  duration: number;
  durations: number[];
  setDuration: (minutes: number) => void;
  recurrence: Recurrence;
  recurrences: Recurrence[];
  setRecurrence: (r: Recurrence) => void;
  note: string;
  setNote: (note: string) => void;
  notePlaceholder: string | null;
  busy: boolean;
  confirm: () => void;
  confirmLabel: string;
  onCancel?: () => void;
  onAgain: () => void;
  onChangeTimeZone?: () => void;
  min?: Date;
  max?: Date;
  isDateDisabled?: (d: Date) => boolean;
  tz: string;
  locale: string;
  hourCycle?: "12" | "24";
  step: BookingStep;
  setStep: (step: BookingStep) => void;
  className?: string;
}

/**
 * The booking card that asks one thing at a time. Pick a day: the month folds to its week and the day's times open under
 * it. Pick a time: it moves up and becomes the booking, and the rest of the times fold away. Confirm: everything folds
 * around it and a check takes the clock's place. Drawn by BookingCard with `layout="guided"`, which holds the state.
 */
export function GuidedBooking({ title, description, day, asked, onAsked, onPickDay, slots, slot, onPickTime, range, repeatText, hostLine, where, host, duration, durations, setDuration, recurrence, recurrences, setRecurrence, note, setNote, notePlaceholder, busy, confirm, confirmLabel, onCancel, onAgain, onChangeTimeZone, min, max, isDateDisabled, tz, locale, hourCycle, step, setStep, className }: GuidedBookingProps) {
  const noteId = useId();
  const picked = asked && day !== null;
  /** The whole month is open. Choosing a day folds it to that day's week. */
  const [month, setMonth] = useState(!picked);
  const [live, setLive] = useState(false);
  /** The month the calendar shows: its weeks set the height, and the day's week is where it folds to. */
  const [paged, setPaged] = useState<Date | null>(null);
  const today = useToday(undefined, tz);
  const shown = paged ?? day ?? (today && clampDay(today, min, max));
  const grid = shown ? monthGrid(shown.getFullYear(), shown.getMonth(), 1, { fixed: false }) : null;
  const week = grid && day ? Math.max(0, Math.floor(grid.findIndex((d) => sameDay(d, day)) / 7)) : 0;
  const dayText = (short = false) => (day ? dayLabel(day, { locale, short }) : "");
  // A summary needs a time: without one the card is still asking.
  const view: BookingStep = slot ? step : "pick";
  const open = slots.filter((s) => !s.disabled).length;
  // The words of the booking stay while its line folds away.
  const [kept, setKept] = useState({ range, day: dayText() });
  if (range && (kept.range !== range || kept.day !== dayText())) setKept({ range, day: dayText() });

  const root = useRef<HTMLElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  /** Where the pressed time stood, so the booking can start from there. */
  const from = useRef<DOMRect | null>(null);
  const flight = useRef<Animation | null>(null);
  const pickTime = (s: TimeSlot) => {
    from.current = slotBox(root.current, slots.indexOf(s)) ?? null;
    onPickTime(s);
  };
  useLayoutEffect(() => {
    const was = from.current;
    from.current = null;
    const el = label.current;
    if (!was || !el || view !== "confirm" || prefersReducedMotion() || typeof el.animate !== "function") return;
    flight.current?.cancel();
    flight.current = startAt(el, was);
    // The line under it waits until the time is past.
    el.nextElementSibling?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, easing: EASE.out, delay: MOTION.base, fill: "backwards" }).finished?.catch(() => {});
  }, [view, slot]);
  useEffect(() => () => flight.current?.cancel(), []);

  // What had focus folds away with its step, so focus moves on: to the summary, or back to the chosen time.
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    const el = document.activeElement;
    if (el && el !== document.body && !root.current?.contains(el)) return;
    if (view === "pick") (root.current?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]') ?? root.current?.querySelector<HTMLElement>('[data-day][tabindex="0"]'))?.focus({ preventScroll: true });
    else summary.current?.focus({ preventScroll: true });
  }, [view]);

  const pickDay = (d: Date) => {
    setLive(true);
    onPickDay(d);
    onAsked();
    setMonth(false);
    if (step !== "pick") setStep("pick");
  };
  // An arrow key that leaves the week opens the month first, so there is a day to land on.
  const onCalendarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const key = (e.target as HTMLElement).dataset.day?.split("-").map(Number);
    if (month || !key || key.length !== 3) return;
    const at = new Date(key[0]!, key[1]! - 1, key[2]!);
    const next = moveFocus(at, e.key, { shift: e.shiftKey });
    if (!next || compareDay(monday(next), monday(at)) === 0) return;
    setLive(true);
    setMonth(true);
  };
  const openMonth = () => {
    setLive(true);
    setMonth(true);
    if (step !== "pick") setStep("pick");
    root.current?.querySelector<HTMLElement>('[data-day][tabindex="0"]')?.focus({ preventScroll: true });
  };

  const mark = usePlay(view, (_, next) => (next === "done" ? "draw" : undefined));
  const asking = view === "pick";

  return (
    <section
      ref={root}
      aria-label={typeof title === "string" ? title : "Booking"}
      data-step={view}
      className={cn(
        "mx-auto w-full max-w-[440px] overflow-hidden rounded-2xl border border-border bg-card text-[13px] leading-5 text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <MotionStyle />
      <style href="su-bk" precedence="default">
        {CSS}
      </style>
      <div className="flex flex-col gap-0.5 px-4 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em] [overflow-wrap:anywhere]">
          <SwapText value={view === "done"}>{view === "done" ? "You're booked" : title}</SwapText>
        </h3>
        {description && <p className="text-muted-foreground [overflow-wrap:anywhere]">{description}</p>}
      </div>

      {/* The day: the whole month, or the week it was chosen from. */}
      <Fold open={view !== "done"} ms={MOTION.travel} className={SETTLE}>
        <div className={cn("relative px-4 pb-2", busy && "pointer-events-none")} onKeyDownCapture={onCalendarKey}>
          <div className="su-bk-cal" data-live={live || undefined} data-week={month ? undefined : ""} style={{ "--weeks": grid ? grid.length / 7 : 6, "--week": week } as CSSProperties}>
            <Calendar
              mode="single"
              fixedWeeks={false}
              value={picked ? { from: day } : null}
              defaultMonth={day ?? undefined}
              onValueChange={(v) => pickDay(v.from)}
              min={min}
              max={max}
              isDateDisabled={isDateDisabled}
              timeZone={tz}
              locale={locale}
              onMonthChange={(m) => {
                setLive(true);
                setPaged(m);
              }}
            />
          </div>
          {!month && (
            <button
              type="button"
              aria-label="Show the whole month"
              aria-expanded={false}
              disabled={busy}
              onClick={openMonth}
              className={cn("absolute end-4 top-0 grid size-7 cursor-pointer place-items-center rounded-[8px] text-muted-foreground pointer-coarse:-top-1 pointer-coarse:size-9 [&_svg]:size-4 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground", PRESS, focusRing)}
            >
              {Glyph.down}
            </button>
          )}
        </div>
      </Fold>

      {/* The booking: the pressed time lands here and stays through the confirmation. */}
      <Fold open={!asking} ms={MOTION.travel} className={cn(SETTLE, "relative z-10", !asking && "[&>*]:overflow-visible!")}>
        <div ref={summary} tabIndex={-1} role="group" aria-label="Your booking" className={cn(LINE, "border-t border-border/80 px-4 py-3 outline-none")}>
          <span key={view === "done" ? "done" : "time"} data-su-m={mark} className={cn("grid h-6 place-items-center [&_svg]:size-[18px]", view === "done" ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>
            {view === "done" ? Glyph.check : Glyph.clock}
          </span>
          <div className="flex min-w-0 items-center justify-between gap-3">
            <div className="min-w-0">
              <span ref={label} data-slot="booking-time" dir="auto" className="block w-fit text-[15px] leading-6 font-semibold tabular-nums">
                {range || kept.range}
              </span>
              <span className="block text-muted-foreground tabular-nums">
                {range ? dayText() : kept.day}, <span className="whitespace-nowrap">{formatDuration(duration)}</span>
                {repeatText}
              </span>
            </div>
            {view === "done" && (
              <Button
                variant="secondary"
                size="sm"
                className={cn("flex-none", PRESS)}
                onClick={() => {
                  setMonth(true);
                  onAgain();
                }}
              >
                Book another
              </Button>
            )}
          </div>
        </div>
      </Fold>

      {/* The times of the day. */}
      <Fold open={asking && picked && !month} ms={MOTION.travel} className={SETTLE}>
        <div className="flex flex-col gap-3 border-t border-border/80 px-4 py-3">
          <div className="flex min-h-7 items-center justify-between gap-3">
            <h4 className="min-w-0 font-medium">
              {dayText()}
              <span className="font-normal text-muted-foreground tabular-nums">{open ? `, ${open} open` : ", full"}</span>
            </h4>
            {durations.length > 1 && <Select aria-label="Duration" size="sm" value={String(duration)} onChange={(e) => setDuration(Number(e.target.value))} options={durations.map((d) => ({ value: String(d), label: formatDuration(d) }))} className="w-auto flex-none" />}
          </div>
          <TimeSlots
            slots={slots}
            value={slot?.start ?? null}
            onValueChange={pickTime}
            timeZone={tz}
            locale={locale}
            hourCycle={hourCycle}
            showZone={false}
            label={`Times on ${dayText()}`}
            empty="No times left on this day. Try another day."
            listClassName="grid grid-cols-3 max-h-none overflow-visible pr-0 [&_[role=option]]:px-1 [&_[role=option]>span]:hidden"
          />
          <p className="flex flex-wrap items-center gap-x-1.5 text-[12px] text-muted-foreground [&_svg]:size-3.5">
            {Glyph.globe}
            <span>Times in {day ? zoneLabel(tz, slots[0]?.start ?? day, locale) : ""}</span>
            {onChangeTimeZone && (
              <button type="button" onClick={onChangeTimeZone} className={cn("cursor-pointer rounded-[4px] font-medium text-foreground underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:underline", focusRing)}>
                Change
              </button>
            )}
          </p>
        </div>
      </Fold>

      {/* What is left to say before booking. */}
      <Fold open={view === "confirm"} ms={MOTION.travel} className={SETTLE}>
        <div className="flex flex-col gap-3 px-4 pb-4">
          {(hostLine || where) && (
            <div className="flex flex-col gap-1">
              {hostLine && <Fact icon={Glyph.globe}>{hostLine}</Fact>}
              {where && (
                <Fact icon={Glyph.where}>
                  {where.label}
                  {where.detail && `. ${where.detail}`}
                </Fact>
              )}
            </div>
          )}
          {recurrences.length > 0 && (
            <Select aria-label="Repeat" icon={Glyph.repeat} disabled={busy} value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)} options={RECURRENCES.filter((r) => recurrences.includes(r.value)).map((r) => (r.value === "none" ? { ...r, label: "Does not repeat" } : r))} />
          )}
          {notePlaceholder !== null && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={noteId} className="font-medium">
                Note{host ? ` for ${host.name.split(" ")[0]}` : ""}
              </label>
              <Textarea id={noteId} rows={2} value={note} disabled={busy} onChange={(e) => setNote(e.target.value)} placeholder={notePlaceholder} />
            </div>
          )}
        </div>
      </Fold>

      <Fold open={view !== "done"} ms={MOTION.travel} className={SETTLE}>
        <div className="flex min-h-14 items-center justify-between gap-2 border-t border-border/80 px-4 py-3">
          {!asking ? (
            <Button variant="ghost" icon={Glyph.back} onClick={() => setStep("pick")} disabled={busy} className={cn("-ms-2", PRESS)}>
              Back
            </Button>
          ) : (
            <span className="min-w-0 text-muted-foreground tabular-nums">{!picked || month ? "Pick a day" : slot ? `${dayText(true)}, ${range}` : open ? "Pick a time to continue" : "Pick another day"}</span>
          )}
          <div className="flex flex-none gap-2">
            {asking && onCancel && (
              <Button variant="ghost" onClick={onCancel} className={PRESS}>
                Cancel
              </Button>
            )}
            {asking && slot && !month && (
              <Button onClick={() => setStep("confirm")} className={PRESS}>
                Continue
              </Button>
            )}
            {!asking && (
              <Button loading={busy} onClick={confirm} className={cn("min-w-[8.5rem]", PRESS)}>
                {confirmLabel}
              </Button>
            )}
          </div>
        </div>
      </Fold>

      <span role="status" className="sr-only">
        {view === "done" ? `You're booked: ${dayText()}, ${range}${repeatText}.` : ""}
      </span>
    </section>
  );
}

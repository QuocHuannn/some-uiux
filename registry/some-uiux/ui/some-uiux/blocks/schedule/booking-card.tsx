"use client";
/** @registry name="booking-card" type="block" title="Booking card" description="Book a meeting in one card: a month calendar, the day's free times, a duration, a repeat rule and the time zone, then a confirm step with a summary and a note, and a booked state. Or guided: one choice at a time, the month folding to its week and the time moving up to become the booking. Built on calendar and time-slots." */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../../button";
import { Calendar, useZone } from "../../calendar/calendar";
import { todayIn, wallTime, zoneLabel } from "../../calendar/calendar-zone";
import { SegmentedControl } from "../../segmented-control";
import { Select } from "../../select";
import { Textarea } from "../../textarea";
import { TimeSlots, type TimeSlot } from "../../time-slots/time-slots";
import { GuidedBooking } from "./booking-card-guided";
import { Glyph, slotBox, startAt } from "./booking-card-parts";
import { dayLabel, formatDuration, RECURRENCES, recurrenceLabel, timeRangeLabel, type Recurrence } from "./schedule-utils";

export type { Recurrence } from "./schedule-utils";

/** What the card hands back when the person confirms. */
export interface Booking {
  start: Date;
  end: Date;
  /** Minutes. */
  duration: number;
  recurrence: Recurrence;
  /** The zone the times were picked in. */
  timeZone: string;
  note: string;
}

export interface BookingCardProps {
  /**
   * "split" (default): the month beside the day's times, then a summary. "guided": one choice at a time in one column at
   * most 440px wide; without `defaultDay` or `defaultTime` it asks for the day first, and a picked time goes straight to
   * the confirm step.
   */
  layout?: "split" | "guided";
  title?: ReactNode;
  /** Under the title: what is being booked and with whom. */
  description?: ReactNode;
  /** The slots of a day for a duration, in order: from your availability API or buildSlots. Booked slots come back disabled. */
  getSlots: (day: Date, duration: number) => TimeSlot[];
  /** Duration choices in minutes. Default 15, 30, 45 and 60. */
  durations?: number[];
  defaultDuration?: number;
  /** Repeat choices. Default Never, Weekly, Every 2 weeks, Monthly. Pass [] to hide the row. */
  recurrences?: Recurrence[];
  defaultRecurrence?: Recurrence;
  /** The day open first. Default the day of `defaultTime` in `timeZone`, else today (guided: none, it asks). */
  defaultDay?: Date;
  /** A time picked from the start (a slot's start on `defaultDay`), e.g. when the person comes back to change a booking. */
  defaultTime?: Date;
  min?: Date;
  max?: Date;
  /** Days that can't be booked (weekends, holidays). */
  isDateDisabled?: (d: Date) => boolean;
  /** The zone times are shown in, IANA. Default the viewer's, read after mount: server HTML shows UTC until then. */
  timeZone?: string;
  /** Shows "Change" after the time zone line. */
  onChangeTimeZone?: () => void;
  /** The other side of the meeting. With `timeZone`, the confirm step says what time it is for them. */
  host?: { name: string; timeZone?: string };
  /** Where it happens, shown on the confirm step: { label: "Video call", detail: "The link is in the invite" }. */
  where?: { label: string; detail?: string };
  /** Placeholder of the note on the confirm step. Pass null to hide the note. */
  notePlaceholder?: string | null;
  confirmLabel?: string;
  /** The person confirmed. The card shows its booked state once this resolves. */
  onConfirm?: (booking: Booking) => void | Promise<unknown>;
  onCancel?: () => void;
  /** Labels and the calendar's month and weekday names. Default "en-US", so the server and the browser write the same text. */
  locale?: string;
  /** The clock. Default the locale's. */
  hourCycle?: "12" | "24";
  /** Which screen shows: "pick", "confirm" (the summary before booking) or "done" (controlled). Confirm needs a picked time (`defaultTime`). */
  step?: BookingStep;
  /** The screen at first (uncontrolled). Default "pick". */
  defaultStep?: BookingStep;
  onStepChange?: (step: BookingStep) => void;
  className?: string;
}

export type BookingStep = "pick" | "confirm" | "done";
type Step = BookingStep;

/** One row of the confirm step's summary. */
function Row({ icon, label, value, detail }: { icon: ReactNode; label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <div className="flex gap-3 border-b border-border/75 py-3 last:border-b-0">
      <span className="grid size-8 flex-none place-items-center rounded-[10px] bg-muted text-foreground [&_svg]:size-4">{icon}</span>
      <div className="flex min-w-0 flex-col gap-px">
        <span className="text-[11.5px] font-medium text-muted-foreground">{label}</span>
        <span className="text-[13px] font-medium tabular-nums [overflow-wrap:anywhere]">{value}</span>
        {detail && <span className="text-[12.5px] text-muted-foreground tabular-nums [overflow-wrap:anywhere]">{detail}</span>}
      </div>
    </div>
  );
}

/**
 * A booking card: pick a day, a free time, how long and how often, then confirm with a summary. Slots come from
 * `getSlots`, so the card never fetches; it is narrow-first and lays the calendar beside the times from 560px. The
 * chosen time travels: from its slot to the footer, from there into the summary, and on into the booked state.
 */
export function BookingCard({
  layout = "split",
  title = "Schedule a call",
  description,
  getSlots,
  durations = [15, 30, 45, 60],
  defaultDuration,
  recurrences = RECURRENCES.map((r) => r.value),
  defaultRecurrence = "none",
  defaultDay,
  defaultTime,
  min,
  max,
  isDateDisabled,
  timeZone,
  onChangeTimeZone,
  host,
  where,
  notePlaceholder = "Agenda, links, anything to read first",
  confirmLabel = "Confirm booking",
  onConfirm,
  onCancel,
  locale = "en-US",
  hourCycle,
  step: stepProp,
  defaultStep = "pick",
  onStepChange,
  className,
}: BookingCardProps) {
  const tz = useZone(timeZone);
  const [ownDay, setDay] = useState<Date | null>(() => (defaultDay ? new Date(defaultDay.getFullYear(), defaultDay.getMonth(), defaultDay.getDate()) : null));
  // `defaultTime` opens the day it falls on in the card's zone, until a day is picked.
  const [openAt] = useState(() => defaultTime?.getTime());
  const openDay = useMemo(() => (openAt === undefined ? null : todayIn(tz, openAt)), [openAt, tz]);
  const day = ownDay ?? openDay;
  // Without a default the card opens on today in `timeZone`, which follows the clock: it is read after mount so the server
  // render matches, and until then the day's times stay blank.
  useEffect(() => {
    if (day || layout === "guided") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is read after mount so the server render matches
    setDay(todayIn(timeZone));
  }, [day, timeZone, layout]);
  const dayText = (short = false) => (day ? dayLabel(day, { locale, short }) : "");
  const [duration, setDuration] = useState(defaultDuration ?? durations[Math.min(1, durations.length - 1)] ?? 30);
  const [recurrence, setRecurrence] = useState<Recurrence>(defaultRecurrence);
  const [start, setStart] = useState<Date | null>(defaultTime ?? null);
  const [ownStep, setOwnStep] = useState<Step>(defaultStep);
  const step = stepProp ?? ownStep;
  const root = useRef<HTMLElement>(null);
  /** Where the chosen time and the card stood before a change, so the next frame can start from there. */
  const before = useRef<{ time?: DOMRect; height?: number; focus?: boolean } | null>(null);
  const setStep = (s: Step) => {
    const el = root.current;
    if (el && layout === "split") before.current = { time: el.querySelector("[data-booking-time]")?.getBoundingClientRect(), height: el.offsetHeight, focus: document.activeElement === document.body || el.contains(document.activeElement) };
    if (stepProp === undefined) setOwnStep(s);
    onStepChange?.(s);
  };
  const [note, setNote] = useState("");
  // Guided: no day is chosen yet, so the card asks for one.
  const [asking, setAsking] = useState(!defaultDay && !defaultTime);
  const [busy, setBusy] = useState(false);
  const noteId = useId();

  const slots = useMemo(() => (day ? getSlots(day, duration) : []), [getSlots, day, duration]);
  /** What was booked: kept, since the slot may be gone from `getSlots` once it is taken. */
  const [booked, setBooked] = useState<TimeSlot | null>(null);
  const free = start ? slots.find((s) => s.start.getTime() === start.getTime() && !s.disabled) ?? null : null;
  const slot = step === "done" && booked && booked.start.getTime() === start?.getTime() ? booked : free;
  const open = slots.filter((s) => !s.disabled).length;
  const opts = { timeZone: tz, locale, hourCycle };
  const range = slot ? timeRangeLabel(slot.start, slot.end, opts) : "";
  const repeatText = recurrence === "none" ? "" : `, ${recurrenceLabel(recurrence).toLowerCase()}`;

  const hostLine = (() => {
    if (!slot || !host?.timeZone || host.timeZone === tz) return undefined;
    const t = new Intl.DateTimeFormat(locale, { timeZone: host.timeZone, hour: "numeric", minute: "2-digit", ...(hourCycle ? { hour12: hourCycle === "12" } : {}) }).format(slot.start);
    const city = host.timeZone.split("/").pop()?.replace(/_/g, " ");
    const sameDay = wallTime(slot.start, host.timeZone).day === wallTime(slot.start, tz).day;
    return `${host.name} sees ${t}${sameDay ? "" : ` on ${dayLabel(slot.start, { timeZone: host.timeZone, locale, short: true })}`} in ${city}`;
  })();

  const confirm = async () => {
    if (!slot) return;
    setBusy(true);
    try {
      await onConfirm?.({ start: slot.start, end: slot.end, duration, recurrence, timeZone: tz, note: note.trim() });
      setBooked(slot);
      setStep("done");
    } finally {
      setBusy(false);
    }
  };
  const again = () => {
    setStep("pick");
    setStart(null);
    setBooked(null);
    setNote("");
  };

  /* The chosen time starts from where it was: the pressed slot, or its place on the screen before. */
  const flight = useRef<Animation | null>(null);
  const shownStep = useRef(step);
  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    const el = root.current;
    const moved = shownStep.current !== step;
    shownStep.current = step;
    if (!was || !el) return;
    // What had focus is gone with its screen: focus goes to the summary, or back to the chosen time.
    if (moved && was.focus && !el.contains(document.activeElement))
      (step === "pick" ? (el.querySelector<HTMLElement>('[role="option"][tabindex="0"]') ?? el.querySelector<HTMLElement>('[data-day][tabindex="0"]')) : el.querySelector<HTMLElement>("[data-booking-summary]"))?.focus({ preventScroll: true });
    if (prefersReducedMotion() || typeof el.animate !== "function") return;
    const time = el.querySelector("[data-booking-time]");
    // Back only gives the times back; the time is not going anywhere.
    if (was.time && time && !(moved && step === "pick")) {
      flight.current?.cancel();
      flight.current = startAt(time, was.time);
    }
    if (!moved) return;
    if (was.height && Math.abs(was.height - el.offsetHeight) > 1) el.animate([{ height: `${was.height}px` }, { height: `${el.offsetHeight}px` }], { duration: MOTION.glide, easing: EASE.glide }).finished?.catch(() => {});
    for (const n of el.querySelectorAll("[data-booking-rise]")) n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, easing: EASE.out, delay: 60, fill: "backwards" }).finished?.catch(() => {});
  }, [step, start]);
  useEffect(() => () => flight.current?.cancel(), []);
  const pickTime = (s: TimeSlot) => {
    before.current = { time: slotBox(root.current, slots.indexOf(s)) };
    setStart(s.start);
  };

  if (layout === "guided")
    return (
      <GuidedBooking
        {...{ title, description, day, duration, durations, setDuration, slots, slot, range, repeatText, hostLine, where, host, recurrence, recurrences, setRecurrence, note, setNote, notePlaceholder, busy, confirm, confirmLabel, onCancel, onChangeTimeZone, min, max, isDateDisabled, tz, locale, hourCycle, step, setStep, className }}
        onPickDay={(d) => {
          if (!day || d.getTime() !== day.getTime()) setStart(null);
          setDay(d);
        }}
        onPickTime={(s) => {
          setStart(s.start);
          setStep("confirm");
        }}
        onAgain={() => {
          again();
          setAsking(true);
        }}
        asked={!asking}
        onAsked={() => setAsking(false)}
      />
    );

  const header = (heading: ReactNode, sub?: ReactNode) => (
    <div className="flex flex-col gap-0.5 border-b border-border/80 px-4 pt-4 pb-3 @[560px]/booking:px-5 @[560px]/booking:pt-[18px] @[560px]/booking:pb-3.5">
      <h3 className="text-[15px] font-semibold tracking-[-0.01em] [overflow-wrap:anywhere]">{heading}</h3>
      {sub && <p className="text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">{sub}</p>}
    </div>
  );

  return (
    <section
      ref={root}
      aria-label={typeof title === "string" ? title : "Booking"}
      className={cn(
        "@container/booking w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <MotionStyle />
      {step === "pick" && (
        <>
          {header(title, description)}
          <div className="grid gap-5 p-4 @[560px]/booking:grid-cols-[auto_minmax(0,1fr)] @[560px]/booking:p-5">
            <Calendar
              mode="single"
              value={day ? { from: day } : null}
              onValueChange={(v) => {
                setDay(v.from);
                setStart(null);
              }}
              min={min}
              max={max}
              isDateDisabled={isDateDisabled}
              timeZone={tz}
              locale={locale}
              className="mx-auto @[560px]/booking:mx-0"
            />
            <div className="flex min-w-0 flex-col gap-2.5">
              <div className="flex h-8 items-center justify-between gap-3">
                <h4 className="text-[13.5px] font-semibold">{dayText() || "\u00a0"}</h4>
                <span className="text-[12.5px] text-muted-foreground tabular-nums">{day ? (open ? `${open} open` : "Full") : ""}</span>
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
                empty={day ? "No times left on this day. Try another day." : "\u00a0"}
                listClassName="grid grid-cols-3 max-h-none @[560px]/booking:flex @[560px]/booking:max-h-[18.5rem] @max-[559px]/booking:[&_[role=option]>span]:hidden"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 px-4 pb-4 @[560px]/booking:px-5 @[560px]/booking:pb-[18px]">
            <div className="flex flex-col gap-1.5 @[560px]/booking:flex-row @[560px]/booking:items-center @[560px]/booking:gap-3">
              <span className="text-[12.5px] font-medium text-muted-foreground @[560px]/booking:w-[84px]">Duration</span>
              <SegmentedControl
                aria-label="Duration"
                value={String(duration)}
                onValueChange={(v) => setDuration(Number(v))}
                options={durations.map((d) => ({ value: String(d), label: formatDuration(d) }))}
                className="w-full @[560px]/booking:w-auto"
              />
            </div>
            {recurrences.length > 0 && (
              <div className="flex flex-col gap-1.5 @[560px]/booking:flex-row @[560px]/booking:items-center @[560px]/booking:gap-3">
                <span id={`${noteId}-repeat`} className="text-[12.5px] font-medium text-muted-foreground @[560px]/booking:w-[84px]">
                  Repeat
                </span>
                <Select
                  aria-labelledby={`${noteId}-repeat`}
                  icon={Glyph.repeat}
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as Recurrence)}
                  options={RECURRENCES.filter((r) => recurrences.includes(r.value))}
                  className="w-full @[560px]/booking:w-56"
                />
              </div>
            )}
            <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] text-muted-foreground [&_svg]:size-3.5">
              {Glyph.globe}
              <span>Times in {day ? zoneLabel(tz, slots[0]?.start ?? day, locale) : ""}</span>
              {onChangeTimeZone && (
                <button type="button" onClick={onChangeTimeZone} className="cursor-pointer rounded-[4px] font-medium text-foreground underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  Change
                </button>
              )}
            </p>
          </div>

          <div className="flex flex-col gap-3 border-t border-border/80 bg-muted/20 p-4 @[560px]/booking:flex-row @[560px]/booking:items-center @[560px]/booking:justify-between @[560px]/booking:px-5 @[560px]/booking:py-3.5">
            <div aria-live="polite" className="flex min-h-[2.375rem] min-w-0 flex-col justify-center gap-px">
              {slot ? (
                <>
                  <span className="text-[13px] font-medium tabular-nums">
                    {/* Kept together, so an English line reads in order on a right-to-left page. */}
                    <bdi>
                      {dayText(true)},{" "}
                      <span data-booking-time="" dir="auto" className="relative z-10 inline-block">
                        {range}
                      </span>
                    </bdi>
                  </span>
                  <span className="text-[12.5px] text-muted-foreground tabular-nums">
                    {formatDuration(duration)}
                    {repeatText}
                  </span>
                </>
              ) : (
                <span className="text-[13px] text-muted-foreground">Pick a time to continue</span>
              )}
            </div>
            <div className="flex gap-2 [&>button]:flex-1 @[560px]/booking:[&>button]:flex-none">
              {onCancel && (
                <Button variant="secondary" onClick={onCancel} className="transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97]">
                  Cancel
                </Button>
              )}
              <Button disabled={!slot} onClick={() => setStep("confirm")} className="min-w-[5.75rem] transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97]">
                Continue
              </Button>
            </div>
          </div>
        </>
      )}

      {step === "confirm" && slot && (
        <>
          {header(`Confirm your ${typeof title === "string" && /call/i.test(title) ? "call" : "booking"}`, host ? `Check the details, then book. ${host.name} gets the invite.` : "Check the details, then book.")}
          <div data-booking-summary="" role="group" aria-label="Your booking" tabIndex={-1} className="px-4 py-1 outline-none @[560px]/booking:px-5">
            <Row
              icon={Glyph.cal}
              label="When"
              value={dayText()}
              detail={
                <bdi>
                  <span data-booking-time="" dir="auto" className="relative z-10 inline-block">
                    {range}
                  </span>{" "}
                  ({formatDuration(duration)})
                </bdi>
              }
            />
            {recurrences.length > 0 && <Row icon={Glyph.repeat} label="Repeats" value={recurrenceLabel(recurrence)} detail={recurrence === "none" ? "Just this once" : "Until you cancel"} />}
            <Row icon={Glyph.globe} label="Time zone" value={zoneLabel(tz, slot.start, locale)} detail={hostLine} />
            {where && <Row icon={Glyph.where} label="Where" value={where.label} detail={where.detail} />}
          </div>
          {notePlaceholder !== null && (
            <div data-booking-rise="" className="flex flex-col gap-1.5 px-4 pt-1 pb-4 @[560px]/booking:px-5 @[560px]/booking:pb-[18px]">
              <label htmlFor={noteId} className="text-[12.5px] font-medium text-muted-foreground">
                Note{host ? ` for ${host.name.split(" ")[0]}` : ""}
              </label>
              <Textarea id={noteId} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={notePlaceholder} />
            </div>
          )}
          <div className="flex items-center justify-between gap-2 border-t border-border/80 bg-muted/20 p-4 @[560px]/booking:px-5 @[560px]/booking:py-3.5">
            <Button variant="ghost" icon={Glyph.back} onClick={() => setStep("pick")} disabled={busy} className="transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97]">
              Back
            </Button>
            <Button loading={busy} onClick={confirm} className="min-w-[8.5rem] transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97]">
              {confirmLabel}
            </Button>
          </div>
        </>
      )}

      {step === "done" && slot && (
        <div data-booking-summary="" role="status" tabIndex={-1} className="flex flex-col items-center gap-1.5 px-6 py-10 text-center outline-none">
          <span data-su-m="draw" className="mb-1 grid size-9 place-items-center rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 [&_svg]:size-[18px]">{Glyph.check}</span>
          <h3 className="text-[15px] font-semibold">You&apos;re booked</h3>
          <p className="text-[13px] text-muted-foreground tabular-nums">
            <bdi>
              {dayText()},{" "}
              <span data-booking-time="" dir="auto" className="relative z-10 inline-block">
                {range}
              </span>
              {repeatText}
            </bdi>
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97]"
            onClick={again}
          >
            Book another
          </Button>
        </div>
      )}
    </section>
  );
}

export default BookingCard;

"use client";
/** @registry part-of="template-restaurant" */

/**
 * Reserve: a table in one form. Party, day and start time on the left, name and phone on the right, everything in view
 * at once. Full start times stay in the list, struck out. A booked table comes back as a kitchen docket that can be
 * changed (the form returns filled in) or cancelled; a refusal from `onReserve` keeps the form and says why.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Calendar } from "@/components/ui/some-uiux/calendar/calendar";
import { dayKey } from "@/components/ui/some-uiux/calendar/calendar-utils";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { PhoneInput } from "@/components/ui/some-uiux/phone-input/phone-input";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { TimeSlots } from "@/components/ui/some-uiux/time-slots/time-slots";
import { WEEKDAYS, dayRanges } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import type { Closure, Reservation, Restaurant, RestaurantWords, Slot } from "./restaurant-data";
import { addDaysIso, dayLabel, degreesAt, fireCurve, instantOf, localDay, minutes, shown, stageAt, weekdayName } from "./restaurant-utils";

/** What the reservation book said about one day; "none" when no day in it is open. */
export type Book = { status: "loading" } | { status: "none" } | { status: "error"; retry: () => void } | { status: "ready"; seatings: Slot[] };

export interface ReserveProps {
  restaurant: Restaurant;
  words: RestaurantWords;
  /** The day of the service that is on or next to come today. Null until the page has mounted. */
  today: string | null;
  day: string | null;
  onDayChange: (day: string) => void;
  time: string;
  onTimeChange: (time: string) => void;
  party: number;
  onPartyChange: (party: number) => void;
  book: Book;
  /** Whether a day can be picked: open, not a holiday, a start time still ahead. */
  bookable: (day: string) => boolean;
  /** Looks for the next day with a free table. Null when there is none; rejects when the book cannot be read. */
  findDay: (after: string) => Promise<string | null>;
  onReserve: (reservation: Reservation, previous: Reservation | null) => Promise<string>;
  onCancel: (reservation: Reservation) => Promise<void>;
  /** After a booking, a cancellation or a refusal the free tables have changed: ask the book again. */
  onChanged: () => void;
  display: string;
}

/** How many days "Find the next free day" asks the book about. */
export const LOOK_AHEAD = 21;

/** "Closed for Christmas, 24 December to 25 December." */
export function closureLine(c: Closure, locale: string, w: RestaurantWords): string {
  const day = (iso: string) => dayLabel(iso, locale, { day: "numeric", month: "long" });
  return w.closure(c.reason, day(c.from), c.to === c.from ? null : day(c.to));
}

type Errors = { time?: string; name?: string; phone?: string };

export function Reserve({ restaurant: r, words: w, today, day, onDayChange, time, onTimeChange, party, onPartyChange, book, bookable, findDay, onReserve, onCancel, onChanged, display }: ReserveProps) {
  const uid = useId();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneOk, setPhoneOk] = useState(false);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [booked, setBooked] = useState<{ reservation: Reservation; reference: string } | null>(null);
  const [view, setView] = useState<"form" | "docket" | "cancelled">("form");
  const [month, setMonth] = useState<Date | null>(null);
  const [looking, setLooking] = useState<"idle" | "busy" | "none" | "failed">("idle");
  /** Counts searches for a free day, so an answer that comes after the visitor moved on is dropped. */
  const search = useRef(0);
  const times = useRef<HTMLDivElement>(null);
  const dayTitle = useRef<HTMLParagraphElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);

  // While changing a booking, its own table counts as free: the book has it down as taken, by them.
  const mine = booked && day === booked.reservation.day && party <= booked.reservation.party ? booked.reservation.time : null;
  const seatings = book.status === "ready" ? book.seatings.map((s) => (s.time === mine && s.left === 0 && !s.past ? { ...s, left: 1 } : s)) : [];
  const free = seatings.find((s) => s.time === time && s.left > 0);
  const allFull = book.status === "ready" && seatings.every((s) => s.left === 0);
  const curve = fireCurve(r.fire);
  const closedDays = WEEKDAYS.filter((d) => dayRanges(r.hours, d).length === 0).map((d) => weekdayName(d, r.locale));

  const errorsNow: Errors = {
    time: free ? undefined : w.needTime,
    name: name.trim() ? undefined : w.needName,
    phone: phone && phoneOk ? undefined : phone ? w.shortPhone : w.needPhone,
  };
  const errors: Errors = tried ? errorsNow : {};

  const stopLooking = () => {
    search.current++;
    setLooking("idle");
  };
  // Leaving the page drops a search that is still out.
  useEffect(() => () => void search.current++, []);
  const toDay = (iso: string) => {
    setMonth(null);
    stopLooking();
    setRefusal(null);
    onDayChange(iso);
  };

  // The button that asked is gone once the times are in; the day above them takes the focus.
  const toTimes = () => requestAnimationFrame(() => dayTitle.current?.focus({ preventScroll: true }));
  const look = async () => {
    if (!day) return;
    const turn = ++search.current;
    setLooking("busy");
    let next: string | null;
    try {
      next = await findDay(day);
    } catch {
      if (turn === search.current) setLooking("failed");
      return;
    }
    if (turn !== search.current) return;
    if (next) toDay(next);
    else setLooking("none");
    toTimes();
  };

  // The view that replaced this one takes the focus, on its heading.
  const show = (next: typeof view) => {
    setView(next);
    requestAnimationFrame(() => heading.current?.focus());
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if (!day || errorsNow.time || errorsNow.name || errorsNow.phone) {
      const slot = errorsNow.time ? times.current?.querySelector<HTMLElement>('[role="option"][tabindex="0"], button') : null;
      const field = errorsNow.name ? 'input[name="name"]' : errorsNow.phone ? 'input[type="tel"]' : null;
      (slot ?? (field ? form.current?.querySelector<HTMLElement>(field) : dayTitle.current))?.focus();
      return;
    }
    const reservation: Reservation = { day, time, party, name: name.trim(), phone, note: note.trim() };
    setBusy(true);
    try {
      const reference = await onReserve(reservation, booked?.reservation ?? null);
      setBooked({ reservation, reference });
      setTried(false);
      show("docket");
      onChanged();
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : w.refused(r.phone));
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  /** Puts the page and the form back to what is booked. */
  const recall = () => {
    if (!booked) return;
    const b = booked.reservation;
    toDay(b.day);
    onTimeChange(b.time);
    onPartyChange(b.party);
    setName(b.name);
    setPhone(b.phone);
    setPhoneOk(true);
    setNote(b.note);
    setTried(false);
  };

  const h2 = cn(display, "rounded-sm text-[32px] leading-[1.1] outline-none @min-[44rem]/rs:text-[44px]");

  if (view === "docket" && booked) {
    const b = booked.reservation;
    const stage = stageAt(r.fire, minutes(b.time));
    return (
      <div className="grid gap-x-16 gap-y-8 @min-[60rem]/rs:grid-cols-[minmax(0,1fr)_24rem]">
        <div>
          <h2 ref={heading} tabIndex={-1} className={h2}>
            {w.bookedTitle(dayLabel(b.day, r.locale, { weekday: "long" }), b.name.split(/\s+/)[0] ?? "")}
          </h2>
          <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-pretty">
            {w.bookedText(shown(b.time), r.heat, w.degrees(degreesAt(curve, minutes(b.time))))}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button
              onClick={() => {
                recall();
                show("form");
              }}
            >
              {w.change}
            </Button>
            <ConfirmPopover
              title={w.cancelTitle}
              description={w.cancelText(dayLabel(b.day, r.locale), shown(b.time))}
              confirmLabel={w.cancelConfirm}
              cancelLabel={w.cancelKeep}
              pendingLabel={w.cancelling}
              doneLabel={w.cancelled}
              resultDuration={500}
              onConfirm={() => onCancel(b)}
              onDone={() => {
                setBooked(null);
                onChanged();
                show("cancelled");
              }}
            >
              {w.cancel}
            </ConfirmPopover>
          </div>
        </div>
        {/* The docket that goes on the kitchen rail. */}
        <div className="relative h-fit bg-(--docket) px-6 pt-9 pb-8 font-mono text-[14px] text-(--docket-ink) [--bite:8px] [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%/calc(2*var(--bite))_100%] before:absolute before:inset-x-0 before:top-0 before:h-2.5 before:bg-(--docket-ink)">
          <p className="mb-4 flex justify-between gap-4 text-[13px]">
            <span>{r.name}</span>
            <span>{booked.reference}</span>
          </p>
          <dl aria-label={w.docketLabel} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5">
            {[
              [w.docket.table, w.docketTable(b.party)],
              [w.docket.day, dayLabel(b.day, r.locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" })],
              [w.docket.time, shown(b.time)],
              ...(stage ? [[w.docket.fire, stage.name.toLowerCase()]] : []),
              [w.docket.name, b.name],
              [w.docket.phone, b.phone],
              ...(b.note ? [[w.docket.note, b.note]] : []),
            ].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="opacity-70">{k}</dt>
                <dd className="min-w-0 text-end break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    );
  }

  if (view === "cancelled") {
    return (
      <div>
        <h2 ref={heading} tabIndex={-1} className={h2}>
          {w.cancelledTitle}
        </h2>
        <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed">{w.cancelledText}</p>
        <Button size="lg" className="mt-7" onClick={() => show("form")}>
          {w.again}
        </Button>
      </div>
    );
  }

  const column = "min-w-0 @min-[60rem]/rs:border-s @min-[60rem]/rs:border-border @min-[60rem]/rs:ps-10";
  const closures = today ? (r.closures ?? []).filter((c) => c.to >= today && c.from <= addDaysIso(today, r.daysAhead)) : [];

  return (
    <form ref={form} noValidate onSubmit={submit} aria-label={booked ? w.changeTitle : w.reserveTitle}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h2 ref={heading} tabIndex={-1} className={h2}>
          {booked ? w.changeTitle : w.reserveTitle}
        </h2>
        <p className="max-w-[44ch] text-[15px] text-muted-foreground">
          {[closedDays.length > 0 && w.closedOn(closedDays), ...closures.map((c) => closureLine(c, r.locale, w))].filter(Boolean).join(" ")}
        </p>
      </div>

      <div className="mt-10 grid gap-10 @min-[44rem]/rs:grid-cols-[17.5rem_minmax(0,1fr)] @min-[60rem]/rs:grid-cols-[17.5rem_minmax(11rem,0.7fr)_minmax(0,1.2fr)]">
        <div className="min-w-0">
          <FormField label={w.people} reserve={false} className="max-w-[17.5rem]">
            <NumberField size="lg" min={1} max={r.maxParty} value={party} onValueChange={(n) => {
                if (!n) return;
                stopLooking();
                onPartyChange(n);
              }} decrementLabel={w.fewerPeople} incrementLabel={w.morePeople} />
          </FormField>
          <p className="mt-2 text-[13px] text-muted-foreground">
            {w.moreThan(r.maxParty)}{" "}
            <a href="#long-table" className={cn("rounded-sm text-foreground underline underline-offset-4", focusRing)}>
              {w.takeLongTable(r.longTable.title)}
            </a>
          </p>
          <div className="mt-6">
            <Calendar
              mode="single"
              locale={r.locale}
              timeZone={r.timeZone}
              value={day ? { from: localDay(day) } : null}
              month={month ?? (day ? localDay(day) : undefined)}
              onMonthChange={setMonth}
              min={today ? localDay(today) : undefined}
              max={today ? localDay(addDaysIso(today, r.daysAhead)) : undefined}
              isDateDisabled={(d) => !bookable(dayKey(d))}
              onValueChange={(v) => v.from && toDay(dayKey(v.from))}
            />
          </div>
        </div>

        {/* The list walks with Up and Down; laid out in columns, Left and Right should work too. */}
        <div
          ref={times}
          className={column}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            const free = [...(times.current?.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"])') ?? [])];
            const at = free.indexOf(document.activeElement as HTMLElement);
            if (at < 0) return;
            e.preventDefault();
            free[at + (e.key === "ArrowRight" ? 1 : -1)]?.focus();
          }}
        >
          <p ref={dayTitle} tabIndex={-1} className="text-[13px] font-medium outline-none">
            {day ? dayLabel(day, r.locale) : w.startTimes}
          </p>
          <div className="mt-3" aria-busy={book.status === "loading"}>
            {book.status === "loading" ? (
              <div role="status" className="grid grid-cols-3 gap-1.5 @min-[60rem]/rs:grid-cols-1">
                <span className="sr-only">{w.readingBook}</span>
                {r.seatings.map((s) => (
                  <Skeleton key={s} className="h-9 rounded-[9px]" />
                ))}
              </div>
            ) : book.status === "none" ? (
              <p role="status" className="text-[14px] leading-relaxed">
                {w.noDays(r.phone)}
              </p>
            ) : book.status === "error" ? (
              <div role="alert" className="grid justify-items-start gap-3 text-[14px]">
                <p>{w.bookError}</p>
                <Button variant="secondary" onClick={() => {
                    book.retry();
                    toTimes();
                  }}>
                  {w.tryAgain}
                </Button>
              </div>
            ) : allFull ? (
              <div role="status" className="grid justify-items-start gap-3 text-[14px] leading-relaxed">
                <p>
                  {w.dayFull(party)}
                  {looking === "none" && ` ${w.noFreeDay(LOOK_AHEAD, r.phone)}`}
                  {looking === "failed" && ` ${w.findError}`}
                </p>
                {looking !== "none" && (
                  <Button
                    variant="secondary"
                    loading={looking === "busy"}
                    onClick={look}
                  >
                    {w.findDay}
                  </Button>
                )}
              </div>
            ) : (
              <TimeSlots
                label={`${w.startTimes}, ${day ? dayLabel(day, r.locale) : ""}`}
                timeZone={r.timeZone}
                locale={r.locale}
                hourCycle="24"
                showZone={false}
                listClassName="grid max-h-none grid-cols-3 pr-0 @min-[60rem]/rs:grid-cols-1"
                slots={seatings.map((s) => {
                  const start = instantOf(day ?? "2027-01-01", minutes(s.time), r.timeZone);
                  return { start, end: new Date(start.getTime() + 7200000), disabled: s.left === 0, note: s.past ? w.past : s.time === mine ? w.yours : s.left === 0 ? w.full : s.left === 1 ? w.oneLeft : undefined };
                })}
                value={free && day ? instantOf(day, minutes(time), r.timeZone) : null}
                onValueChange={(slot) => {
                  const s = seatings.find((x) => instantOf(day ?? "2027-01-01", minutes(x.time), r.timeZone).getTime() === slot.start.getTime());
                  if (s) onTimeChange(s.time);
                  setRefusal(null);
                }}
              />
            )}
          </div>
          {errors.time && book.status === "ready" && !allFull && (
            <p role="alert" className="mt-2 text-[13px] text-red-600 dark:text-red-400">
              {errors.time}
            </p>
          )}
        </div>

        <div className={cn(column, "@min-[44rem]/rs:max-[60rem]/rs:col-span-2")}>
          <div className="grid gap-3">
            <FormField label={w.name} required error={errors.name}>
              <Input size="lg" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </FormField>
            <FormField label={w.phone} required error={errors.phone} hint={w.phoneHint}>
              {(control) => (
                <PhoneInput
                  {...control}
                  size="lg"
                  defaultCountry={r.phoneCountry}
                  preferredCountries={[r.phoneCountry]}
                  value={phone}
                  onValueChange={(v, info) => {
                    setPhone(v);
                    setPhoneOk(info.complete);
                  }}
                />
              )}
            </FormField>
            <FormField label={w.note} optional reserve={false}>
              <Textarea id={`${uid}-note`} rows={3} autoGrow maxLength={240} placeholder={w.notePlaceholder} value={note} onChange={(e) => setNote(e.target.value)} />
            </FormField>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <p className="text-[16px] leading-relaxed text-pretty">
              {free && day ? (
                <>
                  {w.summary(party, dayLabel(day, r.locale), shown(time))} {w.fireLine(r.heat, w.degrees(degreesAt(curve, minutes(time))), stageAt(r.fire, minutes(time))?.says ?? "")}
                </>
              ) : (
                book.status === "loading" ? w.readingBook : w.noSummary
              )}
            </p>
            {refusal && (
              <p role="alert" className="mt-3 text-[14px] leading-relaxed text-red-600 dark:text-red-400">
                {refusal}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <Button type="submit" size="lg" loading={busy}>
                {booked ? w.save : w.submit}
              </Button>
              {booked && (
                <Button size="lg" variant="ghost" disabled={busy} onClick={() => {
                  recall();
                  show("docket");
                }}>
                  {w.keep}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

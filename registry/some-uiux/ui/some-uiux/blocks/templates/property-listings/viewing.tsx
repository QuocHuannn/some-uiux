"use client";
/** @registry part-of="template-property-listings" */

/**
 * ViewingForm: a time from the agency's diary, then a name and an address to confirm it to. A time someone else takes
 * meanwhile keeps what was typed and reads the diary again. A booked viewing can be moved, cancelled or put in a calendar.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { TimeSlots } from "@/components/ui/some-uiux/time-slots/time-slots";
import { ToggleGroup } from "@/components/ui/some-uiux/toggle-group";
import type { Agency, Home } from "./property-listings-data";
import { calendarFile, dayText, isOver, isoDay, timeText, type Viewing, type ViewingDay, type ViewingRequest } from "./property-listings-utils";

export interface ViewingFormProps {
  agency: Agency;
  home: Home;
  booked: Viewing | null;
  onBooked: (v: Viewing | null) => void;
  getViewings: (homeId: string) => Promise<ViewingDay[]>;
  onRequest: (r: ViewingRequest, previous: Viewing | null) => Promise<string>;
  onCancel: (v: Viewing, home: Home) => Promise<void>;
  onWait: (home: Home, email: string) => Promise<void>;
  /** The address already on the list of this home. */
  waiting: string | null;
  onWaiting: (email: string) => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
  display: string;
}

const everyMinute = (cb: () => void) => {
  const t = setInterval(cb, 15000);
  return () => clearInterval(t);
};
/** The time, to the minute; 0 until the page runs in a browser. */
export const useNow = () => useSyncExternalStore(everyMinute, () => Math.floor(Date.now() / 60000) * 60000, () => 0);

type Diary = { status: "loading" | "error" } | { status: "ready"; days: ViewingDay[] };
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

export function ViewingForm({ agency: a, home, booked, onBooked, getViewings, onRequest, onCancel, onWait, waiting, onWaiting, headingRef, display }: ViewingFormProps) {
  const uid = useId();
  const [turn, setTurn] = useState(0);
  const [diary, setDiary] = useState<Diary>({ status: "loading" });
  const [day, setDay] = useState<string | null>(null);
  const [start, setStart] = useState<Date | null>(null);
  const [how, setHow] = useState<"there" | "video">("there");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const now = useNow();
  const form = useRef<HTMLFormElement>(null);

  // The function may be new on every render: the diary is read for a home and a turn, never because of that.
  const read = useRef(getViewings);
  const here = useRef(false);
  useEffect(() => {
    read.current = getViewings;
  });
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  const { id, reserved } = home;
  useEffect(() => {
    if (reserved) return;
    let live = true;
    read.current(id).then(
      (days) => {
        if (!live) return;
        const at = Date.now();
        days = days.map((d) => ({ ...d, slots: d.slots.map((s) => (s.start.getTime() <= at ? { ...s, disabled: true } : s)) }));
        setDiary({ status: "ready", days });
        // The first day that still has a time, unless the chosen one still has some.
        setDay((d) => (days.some((x) => x.day === d && x.slots.some((s) => !s.disabled)) ? d : (days.find((x) => x.slots.some((s) => !s.disabled))?.day ?? days[0]?.day ?? null)));
        setStart((s) => (s && days.some((x) => x.slots.some((y) => !y.disabled && y.start.getTime() === s.getTime())) ? s : null));
      },
      () => live && setDiary({ status: "error" }),
    );
    return () => {
      live = false;
    };
  }, [id, reserved, turn]);

  const again = () => {
    setDiary({ status: "loading" });
    setTurn((t) => t + 1);
  };
  // The answer may come after someone has gone on to another home: that one keeps the focus.
  const land = () => requestAnimationFrame(() => here.current && headingRef.current?.focus());
  const free = (s: { start: Date; disabled?: boolean }) => !s.disabled && s.start.getTime() > now;

  const errors = {
    start: !start ? "Choose a time first." : start.getTime() <= now ? "That time has just gone. Choose a later one." : undefined,
    name: name.trim() ? undefined : "Who should we expect at the door?",
    email: isEmail(email.trim()) ? undefined : email ? "That address is not complete." : "We send the confirmation there.",
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if (!start || errors.start || errors.name || errors.email) {
      const bad = errors.start ? '[role="option"][tabindex="0"], [data-days] button' : errors.name ? 'input[name="name"]' : 'input[inputmode="email"]';
      form.current?.querySelector<HTMLElement>(bad)?.focus();
      return;
    }
    setBusy(true);
    try {
      const reference = await onRequest({ homeId: home.id, start, how, name: name.trim(), email: email.trim(), note: note.trim() }, booked);
      onBooked({ start: start.toISOString(), how, name: name.trim(), email: email.trim(), reference });
      setMoving(false);
      setTried(false);
      land();
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : `The diary did not answer. Try again, or ring ${a.phone}.`);
      again();
    } finally {
      setBusy(false);
    }
  };

  const h2 = cn(display, "rounded-[2px] text-[28px] leading-[1.1] outline-none");

  if (home.reserved && !booked)
    return (
      <div>
        <h2 ref={headingRef} tabIndex={-1} className={h2}>
          {waiting ? "You are next in line" : "Under offer"}
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-pretty">{waiting ? `If the sale falls through we write to ${waiting} before we tell anyone else.` : `${home.reserved} There are no viewings now, but sales do fall through.`}</p>
        {!waiting && (
          <form
            ref={form}
            noValidate
            className="mt-5 grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setTried(true);
              if (errors.email || busy) return form.current?.querySelector<HTMLElement>('input[inputmode="email"]')?.focus();
              setBusy(true);
              setRefusal(null);
              try {
                await onWait(home, email.trim());
                onWaiting(email.trim());
                land();
              } catch {
                setRefusal(`That did not reach us. Try again, or ring ${a.phone}.`);
              } finally {
                setBusy(false);
              }
            }}
          >
            <EmailInput label={<>Your email<span aria-hidden="true" className="ml-0.5 text-destructive">*</span></>} required size="lg" value={email} onValueChange={setEmail} error={tried ? errors.email : undefined} />
            {refusal && (
              <p role="alert" className="text-[14px] text-destructive">
                {refusal}
              </p>
            )}
            <Button type="submit" size="lg" loading={busy}>
              Write to me if it falls through
            </Button>
          </form>
        )}
      </div>
    );

  if (booked && !moving) {
    const at = new Date(booked.start);
    if (isOver(booked, a, now))
      return (
        <div>
          <h2 ref={headingRef} tabIndex={-1} className={h2}>
            Your viewing was on {dayText(isoDay(at, a.timeZone), a.locale, { weekday: "long", day: "numeric", month: "long" })}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-pretty">
            A question about it? Ring {a.phone} and say {booked.reference}.
          </p>
          <Button
            variant="secondary"
            className="mt-5 w-full"
            onClick={() => {
              setName(booked.name);
              setEmail(booked.email);
              setStart(null);
              onBooked(null);
              again();
              land();
            }}
          >
            {home.reserved ? "Clear it" : "See it a second time"}
          </Button>
        </div>
      );
    return (
      <div>
        <h2 ref={headingRef} tabIndex={-1} className={h2}>
          {dayText(isoDay(at, a.timeZone), a.locale, { weekday: "long" })} at {timeText(at, a)}
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-pretty">
          {booked.how === "there" ? `${a.agent.name} meets you at the door of ${home.title}.` : `${a.agent.name} rings you on video from ${home.title}.`} {a.visit.promise} The confirmation is on its way to {booked.email}.
        </p>
        <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1.5 text-[15px]">
          <dt className="text-muted-foreground">Day</dt>
          <dd>{dayText(isoDay(at, a.timeZone), a.locale)}</dd>
          <dt className="text-muted-foreground">Reference</dt>
          <dd className="tabular-nums">{booked.reference}</dd>
        </dl>
        <div className="mt-5 grid gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              const url = URL.createObjectURL(new Blob([calendarFile(home, booked, a)], { type: "text/calendar" }));
              const link = document.createElement("a");
              link.href = url;
              link.download = `viewing-${home.id}.ics`;
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Add to my calendar
          </Button>
          {!home.reserved && <Button
            variant="secondary"
            onClick={() => {
              setName(booked.name);
              setEmail(booked.email);
              setHow(booked.how);
              setStart(null);
              setMoving(true);
              again();
              land();
            }}
          >
            Choose another time
          </Button>}
          <ConfirmPopover
            title="Give the time back?"
            description={`${dayText(isoDay(at, a.timeZone), a.locale)} at ${timeText(at, a)} goes to the next person who asks.`}
            confirmLabel="Cancel the viewing"
            cancelLabel="Keep it"
            pendingLabel="Cancelling"
            doneLabel="Cancelled"
            resultDuration={500}
            onConfirm={() => onCancel(booked, home)}
            onDone={() => {
              onBooked(null);
              setStart(null);
              again();
              land();
            }}
          >
            Cancel the viewing
          </ConfirmPopover>
        </div>
      </div>
    );
  }

  const days = diary.status === "ready" ? diary.days : [];
  const today = days.find((d) => d.day === day);

  return (
    <form ref={form} noValidate onSubmit={submit} aria-labelledby={`${uid}-h`}>
      <h2 ref={headingRef} id={`${uid}-h`} tabIndex={-1} className={h2}>
        {moving ? "Another time" : "Go and see it"}
      </h2>
      <p className="mt-2 text-[15px] text-pretty text-muted-foreground">{a.visit.lead}</p>

      <div className="mt-5" aria-busy={diary.status === "loading"}>
        {diary.status === "loading" ? (
          <div role="status" className="grid gap-4">
            <span className="sr-only">Reading the diary</span>
            <div className="grid grid-cols-3 gap-1.5">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-13 rounded-[6px]" />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-9 rounded-[6px]" />
              ))}
            </div>
          </div>
        ) : diary.status === "error" ? (
          <div role="alert" className="grid justify-items-start gap-3 text-[15px]">
            <p>We could not read the diary. Nothing you typed is lost.</p>
            <Button variant="secondary" onClick={again}>
              Try again
            </Button>
          </div>
        ) : !days.some((d) => d.slots.some(free)) ? (
          <p className="border-y border-border py-4 text-[15px] leading-relaxed">
            No time is free in the diary at the moment. Ring{" "}
            <a href={a.phoneHref} className="rounded-[2px] underline underline-offset-4">
              {a.phone}
            </a>{" "}
            and we find one.
          </p>
        ) : (
          <>
            <div data-days="">
              <ToggleGroup
                type="single"
                required
                aria-label="Day"
                variant="outline"
                value={day}
                onValueChange={(v) => {
                  setDay(v);
                  setStart(null);
                }}
                className="grid w-full grid-cols-3 gap-1.5 [&>button]:h-13 [&>button]:w-full [&>button]:rounded-[min(6px,calc(var(--radius,1rem)*99))]"
                options={days.map((d) => {
                  const n = d.slots.filter(free).length;
                  return {
                    value: d.day,
                    disabled: n === 0,
                    "aria-label": `${dayText(d.day, a.locale)}, ${n === 0 ? "full" : `${n} free`}`,
                    label: (
                      <span className="grid text-center leading-tight">
                        <span className="text-[14px]">{dayText(d.day, a.locale, { weekday: "short", day: "numeric" })}</span>
                        <span className="text-[12px] font-normal text-muted-foreground">{n === 0 ? "Full" : `${n} free`}</span>
                      </span>
                    ),
                  };
                })}
              />
            </div>
            <TimeSlots
              key={day}
              label={day ? `Times on ${dayText(day, a.locale)}` : "Times"}
              slots={today?.slots.map((s) => ({ ...s, disabled: !free(s), note: undefined })) ?? []}
              value={start}
              onValueChange={(s) => setStart(s.start)}
              timeZone={a.timeZone}
              locale={a.locale}
              hourCycle="24"
              className="mt-4"
              listClassName="grid grid-cols-3 max-h-none overflow-visible pr-0"
            />
            {tried && errors.start && (
              <p role="alert" className="mt-2 text-[13px] text-destructive">
                {errors.start}
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-5 grid gap-4">
        <SegmentedControl
          aria-label="How you will see it"
          value={how}
          onValueChange={(v) => setHow(v as typeof how)}
          options={[
            { value: "there", label: "At the door" },
            { value: "video", label: "On video" },
          ]}
        />
        <FormField label="Your name" error={tried ? errors.name : undefined} required>
          <Input name="name" size="lg" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <EmailInput label={<>Your email<span aria-hidden="true" className="ml-0.5 text-destructive">*</span></>} required size="lg" value={email} onValueChange={setEmail} error={tried ? errors.email : undefined} />
        <FormField label="Anything we should know" optional>
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={a.visit.ask} />
        </FormField>
        {refusal && (
          <p role="alert" className="text-[14px] leading-relaxed text-destructive">
            {refusal}
          </p>
        )}
        <Button type="submit" size="lg" loading={busy} className="w-full">
          {start && day ? `Ask for ${dayText(day, a.locale, { weekday: "short", day: "numeric", month: "short" })}, ${timeText(start, a)}` : "Ask for a viewing"}
        </Button>
        {moving && (
          <Button
            variant="ghost"
            onClick={() => {
              setMoving(false);
              land();
            }}
          >
            Keep the time I have
          </Button>
        )}
      </div>
    </form>
  );
}

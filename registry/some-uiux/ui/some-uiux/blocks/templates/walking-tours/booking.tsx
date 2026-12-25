"use client";
/** @registry part-of="template-walking-tours" */
/* The last step and what comes after it: who is coming and what it costs, then the booking to pay off, save or give up. */
import { useRef, useState, type FormEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { PhoneInput } from "@/components/ui/some-uiux/phone-input/phone-input";
import type { Booking, Departure, Operator, Walk } from "./walking-tours-data";
import { addDaysIso, dayLabel, daysBetween, fitOf, placesLeft, quote, refund, spell, tripEvent, vanStop, type Legs } from "./walking-tours-utils";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Lines({ rows }: { rows: { label: ReactNode; value: ReactNode; strong?: boolean }[] }) {
  return (
    <dl className="grid gap-2.5 text-[15px]">
      {rows.map((r, i) => (
        <div key={i} className={cn("flex items-baseline justify-between gap-6", r.strong && "border-t-2 border-foreground pt-2.5 text-[17px] font-bold")}>
          <dt className="min-w-0">{r.label}</dt>
          <dd className="flex-none tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface BookingFormProps {
  operator: Operator;
  walk: Walk;
  departure: Departure;
  today: string;
  legs: Legs;
  heading: string;
  money: (n: number) => string;
  title: Ref<HTMLHeadingElement>;
  /** Books it. Reject with an Error to keep the form and show its message. */
  onSubmit: (b: Omit<Booking, "reference">) => Promise<void>;
  onOtherDate: () => void;
}

export function BookingForm({ operator: o, walk: w, departure: d, today, legs, heading, money, title, onSubmit, onOtherDate }: BookingFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const [wanted, setPeople] = useState(1);
  const [wantedRooms, setRooms] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneOk, setPhoneOk] = useState(false);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<{ on: string; why: string } | null>(null);
  // What was said about one date says nothing about the next.
  const refusal = refused?.on === d.id ? refused.why : null;

  const left = placesLeft(d);
  // The list can come back shorter than what was asked for: never offer more than is there.
  const people = Math.min(wanted, Math.max(1, left));
  const mostRooms = Math.min(people, d.ownRooms);
  const ownRooms = Math.min(wantedRooms, mostRooms);
  const q = quote(w, d, { people, ownRooms }, o.terms, today);
  const wrong = {
    name: name.trim() ? undefined : "Who is the booking for?",
    email: !email ? "We send the packing list here." : EMAIL.test(email) ? undefined : "This address is not complete.",
    phone: !phone ? "For the morning of the walk." : phoneOk ? undefined : "This number is too short.",
  };
  const errors: Partial<typeof wrong> = tried ? wrong : {};
  const day = (iso: string) => dayLabel(iso, o.locale, { day: "numeric", month: "long", year: iso.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" });
  const fit = fitOf(w, legs);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefused(null);
    const field = wrong.name ? 'input[name="name"]' : wrong.email ? 'input[name="email"]' : wrong.phone ? 'input[type="tel"]' : null;
    if (field) {
      form.current?.querySelector<HTMLElement>(field)?.focus();
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ walk: w.id, departure: d.id, start: d.start, people, ownRooms, name: name.trim(), email, phone, note: note.trim() || undefined, total: q.total, deposit: q.deposit, paid: q.now, dueBy: q.later?.by });
    } catch (err) {
      setRefused({ on: d.id, why: err instanceof Error && err.message ? err.message : `That did not go through, and nothing was paid. Try again, or ring ${o.phone}.` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={form} noValidate onSubmit={submit} aria-labelledby="book-title" className="grid gap-x-16 gap-y-10 @min-[64rem]/walk:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0">
        <h2 id="book-title" ref={title} tabIndex={-1} className={cn(heading, "outline-none")}>
          {w.name}, {dayLabel(d.start, o.locale, { day: "numeric", month: "long" })}
        </h2>
        <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">
          {dayLabel(d.start, o.locale)} to {dayLabel(addDaysIso(d.start, w.days.length - 1), o.locale)}, with {d.guide}. {plural(left, "place")} left of {d.places}.{" "}
          <button type="button" onClick={onOtherDate} className="rounded-sm font-medium text-foreground underline decoration-1 underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
            Another date
          </button>
        </p>
        <div className="mt-8 grid gap-x-6 gap-y-3 @min-[44rem]/walk:grid-cols-2">
          <FormField label="How many of you?" hint={left === 1 ? "The last place on this date." : `Up to ${left} on this date.`}>
            <NumberField size="lg" value={people} min={1} max={Math.max(1, left)} locale={o.locale} onValueChange={(n) => setPeople(n ?? 1)} incrementLabel="One more walker" decrementLabel="One walker fewer" />
          </FormField>
          <FormField label="Rooms of your own" hint={d.ownRooms === 0 ? "None left on this date. Rooms are for two." : `${money(w.ownRoom)} each for the whole walk. ${plural(d.ownRooms, "room")} left.`}>
            <NumberField size="lg" value={ownRooms} min={0} max={mostRooms} disabled={d.ownRooms === 0} locale={o.locale} onValueChange={(n) => setRooms(n ?? 0)} incrementLabel="One more room" decrementLabel="One room fewer" />
          </FormField>
          {/* Said as a sentence, since a party of three in rooms for two is where people ring us. */}
          <p role="status" className="text-[14.5px] leading-relaxed text-muted-foreground @min-[44rem]/walk:col-span-2 @min-[44rem]/walk:mb-4">
            {q.odd ? `${people === 1 ? "You share" : "One of you shares"} with another walker of the same sex. If nobody else books, the room is ${people === 1 ? "yours" : "theirs"} alone at no extra cost.` : ownRooms === people ? (people === 1 ? "A room to yourself every night." : "A room each, every night.") : `${plural((people - ownRooms) / 2, "room")} for two${ownRooms ? `, and ${plural(ownRooms, "room")} for one` : ""}.`}
          </p>
          <FormField label="Your name" error={errors.name}>
            <Input size="lg" name="name" aria-required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <EmailInput size="lg" name="email" label="Email" aria-required autoComplete="email" value={email} onValueChange={setEmail} error={errors.email} hint="The packing list goes here." />
          <FormField label="Mobile" error={errors.phone} hint="We ring only if something changes.">
            {(control) => (
              <PhoneInput
                {...control}
                size="lg"
                defaultCountry={o.country}
                value={phone}
                onValueChange={(v, info) => {
                  setPhone(v);
                  setPhoneOk(info.complete);
                }}
              />
            )}
          </FormField>
          <FormField label="Food, knees, anything else" optional reserve={false}>
            <Textarea rows={2} autoGrow maxLength={300} placeholder="One vegetarian. A bad ankle on steep downs." value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
        </div>
      </div>

      <div className="h-fit bg-(--sheet) p-6 text-(--ink) shadow-[0_1px_0_var(--border),0_10px_28px_-18px_rgb(0_0_0/0.45)] [--border:color-mix(in_srgb,var(--ink)_22%,transparent)] [--foreground:var(--ink)]">
        <Lines
          rows={[
            { label: `${plural(people, "walker")}, ${plural(w.days.length, "day")}`, value: money(q.walk) },
            ...(ownRooms ? [{ label: ownRooms === 1 ? "A room of your own" : `${ownRooms} rooms of your own`, value: money(q.rooms) }] : []),
            { label: "In all", value: money(q.total), strong: true },
          ]}
        />
        <div aria-live="polite" className="mt-6 grid gap-1.5 text-[15px] leading-relaxed">
          <p>
            <strong className="font-bold">{money(q.now)} now</strong>
            {q.later ? `, which holds the ${people === 1 ? "place" : "places"}.` : `, the whole price, since the rest was due ${o.terms.balanceDays} days before the start.`}
          </p>
          {q.later && (
            <p>
              <strong className="font-bold">{money(q.later.amount)}</strong> by {day(q.later.by)}.
            </p>
          )}
          {d.booked + people < o.terms.runsWith && (
            <p>
              This date needs {o.terms.runsWith} walkers. If they are not there by {day(addDaysIso(d.start, -o.terms.decideDays))}, you get everything back.
            </p>
          )}
          {fit.is === "long" && <p>For your legs, {fit.days.length === 1 ? `day ${fit.days[0]! + 1} is` : `${fit.days.length} of the days are`} longer than you said you like. Ring us first if you are not sure.</p>}
        </div>
        {refusal && (
          <p role="alert" className="mt-5 border-s-4 border-(--alarm-ink) ps-3 text-[15px] leading-relaxed font-medium text-(--alarm-ink)">
            {refusal}
          </p>
        )}
        <Button type="submit" size="lg" loading={busy} disabled={left === 0} className="mt-6 h-11! w-full bg-(--ink)! text-(--sheet)! shadow-none!">
          Book and pay {money(q.now)}
        </Button>
        <p className="mt-3 text-[13px] leading-relaxed text-(--ink-muted)">Your bank asks you to confirm. If a place goes while you type, nothing is taken.</p>
      </div>
    </form>
  );
}

export interface BookedWalkProps {
  operator: Operator;
  walk: Walk;
  booking: Booking;
  today: string;
  legs: Legs;
  title: Ref<HTMLHeadingElement>;
  titleClass: string;
  money: (n: number) => string;
  onPay: () => Promise<void>;
  onCancel: () => Promise<void>;
  onCancelled: () => void;
  onAgain: () => void;
}

export function BookedWalk({ operator: o, walk: w, booking: b, today, legs, title, titleClass, money, onPay, onCancel, onCancelled, onAgain }: BookedWalkProps) {
  const [paying, setPaying] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });
  const days = daysBetween(today, b.start);
  const over = days <= -w.days.length;
  const started = days <= 0;
  const owed = b.total - b.paid;
  const late = owed > 0 && !!b.dueBy && b.dueBy < today;
  const back = refund(b, o.terms, today);
  const day = (iso: string) => dayLabel(iso, o.locale, { weekday: "long", day: "numeric", month: "long", year: iso.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" });
  const fit = fitOf(w, legs);
  const longDay = fit.is === "fits" ? undefined : fit.days[0];
  const pickUp = longDay === undefined ? null : vanStop(w.days[longDay]!, legs);

  const pay = async () => {
    setPaying({ busy: true, error: null });
    try {
      await onPay();
      setPaying({ busy: false, error: null });
    } catch (err) {
      setPaying({ busy: false, error: err instanceof Error && err.message ? err.message : "That payment did not go through. Your places are still yours." });
    }
  };

  return (
    <div>
      <h1 ref={title} tabIndex={-1} className={cn(titleClass, "outline-none")}>
        {over ? `You walked ${w.name}.` : days > 1 ? `${days} days until ${w.name}.` : days === 1 ? `${w.name} starts tomorrow.` : days === 0 ? `${w.name} starts today.` : `You are on ${w.name}.`}
      </h1>
      <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-pretty">
        {day(b.start)}, {b.people === 1 ? "one place" : `${b.people} places`}
        {b.ownRooms ? `, ${plural(b.ownRooms, "room")} of your own` : ""}. {over ? "We hope your feet have forgiven you." : w.meet}
      </p>
      {!over && pickUp && longDay !== undefined && (
        <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-muted-foreground">
          Day {longDay + 1} is long for your legs. The van can take you on from {pickUp.stop.name}, {spell(pickUp.at)} in.
        </p>
      )}

      <div className="mt-7 max-w-[30rem]">
        <Lines
          rows={[
            {
              label: "Booking",
              value: (
                <span className="inline-flex items-center gap-1">
                  {b.reference}
                  <CopyButton value={b.reference} label="Copy the booking number" iconOnly variant="ghost" size="sm" />
                </span>
              ),
            },
            { label: "Paid", value: money(b.paid) },
            ...(owed > 0 ? [{ label: b.dueBy ? `To pay by ${day(b.dueBy)}` : "Still to pay", value: money(owed), strong: true }] : []),
          ]}
        />
        {late && (
          <p role="alert" className="mt-3 text-[14.5px] leading-relaxed font-medium text-destructive">
            This was due {plural(-daysBetween(today, b.dueBy!), "day")} ago. Pay it today, or ring {o.phone} so that we know you are still coming.
          </p>
        )}
        {paying.error && (
          <p role="alert" className="mt-3 text-[14.5px] leading-relaxed font-medium text-destructive">
            {paying.error}
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {owed > 0 && !over && (
          <Button size="lg" loading={paying.busy} onClick={pay}>
            Pay the {money(owed)}
          </Button>
        )}
        {!over && <AddToCalendar event={tripEvent(o, b, w)} size="lg" variant={owed > 0 ? "secondary" : "primary"} locale={o.locale} domain={o.email.split("@")[1]} />}
        {over && (
          <Button size="lg" onClick={onAgain}>
            Choose the next one
          </Button>
        )}
        {!started && (
          <ConfirmPopover
            title={`Give up ${b.people === 1 ? "your place" : `your ${b.people} places`}?`}
            description={back.back > 0 ? `${money(back.back)} of the ${money(b.paid)} you paid comes back to your card. ${money(back.kept)} stays with us.` : `The ${money(b.paid)} you paid stays with us, and you owe nothing more.`}
            confirmLabel="Give up"
            cancelLabel="Keep"
            pendingLabel="Cancelling"
            doneLabel="Cancelled"
            errorTitle="Still booked"
            retryLabel="Try again"
            resultDuration={500}
            onConfirm={onCancel}
            onDone={onCancelled}
            className="[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11"
          >
            Cancel the booking
          </ConfirmPopover>
        )}
      </div>
    </div>
  );
}

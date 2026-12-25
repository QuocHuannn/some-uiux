"use client";
/** @registry part-of="template-museum" */
/* The last step at the desk, for a new visit and for one that moves; and the ticket after it, as a key cut with one tooth. */
import { useRef, useState, type FormEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Button } from "@/components/ui/some-uiux/button";
import { CardInput, EMPTY_CARD_INPUT, type CardInputDetails, type CardInputHandle, type CardInputValue } from "@/components/ui/some-uiux/card-input/card-input";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import type { Museum, Party, Visit } from "./museum-data";
import { canStill, clock, dayText, eventsOn, isFree, minutes, openOn, partySize, quote, visitEvent, type Clock, type SlotState } from "./museum-utils";

export type Money = (minor: number) => string;
export const DISPLAY = "font-(family-name:--display) font-medium tracking-[-0.02em]";
export const H2 = cn(DISPLAY, "text-[30px] leading-[1.1] text-balance @min-[44rem]/ward:text-[42px]");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** "2 adults, 1 under 16" in the museum's own ticket names. */
export const partyText = (m: Museum, p: Party) =>
  m.tickets
    .filter((t) => p[t.id])
    .map((t) => `${p[t.id]} × ${t.name}`)
    .join(", ");

export function Sums({ rows }: { rows: { label: ReactNode; value: ReactNode; strong?: boolean }[] }) {
  return (
    <dl className="text-[15px]">
      {rows.map((r, i) => (
        <div key={i} className={cn("flex items-baseline justify-between gap-6 border-t border-border py-2.5 first:border-0", r.strong && "border-t-2 border-foreground text-[17px] font-semibold")}>
          <dt className="flex-none max-w-[60%]">{r.label}</dt>
          <dd className="min-w-0 text-end tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type NewVisit = Omit<Visit, "reference" | "paid" | "cancelled">;
/** What somebody typed about themselves, kept while they look for another time. */
export interface Contact {
  name: string;
  email: string;
  number: string;
}

export interface BookingFormProps {
  museum: Museum;
  day: string;
  time: string;
  party: Party;
  /** Anything but "open" once the places went, or the time did, while this form was open. */
  state: SlotState;
  /** The visit that is being moved, if this is one. */
  moving?: Visit;
  /** Whether a cheaper day still pays the difference back. */
  refund: boolean;
  contact: Contact;
  onContact: (contact: Contact) => void;
  money: Money;
  title: Ref<HTMLHeadingElement>;
  /** Books or moves it. Reject with an Error to keep the form and show its message. */
  onSubmit: (visit: NewVisit, card: CardInputDetails | null) => Promise<void>;
  onBack: () => void;
}

export function BookingForm({ museum: m, day, time, party, state, moving, refund, contact, onContact, money, title, onSubmit, onBack }: BookingFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const card = useRef<CardInputHandle>(null);
  const { name, email, number } = contact;
  const [value, setValue] = useState<CardInputValue>(EMPTY_CARD_INPUT);
  const [details, setDetails] = useState<CardInputDetails | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  const still = state === "open";
  const q = quote(m, party, day);
  const change = q.total - (moving?.paid ?? 0);
  const due = refund ? change : Math.max(0, change);
  const members = m.tickets.some((t) => t.member && party[t.id]);
  const bring = m.tickets.filter((t) => t.bring && party[t.id]).map((t) => t.bring);
  const wrong = moving
    ? { name: undefined, email: undefined, number: undefined }
    : {
        name: name.trim() ? undefined : "Who shall we look for on the list?",
        email: !email ? "The ticket goes here." : EMAIL.test(email) ? undefined : "This address isn’t complete.",
        number: !members || /^\d{6}$/.test(number.replace(/\s/g, "")) ? undefined : "Six digits, on the back of the card.",
      };
  const errors: Partial<typeof wrong> = tried ? wrong : {};

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !still) return;
    setTried(true);
    setRefusal(null);
    const field = wrong.name ? '[name="visitor"]' : wrong.email ? 'input[inputmode="email"]' : wrong.number ? '[name="member"]' : null;
    if (field) return form.current?.querySelector<HTMLElement>(field)?.focus();
    if (due > 0 && !details?.complete) return card.current?.focus();
    setBusy(true);
    try {
      await onSubmit({ day, time, party, name: moving?.name ?? name.trim(), email: moving?.email ?? email.trim(), memberNumber: moving?.memberNumber ?? (members ? number.replace(/\s/g, "") : undefined) }, due > 0 ? details : null);
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : "The ticket desk didn’t answer. Nothing was booked and nothing was paid. Try again in a moment.");
      setBusy(false);
    }
  };

  return (
    <form ref={form} noValidate onSubmit={submit} aria-labelledby="book-title" className="grid gap-x-16 gap-y-10 @min-[60rem]/ward:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="min-w-0">
        <h2 id="book-title" ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
          {dayText(day, m.locale)}, {time}
        </h2>
        <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed text-muted-foreground">
          Come in any time until {clock(minutes(time) + m.entry.every)}, and stay as long as you like. {bring.length > 0 && `Bring ${bring.join(" and ")}. `}
          <button type="button" onClick={onBack} className="cursor-pointer rounded-sm font-medium text-foreground underline decoration-1 underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
            Another time
          </button>
        </p>
        {moving ? (
          <p className="mt-6 max-w-[56ch] text-[16px] leading-relaxed">
            Until now you were coming on {dayText(moving.day, m.locale)} at {moving.time}. Your booking number stays {moving.reference}.
          </p>
        ) : (
          <div className="mt-8 grid gap-x-6 gap-y-3 @min-[44rem]/ward:grid-cols-2">
            <FormField label="Your name" error={errors.name} hint="One name for all of you.">
              <Input size="lg" name="visitor" aria-required autoComplete="name" value={name} onChange={(e) => onContact({ ...contact, name: e.target.value })} />
            </FormField>
            <EmailInput size="lg" label="Email" aria-required autoComplete="email" value={email} onValueChange={(v) => onContact({ ...contact, email: v })} error={errors.email} hint="The ticket goes here." />
            {members && (
              <FormField label="Membership number" error={errors.number} hint="One card is enough for everybody on it.">
                <Input size="lg" name="member" aria-required inputMode="numeric" autoComplete="off" value={number} onChange={(e) => onContact({ ...contact, number: e.target.value })} />
              </FormField>
            )}
          </div>
        )}
        {due > 0 && (
          <div className="mt-6">
            <CardInput
              ref={card}
              size="lg"
              label="Card"
              value={value}
              onChange={(v, d) => {
                setValue(v);
                setDetails(d);
                setRefusal(null);
              }}
              showErrors={tried}
            />
            {m.cardHint && <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{m.cardHint}</p>}
          </div>
        )}
      </div>
      <div className="h-fit min-w-0 border-t-2 border-foreground pt-3">
        <Sums
          rows={[
            ...q.lines.map((l) => ({ label: `${l.count} × ${l.name}`, value: l.sum ? money(l.sum) : "Free" })),
            ...(moving && moving.paid ? [{ label: "Paid already", value: `−${money(moving.paid)}` }] : []),
            { label: due < 0 ? "Back to your card" : "To pay", value: money(Math.abs(due)), strong: true },
          ]}
        />
        {q.free && <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">{m.free?.why}</p>}
        {change < due && <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">Your visit was for today, so what you paid moves with it and isn’t paid back now.</p>}
        {(refusal || !still) && (
          <p role="alert" className="mt-4 border-s-4 border-destructive ps-3 text-[15px] leading-relaxed font-medium text-destructive">
            {refusal ?? (state === "gone" ? `${time} is over. Choose another time; what you typed stays.` : `Somebody took places at ${time} while you were here, and there isn’t room for all of you any more. What you typed stays.`)}
          </p>
        )}
        {still ? (
          <Button type="submit" size="lg" loading={busy} className="mt-5 h-11! w-full">
            {moving ? (due > 0 ? `Move it and pay ${money(due)}` : "Move my visit") : due > 0 ? `Pay ${money(due)}` : `Book ${partySize(party) === 1 ? "a free place" : `${partySize(party)} places`}`}
          </Button>
        ) : (
          <Button size="lg" onClick={onBack} className="mt-5 h-11! w-full">
            Choose another time
          </Button>
        )}
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">Move it as often as you like until your time is over. Cancel before the day and you get everything back.</p>
      </div>
    </form>
  );
}

/** The key of one visit: a blank as long as the day, with a single tooth where you come in. */
function CutKey({ museum: m, visit: v }: { museum: Museum; visit: Visit }) {
  const open = openOn(m, v.day) ?? { from: 600, to: 1020 };
  const from = 190;
  const to = 760;
  const at = (t: number) => from + ((t - open.from) / (open.to - open.from)) * (to - from);
  const a = at(minutes(v.time));
  const b = at(minutes(v.time) + m.entry.every);
  const metal = v.cancelled ? "wall-shadow" : isFree(m, v.day) ? "steel" : "brass";
  const fill = v.cancelled ? "var(--wall-shadow)" : `url(#su-ward-${metal})`;
  return (
    <svg viewBox="0 0 800 190" aria-hidden="true" className={cn("block w-full overflow-visible", !v.cancelled && "su-ward-lay drop-shadow-[3px_7px_4px_var(--wall-shadow)]")}>
      <path fillRule="evenodd" d="M92 4a86 86 0 1 1 0 172a86 86 0 1 1 0-172Zm0 30a56 56 0 1 0 0 112a56 56 0 1 0 0-112Z" fill={fill} />
      <path d={`M172 62h16v56h-16ZM186 68H760L788 90L760 112H${(b + 5).toFixed(1)}L${(b - 3).toFixed(1)} 178H${(a + 3).toFixed(1)}L${(a - 5).toFixed(1)} 112H186Z`} fill={fill} />
      {!v.cancelled && <path d="M200 84H748" stroke={`var(--${metal}-lo)`} strokeWidth="2.5" opacity=".7" />}
    </svg>
  );
}

export interface TicketProps {
  museum: Museum;
  visit: Visit;
  now: Clock;
  money: Money;
  title: Ref<HTMLHeadingElement>;
  onMove: () => void;
  onCancel: () => Promise<void>;
  onCancelled: () => void;
  onAgain: () => void;
}

export function Ticket({ museum: m, visit: v, now, money, title, onMove, onCancel, onCancelled, onAgain }: TicketProps) {
  const can = canStill(m, v, now);
  const today = v.day === now.day;
  const events = eventsOn(m, v.day).filter((e) => minutes(e.time) >= minutes(v.time));
  const bring = m.tickets.filter((t) => t.bring && v.party[t.id]).map((t) => t.bring);
  const weekday = dayText(v.day, m.locale, { weekday: "long" });
  return (
    <div className="grid items-center gap-x-16 gap-y-10 @min-[60rem]/ward:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <h1 ref={title} tabIndex={-1} className={cn(DISPLAY, "text-[38px] leading-[1.04] text-balance outline-none @min-[44rem]/ward:text-[60px]")}>
          {v.cancelled ? `${weekday}’s key is back on its hook.` : can.over ? "That key has been handed in." : today ? "Today’s key is yours." : `${weekday}’s key is yours.`}
        </h1>
        <p className="mt-5 max-w-[48ch] text-[17px] leading-relaxed">
          {v.cancelled
            ? v.cancelled.refunded
              ? `Your visit is cancelled, and ${money(v.cancelled.refunded)} goes back to your card within five days.`
              : "Your visit is cancelled. There was nothing to pay back."
            : can.over
              ? `Your time was ${dayText(v.day, m.locale)} at ${v.time}. If you’re at the door now, come in anyway and tell us.`
              : `${dayText(v.day, m.locale)}. Come in between ${v.time} and ${clock(minutes(v.time) + m.entry.every)}, at ${m.visit.address}.`}
        </p>
        <div className="mt-10 max-w-[44rem]">
          <CutKey museum={m} visit={v} />
        </div>
      </div>
      <div className="min-w-0 rounded-[min(6px,calc(var(--radius,1rem)*99))] bg-background p-6 text-foreground [--ring:var(--primary)] @min-[44rem]/ward:p-8">
        <Sums
          rows={[
            { label: "Booking", value: <span className="font-semibold select-all">{v.reference}</span> },
            { label: "Name", value: v.name },
            { label: "Who", value: partyText(m, v.party) },
            { label: "Paid", value: v.paid ? money(v.paid) : "Nothing" },
          ]}
        />
        {!v.cancelled && !can.over && (
          <>
            {bring.length > 0 && <p className="mt-4 text-[15px] leading-relaxed">Bring {bring.join(" and ")}.</p>}
            {events.length > 0 && (
              <div className="mt-4 text-[15px] leading-relaxed">
                <p className="font-semibold">You’ll be in time for</p>
                <ul>
                  {events.map((e) => (
                    <li key={e.id}>
                      <span className="tabular-nums">{e.time}</span> {e.title}, {e.room.charAt(0).toLocaleLowerCase(m.locale) + e.room.slice(1)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {can.move && <AddToCalendar event={visitEvent(m, v)} variant="primary" size="lg" locale={m.locale} domain={m.contact.email.split("@")[1]} />}
          {can.move && (
            <Button size="lg" variant="secondary" onClick={onMove}>
              Another time
            </Button>
          )}
          {can.refund && (
            <ConfirmPopover
              title="Cancel this visit?"
              description={v.paid ? `${money(v.paid)} goes back to your card, and your places go back on the key.` : "Your places go back on the key for somebody else."}
              confirmLabel="Cancel it"
              cancelLabel="Keep it"
              pendingLabel="Cancelling"
              doneLabel="Cancelled"
              errorTitle="Still booked"
              retryLabel="Try again"
              resultDuration={500}
              onConfirm={onCancel}
              onDone={onCancelled}
              className="[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11"
            >
              Cancel
            </ConfirmPopover>
          )}
          {(v.cancelled || can.over) && (
            <Button size="lg" onClick={onAgain}>
              Choose another day
            </Button>
          )}
        </div>
        {can.move && !can.refund && <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">It’s the day itself, so we can move your time but not pay it back.</p>}
      </div>
    </div>
  );
}

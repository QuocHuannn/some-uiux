"use client";
/** @registry part-of="template-guesthouse" */
/* Who is coming and when, for a new stay and for one that changes; and the stay afterwards, as the piece of the quilt that was cut out for it. */
import { useRef, useState, type FormEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Button } from "@/components/ui/some-uiux/button";
import { CardInput, EMPTY_CARD_INPUT, type CardInputDetails, type CardInputHandle, type CardInputValue } from "@/components/ui/some-uiux/card-input/card-input";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import type { House, Party, Piece, Stay } from "./guesthouse-data";
import { addDays, arrivalAt, arrivalOf, arrivalTimes, dayText, freeUntil, isWeekend, leavingOf, nightsBetween, nightsOf, people, quote, roomsOf, stayEvent, stayState, stillFree, type Clock, type Quote } from "./guesthouse-utils";
import { PUFF, Patch } from "./quilt";

export type Money = (n: number) => string;
export const DISPLAY = "font-(family-name:--display) font-black tracking-[-0.022em]";
export const H2 = cn(DISPLAY, "text-[30px] leading-[1.08] text-balance @min-[44rem]/cp:text-[42px]");
export const LINK = "cursor-pointer rounded-sm font-medium underline decoration-1 underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring";
/** How to reach the house, in the middle of a sentence. */
const reach = (h: House) => (h.contact.phone ? `ring ${h.contact.phone}` : `write to ${h.contact.email}`);
const timeOptions = (times: string[]) => times.map((t) => ({ value: t, label: t === "24:00" ? "Midnight, or later" : t === "12:00" ? "Noon, or before" : t }));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
export const word = (n: number) => NUMBERS[n] ?? String(n);
export const nightsText = (n: number) => `${word(n)} ${n === 1 ? "night" : "nights"}`;
export const list = (parts: string[]) => (parts.length < 2 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);
export const timeName = (t: string) => (t === "24:00" ? "midnight" : t === "12:00" ? "noon" : t);
export const partyText = (p: Party) => list([`${p.adults} ${p.adults === 1 ? "grown-up" : "grown-ups"}`, ...(p.children ? [`${p.children} ${p.children === 1 ? "child" : "children"}`] : []), ...(p.dog ? ["a dog"] : [])]);

/** "The Net Loft", "The Bay Room and The Twins", "The Pantry, then The Net Loft from Sat 9 Jan". */
export function piecesText(h: House, pieces: readonly Piece[]): string {
  const rooms = roomsOf(h, pieces);
  const later = pieces[1];
  return later && later.from !== pieces[0]?.from ? `${rooms[0]?.name}, then ${rooms[1]?.name} from ${dayText(later.from, h.locale)}` : list(rooms.map((r) => r.name));
}
export const spanText = (h: House, from: string, to: string) => {
  const year = from.slice(0, 4) !== to.slice(0, 4) ? "numeric" : undefined;
  return `${dayText(from, h.locale, { weekday: "short", day: "numeric", month: "short", year })} to ${dayText(to, h.locale, { weekday: "short", day: "numeric", month: "short", year })}`;
};

export function Sums({ rows }: { rows: { label: ReactNode; value: ReactNode; strong?: boolean }[] }) {
  return (
    <dl className="text-[15.5px] leading-snug">
      {rows.map((r, i) => (
        <div key={i} className={cn("flex items-baseline justify-between gap-6 border-t border-border py-2.5 first:border-0", r.strong && "border-t-2 border-foreground text-[18px] font-semibold")}>
          <dt className="min-w-0">{r.label}</dt>
          <dd className="flex-none text-end tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
export const quoteRows = (q: Quote, money: Money) => [...q.lines.map((l) => ({ label: l.label, value: l.sum < 0 ? `−${money(-l.sum)}` : money(l.sum) })), { label: "Altogether", value: money(q.total), strong: true }];

/** What somebody typed, kept while they look at other nights. */
export interface Details {
  name: string;
  email: string;
  arrival: string;
  note: string;
}
export type Request = Omit<Stay, "reference" | "cancelled">;

export interface BookingFormProps {
  house: House;
  pieces: Piece[];
  party: Party;
  now: Clock;
  /** The nights went while the form was open, or the day did. */
  gone: boolean;
  changing?: Stay;
  details: Details;
  onDetails: (d: Details) => void;
  money: Money;
  title: Ref<HTMLHeadingElement>;
  /** Books or changes it. Reject with an Error to keep the form and show its message. */
  onSubmit: (stay: Request, card: CardInputDetails | null) => Promise<void>;
  onBack: () => void;
}

export function BookingForm({ house: h, pieces, party, now, gone, changing, details, onDetails, money, title, onSubmit, onBack }: BookingFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const card = useRef<CardInputHandle>(null);
  const [value, setValue] = useState<CardInputValue>(EMPTY_CARD_INPUT);
  const [paid, setPaid] = useState<CardInputDetails | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const set = (patch: Partial<Details>) => {
    setRefusal(null);
    onDetails({ ...details, ...patch });
  };

  const from = arrivalOf(pieces);
  const to = leavingOf(pieces);
  const q = quote(h, pieces, party, money);
  const free = stillFree(h, from, now);
  const times = arrivalTimes(h).filter((t) => from > now.day || Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) > now.minute);
  // A time chosen for other nights may be over on these.
  const arrival = times.includes(details.arrival) ? details.arrival : "";
  const door = arrival ? arrivalAt(h, pieces, arrival) : null;
  const late = door?.no ? `${door.text} If you’ll be later, take another room, or ${reach(h)} first.` : undefined;
  const wrong = {
    name: changing || details.name.trim() ? undefined : "Who shall we put on the door?",
    email: changing ? undefined : !details.email ? "The booking and the door code go here." : EMAIL.test(details.email) ? undefined : "This address isn’t complete.",
    arrival: !arrival ? "A rough time is enough." : late,
  };
  const errors: Partial<typeof wrong> = tried ? wrong : { arrival: late };
  // A change never takes more now: the deposit stands and the rest is paid in the house.
  const back = changing ? Math.max(0, changing.deposit - q.total) : 0;
  const deposit = changing ? changing.deposit - back : q.deposit;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || gone) return;
    setTried(true);
    setRefusal(null);
    const field = wrong.name ? '[name="guest"]' : wrong.email ? 'input[inputmode="email"]' : wrong.arrival ? '[name="arrival"]' : null;
    if (field) return form.current?.querySelector<HTMLElement>(field)?.focus();
    if (!changing && !paid?.complete) return card.current?.focus();
    setBusy(true);
    try {
      await onSubmit({ pieces, party, name: details.name.trim(), email: details.email.trim(), arrival, note: details.note.trim(), total: q.total, deposit }, changing ? null : paid);
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : changing ? `We got no answer, so take it that your old nights still stand. Try again in a moment, or ${reach(h)}.` : `We got no answer, so we can’t say whether it went through. Look for our mail before you try again, or ${reach(h)}.`);
      setBusy(false);
    }
  };

  return (
    <form ref={form} noValidate onSubmit={submit} aria-labelledby="book-title" className="grid gap-x-16 gap-y-10 @min-[60rem]/cp:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0">
        <h2 id="book-title" ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
          {piecesText(h, pieces)}
        </h2>
        <p className="mt-3 text-[17px] leading-relaxed">
          {spanText(h, from, to)}, {nightsText(nightsBetween(from, to)).toLowerCase()}, {partyText(party)}.{" "}
          <button type="button" onClick={onBack} className={LINK}>
            Other nights
          </button>
        </p>
        <div className="mt-8 grid gap-x-6 gap-y-3 @min-[44rem]/cp:grid-cols-2">
          {!changing && (
            <>
              <FormField label="Your name" error={errors.name} hint="One name for all of you.">
                <Input size="lg" name="guest" aria-required autoComplete="name" value={details.name} onChange={(e) => set({ name: e.target.value })} />
              </FormField>
              <EmailInput size="lg" label="Email" aria-required autoComplete="email" value={details.email} onValueChange={(email) => set({ email })} error={errors.email} hint="The booking and the door code go here." />
            </>
          )}
          <FormField label="When do you get here?" error={errors.arrival} hint={door ? door.text : `Rooms are ready at ${h.arrive.from}.`} className="@min-[44rem]/cp:col-span-2">
            <Select size="lg" name="arrival" aria-required value={arrival} placeholder="Choose a time" onChange={(e) => set({ arrival: e.target.value })} options={timeOptions(times)} className="max-w-64" />
          </FormField>
          {!changing && (
            <FormField label="Anything we should know?" optional hint="A cot, an allergy, a ferry you have to catch." className="@min-[44rem]/cp:col-span-2">
              <Textarea minRows={2} autosize maxLength={400} value={details.note} onChange={(e) => set({ note: e.target.value })} />
            </FormField>
          )}
        </div>
        {!changing && (
          <div className="mt-5">
            <CardInput
              ref={card}
              size="lg"
              label="Card for the deposit"
              value={value}
              onChange={(v, d) => {
                setValue(v);
                setPaid(d);
                setRefusal(null);
              }}
              showErrors={tried}
            />
            {h.cardHint && <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{h.cardHint}</p>}
          </div>
        )}
      </div>
      <div className="h-fit min-w-0 border-t-2 border-foreground pt-2">
        <Sums
          rows={[
            ...quoteRows(q, money),
            { label: changing ? "Paid when you booked" : "Now, the first night", value: money(changing ? changing.deposit : deposit) },
            ...(back ? [{ label: "Back to your card", value: money(back) }] : []),
            { label: "When you’re here", value: money(q.total - deposit) },
          ]}
        />
        <p className="mt-3 text-[14.5px] leading-relaxed text-muted-foreground">
          {free ? `Change or cancel for nothing until ${dayText(freeUntil(h, from), h.locale, { weekday: "long", day: "numeric", month: "long" })}, ${h.free.time}. After that we keep the ${money(deposit)} you ${changing ? "have paid" : "pay now"} and nothing else.` : `You arrive within ${h.free.days} days, so if you cancel we keep the ${money(deposit)} you ${changing ? "have paid" : "pay now"}, and nothing else.`}
        </p>
        {(refusal || gone) && (
          <p role="alert" className="mt-4 border-s-4 border-destructive ps-3 text-[15.5px] leading-relaxed font-medium text-destructive">
            {refusal ?? "These nights went while you were typing. Nothing was taken from your card, and what you typed stays."}
          </p>
        )}
        {gone ? (
          <Button size="lg" onClick={onBack} className="mt-5 h-12! w-full text-[15px]!">
            Look at other nights
          </Button>
        ) : (
          <Button type="submit" size="lg" loading={busy} className="mt-5 h-12! w-full text-[15px]!">
            {changing ? "Change my stay" : `Book it and pay ${money(deposit)}`}
          </Button>
        )}
      </div>
    </form>
  );
}

/* ── The stay ── */

function CutPiece({ house: h, stay }: { house: House; stay: Stay }) {
  const from = arrivalOf(stay.pieces);
  const nights = nightsBetween(from, leavingOf(stay.pieces));
  // A long stay is folded into weeks, or its patches would shrink to nothing on a phone.
  const across = nights > 28 ? 14 : 7;
  const parts = Array.from({ length: Math.ceil(nights / across) }, (_, w) => w * across).flatMap((at) =>
    stay.pieces.flatMap((p) => {
      const start = Math.max(at, nightsBetween(from, p.from));
      const end = Math.min(at + across, nightsBetween(from, p.to));
      return end > start ? [{ room: p.room, column: start - at + 1, start, end }] : [];
    }),
  );
  return (
    <div aria-hidden="true" className={cn("grid gap-2", stay.cancelled && "opacity-45 saturate-50")} style={{ gridTemplateColumns: `repeat(${Math.min(across, Math.max(nights, 2))}, minmax(0, 8.5rem))` }}>
      {parts.map((p, i) => {
        const room = h.rooms.find((r) => r.id === p.room);
        return (
          room && (
            <div key={`${p.room}${p.start}`} style={{ gridColumn: `${p.column} / span ${p.end - p.start}`, gridRow: i + 1 }} className="su-cp-sew relative flex drop-shadow-[0_12px_10px_rgb(30_15_0/0.35)]">
              {nightsOf(addDays(from, p.start), addDays(from, p.end)).map((day) => (
                <div key={day} className="relative min-w-0 flex-1">
                  <div className={cn("relative aspect-square", PUFF)}>
                    <Patch room={room} weekend={isWeekend(day)} />
                  </div>
                </div>
              ))}
              {!stay.cancelled && (
                <>
                  <span className="absolute inset-0 border-[9px] border-(--casing)" />
                  <span className="absolute inset-[3px] border-[3px] border-dashed border-(--thread)" />
                </>
              )}
            </div>
          )
        );
      })}
    </div>
  );
}

export interface StayCardProps {
  house: House;
  stay: Stay;
  now: Clock;
  money: Money;
  title: Ref<HTMLHeadingElement>;
  onChange: () => void;
  onArrival: (time: string) => Promise<void>;
  onCancel: () => Promise<void>;
  /** With what goes back to the card. */
  onCancelled: (back: number) => void;
  onAgain: () => void;
}

export function StayCard({ house: h, stay: s, now, money, title, onChange, onArrival, onCancel, onCancelled, onAgain }: StayCardProps) {
  const from = arrivalOf(s.pieces);
  const to = leavingOf(s.pieces);
  const nights = nightsBetween(from, to);
  const can = stayState(h, s, now);
  const door = arrivalAt(h, s.pieces, s.arrival);
  const [saving, setSaving] = useState<"idle" | "busy" | "saved" | "failed">("idle");
  const [draft, setDraft] = useState<string | null>(null);
  const free = freeUntil(h, from);
  const times = arrivalTimes(h).filter((t) => from > now.day || t === s.arrival || Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) > now.minute);
  const shown = draft ?? s.arrival;
  const said = arrivalAt(h, s.pieces, shown);
  const change = async (time: string) => {
    setDraft(time);
    if (arrivalAt(h, s.pieces, time).no) return setSaving("idle");
    setSaving("busy");
    try {
      await onArrival(time);
      setDraft(null);
      setSaving("saved");
    } catch {
      // Back to what the house knows, so that the same time can be chosen again.
      setDraft(null);
      setSaving("failed");
    }
  };
  // Worked out when it is pressed: the deadline may pass while the house answers.
  const back = useRef(0);

  const heading = s.cancelled ? "Your patches are back on the quilt." : can.phase === "over" ? "The bed is stripped and the window’s open." : can.phase === "here" ? "Good to have you here." : can.phase === "door" ? `Your ${s.pieces.filter((p) => p.from === from).length > 1 ? "rooms are" : "room is"} ready.` : `${nightsText(nights)} cut out for you.`;
  return (
    <div className="grid items-start gap-x-16 gap-y-10 @min-[60rem]/cp:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <h1 ref={title} tabIndex={-1} className={cn(DISPLAY, "text-[42px] leading-[1.02] text-balance outline-none @min-[44rem]/cp:text-[64px]")}>
          {heading}
        </h1>
        <p className="mt-5 max-w-[50ch] text-[18px] leading-relaxed">
          {s.cancelled
            ? s.cancelled.back
              ? `Your stay is cancelled. ${money(s.cancelled.back)} goes back to your card within five working days.`
              : `Your stay is cancelled. We keep the ${money(s.deposit)} you paid, as we said when you booked. There’s nothing more to pay.`
            : can.phase === "over"
              ? `You were here from ${spanText(h, from, to)}. If you left something behind, it’s on the shelf in the hall.`
              : `${piecesText(h, s.pieces)}, ${spanText(h, from, to)}. ${can.phase === "here" ? `${s.pieces.length > 1 && s.pieces[1]!.from === from ? "The rooms are" : "The room is"} yours until ${h.leave} on ${dayText(to, h.locale, { weekday: "long" })}.` : door.text}`}
        </p>
        <div className="mt-9">
          <CutPiece house={h} stay={s} />
        </div>
      </div>
      <div className="min-w-0 rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-background p-6 text-foreground [--ring:var(--primary)] @min-[44rem]/cp:p-8">
        <Sums
          rows={[
            { label: "Booking", value: <span className="font-semibold select-all">{s.reference}</span> },
            { label: "Name", value: s.name },
            { label: "Who", value: partyText(s.party) },
            ...(s.cancelled
              ? [{ label: "Paid", value: money(s.deposit) }, { label: "Back to you", value: money(s.cancelled.back), strong: true }]
              : [
                  { label: "Altogether", value: money(s.total) },
                  { label: "Paid already", value: money(s.deposit) },
                  { label: can.phase === "over" ? "Paid here" : "When you’re here", value: money(s.total - s.deposit), strong: true },
                ]),
          ]}
        />
        {(can.phase === "before" || can.phase === "door") && !s.cancelled && (
          <>
            <div className="mt-4">
              <FormField label="You get here at" error={said.no ? `${said.text} We still expect you at ${timeName(s.arrival)}. If you’ll be later, ${reach(h)}.` : saving === "failed" ? `That didn’t get through. We still expect you at ${timeName(s.arrival)}. Choose it again in a moment.` : undefined} hint={saving === "busy" ? "Telling the house." : saving === "saved" ? `We’ll expect you at ${timeName(s.arrival)}.` : "Change it as often as the ferry does."}>
                <Select size="lg" value={shown} onChange={(e) => change(e.target.value)} options={timeOptions(times)} className="max-w-52" />
              </FormField>
              <span role="status" className="sr-only">
                {saving === "saved" ? `We’ll expect you at ${timeName(s.arrival)}.` : ""}
              </span>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <AddToCalendar event={stayEvent(h, s)} variant="primary" size="lg" locale={h.locale} domain={h.contact.email.split("@")[1]} />
              {can.change && (
                <Button size="lg" variant="secondary" onClick={onChange}>
                  Change the nights
                </Button>
              )}
              {can.cancel && (
                <ConfirmPopover
                  title="Cancel this stay?"
                  description={can.change ? `The ${money(s.deposit)} you paid goes back to your card.` : `It’s less than ${h.free.days} days, so we keep the ${money(s.deposit)} you paid. You owe nothing else.`}
                  confirmLabel="Cancel it"
                  cancelLabel="Keep it"
                  pendingLabel="Cancelling"
                  doneLabel="Cancelled"
                  errorTitle="Still booked"
                  retryLabel="Try again"
                  resultDuration={500}
                  onConfirm={() => {
                    back.current = can.change ? s.deposit : 0;
                    return onCancel();
                  }}
                  onDone={() => onCancelled(back.current)}
                  className="[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11"
                >
                  Cancel
                </ConfirmPopover>
              )}
            </div>
            <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">
              {can.change
                ? `Change or cancel for nothing until ${dayText(free, h.locale, { weekday: "long", day: "numeric", month: "long" })}, ${h.free.time}.`
                : `The days for changing are over, but ${reach(h)} and we’ll see what we can do.`}
              {people(s.party) > 4 ? " Breakfast for all of you is at the long table." : ""}
            </p>
          </>
        )}
        {(s.cancelled || can.phase === "over") && (
          <Button size="lg" onClick={onAgain} className="mt-5">
            Look at other nights
          </Button>
        )}
      </div>
    </div>
  );
}

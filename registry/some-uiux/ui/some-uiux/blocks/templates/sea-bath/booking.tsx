"use client";
/** @registry part-of="template-sea-bath" */
/* Who is coming and what they borrow, the pay button that prints the receipt, and the booking afterwards. */
import { useRef, useState, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Button } from "@/components/ui/some-uiux/button";
import { CardInput, EMPTY_CARD_INPUT, type CardInputDetails, type CardInputHandle, type CardInputValue } from "@/components/ui/some-uiux/card-input/card-input";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { ReceiptPrinter } from "@/components/ui/some-uiux/receipt-printer/receipt-printer";
import { SentenceConfirm } from "@/components/ui/some-uiux/sentence-confirm/sentence-confirm";
import type { Bath, Booking } from "./sea-bath-data";
import { calendarEvent, clockAt, dayText, nearDay, orderLines, places, seaState, termsOf, totalOf, upper, wetText, type Session } from "./sea-bath-utils";

export const DISPLAY = "font-(family-name:--display) font-bold tracking-[-0.018em]";
export const H2 = cn(DISPLAY, "text-[32px] leading-[1.06] text-balance @min-[44rem]/bath:text-[46px]");
export const LINK = "cursor-pointer rounded-sm font-medium underline decoration-1 underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type Request = Omit<Booking, "reference" | "cancelled">;
/** What somebody typed, kept while they look at other sessions. */
export interface Details {
  name: string;
  email: string;
  extras: Record<string, number>;
}

export interface BookingDeskProps {
  bath: Bath;
  /** The session that is chosen above, when it can be had. */
  session: Session | null;
  people: number;
  first: boolean;
  details: Details;
  onDetails: (d: Details) => void;
  booking: Booking | null;
  /** The booking was there when the page opened: its receipt is printed already. */
  opened: boolean;
  now: number;
  /** "£28", or "£28.00" in a sum. */
  money: (n: number, sum?: boolean) => string;
  title: Ref<HTMLHeadingElement>;
  /** Takes the money and books. Throw an Error to refuse. */
  onPay: (r: Request, card: CardInputDetails) => Promise<void>;
  onMove: (to: Session) => Promise<void>;
  onCancel: (back: number) => Promise<void>;
  onCancelled: () => void;
  onAgain: () => void;
  onLook: () => void;
}

export function BookingDesk({ bath, session: s, people, first, details, onDetails, booking, opened, now, money, title, onPay, onMove, onCancel, onCancelled, onAgain, onLook }: BookingDeskProps) {
  const fields = useRef<HTMLDivElement>(null);
  const cardRef = useRef<CardInputHandle>(null);
  const [value, setValue] = useState<CardInputValue>(EMPTY_CARD_INPUT);
  const [card, setCard] = useState<CardInputDetails | null>(null);
  const [tried, setTried] = useState(false);
  const [short, setShort] = useState(false);
  // A booking that moved gets a new receipt: the old one names the wrong hour.
  const [issue, setIssue] = useState(0);
  const set = (patch: Partial<Details>) => onDetails({ ...details, ...patch });

  const order = booking ?? { people, extras: details.extras };
  const lines = orderLines(bath, order);
  const total = totalOf(lines);
  const when = booking ?? s;
  // Said before anybody pays, not after, and about what they pay for.
  const late = !!s && !booking && now >= s.start - bath.terms.free * 3_600_000;
  const wrong = {
    name: details.name.trim() ? undefined : "Your name goes on the hook.",
    email: !details.email.trim() ? "We send the booking there." : EMAIL.test(details.email.trim()) ? undefined : "This address isn’t complete.",
  };

  const pay = async () => {
    setTried(true);
    setShort(true);
    if (!s) return "Choose a session first.";
    if (wrong.name || wrong.email || !card?.complete) {
      if (wrong.name || wrong.email) fields.current?.querySelector<HTMLElement>(wrong.name ? '[name="guest"]' : 'input[inputmode="email"]')?.focus();
      else cardRef.current?.focus();
      return `${wrong.name ? "We need your name" : wrong.email ? "We need your email" : "The card isn’t complete"}. Nothing was taken.`;
    }
    setShort(false);
    await onPay({ day: s.day, time: s.time, people, first, extras: Object.fromEntries(lines.slice(1).map((l) => [l.id, l.quantity])), name: details.name.trim(), email: details.email.trim(), total }, card);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-16 gap-y-12 @min-[60rem]/bath:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0">
        {booking ? (
          <Booked bath={bath} booking={booking} session={s} now={now} money={money} title={title} onMove={async (to) => {
            await onMove(to);
            setIssue((n) => n + 1);
          }} onCancel={onCancel} onCancelled={onCancelled} onAgain={onAgain} onLook={onLook} />
        ) : (
          <>
            <h2 ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
              {s ? `${upper(places(people))} on ${dayText(s.day, bath.locale, { weekday: "long" })}` : "Your places"}
            </h2>
            <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed">
              {s ? `${dayText(s.day, bath.locale)}, ${s.time}. ${wetText(s)} ` : "No session is chosen yet. "}
              <button type="button" onClick={onLook} className={LINK}>
                {s ? "Other water" : "Choose one"}
              </button>
            </p>
            <div ref={fields} className="mt-8 grid gap-x-3 gap-y-3 @min-[44rem]/bath:grid-cols-2">
              <FormField label="Your name" error={tried ? wrong.name : undefined} hint="One is enough for all of you.">
                <Input size="lg" name="guest" aria-required autoComplete="name" value={details.name} onChange={(e) => set({ name: e.target.value })} />
              </FormField>
              {/* Its hint sits 3px lower than a form field's; here the two stand side by side. */}
              <EmailInput size="lg" className="[&>div:last-child]:-mt-[3px]" label="Email" aria-required autoComplete="email" value={details.email} onValueChange={(email) => set({ email })} error={tried ? wrong.email : undefined} hint="The booking goes here." />
            </div>
            <fieldset className="mt-6 min-w-0">
              <legend className="text-[15px] font-semibold">To borrow</legend>
              <div className="mt-1">
                {bath.extras.map((x) => (
                  <div key={x.id} className="flex items-center gap-5 border-t border-border py-3 first:border-0">
                    <p className="min-w-0 flex-1 text-[16px] leading-snug">
                      {x.name}, {money(x.price)}
                      <span className="block text-[14.5px] text-muted-foreground">{x.detail}</span>
                    </p>
                    <NumberField size="lg" aria-label={`${x.name}, how many`} min={0} max={people} locale={bath.locale} value={Math.min(details.extras[x.id] ?? 0, people)} onValueChange={(n) => set({ extras: { ...details.extras, [x.id]: n ?? 0 } })} className="w-[7.5rem] flex-none" />
                  </div>
                ))}
              </div>
            </fieldset>
            <div className="mt-5">
              <CardInput
                ref={cardRef}
                size="lg"
                label="Card"
                value={value}
                onChange={(v, d) => {
                  setValue(v);
                  setCard(d);
                }}
                showErrors={tried}
              />
              {bath.cardHint && <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{bath.cardHint}</p>}
            </div>
          </>
        )}
      </div>

      {booking?.cancelled ? (
        <Sums
          rows={[
            { label: "Paid", value: money(booking.total, true) },
            { label: "We keep", value: money(booking.total - booking.cancelled.back, true) },
            { label: "Back to your card", value: money(booking.cancelled.back, true), strong: true },
          ]}
        />
      ) : (
        <ReceiptPrinter
          key={issue}
          className="mx-auto max-w-[25rem] @min-[60rem]/bath:mx-0"
          merchant={bath.name}
          currency={bath.currency}
          locale={bath.locale}
          lines={lines}
          details={when ? [...(booking ? [{ label: "Booking", value: booking.reference }] : []), { label: "Session", value: `${dayText(when.day, bath.locale, { weekday: "short", day: "numeric", month: "short" })}, ${when.time}` }] : []}
          note="Show this, or just say your name"
          code={when ? `${when.day}-${when.time.replace(":", "")}` : undefined}
          defaultStatus={opened || issue ? "paid" : "idle"}
          disabled={!s && !booking}
          onPay={pay}
          labels={{ retry: (t) => (short ? `Pay ${t}` : `Try again, ${t}`), failed: "We got no answer, so we can’t say whether it went through. Look for our mail before you try again." }}
          footer={late ? `It starts in less than ${bath.terms.free} hours, so we can’t give back what the ${people === 1 ? "place costs" : "places cost"}.` : `Cancel for nothing until ${bath.terms.free} hours before.`}
        >
          <div className="flex items-start justify-between gap-6 pb-5">
            <p className="min-w-0 text-[16px] leading-snug">
              <span className={cn(DISPLAY, "block text-[23px] leading-tight")}>{when ? `${dayText(when.day, bath.locale, { weekday: "long" })}, ${when.time}` : "No session yet"}</span>
              {s && !booking && <span className="mt-1 block text-muted-foreground">{s.state.name}, {s.wet} of {bath.steps.count} steps</span>}
            </p>
            {s && !booking && (
              <span aria-hidden="true" className="relative block h-14 w-10 flex-none overflow-clip rounded-[min(5px,calc(var(--radius,1rem)*99))] bg-muted">
                <span className="absolute inset-0 border-t-2 border-(--crest) bg-(--deep) transition-transform duration-700 motion-reduce:transition-none" style={{ transform: `translateY(${((1 - s.level) * 100).toFixed(1)}%)` }} />
              </span>
            )}
          </div>
          <Sums rows={[...lines.map((l) => ({ label: l.quantity === 1 ? l.name : `${l.name}, ${l.quantity}`, value: money(l.quantity * l.amount, true) })), { label: "Altogether", value: money(total, true), strong: true }]} />
        </ReceiptPrinter>
      )}
    </div>
  );
}

function Sums({ rows }: { rows: { label: ReactNode; value: ReactNode; strong?: boolean }[] }) {
  return (
    <dl className="border-t-2 border-foreground pt-1 text-[16px] leading-snug">
      {rows.map((r, i) => (
        <div key={i} className={cn("flex items-baseline justify-between gap-6 border-t border-border py-2.5 first:border-0", r.strong && "text-[19px] font-semibold")}>
          <dt className="min-w-0">{r.label}</dt>
          <dd className="flex-none text-end tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Booked({ bath, booking: b, session: s, now, money, title, onMove, onCancel, onCancelled, onAgain, onLook }: Pick<BookingDeskProps, "bath" | "session" | "now" | "money" | "title" | "onMove" | "onCancel" | "onCancelled" | "onAgain" | "onLook"> & { booking: Booking }) {
  const [asking, setAsking] = useState(false);
  const [moving, setMoving] = useState<"idle" | "busy">("idle");
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  // The page changes once the dialog is gone, so that focus has somewhere to go.
  const dialog = useRef({ open: false, done: false });
  const ask = (open: boolean) => {
    dialog.current.open = open;
    setAsking(open);
    if (!open && dialog.current.done) onCancelled();
  };
  const t = termsOf(bath, b, now);
  const until = clockAt(bath.timeZone, t.freeUntil);
  const other = s && `${s.day}T${s.time}` !== `${b.day}T${b.time}` ? s : null;
  const today = clockAt(bath.timeZone, now).day;
  const weekday = nearDay(b.day, today, bath.locale);
  const where = other && `${nearDay(other.day, today, bath.locale)} at ${other.time}`;

  const move = async () => {
    if (!other || moving === "busy") return;
    setMoving("busy");
    setSaid(null);
    try {
      await onMove(other);
      setSaid({ text: `Moved to ${where}. ${upper(seaState(bath, other.wet).name)}.` });
    } catch (e) {
      setSaid({ text: e instanceof Error && e.message ? e.message : `That didn’t get through. You still have ${weekday} at ${b.time}.`, bad: true });
    }
    setMoving("idle");
  };

  if (b.cancelled)
    return (
      <>
        <h2 ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
          The sea will be here.
        </h2>
        <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed">
          Your {b.people === 1 ? "place" : "places"} on {weekday} {b.people === 1 ? "is" : "are"} free for somebody else. {b.cancelled.back ? `${money(b.cancelled.back)} goes back to your card within five working days.` : "It was too late to give the money back, as we said when you booked."}
        </p>
        <Button size="lg" onClick={onAgain} className="mt-6">
          Book another day
        </Button>
      </>
    );

  return (
    <>
      <h2 ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
        {t.phase === "before" ? `See you on ${dayText(b.day, bath.locale, { weekday: "long" })}, ${b.name.split(" ")[0]}.` : t.phase === "now" ? "You should be in here." : "Hope you’re warm again."}
      </h2>
      <p className="mt-4 max-w-[54ch] text-[17px] leading-relaxed">
        {upper(places(b.people))}, {dayText(b.day, bath.locale)} at {b.time}. Booking <span className="font-semibold whitespace-nowrap select-all">{b.reference}</span>, sent to <span className="wrap-anywhere">{b.email}</span>. {t.phase === "before" && bath.arrive}
      </p>
      {t.phase === "before" && (
        <>
          <h3 className="mt-7 text-[15px] font-semibold">Bring</h3>
          <ul className="mt-1.5 grid gap-1 text-[16px]">
            {bath.bring.map((x) => (
              <li key={x} className="flex gap-2.5 before:mt-[0.6em] before:size-1.5 before:flex-none before:rounded-full before:bg-(--float)">
                {x}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-2 @min-[44rem]/bath:gap-3">
            <AddToCalendar event={calendarEvent(bath, b)} variant="secondary" size="lg" locale={bath.locale} domain={bath.contact.email.split("@")[1]} />
            {t.move &&
              (other ? (
                <Button size="lg" loading={moving === "busy"} onClick={move}>
                  Move to {where}
                </Button>
              ) : (
                <Button size="lg" variant="secondary" onClick={onLook}>
                  Move it
                </Button>
              ))}
            <Button size="lg" variant="ghost" disabled={moving === "busy"} onClick={() => ask(true)} className="px-3!">
              Cancel
            </Button>
          </div>
          <p role="status" className={cn("mt-4 text-[15.5px] leading-relaxed", said?.bad ? "font-medium text-destructive" : "text-muted-foreground")}>
            {said && `${said.text} `}
            {!said?.bad &&
              (t.free
                ? `Move it until ${bath.terms.move} hours before. Cancel for nothing until ${nearDay(until.day, today, bath.locale)}, ${until.time}.`
                : t.move
                  ? `You can still move it. If you cancel now we keep ${money(b.total - t.back)} for the ${b.people === 1 ? "place" : "places"}.`
                  : `It’s too late to move it. If you cancel now we keep ${money(b.total - t.back)} for the ${b.people === 1 ? "place" : "places"}.`)}
          </p>
        </>
      )}
      {t.phase === "over" && (
        <Button size="lg" onClick={onAgain} className="mt-6">
          Book another day
        </Button>
      )}
      <SentenceConfirm
        open={asking}
        onOpenChange={ask}
        verb="Give up"
        object={`${places(b.people)} on ${weekday} at ${b.time}`}
        done="Given up"
        keep="Keep"
        description={t.back === b.total ? `All ${money(b.total)} goes back to your card.` : t.back ? `${money(t.back)} for what you wanted to borrow goes back to your card. We keep the rest.` : `It’s less than ${bath.terms.free} hours, so nothing goes back to your card.`}
        labels={{ working: "Giving up…", failed: `That didn’t get through. You still have your ${b.people === 1 ? "place" : "places"}.` }}
        closeAfter={900}
        onConfirm={async () => {
          await onCancel(t.back);
          dialog.current.done = true;
          if (!dialog.current.open) onCancelled();
        }}
      />
    </>
  );
}

"use client";
/** @registry part-of="template-band" */
/* The tour as a list, nearest first once the visitor says where they are. The chosen night opens in place: tickets, a waiting list, or why not. */
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Button } from "@/components/ui/some-uiux/button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import type { Band, Show } from "./band-data";
import { EMAIL, type Money } from "./basket";
import { dayIn, dayText, showEvent, ticketState, type TicketState } from "./band-utils";
import { useFocusAfter } from "./use-focus-after";

export const DISPLAY = "font-(family-name:--display) font-black [font-stretch:condensed] tracking-[-0.03em]";

export interface ShowsProps {
  band: Band;
  shows: { show: Show; km: number | null }[];
  now: Date;
  money: Money;
  value: string | null;
  onValueChange: (id: string) => void;
  /** Tickets of a show already in the basket. */
  inBasket: (id: string) => number;
  onAdd: (show: Show, count: number) => void;
  onBasket: () => void;
  /** Place on the waiting list, by show. */
  waiting: Record<string, number>;
  onWait: (show: Show, email: string, count: number) => Promise<void>;
  onLeave: (show: Show) => void;
  /** On a phone the room is above the list. */
  onRoom: () => void;
}

function stateText(s: Show, state: TicketState, money: Money, locale: string, waiting?: number): { text: string; strong: boolean } {
  switch (state.is) {
    case "cancelled":
      return { text: "Cancelled", strong: true };
    case "full":
      return { text: waiting ? `You’re number ${waiting}` : "Sold out", strong: true };
    case "low":
      return { text: `Last ${state.left}`, strong: true };
    case "soon":
      return { text: `From ${saleTime(state.from, s.timeZone, locale)}`, strong: false };
    default:
      return { text: money(s.price), strong: false };
  }
}
const saleTime = (at: Date, timeZone: string, locale: string) => new Intl.DateTimeFormat(locale, { timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at).replace(",", "");

export function Shows(props: ShowsProps) {
  const { band, shows, now, money, value, onValueChange, waiting } = props;
  return (
    <ul className="border-t-2 border-foreground">
      {shows.map(({ show, km }) => {
        const state = ticketState(show, now);
        const on = show.id === value;
        const say = stateText(show, state, money, band.locale, waiting[show.id]);
        return (
          <li key={show.id} data-show={show.id} className={cn("border-b-2 border-foreground", on && "su-band-night dark border-background bg-background text-foreground")}>
            <h3>
              <button type="button" aria-expanded={on} aria-controls={`night-${show.id}`} onClick={() => onValueChange(show.id)} className={cn("grid w-full cursor-pointer grid-cols-[3.4rem_minmax(0,1fr)_auto] items-center gap-x-3 px-5 py-2.5 text-start transition-colors duration-(--su-dur-fast) @min-[60rem]/band:gap-x-5 @min-[60rem]/band:px-8", !on && "hover:bg-(--hover)", "outline-offset-[-3px]!", focusRing)}>
                <span className="leading-none tabular-nums">
                  <span className={cn(DISPLAY, "block text-[30px] leading-[0.9]", state.is === "cancelled" && "line-through decoration-[3px]")}>{Number(show.day.slice(8))}</span>
                  <span className="mt-1 block text-[12px] font-semibold">{dayText(show.day, band.locale, { weekday: "short" })} {dayText(show.day, band.locale, { month: "short" })}</span>
                </span>
                <span className="min-w-0">
                  <span className={cn(DISPLAY, "block truncate text-[30px] leading-[1.02] @min-[60rem]/band:text-[34px]", state.is === "cancelled" && "line-through decoration-[3px]")}>{show.town.name}</span>
                  <span className={cn("block truncate text-[14px]", on ? "text-muted-foreground" : "text-(--ink-soft)")}>
                    {show.venue}
                    {km !== null && `, ${km < 15 ? "right here" : `${km.toLocaleString(band.locale)} km`}`}
                  </span>
                </span>
                <span className={cn("text-end text-[15px] font-semibold whitespace-nowrap tabular-nums", say.strong && "rounded-[3px] bg-foreground px-2 py-1 text-[13px] text-background")}>{say.text}</span>
              </button>
            </h3>
            {on && (
              <div id={`night-${show.id}`} className="su-band-open px-5 pb-6 @min-[60rem]/band:ps-[6.65rem] @min-[60rem]/band:pe-8">
                <Night {...props} show={show} state={state} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Facts({ show }: { show: Show }) {
  return (
    <p className="text-[15px] leading-relaxed">
      Doors {show.doors}, we’re on at {show.on}.{show.support ? ` First: ${show.support}.` : ""} {show.address}, {show.town.country}. {show.room.note}
    </p>
  );
}

function Night({ band, show, state, money, inBasket, onAdd, onBasket, waiting, onWait, onLeave, onRoom }: ShowsProps & { show: Show; state: TicketState }) {
  const has = inBasket(show.id);
  const [count, setCount] = useState(2);
  const toBasket = useRef<HTMLButtonElement>(null);
  const focusSoon = useFocusAfter();
  const room = (
    <button type="button" onClick={onRoom} className={cn("cursor-pointer rounded-sm text-[15px] font-medium underline underline-offset-4 @min-[60rem]/band:hidden", focusRing)}>
      Hear it in this room
    </button>
  );
  let body: ReactNode;
  if (state.is === "cancelled") {
    body = (
      <>
        <p className="max-w-[52ch] text-[15px] leading-relaxed">{show.cancelled}</p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          Nothing back after a week? Write to{" "}
          <a href={`mailto:${band.contact.email}`} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>
            {band.contact.email}
          </a>
          .
        </p>
      </>
    );
  } else if (state.is === "full") {
    body = (
      <>
        <Facts show={show} />
        <Waiting key={show.id} band={band} show={show} place={waiting[show.id]} onWait={onWait} onLeave={onLeave} />
      </>
    );
  } else if (state.is === "soon") {
    const at = saleTime(state.from, show.timeZone, band.locale);
    const wall = state.from.toISOString();
    body = (
      <>
        <Facts show={show} />
        <p className="mt-3 text-[15px] leading-relaxed">
          {state.left} tickets at {money(show.price)}, from {dayText(dayIn(show.timeZone, state.from), band.locale)}, {at.split(" ").at(-1)} in {show.town.name}. They last about a day.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <AddToCalendar event={{ id: `${show.id}-sale`, title: `Tickets: ${band.name}, ${show.town.name}`, start: wall, end: new Date(state.from.getTime() + 900000).toISOString(), timeZone: show.timeZone, remind: 5, description: `${money(show.price)}, at most ${band.tickets.perOrder} each.` }} variant="primary" messages={{ label: "Remind me" }} locale={band.locale} />
          {room}
        </div>
      </>
    );
  } else {
    const most = Math.min(band.tickets.perOrder, state.left);
    const free = most - has;
    const n = Math.min(count, Math.max(1, free));
    body = (
      <>
        <Facts show={show} />
        {state.is === "low" && <p className="mt-2 text-[15px] leading-relaxed font-semibold">{state.left === 1 ? "One ticket" : `${state.left} tickets`} left of {show.capacity}.</p>}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-3">
          {free > 0 ? (
            <>
              <NumberField aria-label={`Tickets for ${show.town.name}`} size="lg" value={n} min={1} max={free} locale={band.locale} onValueChange={(v) => setCount(v ?? 1)} className="w-32" incrementLabel="One more ticket" decrementLabel="One ticket fewer" />
              <Button
                size="lg"
                onClick={() => {
                  onAdd(show, n);
                  // With the last ones in the basket there is no button here any more.
                  if (n >= free) focusSoon(() => toBasket.current);
                }}
              >
                Add for {money(show.price * n)}
              </Button>
            </>
          ) : null}
          {has > 0 && (
            <Button ref={toBasket} size="lg" variant={free > 0 ? "secondary" : "primary"} onClick={onBasket}>
              {has === 1 ? "1 ticket" : `${has} tickets`} in the basket
            </Button>
          )}
          {!has && <AddToCalendar event={showEvent(band, show)} size="lg" locale={band.locale} domain={band.contact.email.split("@")[1]} />}
        </div>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
          {free > 0 ? band.tickets.fee : state.left <= has ? "Those are all of them." : `${band.tickets.perOrder} is the most in one order. For more, write to us.`}
        </p>
        <div className="mt-3">{room}</div>
      </>
    );
  }
  return body;
}

function Waiting({ band, show, place, onWait, onLeave }: { band: Band; show: Show; place?: number; onWait: ShowsProps["onWait"]; onLeave: ShowsProps["onLeave"] }) {
  const said = useRef<HTMLParagraphElement>(null);
  const field = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [count, setCount] = useState(2);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!EMAIL.test(email)) {
      setError(email ? "This address isn’t complete." : "We write here when a ticket comes back.");
      field.current?.querySelector("input")?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onWait(show, email.trim(), count);
      requestAnimationFrame(() => requestAnimationFrame(() => said.current?.focus()));
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "The list didn’t answer. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };
  if (place)
    return (
      <div className="mt-3">
        <p ref={said} tabIndex={-1} className="text-[15px] leading-relaxed font-semibold outline-none">
          You’re number {place} in the queue. When a ticket comes back we write to the first in line, and you have six hours to take it.
        </p>
        <button type="button" onClick={() => onLeave(show)} className={cn("mt-3 cursor-pointer rounded-sm text-[15px] font-medium underline underline-offset-4", focusRing)}>
          Leave the queue
        </button>
      </div>
    );
  return (
    <form ref={field} noValidate onSubmit={submit} className="mt-3">
      <p className="text-[15px] leading-relaxed">
        All {show.capacity} are gone, and {!show.waiting ? "nobody is waiting yet" : show.waiting === 1 ? "one person is waiting" : `${show.waiting} people are waiting`}. About one ticket in fifteen comes back. Until then you hear us through the wall.
      </p>
      <div className="mt-3 grid max-w-[34rem] gap-x-4 gap-y-1 @min-[30rem]/band:grid-cols-[minmax(0,1fr)_8rem]">
        <EmailInput
          size="lg"
          label="Email"
          autoComplete="email"
          value={email}
          onValueChange={(v) => {
            setEmail(v);
            setError(null);
          }}
          error={error ?? undefined}
          hint="Only for this ticket."
        />
        <FormField label="Tickets">
          <NumberField size="lg" value={count} min={1} max={band.tickets.perOrder} locale={band.locale} onValueChange={(n) => setCount(n ?? 1)} />
        </FormField>
      </div>
      <Button type="submit" size="lg" loading={busy} className="mt-3">
        Join the queue
      </Button>
    </form>
  );
}

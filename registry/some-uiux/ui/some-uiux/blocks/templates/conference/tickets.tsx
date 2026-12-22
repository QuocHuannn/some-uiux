"use client";
/** @registry part-of="template-conference" */
/** Tickets: counts per type, an order that adds up, and what happens after it is sent. */
import { useId, useRef, useState, type FormEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { Lanyard } from "./cloth";
import type { Conference, Session, Ticket } from "./conference-data";
import { capOf, dayLabel, isEmail, money, sumOrder, ticketsFor, type OrderSum } from "./conference-utils";
import { saveIcs } from "./my-days";

export interface Order {
  name: string;
  email: string;
  sum: OrderSum;
  /** Ids of the sessions the buyer picked, for the lanyard and the head count in each room. */
  sessions: string[];
  /** The reference of the held order this one takes the place of. */
  replaces?: string;
}

export interface TicketsProps {
  conf: Conference;
  picked: Session[];
  /** Sends the order and returns its reference. Reject with an Error to keep the form and show its message. */
  onOrder: (order: Order) => Promise<string>;
  /** Puts an address on the returns list of a sold out ticket. */
  onReturns: (ticket: Ticket, email: string) => Promise<void>;
  heading: string;
}

/** Nobody buys half a ticket. */
const WHOLE: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

function Returns({ ticket, onReturns }: { ticket: Ticket } & Pick<TicketsProps, "onReturns">) {
  const [state, setState] = useState<"closed" | "open" | "busy" | "done">("closed");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const answer = useRef<HTMLParagraphElement>(null);
  if (state === "done")
    return (
      <p ref={answer} tabIndex={-1} className="text-[15px] leading-6 [overflow-wrap:anywhere] outline-none">
        If one comes back, we write to {email}. First come, first served.
      </p>
    );
  if (state === "closed")
    return (
      <Button variant="secondary" onClick={() => (setState("open"), requestAnimationFrame(() => field.current?.focus()))}>
        Tell me if one comes back
      </Button>
    );
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "busy") return;
    if (!isEmail(email)) {
      setError("Enter an address like name@example.com");
      field.current?.focus();
      return;
    }
    setError("");
    setState("busy");
    try {
      await onReturns(ticket, email.trim());
      setState("done");
      requestAnimationFrame(() => answer.current?.focus());
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "That did not go through. Try again.");
      setState("open");
    }
  };
  return (
    <form noValidate onSubmit={send} className="flex max-w-[26rem] flex-wrap items-start gap-2">
      <EmailInput ref={field} className="min-w-0 flex-1 basis-56" label="Email for the returns list" value={email} onValueChange={(v) => (setEmail(v), setError(""))} error={error || undefined} autoComplete="email" />
      <Button type="submit" loading={state === "busy"} className="mt-[26px]">
        Add me
      </Button>
    </form>
  );
}

export function Tickets({ conf, picked, onOrder, onReturns, heading }: TicketsProps) {
  const id = useId();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [lunches, setLunches] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState("");
  const [done, setDone] = useState<{ reference: string; order: Order } | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const emailField = useRef<HTMLInputElement>(null);

  const sum = sumOrder(conf, counts, lunches);
  const fit = ticketsFor(conf, picked);
  const fitNames = fit.map((t) => t.name).join(" and ");
  const stream = conf.tickets.find((t) => t.stream && t.left !== 0);
  const unstreamed = picked.filter((s) => !s.streamed).length;
  const days = [...new Set(picked.map((s) => s.day))];
  const eur = (v: number) => money(v, conf);

  const wrong = {
    tickets: sum.tickets === 0 ? "Choose at least one ticket" : "",
    name: name.trim() ? "" : "Whose name goes on the order?",
    email: isEmail(email) ? "" : "Enter an address like name@example.com",
  };
  const set = (t: Ticket, n: number | null) => {
    setRefusal("");
    setCounts((c) => ({ ...c, [t.id]: n ?? 0 }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal("");
    const first = wrong.tickets ? table.current?.querySelector("input") : wrong.name ? nameField.current : wrong.email ? emailField.current : null;
    if (wrong.tickets || wrong.name || wrong.email) {
      first?.focus();
      return;
    }
    const order: Order = { name: name.trim(), email: email.trim(), sum, sessions: picked.map((s) => s.id), ...(held ? { replaces: held } : null) };
    setBusy(true);
    try {
      const reference = await onOrder(order);
      setDone({ reference, order });
      setHeld(reference);
      setTried(false);
      requestAnimationFrame(() => title.current?.focus());
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : "The order did not go through. Nothing was reserved. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    const people = done.order.sum.lines.filter((l) => !conf.tickets.find((t) => t.id === l.id)?.stream).reduce((n, l) => n + l.count, 0);
    return (
      <div>
        <h2 ref={title} tabIndex={-1} className={cn(heading, "[overflow-wrap:anywhere] outline-none")}>
          {people > 0 ? `Held for you, ${done.order.name.split(/\s+/)[0]}` : `See you on the stream, ${done.order.name.split(/\s+/)[0]}`}
        </h2>
        <p className="mt-4 max-w-[58ch] [overflow-wrap:anywhere] text-[17px] leading-7 text-pretty">
          Order <strong className="tabular-nums">{done.reference}</strong> is on its way to {done.order.email} with a link to pay {eur(done.order.sum.total)}. We keep it for {conf.hold}.
        </p>
        {people > 0 && (
          <figure className="mt-8">
            <div className="-mx-5 overflow-hidden @min-[40rem]/cf:mx-0">
              <Lanyard conf={conf} picked={picked} across className="h-auto w-full min-w-[560px]" />
            </div>
            <figcaption className="mt-3 max-w-[58ch] text-[15px] leading-6 text-pretty">
              {picked.length > 0
                ? `Your lanyard, as it stands: ${picked.length} ${picked.length === 1 ? "session" : "sessions"} in thread, morning to evening. Change your sessions until ${conf.weaveBy} and it changes too.`
                : `Your lanyard is still plain cloth. Pick sessions until ${conf.weaveBy} and we weave them in.`}
            </figcaption>
          </figure>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          {picked.length > 0 && (
            <Button size="lg" onClick={() => saveIcs(conf, picked)}>
              Save my sessions to a calendar
            </Button>
          )}
          <Button variant="secondary" size="lg" onClick={() => (setDone(null), requestAnimationFrame(() => title.current?.focus()))}>
            Change the order
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 ref={title} tabIndex={-1} className={cn(heading, "outline-none")}>
        Tickets
      </h2>
      {fit.length > 0 && !fit.some((t) => counts[t.id]) && (
        <div className="mt-5 flex max-w-[64ch] flex-wrap items-center gap-x-4 gap-y-3 text-[17px] leading-7">
          <p className="text-pretty">
            {days.length === 1 ? `Everything you picked is on ${dayLabel(days[0]!, conf.locale, { weekday: "long" })}` : `You picked sessions on ${days.length === 2 ? "both days" : `${days.length} days`}`}, so {fitNames} for {eur(fit.reduce((n, t) => n + t.price, 0))} {fit.length === 1 ? "covers it" : "cover it"}.
            {stream && unstreamed === 0 && ` All of it is streamed, too: ${eur(stream.price)} from home.`}
          </p>
          <Button variant="secondary" size="lg" onClick={() => {
              fit.forEach((t) => set(t, 1));
              document.getElementById(`${id}${fit[0]!.id}-n`)?.focus();
            }}>
            Add {fitNames}
          </Button>
        </div>
      )}

      <div className="mt-8 grid gap-x-16 gap-y-10 @min-[64rem]/cf:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div ref={table}>
          <ul className="border-t-2 border-foreground">
            {conf.tickets.map((t) => {
              const gone = t.left === 0;
              const count = counts[t.id] ?? 0;
              return (
                <li key={t.id} className="border-b border-border py-5">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 @min-[40rem]/cf:grid-cols-[minmax(0,1fr)_5rem_8rem]">
                    <div>
                      <h3 id={`${id}${t.id}`} className={cn("text-[19px] leading-6 font-bold text-pretty", gone && "text-muted-foreground")}>
                        {t.name}
                      </h3>
                      <p className="mt-1 text-[15px] leading-[22px] text-pretty text-muted-foreground">
                        {t.includes}
                        {!gone && t.left !== undefined && <>. <span className="font-semibold text-foreground">{t.left} left</span></>}
                      </p>
                    </div>
                    <p className={cn("text-right text-[22px] leading-7 font-bold tabular-nums", gone && "text-muted-foreground line-through")}>{eur(t.price)}</p>
                    {gone ? (
                      <p className="text-[15px] leading-6 font-bold @min-[40rem]/cf:text-right">Sold out</p>
                    ) : (
                      <NumberField
                        size="lg"
                        className="w-32 @max-[40rem]/cf:col-start-1"
                        id={`${id}${t.id}-n`}
                        aria-labelledby={`${id}${t.id}`}
                        min={0}
                        max={capOf(t)}
                        formatOptions={WHOLE}
                        value={count}
                        onValueChange={(n) => set(t, n)}
                        locale={conf.locale}
                        decrementLabel={`One ${t.name} fewer`}
                        incrementLabel={`One ${t.name} more`}
                      />
                    )}
                  </div>
                  {gone && (
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
                      {t.soldOut && <p className="text-[15px] leading-6 text-muted-foreground">{t.soldOut}.</p>}
                      <Returns ticket={t} onReturns={onReturns} />
                    </div>
                  )}
                </li>
              );
            })}
            <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 border-b border-border py-5 @min-[40rem]/cf:grid-cols-[minmax(0,1fr)_5rem_8rem]">
              <div>
                <h3 id={`${id}lunch`} className="text-[19px] leading-6 font-bold">
                  {conf.lunch.name}
                </h3>
                <p className="mt-1 text-[15px] leading-[22px] text-pretty text-muted-foreground">
                  {conf.lunch.note}
                  {sum.maxLunches > 0 ? `. Up to ${sum.maxLunches} for this order` : ". Add a ticket first"}
                </p>
              </div>
              <p className="text-right text-[22px] leading-7 font-bold tabular-nums">{eur(conf.lunch.price)}</p>
              <NumberField size="lg" className="w-32 @max-[40rem]/cf:col-start-1" aria-labelledby={`${id}lunch`} min={0} max={sum.maxLunches} formatOptions={WHOLE} disabled={sum.maxLunches === 0} value={sum.lunches} onValueChange={(n) => setLunches(n ?? 0)} locale={conf.locale} decrementLabel="One lunch fewer" incrementLabel="One lunch more" />
            </li>
          </ul>
          <p className="mt-4 max-w-[62ch] text-[15px] leading-6 text-pretty text-muted-foreground">
            From {conf.group.from} tickets for the venue, {conf.group.percent}% comes off them. {conf.refunds}
          </p>
        </div>

        <form noValidate onSubmit={submit} aria-label="Your order" className="self-start @min-[64rem]/cf:sticky @min-[64rem]/cf:top-6">
          <h3 className="text-[19px] leading-6 font-bold">Your order</h3>
          <div aria-live="polite" className="mt-3">
            {sum.tickets === 0 ? (
              <p className={cn("text-[15px] leading-6", tried ? "font-semibold text-(--clash)" : "text-muted-foreground")}>{tried ? wrong.tickets : "Nothing in it yet."}</p>
            ) : (
              <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1.5 text-[15px] leading-6 tabular-nums">
                {sum.lines.map((l) => (
                  <div key={l.id} className="contents">
                    <dt>
                      {l.count} × {l.name}
                    </dt>
                    <dd className="text-right">{eur(l.total)}</dd>
                  </div>
                ))}
                {sum.lunches > 0 && (
                  <div className="contents">
                    <dt>
                      {sum.lunches} × {conf.lunch.name}
                    </dt>
                    <dd className="text-right">{eur(sum.lunches * conf.lunch.price)}</dd>
                  </div>
                )}
                {sum.discount > 0 && (
                  <div className="contents">
                    <dt>Group of {conf.group.from} or more</dt>
                    <dd className="text-right">−{eur(sum.discount)}</dd>
                  </div>
                )}
                <div className="col-span-2 mt-2 flex justify-between border-t-2 border-foreground pt-3 text-[19px] font-bold">
                  <dt>Total</dt>
                  <dd>{eur(sum.total)}</dd>
                </div>
                <dt className="text-muted-foreground">
                  {conf.tax.name} in that, {conf.tax.percent}%
                </dt>
                <dd className="text-right text-muted-foreground">{eur(sum.tax)}</dd>
              </dl>
            )}
          </div>
          <div className="mt-6 grid gap-1">
            <FormField label="Name" required error={tried && wrong.name ? wrong.name : undefined}>
              <Input ref={nameField} size="lg" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </FormField>
            <EmailInput ref={emailField} size="lg" label={<>Email<span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">*</span></>} hint="The tickets and the link to pay go here" value={email} onValueChange={setEmail} error={tried && wrong.email ? wrong.email : undefined} autoComplete="email" aria-required="true" />
          </div>
          {refusal && (
            <p role="alert" className="mt-4 border-l-4 border-(--clash) pl-3 text-[15px] leading-6 text-pretty">
              {refusal}
            </p>
          )}
          <Button type="submit" size="lg" loading={busy} className="mt-4 h-11 w-full text-[16px]">
            {sum.tickets === 0 ? "Hold my tickets" : `Hold ${sum.tickets === 1 ? "this ticket" : `these ${sum.tickets} tickets`} for ${conf.hold}`}
          </Button>
          <p className="mt-3 text-[14px] leading-5 text-pretty text-muted-foreground">
            {conf.payment} Questions go to{" "}
            <a href={`mailto:${conf.email}`} className={cn("rounded-sm underline underline-offset-4", focusRing)}>
              {conf.email}
            </a>
            .
          </p>
        </form>
      </div>
    </div>
  );
}

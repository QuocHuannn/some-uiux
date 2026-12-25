"use client";
/** @registry part-of="template-charity" */
/* Paying: the details of a gift with its sums, the receipt after it, and a monthly gift to change, skip, repair or stop. */
import { useRef, useState, type FormEvent, type ReactNode, type Ref, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CardInput, EMPTY_CARD_INPUT, type CardInputDetails, type CardInputHandle, type CardInputValue } from "@/components/ui/some-uiux/card-input/card-input";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { MoneyInput } from "@/components/ui/some-uiux/money-input/money-input";
import type { Charity, Gift, Monthly } from "./charity-data";
import { amountProblem, arrives, buys, chargeToCover, dayLabel, download, feeOn, monthAfter, unitCost } from "./charity-utils";
import { useFocusAfter } from "./use-focus-after";

export const DISPLAY = "font-(family-name:--display) font-bold tracking-[-0.055em]";
export const H2 = cn(DISPLAY, "text-[30px] leading-[1.12] text-balance @min-[44rem]/line:text-[40px]");
export const H3 = cn(DISPLAY, "text-[19px] leading-tight tracking-[-0.04em]");

export type Money = (minor: number) => string;
/** "5 loads", "1 load", "no whole load". */
export const unitsText = (c: Charity, n: number) => (n === 0 ? `no whole ${c.unit.one}` : `${n.toLocaleString(c.locale)} ${n === 1 ? c.unit.one : c.unit.many}`);

export function Sums({ rows }: { rows: [ReactNode, ReactNode, boolean?][] }) {
  return (
    <dl className="text-[15px]">
      {rows.map(([k, v, strong], i) => (
        <div key={i} className={cn("flex justify-between gap-6 border-t border-border py-2.5 first:border-0", strong && "font-semibold")}>
          <dt className="min-w-0">{k}</dt>
          <dd className="text-end tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface GiveFormProps {
  charity: Charity;
  money: Money;
  amount: number | null;
  often: "once" | "monthly";
  cover: boolean;
  onCover: (cover: boolean) => void;
  /** Today where the charity is; null before the clock is read. */
  today: string | null;
  /** Charges the card. Reject with an Error to keep the form and show its message. */
  onGive: (gift: Gift, card: CardInputDetails) => Promise<void>;
  /** Back to the amount, when there is none. */
  onNeedAmount: () => void;
}

export function GiveForm({ charity: c, money, amount, often, cover, onCover, today, onGive, onNeedAmount }: GiveFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const card = useRef<CardInputHandle>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [wants, setWants] = useState(false);
  const [address, setAddress] = useState("");
  const [value, setValue] = useState<CardInputValue>(EMPTY_CARD_INPUT);
  const [details, setDetails] = useState<CardInputDetails | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  const g = c.gift;
  const problem = amountProblem(amount, c, money);
  const give = amount ?? 0;
  const extra = chargeToCover(give, g.fee) - give;
  const charge = cover ? give + extra : give;
  const got = arrives(charge, g.fee);
  const { units, rest } = buys(got, unitCost(c));
  const receipt = wants && give >= g.receipt.from;
  const wrong = {
    name: name.trim() ? undefined : "We need a name for the receipt",
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? undefined : "The receipt goes here, so it has to work",
    address: !receipt || address.trim().length > 9 ? undefined : "Street, town and postal code, please",
  };
  const errors: Partial<typeof wrong> = tried ? wrong : {};
  const often2 = often === "monthly" ? " a month" : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if (problem || !amount) return onNeedAmount();
    const field = wrong.name ? '[name="giver"]' : wrong.email ? 'input[inputmode="email"]' : wrong.address ? "textarea" : null;
    if (field) return form.current?.querySelector<HTMLElement>(field)?.focus();
    if (!details?.complete) return card.current?.focus();
    setBusy(true);
    try {
      await onGive({ amount, charge, often, name: name.trim(), email: email.trim(), address: receipt ? address.trim() : undefined }, details);
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : "We couldn’t reach the card company. Nothing has been taken, and what you typed is still here.");
      setBusy(false);
      requestAnimationFrame(() => card.current?.focus("number"));
    }
  };

  return (
    <form ref={form} noValidate onSubmit={submit} aria-label="Your gift" className="grid gap-x-16 gap-y-10 @min-[60rem]/line:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="grid min-w-0 gap-x-6 gap-y-3 @min-[44rem]/line:grid-cols-2">
        <FormField label="Your name" required error={errors.name}>
          <Input size="lg" name="giver" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <EmailInput size="lg" className="self-start" label={
            <>
              Email
              <span aria-hidden="true" className="ms-0.5 text-(--alarm)">
                *
              </span>
            </>
          } required autoComplete="email" value={email} onValueChange={setEmail} error={errors.email} hint="For the receipt. We write to you once a year." />
        <div className="@min-[44rem]/line:col-span-2">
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
          {g.cardHint && <p className="mt-2 text-[13.500px] leading-relaxed text-muted-foreground">{g.cardHint}</p>}
        </div>
        <div className="mt-3 grid gap-4 @min-[44rem]/line:col-span-2">
          <Checkbox checked={cover} onChange={(e) => onCover(e.target.checked)} disabled={!!problem} label={`Add ${money(extra)} for the card fee`} description={`Then all ${money(give)} gets to us. It’s fine to leave this.`} />
          <Checkbox checked={wants && give >= g.receipt.from} onChange={(e) => setWants(e.target.checked)} disabled={give < g.receipt.from} label={g.receipt.label} description={give < g.receipt.from ? `We can write one from ${money(g.receipt.from)}.` : g.receipt.hint} />
          {receipt && (
            <FormField label="Your address" required error={errors.address} className="max-w-[28rem]">
              <Textarea rows={3} autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} />
            </FormField>
          )}
        </div>
      </div>
      <div className="h-fit border-t-4 border-foreground pt-4">
        {problem ? (
          <p className="text-[16px] leading-relaxed">{problem}.</p>
        ) : (
          <>
            <Sums
              rows={[
                [`Your gift${often2}`, money(give)],
                ...(cover ? [["For the card fee", money(extra)] as [string, string]] : []),
                ["From your card today", money(charge), true],
                ["The card company keeps", `−${money(charge - got)}`],
                [`Reaches ${c.name}`, money(got), true],
              ]}
            />
            <p className="mt-3 border-t border-border pt-3 text-[15px] leading-relaxed">
              That’s {unitsText(c, units)}
              {often2}
              {rest > 0 && `, with ${money(rest)} towards the next`}.
              {often === "monthly" && today && ` The next one is taken on ${dayLabel(monthAfter(today, Number(today.slice(8))), c.locale, { day: "numeric", month: "long" })}. Stop whenever you like, from the email.`}
            </p>
          </>
        )}
        {refusal && (
          <p role="alert" className="mt-4 text-[14.500px] leading-relaxed font-medium text-(--alarm)">
            {refusal}
          </p>
        )}
        <Button type="submit" size="lg" loading={busy} className="mt-5 w-full">
          {problem ? "Choose an amount" : `Give ${money(charge)}${often2}`}
        </Button>
      </div>
    </form>
  );
}

export interface GivenProps {
  charity: Charity;
  money: Money;
  gift: Gift;
  reference: string;
  day: string;
  title: Ref<HTMLHeadingElement>;
  onAgain: () => void;
  /** Set when there is a monthly gift to go back to. */
  onMonthly?: () => void;
}

export function Given({ charity: c, money, gift, reference, day, title, onAgain, onMonthly }: GivenProps) {
  const got = arrives(gift.charge, c.gift.fee);
  const { units, rest } = buys(got, unitCost(c));
  const on = dayLabel(day, c.locale, { day: "numeric", month: "long", year: "numeric" });
  const rows: [string, string][] = [
    ["Receipt", reference],
    ["Date", on],
    ["From", gift.name],
    ...(gift.address ? ([["Address", gift.address.replace(/\s*\n\s*/g, ", ")]] as [string, string][]) : []),
    ["Charged to your card", money(gift.charge)],
    ["Card fee", money(feeOn(gift.charge, c.gift.fee))],
    [`Reached ${c.name}`, money(got)],
  ];
  return (
    <div className="grid gap-x-16 gap-y-10 @min-[60rem]/line:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0">
        <h2 ref={title} tabIndex={-1} className={cn(H2, "max-w-[20ch] outline-none")}>
          {units === 0 ? "It’s on the line. Thank you." : `${unitsText(c, units)[0]?.toUpperCase()}${unitsText(c, units).slice(1)}. Thank you, ${gift.name.split(/\s+/)[0]}.`}
        </h2>
        <p className="mt-4 max-w-[54ch] text-[16px] leading-relaxed">
          {rest > 0 && `The ${money(rest)} left over goes towards the next one. `}The receipt is on its way to <span className="[overflow-wrap:anywhere]">{gift.email}</span>.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button size="lg" onClick={() => download(`${reference}.txt`, "text/plain;charset=utf-8", [c.name, c.registered, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", gift.address ? "Official receipt for income tax purposes." : "Thank you.", ""].join("\n"))}>
            Download the receipt
          </Button>
          <Button size="lg" variant="ghost" onClick={onAgain}>
            Give again
          </Button>
          {onMonthly && (
            <Button size="lg" variant="ghost" onClick={onMonthly}>
              Back to your monthly gift
            </Button>
          )}
        </div>
      </div>
      <div className="h-fit border-t-4 border-foreground pt-4">
        <Sums rows={rows.map(([k, v], i) => [k, <span key={k} className="break-words">{v}</span>, i === rows.length - 1])} />
        <p className="mt-3 border-t border-border pt-3 text-[13.500px] text-muted-foreground">{c.registered}</p>
      </div>
    </div>
  );
}

export interface MonthlyGiftProps {
  charity: Charity;
  money: Money;
  gift: Monthly;
  title: RefObject<HTMLHeadingElement | null>;
  /** Saves a new amount. */
  onAmount: (amount: number) => Promise<void>;
  onSkip: () => Promise<void>;
  /** Charges a new card for a failed month, or keeps it for the next one. */
  onCard: (card: CardInputDetails) => Promise<void>;
  onStop: () => Promise<void>;
  /** After the confirmation has closed. */
  onStopped: () => void;
  onOnce: () => void;
}

/** A monthly gift as it stands. When a charge was refused, that comes first, with what can be done about it. */
export function MonthlyGift({ charity: c, money, gift: m, title, onAmount, onSkip, onCard, onStop, onStopped, onOnce }: MonthlyGiftProps) {
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<CardInputHandle>(null);
  const focusAfter = useFocusAfter();
  const [open, setOpen] = useState<"card" | "amount" | null>(m.failed ? "card" : null);
  const [value, setValue] = useState<CardInputValue>(EMPTY_CARD_INPUT);
  const [details, setDetails] = useState<CardInputDetails | null>(null);
  const [tried, setTried] = useState(false);
  const [amount, setAmount] = useState<number | null>(m.amount);
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState<"card" | "amount" | "skip" | null>(null);
  const [says, setSays] = useState<{ bad: boolean; text: string } | null>(null);

  const day = (iso: string) => dayLabel(iso, c.locale, { weekday: "long", day: "numeric", month: "long" });
  const { units } = buys(arrives(m.charge, c.gift.fee), unitCost(c));
  const run = async (what: "card" | "amount" | "skip", job: () => Promise<void>, done: string) => {
    if (busy) return;
    setBusy(what);
    setSays(null);
    try {
      await job();
      setOpen(null);
      setTried(false);
      setValue(EMPTY_CARD_INPUT);
      setDetails(null);
      setSays({ bad: false, text: done });
      focusAfter(() => title.current);
    } catch (err) {
      setSays({ bad: true, text: err instanceof Error && err.message ? err.message : "That didn’t go through, and nothing has changed. Try again in a moment." });
    } finally {
      setBusy(null);
    }
  };
  const problem = amountProblem(amount, c, money);
  /** The month a skip leaves out. */
  const skips = dayLabel(m.failed?.on ?? m.next, c.locale, { month: "long" });
  /** The button that was pressed goes away, so focus goes on to what took its place, and back again. */
  const show = (what: "card" | "amount") => {
    setOpen(what);
    setSays(null);
    setTried(false);
    setAsked(false);
    setAmount(m.amount);
    focusAfter(() => root.current?.querySelector<HTMLElement>("form input"));
  };
  const hide = (what: "card" | "amount") => {
    setOpen(null);
    setSays(null);
    focusAfter(() => root.current?.querySelector<HTMLElement>(`[data-open="${what}"]`));
  };

  if (m.stopped)
    return (
      <div>
        <h2 ref={title} tabIndex={-1} className={cn(H2, "max-w-[20ch] outline-none")}>
          It’s stopped. Thank you for every month of it.
        </h2>
        <p className="mt-4 max-w-[54ch] text-[16px] leading-relaxed">Nothing more is taken from the card ending {m.last4}. We’ve deleted its number. You can start again here at any time.</p>
        <Button size="lg" className="mt-6" onClick={onOnce}>
          Start a new gift
        </Button>
      </div>
    );
  return (
    <div ref={root} className="grid gap-x-16 gap-y-10 @min-[60rem]/line:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0">
        <h2 ref={title} tabIndex={-1} className={cn(H2, "max-w-[22ch] outline-none")}>
          {m.failed ? `Your gift for ${dayLabel(m.failed.on, c.locale, { month: "long" })} didn’t go through.` : `${money(m.amount)} a month, ${m.name.split(/\s+/)[0]}. Thank you.`}
        </h2>
        <p className="mt-4 max-w-[56ch] text-[16px] leading-relaxed">
          {m.failed ? `${m.failed.why} Nothing was taken. We’ll try the same card once more on ${day(m.next)}, or you can put in another one now.` : `That’s ${unitsText(c, units)} every month. The next one is taken on ${day(m.next)}.`}
        </p>
        <p role={says?.bad ? "alert" : "status"} className={cn("mt-3 max-w-[56ch] text-[15px] leading-relaxed font-medium empty:hidden", says?.bad ? "text-(--alarm)" : "text-(--fine)")}>
          {says?.text}
        </p>

        {open === "card" && (
          <form
            noValidate
            aria-label="Another card"
            className="mt-6 max-w-[34rem]"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
              if (!details?.complete) return card.current?.focus();
              void run("card", () => onCard(details), m.failed ? "Paid. That month is on the line after all." : "Saved. We’ll use this card from now on.");
            }}
          >
            <CardInput
              ref={card}
              size="lg"
              label="Another card"
              value={value}
              onChange={(v, d) => {
                setValue(v);
                setDetails(d);
              }}
              showErrors={tried}
            />
            {c.gift.cardHint && <p className="mt-2 text-[13.500px] leading-relaxed text-muted-foreground">{c.gift.cardHint}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="submit" size="lg" loading={busy === "card"}>
                {m.failed ? `Pay ${money(m.charge)} with this card` : "Use this card"}
              </Button>
              {!m.failed && (
                <Button type="button" size="lg" variant="ghost" onClick={() => hide("card")}>
                  Never mind
                </Button>
              )}
            </div>
          </form>
        )}
        {open === "amount" && (
          <form
            noValidate
            aria-label="Another amount"
            className="mt-6 max-w-[20rem]"
            onSubmit={(e) => {
              e.preventDefault();
              setAsked(true);
              if (problem || !amount) return root.current?.querySelector<HTMLElement>("form input")?.focus();
              void run("amount", () => onAmount(amount), `Changed. From ${day(m.next)} it’s ${money(amount)} a month.`);
            }}
          >
            <MoneyInput label="A month" currency={c.currency} currencies={[c.currency]} locale={c.locale} quickAdd={[]} value={amount} onValueChange={(v) => {
                setAmount(v);
                setAsked(false);
              }} error={(asked && problem) || undefined} />
            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="submit" size="lg" loading={busy === "amount"}>
                Save
              </Button>
              <Button
                type="button"
                size="lg"
                variant="ghost"
                onClick={() => hide("amount")}
              >
                Never mind
              </Button>
            </div>
          </form>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {open !== "card" && (
            <Button size="lg" variant="secondary" data-open="card" onClick={() => show("card")}>
              Use another card
            </Button>
          )}
          {!m.failed && open !== "amount" && (
            <Button size="lg" variant="secondary" data-open="amount" onClick={() => show("amount")}>
              Change the amount
            </Button>
          )}
          <Button size="lg" variant="secondary" loading={busy === "skip"} onClick={() => void run("skip", onSkip, `${skips} is skipped. Nothing is taken that month.`)}>
            Skip {skips}
          </Button>
          <ConfirmPopover
            tone="neutral"
            title="Stop the monthly gift?"
            description="Nothing more is taken. You don’t have to say why."
            confirmLabel="Stop it"
            cancelLabel="Keep it"
            pendingLabel="Stopping"
            doneLabel="Stopped"
            errorTitle="That didn’t work"
            retryLabel="Try again"
            resultDuration={400}
            onConfirm={onStop}
            onDone={() => {
              onStopped();
              focusAfter(() => title.current);
            }}
            className="[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11"
          >
            Stop it
          </ConfirmPopover>
        </div>
      </div>
      <div className="h-fit border-t-4 border-foreground pt-4">
        <Sums
          rows={[
            ["Each month", money(m.amount), true],
            ...(m.charge !== m.amount ? [["With the card fee", money(m.charge)] as [string, string]] : []),
            ["Card", `ending ${m.last4}`],
            [m.failed ? "Next try" : "Next", dayLabel(m.next, c.locale, { day: "numeric", month: "long" })],
            ["Reference", m.reference],
          ]}
        />
        <Button variant="ghost" className="mt-3 -ms-3.5" onClick={onOnce}>
          Give something extra once
        </Button>
      </div>
    </div>
  );
}

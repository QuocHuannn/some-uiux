"use client";
/** @registry name="donation-form" type="ui" title="Donation Form" description="Give once or every month: set amounts that each say what they pay for, an amount of your own, and the card fee on top if you like. The sums show what is charged and what arrives, and a payment that fails keeps the choice." */

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Fold, MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { MoneyInput } from "../money-input/money-input";
import { SegmentedControl } from "../segmented-control";
import { arrives, chargeToCover, feeOn, giftText, impactOf, impactText, type DonationFee, type DonationUnit } from "./donation-form-utils";

export type { DonationFee, DonationUnit } from "./donation-form-utils";

export type DonationOften = "once" | "monthly";

export interface Donation {
  often: DonationOften;
  /** What was chosen, before any fee on top. Minor units. */
  amount: number;
  coversFee: boolean;
  /** What the card is charged. */
  charge: number;
  /** What the card company keeps of it. */
  fee: number;
  /** What is left for the cause: `charge` less `fee`. */
  arrives: number;
}

export interface DonationFormProps {
  title?: ReactNode;
  description?: ReactNode;
  /** Who gets the money, as in "Reaches {recipient}". */
  recipient?: string;
  /** The amounts to choose from, in minor units. Leave `monthly` or `once` out to ask for the other kind only. */
  amounts?: Partial<Record<DonationOften, readonly number[]>>;
  defaultOften?: DonationOften;
  /** Which of the amounts is chosen at first. Default the second. */
  defaultAmount?: number;
  /** What the money pays for. */
  units?: readonly DonationUnit[];
  /** The card fee. null says nothing about fees. */
  fee?: DonationFee | null;
  /** The smallest and the largest gift, in minor units. */
  min?: number;
  max?: number;
  /** ISO 4217 code. Default "USD". */
  currency?: string;
  /** Fixed by default, so server and client print the same digits. */
  locale?: string;
  /** Under a monthly gift: when it is taken and how to stop it. */
  monthlyNote?: ReactNode;
  /** Takes the payment, or goes on to it. Return the promise: when it rejects with an Error, its message is shown and nothing is lost. */
  onSubmit?: (gift: Donation) => void | Promise<unknown>;
  /** What to say once it is given. */
  thanks?: string | ((gift: Donation) => string);
  errorText?: string;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

interface Choice {
  /** An amount from the list, or their own. */
  pick: number | "own";
  own: number | null;
}

const DONKEYS: readonly DonationUnit[] = [
  { cost: 400, one: "bale of hay", many: "bales of hay" },
  { cost: 2200, one: "hoof trim", many: "hoof trims" },
];

export function DonationForm(props: DonationFormProps) {
  // The sample cause shows when nothing of one is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { title: "Help feed the donkeys", description: "Fourteen old donkeys live here for good. This is what keeps them.", recipient: "the sanctuary", units: DONKEYS, amounts: undefined });
  return <DonationFormView key={data === props ? "data" : "sample"} data={data} />;
}

function DonationFormView({ data }: { data: DonationFormProps }) {
  const {
    title = "Make a gift",
    description,
    recipient = "the cause",
    amounts = { once: [1000, 2500, 5000, 10000], monthly: [500, 1000, 2000, 4000] },
    defaultOften,
    defaultAmount,
    units = NONE,
    fee = { rate: 0.029, fixed: 30 },
    min = 200,
    max = 500000,
    currency = "USD",
    locale = "en-US",
    monthlyNote = "Taken on the same day each month. Stop it any time from the email.",
    onSubmit,
    thanks = "Thank you. The receipt is in your email.",
    errorText = "The payment didn’t go through, and nothing was taken. Your choice is still here.",
    headingLevel = 3,
    className,
  } = data;
  const id = useId();
  const root = useRef<HTMLFormElement>(null);
  const title2 = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const byPointer = useRef(false);
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const kinds = (["once", "monthly"] as const).filter((k) => amounts[k]?.length);
  // The amounts can come after mount, so what nobody picked yet is worked out from them on every render.
  const [pickedOften, setOften] = useState(defaultOften);
  const often = pickedOften && kinds.includes(pickedOften) ? pickedOften : (kinds[0] ?? "once");
  const first = (k: DonationOften): Choice => {
    const list = amounts[k] ?? [];
    return { pick: defaultAmount !== undefined && list.includes(defaultAmount) ? defaultAmount : (list[1] ?? list[0] ?? "own"), own: null };
  };
  // Once and monthly each keep their own choice, so looking at the other one loses nothing.
  const [choices, setChoices] = useState<Partial<Record<DonationOften, Choice>>>({});
  const [cover, setCover] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [given, setGiven] = useState<Donation | null>(null);
  const money = giftText(locale, currency);

  const choice = choices[often] ?? first(often);
  const amount = choice.pick === "own" ? choice.own : choice.pick;
  // Your own list is never too small or too large; only what somebody types is checked.
  const problem = !amount ? "Type an amount" : choice.pick !== "own" ? null : amount < min ? `The smallest gift is ${money(min)}` : amount > max ? `The largest gift here is ${money(max)}` : null;
  const giftOf = (n: number): Donation => {
    const coversFee = cover && !!fee;
    const charge = coversFee ? chargeToCover(n, fee) : n;
    return { often, amount: n, coversFee, charge, fee: feeOn(charge, fee), arrives: arrives(charge, fee) };
  };
  const gift = problem || !amount ? null : giftOf(amount);
  const each = often === "monthly" ? " a month" : "";
  const extra = gift ? chargeToCover(gift.amount, fee) - gift.amount : 0;
  const impact = gift ? impactOf(gift.arrives, units) : null;
  const pays = impact && impactText(impact, locale);
  const cheapest = [...units].sort((a, b) => a.cost - b.cost)[0];

  const change = (next: Partial<Choice>) => {
    if (busy) return;
    setChoices((c) => ({ ...c, [often]: { ...choice, ...next } }));
    setRefusal(null);
  };

  // The sent card takes the place of the form, and the form that of the card: focus follows.
  const was = useRef(given);
  useEffect(() => {
    if (was.current === given) return;
    was.current = given;
    if (given) title2.current?.focus({ preventScroll: true });
    else root.current?.querySelector<HTMLElement>("input[type=radio]:checked")?.focus({ preventScroll: true });
  }, [given]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if (!gift) return field.current?.focus();
    try {
      const result = onSubmit?.(gift);
      if (result && typeof result.then === "function") {
        setBusy(true);
        await result;
      }
      setGiven(gift);
      setTried(false);
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : errorText);
    }
    setBusy(false);
  };

  const card = cn("w-full max-w-md rounded-2xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className);
  const sums = (g: Donation) => (
    <dl className="grid gap-1.5 text-[13px] tabular-nums">
      <div className="flex justify-between gap-4">
        <dt>From your card{g.often === "monthly" && " each month"}</dt>
        <dd>{money(g.charge)}</dd>
      </div>
      {fee && (
        <div className="flex justify-between gap-4 text-muted-foreground">
          <dt>The card company keeps</dt>
          <dd>−{money(g.fee)}</dd>
        </div>
      )}
      <div className="flex justify-between gap-4 border-t pt-1.5 font-semibold">
        <dt className="min-w-0 break-words">Reaches {recipient}</dt>
        <dd>{money(g.arrives)}</dd>
      </div>
    </dl>
  );

  if (given)
    return (
      <section data-slot="donation-form" aria-labelledby={`${id}-d`} className={card}>
        <Heading ref={title2} id={`${id}-d`} tabIndex={-1} className="text-[20px] leading-snug font-semibold tracking-[-0.015em] text-balance outline-none">
          {money(given.amount)}
          {given.often === "monthly" && " a month"}, given
        </Heading>
        <p className="mt-1.5 mb-4 text-[13.5px] leading-relaxed text-pretty">{typeof thanks === "function" ? thanks(given) : thanks}</p>
        {sums(given)}
        <Button variant="secondary" size="lg" className="mt-5" onClick={() => setGiven(null)}>
          Give again
        </Button>
      </section>
    );

  const list = amounts[often] ?? [];
  return (
    <form ref={root} noValidate data-slot="donation-form" aria-labelledby={`${id}-t`} onSubmit={submit} className={card}>
      <MotionStyle />
      <Heading id={`${id}-t`} className="text-[16px] leading-snug font-semibold tracking-[-0.01em] text-balance">
        {title}
      </Heading>
      {description && <p className="mt-1 text-[13px] leading-relaxed text-pretty text-muted-foreground">{description}</p>}
      {kinds.length > 1 && (
        <SegmentedControl
          aria-label="How often"
          className="mt-4 w-full"
          disabled={busy}
          value={often}
          onValueChange={(v) => {
            setOften(v as DonationOften);
            setTried(false);
            setRefusal(null);
          }}
          options={[
            { value: "once", label: "Once" },
            { value: "monthly", label: "Every month" },
          ]}
        />
      )}

      <div role="radiogroup" aria-label={often === "monthly" ? "Amount each month" : "Amount"} className="mt-3 grid grid-cols-2 gap-2" onPointerDown={() => (byPointer.current = true)} onKeyDown={() => (byPointer.current = false)}>
        {[...list, "own" as const].map((a, i) => {
          const on = choice.pick === a;
          const what = a === "own" ? "Any amount you like" : impactText(impactOf(giftOf(a).arrives, units), locale);
          return (
            <label
              key={`${often}-${a}`}
              className={cn(
                "relative flex min-h-16 min-w-0 cursor-pointer flex-col justify-center rounded-xl border px-3 py-2.5 transition-[background-color,border-color,box-shadow] duration-(--su-dur-fast) motion-reduce:transition-none",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-solid",
                on ? "border-[color:var(--su-accent,var(--primary))] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_6%,transparent)] shadow-[inset_0_0_0_1px_var(--su-accent,var(--primary))] forced-colors:outline-2 forced-colors:outline-[Highlight]" : "hover:bg-muted/60",
                a === "own" && i % 2 === 0 && "col-span-2 min-h-14",
              )}
            >
              <input
                type="radio"
                name={`${id}-amount`}
                className="absolute inset-0 m-0 size-full cursor-pointer appearance-none opacity-0"
                checked={on}
                aria-disabled={busy || undefined}
                onChange={() => {
                  change({ pick: a });
                  // Somebody who points at it wants to type; the arrow keys are only passing through.
                  if (a === "own" && byPointer.current) requestAnimationFrame(() => requestAnimationFrame(() => field.current?.focus({ preventScroll: true })));
                }}
              />
              <span className="text-[15px] leading-tight font-semibold tabular-nums">{a === "own" ? "Another amount" : money(a)}</span>
              {what && <span className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{what}</span>}
            </label>
          );
        })}
      </div>

      <Fold open={choice.pick === "own"} className="-mx-1.5">
        <div className="px-1.5 pt-3 pb-1.5">
          <MoneyInput
            ref={field}
            label={often === "monthly" ? "Your amount each month" : "Your amount"}
            currency={currency}
            currencies={[currency]}
            locale={locale}
            quickAdd={[]}
            readOnly={busy}
            value={choice.own}
            onValueChange={(v) => {
              setTried(false);
              change({ own: v });
            }}
            error={(tried && choice.pick === "own" && problem) || undefined}
          />
        </div>
      </Fold>

      {/* One line, always: what is chosen, in things. */}
      <p role="status" className="mt-3 text-[13.5px] leading-relaxed text-pretty">
        {gift && units.length > 0 && (
          <SwapText value={`${pays}${impact?.rest}`}>
            {pays ? `That pays for ${pays}${each}` : `That goes towards one ${cheapest?.one}`}
            {pays && impact && impact.rest > 0 ? `, with ${money(impact.rest)} left towards more.` : "."}
            {often === "monthly" && ` In a year you give ${money(gift.charge * 12)}.`}
          </SwapText>
        )}
      </p>

      {fee && (
        <Checkbox
          className="mt-2"
          checked={cover}
          aria-disabled={busy || undefined}
          onChange={(e) => {
            if (busy) return;
            setCover(e.target.checked);
            setRefusal(null);
          }}
          label={gift ? `Add ${money(extra)} for the card fee` : "Add the card fee"}
          description={gift ? `Then all ${money(gift.amount)} arrives. It’s fine to leave this.` : "Then all of your gift arrives. It’s fine to leave this."}
        />
      )}

      <div className="mt-4 border-t pt-4">
        {gift && sums(gift)}
        {often === "monthly" && monthlyNote && <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">{monthlyNote}</p>}
        {refusal && (
          <p role="alert" className={cn("mt-3 text-[13px] leading-snug", STATE_TEXT.failed)}>
            {refusal}
          </p>
        )}
        <Button type="submit" size="lg" loading={busy} className={cn("w-full", (gift || refusal || (often === "monthly" && monthlyNote)) && "mt-4")}>
          {gift ? `${refusal ? "Try again: give" : "Give"} ${money(gift.charge)}${each}` : "Give"}
        </Button>
      </div>
    </form>
  );
}

export default DonationForm;

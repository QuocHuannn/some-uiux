"use client";
/** @registry part-of="template-podcast" */
/* Sending in a noise, and giving money. Both let you hear what you spelled before it goes anywhere. */
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CardInput, EMPTY_CARD_INPUT, type CardInputDetails, type CardInputHandle, type CardInputValue } from "@/components/ui/some-uiux/card-input/card-input";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { MoneyInput } from "@/components/ui/some-uiux/money-input/money-input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { FAT, Noise } from "./band";
import { MAX_NOISE, sounds } from "./noise";
import type { Show } from "./podcast-utils";
import { useFocusAfter, type NoisePlayer } from "./use-page";

export interface SentNoise {
  noise: string;
  where: string;
  email: string;
}
export interface Gift {
  /** Minor units. */
  amount: number;
  often: "once" | "monthly";
  email: string;
  /** To be played at the end of an episode, instead of a name. */
  noise?: string;
}
export const goodEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
const failure = (e: unknown, otherwise: string) => (e instanceof Error && e.message ? e.message : otherwise);
const H2 = cn(FAT, "text-[34px] leading-[1.02] tracking-[-0.02em] text-balance outline-none @min-[44rem]/show:text-[52px]");

export const Star = () => (
  <span aria-hidden="true" className="ms-0.5 text-(--alarm)">
    *
  </span>
);
export const Bad = ({ children }: { children: ReactNode }) =>
  children && (
    <p role="alert" className="text-[15px] font-medium text-(--alarm)">
      {children}
    </p>
  );

/** A field for a noise, with a button that plays what is in it. */
function NoiseField({ id, label, value, onChange, noise, error, hint, required }: { id: string; label: string; value: string; onChange: (v: string) => void; noise: NoisePlayer; error?: string; hint?: string; required?: boolean }) {
  const on = noise.id === id;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2">
      <FormField label={label} error={error} hint={hint} required={required} optional={!required}>
        <Input size="lg" name={id} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={MAX_NOISE} value={value} onChange={(e) => onChange(e.target.value)} />
      </FormField>
      <Button size="lg" variant="secondary" className="mt-[1.6rem]" aria-disabled={!sounds(value) || undefined} onClick={() => sounds(value) && (on ? noise.stop() : noise.play(id, value))}>
        {on ? "Stop" : "Hear it"}
      </Button>
    </div>
  );
}

export function SendNoise({ show, noise, text, onText, onSend }: { show: Show; noise: NoisePlayer; text: string; onText: (t: string) => void; onSend?: (n: SentNoise) => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const focusAfter = useFocusAfter();
  const [where, setWhere] = useState("");
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<string | null>(null);
  const [sent, setSent] = useState<SentNoise | null>(null);
  const wrong = {
    noise: sounds(text) ? undefined : "Spell it, even badly. “Mmmm” is a start",
    where: where.trim().length > 9 ? undefined : "Which room, and when does it happen?",
    email: goodEmail(email) ? undefined : "We’ll have questions, so we need a way to ask them",
  };
  const errors: Partial<typeof wrong> = tried ? wrong : {};
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setBad(null);
    const field = wrong.noise ? '[name="yours"]' : wrong.where ? "textarea" : wrong.email ? 'input[inputmode="email"]' : null;
    if (field) return form.current?.querySelector<HTMLElement>(field)?.focus();
    setBusy(true);
    const it = { noise: text.trim(), where: where.trim(), email: email.trim() };
    try {
      if (onSend) await onSend(it);
      else await new Promise((r) => setTimeout(r, 600));
      setSent(it);
      setTried(false);
      focusAfter(() => done.current);
    } catch (err) {
      setBad(failure(err, "It didn’t get through. What you wrote is still here, try again."));
    }
    setBusy(false);
  };
  if (sent)
    return (
      <div className="max-w-[60rem]">
        <h2 ref={done} tabIndex={-1} className={H2}>
          We’ve got it.
        </h2>
        <div className="mt-4">
          <Noise id="sent" text={sent.noise} label="the noise you sent" noise={noise} max={120} />
        </div>
        <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed">
          {show.hosts.map((h) => h.name.split(" ")[0]).join(" and ")} {show.hosts.length === 1 ? "listens" : "listen"} to all of them. If yours becomes an episode, the first mail goes to <strong className="font-semibold [overflow-wrap:anywhere]">{sent.email}</strong>.
        </p>
        <Button
          size="lg"
          variant="secondary"
          className="mt-5"
          onClick={() => {
            setSent(null);
            setWhere("");
            onText("");
            focusAfter(() => form.current?.querySelector<HTMLElement>('[name="yours"]'));
          }}
        >
          Send another one
        </Button>
      </div>
    );
  return (
    <div className="grid gap-x-16 gap-y-6 @min-[60rem]/show:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div>
        <h2 className={H2}>{show.send.title}</h2>
        <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed">{show.send.text}</p>
      </div>
      <form ref={form} noValidate onSubmit={submit} aria-label="Send us a noise" className="grid gap-3">
        <NoiseField id="yours" label="The noise" required value={text} onChange={onText} noise={noise} error={errors.noise} hint="Repeat a letter to hold it. Capitals are louder. A full stop is a pause." />
        <FormField label="Where, and when?" required error={errors.where} hint="“Bathroom, about four in the morning, never on Sundays.”">
          <Textarea autosize minRows={2} maxRows={6} value={where} onChange={(e) => setWhere(e.target.value)} className="text-[16px]" />
        </FormField>
        <EmailInput
          size="lg"
          label={
            <>
              Your email
              <Star />
            </>
          }
          required
          autoComplete="email"
          value={email}
          onValueChange={setEmail}
          error={errors.email}
          hint="Only for this. We don’t keep a list."
        />
        <Bad>{bad}</Bad>
        <div className="mt-1">
          <Button type="submit" size="lg" loading={busy}>
            Send it
          </Button>
        </div>
      </form>
    </div>
  );
}

export function Support({ show, noise, onSupport }: { show: Show; noise: NoisePlayer; onSupport?: (gift: Gift, card: CardInputDetails) => Promise<void> }) {
  const s = show.support;
  const whole = new Intl.NumberFormat(show.locale, { style: "currency", currency: s.currency, minimumFractionDigits: 0 });
  const unit = 10 ** (new Intl.NumberFormat(show.locale, { style: "currency", currency: s.currency }).resolvedOptions().maximumFractionDigits ?? 2);
  const full = new Intl.NumberFormat(show.locale, { style: "currency", currency: s.currency });
  const money = (minor: number) => (minor % unit ? full : whole).format(minor / unit);
  const form = useRef<HTMLFormElement>(null);
  const card = useRef<CardInputHandle>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const focusAfter = useFocusAfter();
  const [often, setOften] = useState<"once" | "monthly">("monthly");
  const [pick, setPick] = useState(String(s.amounts[0]!.amount));
  const [own, setOwn] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [value, setValue] = useState<CardInputValue>(EMPTY_CARD_INPUT);
  const [details, setDetails] = useState<CardInputDetails | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<string | null>(null);
  const [given, setGiven] = useState<Gift | null>(null);
  const amount = pick === "own" ? own : Number(pick);
  const least = s.amounts[0]!.amount;
  const wrong = {
    amount: !amount ? "How much?" : amount < least ? `The card company keeps most of anything under ${money(least)}` : amount > s.max ? `Up to ${money(s.max)} here. For more, write to us` : undefined,
    email: goodEmail(email) ? undefined : "The receipt goes here",
  };
  const errors: Partial<typeof wrong> = tried ? wrong : {};
  const per = often === "monthly" ? " a month" : "";
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setBad(null);
    const field = wrong.amount ? 'input[inputmode="decimal"],input[inputmode="numeric"]' : wrong.email ? 'input[inputmode="email"]' : null;
    if (field) return form.current?.querySelector<HTMLElement>(field)?.focus();
    if (!details?.complete) return card.current?.focus();
    const gift: Gift = { amount: amount!, often, email: email.trim(), noise: sounds(name) ? name.trim() : undefined };
    setBusy(true);
    try {
      if (onSupport) await onSupport(gift, details);
      else {
        await new Promise((r) => setTimeout(r, 900));
        if (value.number.replace(/\D/g, "").endsWith("0002")) throw new Error("The card was refused, so nothing has been taken. Try another one.");
      }
      setGiven(gift);
      setTried(false);
      setValue(EMPTY_CARD_INPUT);
      setDetails(null);
      focusAfter(() => done.current);
    } catch (err) {
      setBad(failure(err, "We couldn’t reach the card company. Nothing has been taken."));
      setBusy(false);
      requestAnimationFrame(() => card.current?.focus("number"));
      return;
    }
    setBusy(false);
  };
  if (given)
    return (
      <div className="max-w-[60rem]">
        <h2 ref={done} tabIndex={-1} className={H2}>
          {money(given.amount)}
          {given.often === "monthly" ? " a month" : ""}. Thank you.
        </h2>
        <p className="mt-3 max-w-[54ch] text-[17px] leading-relaxed">
          The receipt is on its way to <strong className="font-semibold [overflow-wrap:anywhere]">{given.email}</strong>.{given.often === "monthly" && " Every one that follows comes with a link to stop it."}
          {given.noise ? " And this goes at the end of the next episode:" : ""}
        </p>
        {given.noise && (
          <div className="mt-4">
            <Noise id="thanks" text={given.noise} label="your noise" noise={noise} max={120} />
          </div>
        )}
        <Button size="lg" variant="secondary" className="mt-5" onClick={() => (setGiven(null), focusAfter(() => form.current?.querySelector<HTMLElement>('[role="radio"],input')))}>
          Give again
        </Button>
      </div>
    );
  return (
    <div className="grid gap-x-16 gap-y-6 @min-[60rem]/show:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div>
        <h2 className={H2}>{s.title}</h2>
        <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed">{s.text}</p>
        <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed">{s.thanks}</p>
      </div>
      <form ref={form} noValidate onSubmit={submit} aria-label="Give money" className="grid gap-4">
        <SegmentedControl
          aria-label="How often"
          className="w-full max-w-[20rem]"
          value={often}
          onValueChange={(v) => setOften(v as "once" | "monthly")}
          options={[
            { value: "monthly", label: "Every month" },
            { value: "once", label: "Once" },
          ]}
        />
        <RadioGroup
          aria-label="How much"
          value={pick}
          onValueChange={(v) => {
            setPick(v);
            setBad(null);
          }}
          options={[...s.amounts.map((a) => ({ value: String(a.amount), label: money(a.amount), description: a.does })), { value: "own", label: "Another amount" }]}
        />
        {pick === "own" && (
          <div>
            <MoneyInput label="Amount" value={own} onValueChange={setOwn} currency={s.currency} currencies={[s.currency]} locale={show.locale} quickAdd={[]} />
            <Bad>{errors.amount}</Bad>
          </div>
        )}
        <EmailInput
          size="lg"
          label={
            <>
              Email
              <Star />
            </>
          }
          required
          autoComplete="email"
          value={email}
          onValueChange={setEmail}
          error={errors.email}
          hint="For the receipt."
        />
        <NoiseField id="credit" label="Your noise, for the end of the show" value={name} onChange={setName} noise={noise} hint="It’s played, not read out. Nobody will know it’s you." />
        <div>
          <CardInput
            ref={card}
            size="lg"
            label="Card"
            value={value}
            onChange={(v, d) => {
              setValue(v);
              setDetails(d);
              setBad(null);
            }}
            showErrors={tried}
          />
          {s.cardHint && <p className="mt-2 text-[13.500px] leading-relaxed text-muted-foreground">{s.cardHint}</p>}
        </div>
        <Bad>{bad}</Bad>
        <div>
          <Button type="submit" size="lg" loading={busy}>
            {amount && !wrong.amount ? `Give ${money(amount)}${per}` : "Give"}
          </Button>
        </div>
      </form>
    </div>
  );
}

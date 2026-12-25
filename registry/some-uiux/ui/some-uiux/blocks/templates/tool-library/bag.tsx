"use client";
/** @registry part-of="template-tool-library" */
/* Things that go together: one day to pick them all up, one to bring them back, what is sold at the counter, and a card if there is none yet. */
import { useRef, useState, type FormEvent, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Select } from "@/components/ui/some-uiux/select";
import type { Job, Library, Loan, Member, Thing } from "./tool-library-data";
import { H2, type Money } from "./loans";
import { ThingArt } from "./things";
import { closesAt, counterSum, dayText, fitsOn, heldDuring, lateFee, nextTogether, opensAt, phaseOf, returnDays, type Clock, type Shelf } from "./tool-library-utils";
import { useFocusAfter } from "./use-focus-after";

/** What somebody typed for a new card, kept while they go back to the wall. */
export interface Joining {
  name: string;
  email: string;
  tier: string;
}
export interface HoldRequest {
  things: string[];
  from: string;
  to: string;
  /** Ids of what they want to buy at the counter. */
  buy: string[];
  member: Member | null;
  joining: Joining | null;
  /** What the page said they pay at the counter. */
  total: number;
}

export interface BagProps {
  library: Library;
  shelf: Shelf;
  /** The visitor's own things, on the days they really have them. */
  held: readonly Loan[];
  loans: readonly Loan[];
  now: Clock;
  things: readonly Thing[];
  days: readonly string[];
  day: string;
  /** The day that was chosen, once it is over. */
  lapsed: string | null;
  /** The day somebody wants to bring it all back; the last one possible when it is not. */
  back: string | null;
  job: Job | null;
  buy: readonly string[];
  member: Member | null;
  joining: Joining;
  money: Money;
  title: Ref<HTMLHeadingElement>;
  onDay: (day: string) => void;
  onBack: (day: string) => void;
  onBuy: (ids: string[]) => void;
  onJoining: (j: Joining) => void;
  onRemove: (id: string) => void;
  onSignIn: () => void;
  /** Reject with an Error to keep everything and show its message. */
  onHold: (request: HoldRequest) => Promise<void>;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function Bag({ library: lib, shelf, held, loans, now, things, days, day, lapsed, back, job, buy, member, joining, money, title, onDay, onBack, onBuy, onJoining, onRemove, onSignIn, onHold }: BagProps) {
  const form = useRef<HTMLFormElement>(null);
  const focusSoon = useFocusAfter();
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  const fits = fitsOn(shelf, things, day);
  const gone = fits.filter((f) => !f.until);
  const returns = returnDays(shelf, things, day);
  const to = back && returns.includes(back) ? back : (returns.at(-1) ?? null);
  const together = gone.length ? nextTogether(shelf, things, day) : null;
  // What the chosen job uses up, and any other job that the bag is packed for.
  const packed = (j: Job) => j.things.every((t) => t.optional || things.some((x) => x.id === t.id));
  const goods = [...new Map(lib.jobs.flatMap((j) => j.buy.filter((b) => j === job || packed(j) || buy.includes(b.id))).map((b) => [b.id, b])).values()];
  const sum = counterSum(lib, buy, member, joining.tier, loans.reduce((a, l) => a + (l.owed ?? lateFee(lib, l, now).fee), 0));
  const card = lib.tiers.find((t) => t.id === (member?.tier ?? joining.tier));
  const already = to ? heldDuring(held, day, to) : 0;
  const over = card ? already + things.length - card.atOnce : 0;
  const late = loans.filter((l) => phaseOf(lib, l, now) === "late" && !l.broken);
  const first = things.filter((t) => t.showing);
  // The thing that has to come back first decides for all of them.
  const tight = fits.find((f) => f.until && f.until === returns.at(-1) && fits.some((o) => o.until && o.until > f.until!));

  const wrong = member ? {} : { tier: card ? undefined : "Choose a card first.", name: joining.name.trim() ? undefined : "The name for the card.", email: !joining.email ? "We write here when something is due." : EMAIL.test(joining.email) ? undefined : "This address isn’t complete." };
  const errors: { tier?: string; name?: string; email?: string } = tried ? wrong : {};
  const names = (list: readonly Thing[]) => list.map((t) => t.name.toLowerCase()).join(", ");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if ("tier" in wrong && wrong.tier && to && !late.length) return focusSoon(() => form.current?.querySelector<HTMLElement>("#card-choice [role=radio]"));
    const field = "name" in wrong && wrong.name ? '[name="holder"]' : "email" in wrong && wrong.email ? 'input[inputmode="email"]' : null;
    if (!to || over > 0 || late.length) return focusSoon(() => form.current?.querySelector<HTMLElement>("[data-stop]"));
    if (field) return form.current?.querySelector<HTMLElement>(field)?.focus();
    setBusy(true);
    try {
      await onHold({ things: things.map((t) => t.id), from: day, to, buy: [...buy], member, joining: member ? null : { ...joining, name: joining.name.trim(), email: joining.email.trim() }, total: sum.total });
      setTried(false);
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : "The shed didn’t answer, so nothing is on hold yet. Try again in a moment.");
      focusSoon(() => form.current?.querySelector<HTMLElement>("[data-refusal]"));
    }
    setBusy(false);
  };

  return (
    <section id="bag" aria-labelledby="bag-title" className="scroll-mt-4">
      <h2 id="bag-title" ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
        {things.length ? "Your bag" : "Your bag is empty"}
      </h2>
      {!things.length ? (
        <p className="mt-3 max-w-[52ch] text-[17px] leading-relaxed">Press a thing on the wall to see what it does and put it in here. Or say what you’re up to, and we’ll show you what it takes.</p>
      ) : (
        <form ref={form} noValidate onSubmit={submit} aria-label="Put things on hold" className="mt-6 grid gap-x-16 gap-y-10 @min-[60rem]/ss:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="min-w-0">
            <ul className="border-t-2 border-foreground">
              {fits.map(({ thing: t, until, next }) => (
                <li key={t.id} className="flex items-center gap-4 border-b border-border py-3">
                  <span aria-hidden="true" className="h-11 w-16 flex-none">
                    <ThingArt art={t.art} out={!until} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16.5px] leading-snug font-semibold">{t.name}</span>
                    <span className={cn("block text-[14.5px] leading-snug", until ? "text-muted-foreground" : "font-medium text-destructive")}>
                      {until ? t.carry : next ? `Out on ${dayText(day, lib.locale)}. Free from ${dayText(next, lib.locale)}.` : `Out on ${dayText(day, lib.locale)}, and asked for after that.`}
                    </span>
                  </span>
                  <button type="button" onClick={() => onRemove(t.id)} aria-label={`Take the ${t.name.toLowerCase()} out of the bag`} className="grid size-9 flex-none cursor-pointer place-items-center rounded-[min(8px,calc(var(--radius,1rem)*99))] text-muted-foreground outline-offset-1 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:size-11">
                    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-6 grid gap-x-6 gap-y-3 @min-[30rem]/ss:grid-cols-2">
              <FormField label="Pick them up" hint={`Open ${opensAt(lib, day)} to ${closesAt(lib, day)}.`}>
                <Select size="lg" value={day} onChange={(e) => onDay(e.target.value)} options={days.map((d) => ({ value: d, label: dayText(d, lib.locale, { weekday: "long", day: "numeric", month: "long" }) }))} />
              </FormField>
              {to && (
                <FormField label="Bring them back by" hint={tight && to === tight.until ? `The ${tight.thing.name.toLowerCase()} can’t stay out longer.` : `Any open day until then is fine too.`}>
                  <Select size="lg" value={to} onChange={(e) => onBack(e.target.value)} options={returns.map((d) => ({ value: d, label: dayText(d, lib.locale, { weekday: "long", day: "numeric", month: "long" }) }))} />
                </FormField>
              )}
            </div>
            <div role="status">
              {lapsed && <p className="mt-5 border-s-4 border-(--shadow) ps-4 text-[16px] leading-relaxed font-medium">We’ve closed for {dayText(lapsed, lib.locale, { weekday: "long", day: "numeric", month: "long" })}, so this is now for {dayText(day, lib.locale, { weekday: "long", day: "numeric", month: "long" })}.</p>}
              {gone.length > 0 && (
                <div data-stop tabIndex={-1} className="mt-5 border-s-4 border-(--shadow) ps-4 text-[16px] leading-relaxed outline-none">
                  <p className="font-medium">
                    {things.length === gone.length ? "Nothing in your bag" : `Not everything in your bag`} is here on {dayText(day, lib.locale, { weekday: "long", day: "numeric", month: "long" })}.{" "}
                    {together ? `${things.length > 1 ? "All of it is" : "It is"} on ${dayText(together, lib.locale, { weekday: "long", day: "numeric", month: "long" })}.` : "They’re never all here at once, so take one out."}
                  </p>
                  {together && (
                    <Button
                      size="lg"
                      variant="secondary"
                      className="mt-2.5"
                      onClick={() => {
                        onDay(together);
                        focusSoon(() => form.current?.querySelector("select"));
                      }}
                    >
                      Move to {dayText(together, lib.locale)}
                    </Button>
                  )}
                </div>
              )}
              {!gone.length && over > 0 && card && (
                <p data-stop tabIndex={-1} className="mt-5 border-s-4 border-(--shadow) ps-4 text-[16px] leading-relaxed font-medium outline-none">
                  {card.name} carries {card.atOnce} things at once{already ? `, and you have ${already} in those days` : ""}. Take {over} out{!member && lib.tiers.some((t) => t.atOnce > card.atOnce) ? ", or choose the bigger card" : already && days.at(-1) !== day ? ", or pick them up once something is back" : ""}.
                </p>
              )}
              {!gone.length && late.length > 0 && (
                <p data-stop tabIndex={-1} className="mt-5 border-s-4 border-(--shadow) ps-4 text-[16px] leading-relaxed font-medium outline-none">
                  Bring the {names(late.map((l) => lib.things.find((t) => t.id === l.thing)!))} back first. We don’t hand out more while something is late.
                </p>
              )}
            </div>
            {first.length > 0 && to && <p className="mt-5 text-[15px] leading-relaxed">New to the {first.map((t) => t.name.toLowerCase()).join(" or the ")}? Leave ten minutes for {first.length > 1 ? "each" : "it"} before we close: somebody shows you at the counter.</p>}
            {goods.length > 0 && (
              <fieldset className="mt-7">
                <legend className="text-[16px] font-semibold">You’ll use these up, so we sell them</legend>
                <div className="mt-2">
                  {goods.map((g) => (
                    <label key={g.id} className="flex cursor-pointer items-center gap-3 border-b border-border py-2.5 text-[16px] has-focus-visible:outline-2 has-focus-visible:outline-ring">
                      <input type="checkbox" checked={buy.includes(g.id)} onChange={(e) => onBuy(e.target.checked ? [...buy, g.id] : buy.filter((id) => id !== g.id))} className="size-[18px] accent-(--primary) outline-none" />
                      <span className="min-w-0 flex-1">{g.name}</span>
                      <span className="tabular-nums">{money(g.price)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>

          <div className="min-w-0">
            {member ? (
              <p className="border-t-2 border-foreground pt-3 text-[16px] leading-relaxed">
                On the card of <span className="font-semibold">{member.name}</span>, number {member.number}.
              </p>
            ) : (
              <div className="border-t-2 border-foreground pt-3">
                <h3 className="text-[18px] font-semibold">A card for you</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">
                  Paid at the counter, not here. Bring something with your address on it.{" "}
                  <button type="button" onClick={onSignIn} className="cursor-pointer rounded-sm font-medium text-foreground underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
                    I have one already
                  </button>
                </p>
                <div id="card-choice">
                <RadioGroup aria-label="Card" variant="card" value={joining.tier} onValueChange={(tier) => onJoining({ ...joining, tier })} className="mt-4" options={lib.tiers.map((t) => ({ value: t.id, label: `${t.name}, ${money(t.price)} a year`, description: `${t.atOnce} things at once. ${t.note}` }))} />
                {errors.tier && (
                  <p role="alert" className="mt-2 text-[14px] text-destructive">
                    {errors.tier}
                  </p>
                )}
                </div>
                <div className="mt-4 grid gap-3">
                  <FormField label="Your name" error={errors.name}>
                    <Input size="lg" name="holder" aria-required autoComplete="name" value={joining.name} onChange={(e) => onJoining({ ...joining, name: e.target.value })} />
                  </FormField>
                  <EmailInput size="lg" label="Email" aria-required autoComplete="email" value={joining.email} onValueChange={(email) => onJoining({ ...joining, email })} error={errors.email} hint="We write here when something is due." />
                </div>
              </div>
            )}
            <dl className="mt-5 text-[15.5px]">
              {sum.lines.map((l) => (
                <div key={l.id} className="flex items-baseline justify-between gap-6 border-t border-border py-2">
                  <dt>{l.label}</dt>
                  <dd className="tabular-nums">{money(l.sum)}</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-6 border-t-2 border-foreground py-2.5 text-[17.5px] font-semibold">
                <dt>At the counter</dt>
                <dd className="tabular-nums">{!member && !card ? (sum.total ? `${money(sum.total)} and the card` : "The card") : sum.total ? money(sum.total) : "Nothing"}</dd>
              </div>
            </dl>
            {refusal && (
              <p role="alert" data-refusal tabIndex={-1} className="mt-3 border-s-4 border-destructive ps-3 text-[15.5px] leading-relaxed font-medium text-destructive outline-none">
                {refusal}
              </p>
            )}
            <Button type="submit" size="lg" loading={busy} className="mt-3 h-12! w-full text-[15px]!">
              Hold {things.length === 1 ? "it" : "them"} for {dayText(day, lib.locale)}
            </Button>
            <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">Borrowing costs nothing on top of the card. We hold {things.length === 1 ? "it" : "them"} until {closesAt(lib, day)} that day.</p>
          </div>
        </form>
      )}
    </section>
  );
}

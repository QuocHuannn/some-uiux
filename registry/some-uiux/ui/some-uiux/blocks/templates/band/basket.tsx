"use client";
/** @registry part-of="template-band" */
/* One basket for tickets, records and shirts: what is in it, how it gets to you, the card, and the order afterwards. */
import { useRef, useState, type FormEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Button } from "@/components/ui/some-uiux/button";
import { CardInput, EMPTY_CARD_INPUT, type CardInputDetails, type CardInputHandle, type CardInputValue } from "@/components/ui/some-uiux/card-input/card-input";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { ResponsiveDialog } from "@/components/ui/some-uiux/responsive-dialog/responsive-dialog";
import type { Band, Order } from "./band-data";
import { showEvent, sums, type Priced } from "./band-utils";
import { useFocusAfter } from "./use-focus-after";

export type Money = (cents: number) => string;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface Placed {
  order: Order;
  number: string;
  lines: Priced[];
}

export interface BasketProps {
  band: Band;
  lines: Priced[];
  money: Money;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCount: (id: string, count: number) => void;
  /** Pays for it. Reject with an Error to keep the form and show its message. */
  onOrder: (order: Order, card: CardInputDetails) => Promise<void>;
  /** The last order, shown until the basket is used again. */
  placed: Placed | null;
}

export function Basket({ band, lines, money, open, onOpenChange, onCount, onOrder, placed }: BasketProps) {
  const form = useRef<HTMLFormElement>(null);
  const card = useRef<CardInputHandle>(null);
  const thanks = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const focusSoon = useFocusAfter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [delivery, setDelivery] = useState<string | null>(null);
  const [value, setValue] = useState<CardInputValue>(EMPTY_CARD_INPUT);
  const [details, setDetails] = useState<CardInputDetails | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  const s = sums(band, lines, delivery);
  // Picking up only works while there is a show in the basket to pick it up at.
  const way = delivery === "collect" && !s.collect.length ? null : delivery;
  const posted = s.parcel && way !== null && way !== "collect";
  const short = lines.find((l) => l.count > l.most);
  const tickets = lines.some((l) => l.show);
  const mail = tickets ? "Tickets and receipt go here." : "The receipt goes here.";
  const wrong = {
    name: name.trim() ? undefined : "Who is it for?",
    email: !email ? mail : EMAIL.test(email) ? undefined : "This address isn’t complete.",
    way: s.parcel && !way ? "Say how it should get to you." : undefined,
    address: posted && address.trim().length < 10 ? "Street, number, town and country, please." : undefined,
  };
  const errors: Partial<typeof wrong> = tried ? wrong : {};

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if (short) return form.current?.querySelector<HTMLElement>("[data-short] button")?.focus();
    const field = wrong.way ? "[data-way] [role=radio]" : wrong.name ? '[name="buyer"]' : wrong.email ? 'input[inputmode="email"]' : wrong.address ? "textarea" : null;
    if (field) return form.current?.querySelector<HTMLElement>(field)?.focus();
    if (!details?.complete) return card.current?.focus();
    setBusy(true);
    try {
      await onOrder({ lines: lines.map(({ id, count }) => ({ id, count })), name: name.trim(), email: email.trim(), delivery: s.parcel ? way : null, address: posted ? address.trim() : undefined, total: s.total }, details);
      setTried(false);
      setValue(EMPTY_CARD_INPUT);
      setDetails(null);
      focusSoon(() => thanks.current);
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : "The payment didn’t get through. Nothing was taken, and the basket is as you left it.");
    } finally {
      setBusy(false);
    }
  };

  // Closing in the middle of a payment would hide how it ended.
  const openOrClose = (to: boolean) => {
    if (!busy) onOpenChange(to);
  };
  const takeOut = (id: string, i: number) => {
    onCount(id, 0);
    // The button goes with its line: on to the next one, or to the way out of an empty basket.
    focusSoon(() => {
      const left = form.current?.querySelectorAll<HTMLElement>("[data-out]");
      return left?.[Math.min(i, left.length - 1)] ?? close.current;
    });
  };

  if (placed && !lines.length) {
    const shows = placed.lines.flatMap((l) => (l.show ? [{ show: l.show, count: l.count }] : []));
    const goods = placed.lines.some((l) => l.item);
    return (
      <ResponsiveDialog open={open} onOpenChange={openOrClose} size="lg" title={shows.length ? "Thank you. See you on the floor." : "Thank you. It’s yours."} description={`Order ${placed.number}. ${shows.length ? "Tickets and receipt" : "The receipt"} went to ${placed.order.email}.`}>
        <div ref={thanks} tabIndex={-1} className="outline-none">
          <ul className="border-t-2 border-foreground">
            {placed.lines.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border py-3 text-[15px]">
                <span className="min-w-0">
                  <span className="font-semibold">
                    {l.count} × {l.name}
                  </span>
                  {l.detail && <span className="block text-[14px] text-muted-foreground">{l.detail}</span>}
                </span>
                {l.show && <AddToCalendar event={showEvent(band, l.show)} locale={band.locale} domain={band.contact.email.split("@")[1]} align="end" />}
              </li>
            ))}
          </ul>
          <p className="mt-4 pb-3 text-[15px] leading-relaxed">
            {shows.length > 0 && "Your name is on the list at the door, so a flat phone is no problem. "}
            {goods && (placed.order.delivery === "collect" ? `The rest waits at the table in ${shows[0]?.show.town.name}, under your name.` : "The parcel leaves on Monday, unless we’re on the road, and then on the Monday after.")}
          </p>
        </div>
      </ResponsiveDialog>
    );
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={openOrClose} size="lg" title={lines.length ? "Your basket" : "Nothing in the basket yet"} description={lines.length ? undefined : "Tickets are in the list of shows, and the record is on the table further down."}>
      {!lines.length && (
        <Button ref={close} size="lg" onClick={() => onOpenChange(false)} className="mt-1 mb-3">
          Back to the page
        </Button>
      )}
      {lines.length > 0 && (
        <form ref={form} noValidate onSubmit={submit} className="pb-3">
          <ul className="border-t-2 border-foreground">
            {lines.map((l, i) => (
              <li key={l.id} data-short={l.count > l.most ? "" : undefined} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 border-b border-border py-3 text-[15px] sm:grid-cols-[minmax(0,1fr)_7.5rem_4rem]">
                <div className="min-w-0">
                  <p className="font-semibold">{l.name}</p>
                  <p className="text-[14px] text-muted-foreground">
                    {[l.detail, `${money(l.each)} each`].filter(Boolean).join(", ")}.{" "}
                    <button type="button" data-out="" onClick={() => takeOut(l.id, i)} aria-label={`Take out ${l.name}`} className={cn("cursor-pointer rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>
                      Take out
                    </button>
                  </p>
                  {l.count > l.most && (
                    <p role="alert" className="mt-1 text-[14px] font-medium text-destructive">
                      {l.most ? `Only ${l.most} left now.` : "Gone while you were here. Take it out to go on."}
                    </p>
                  )}
                </div>
                <span className="text-end font-semibold tabular-nums sm:order-last">{money(l.sum)}</span>
                <NumberField aria-label={`How many: ${l.name}`} value={l.count} min={1} max={Math.max(1, l.most)} locale={band.locale} disabled={!l.most} onValueChange={(n) => onCount(l.id, n ?? 1)} className="w-30" />
              </li>
            ))}
          </ul>
          {s.parcel && (
            <div data-way="" className="mt-5">
              <RadioGroup
                legend="How it gets to you"
                value={way ?? ""}
                onValueChange={setDelivery}
                options={[
                  ...(s.collect.length ? [{ value: "collect", label: `From the table in ${s.collect[0]!.town.name}`, description: "Free. We bring it, you ask for it." }] : []),
                  ...band.post.map((p) => ({ value: p.id, label: `Post: ${p.name}`, description: money(p.price) })),
                ]}
              />
              {errors.way && (
                <p role="alert" className="mt-2 text-[13px] font-medium text-destructive">
                  {errors.way}
                </p>
              )}
            </div>
          )}
          <div className="mt-5 grid gap-x-5 gap-y-2 sm:grid-cols-2">
            <FormField label="Your name" error={errors.name} hint={tickets ? "It goes on the list at the door." : undefined}>
              <Input size="lg" name="buyer" aria-required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </FormField>
            <EmailInput size="lg" label="Email" aria-required autoComplete="email" value={email} onValueChange={setEmail} error={errors.email} hint={mail} />
            {posted && (
              <FormField label="Address" error={errors.address} className="sm:col-span-2">
                <Textarea rows={3} aria-required autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} />
              </FormField>
            )}
          </div>
          <div className="mt-3">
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
            {band.cardHint && <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{band.cardHint}</p>}
          </div>
          <dl className="mt-5 border-t-2 border-foreground pt-3 text-[15px]">
            {s.parcel && (
              <div className="flex justify-between gap-6">
                <dt>{way === "collect" ? "From the table" : "Post"}</dt>
                <dd className="tabular-nums">{s.post === null || !way ? "Not chosen yet" : s.post ? money(s.post) : "Free"}</dd>
              </div>
            )}
            <div className="mt-1 flex justify-between gap-6 text-[18px] font-semibold">
              <dt>To pay</dt>
              <dd className="tabular-nums">{money(s.total)}</dd>
            </div>
          </dl>
          {refusal && (
            <p role="alert" className="mt-3 border-s-4 border-destructive ps-3 text-[15px] leading-relaxed font-medium text-destructive">
              {refusal}
            </p>
          )}
          <Button type="submit" size="lg" loading={busy} className="mt-4 h-11! w-full">
            Pay {money(s.total)}
          </Button>
        </form>
      )}
    </ResponsiveDialog>
  );
}


"use client";
/** @registry part-of="template-magazine" */
/** The choice between paper, files and one copy, postage that follows the address, and what happens after. */
import { useId, useRef, useState, type FormEvent, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import type { ArtMap } from "./magazine-art";
import type { Magazine } from "./magazine-data";
import { isEmail, money, postageOf } from "./magazine-utils";

export interface Subscription {
  plan: string;
  region: string | null;
  name: string;
  email: string;
  address: string;
  /** Postage included. */
  total: number;
}

export interface SubscribeProps {
  magazine: Magazine;
  art: ArtMap;
  /** Takes the order. Reject with an Error to keep the form and show its message. */
  onSubscribe: (s: Subscription) => Promise<void>;
  headingRef: RefObject<HTMLHeadingElement | null>;
  slab: string;
  serif: string;
}

export function Subscribe({ magazine: m, art, onSubscribe, headingRef, slab, serif }: SubscribeProps) {
  const radios = useId();
  const [planId, setPlan] = useState(m.plans[0]!.id);
  const [region, setRegion] = useState(m.postage[0]?.id ?? "");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState("");
  const [done, setDone] = useState<Subscription | null>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const addressField = useRef<HTMLTextAreaElement>(null);

  const plan = m.plans.find((p) => p.id === planId) ?? m.plans[0]!;
  const post = postageOf(m, plan, region);
  const total = plan.price + post;
  const wrong = {
    name: name.trim() ? "" : plan.print ? "Whose letterbox is it?" : "What should we call you?",
    email: isEmail(email) ? "" : "Enter an address like name@example.com",
    address: !plan.print || address.trim().length > 9 ? "" : "The postman needs a street, a number and a town",
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal("");
    if (wrong.name || wrong.email || wrong.address) {
      (wrong.name ? nameField : wrong.email ? emailField : addressField).current?.focus();
      return;
    }
    const order: Subscription = { plan: plan.id, region: plan.print ? region : null, name: name.trim(), email: email.trim(), address: plan.print ? address.trim() : "", total };
    setBusy(true);
    try {
      await onSubscribe(order);
      setDone(order);
      requestAnimationFrame(() => {
        headingRef.current?.focus({ preventScroll: true });
        headingRef.current?.scrollIntoView({ block: "center" });
      });
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : "That did not go through, and nothing was charged. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const wrap = "mx-auto max-w-[90rem] px-5 @min-[40rem]/mz:px-8";
  const h1 = cn(slab, "[overflow-wrap:anywhere] text-[42px] leading-[1.02] text-balance outline-none @min-[40rem]/mz:text-[60px] @min-[80rem]/mz:text-[76px]");
  const Drawing = art[m.articles.find((a) => a.id === m.front.lead)?.art ?? ""];

  if (done) {
    const got = m.plans.find((p) => p.id === done.plan)!;
    return (
      <div className={cn(wrap, "grid gap-x-16 gap-y-10 pt-14 pb-24 @min-[60rem]/mz:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]")}>
        <div>
          <h1 ref={headingRef} tabIndex={-1} className={h1}>
            Thank you, {done.name.split(/\s+/)[0]}
          </h1>
          <p className={cn(serif, "mt-6 max-w-[44ch] [overflow-wrap:anywhere] text-[21px] leading-[1.5] text-pretty")}>
            We sent a link to pay {money(done.total, m)} to {done.email}. {got.then} {got.per === "once" ? "" : m.issue.next}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="#front" className={cn("inline-flex h-11 items-center bg-primary px-5 text-[16px] font-semibold text-primary-foreground hover:bg-primary/90", focusRing)}>
              Back to issue {m.issue.number}
            </a>
            <button type="button" onClick={() => (setDone(null), requestAnimationFrame(() => headingRef.current?.focus()))} className={cn("cursor-pointer rounded-sm py-1 text-[16px] underline underline-offset-4", focusRing)}>
              Change something
            </button>
          </div>
        </div>
        <div className="bg-(--spot) p-6 text-(--on-spot) [--plate:#fff]">{Drawing && <Drawing className="block h-auto w-full" />}</div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className={cn(wrap, "pt-10 pb-24 @min-[60rem]/mz:pt-14")}>
      <h1 ref={headingRef} tabIndex={-1} className={h1}>
        Keep it going
      </h1>
      <p className={cn(serif, "mt-5 max-w-[56ch] text-[20px] leading-[1.5] text-pretty")}>{m.why}</p>

      <fieldset className="mt-10">
        <legend className="mb-3 text-[17px] leading-6 font-bold">How would you like to read it?</legend>
        <div className="border-t-[12px] border-foreground">
          {m.plans.map((p) => {
            const on = p.id === plan.id;
            return (
              <label key={p.id} className={cn("grid cursor-pointer grid-cols-[28px_minmax(0,1fr)_auto] items-start gap-x-4 border-b border-border px-4 py-5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-4 has-[input:focus-visible]:outline-current has-[input:focus-visible]:outline-solid @min-[48rem]/mz:px-6", on ? "bg-(--spot) text-(--on-spot)" : "hover:bg-(--plate)")}>
                <input type="radio" name={radios} value={p.id} checked={on} onChange={() => setPlan(p.id)} className="mt-1.5 size-5 appearance-none rounded-full border-2 border-current outline-none checked:border-[6px]" />
                <span>
                  <span className={cn(slab, "block text-[24px] leading-[1.2] @min-[48rem]/mz:text-[30px]")}>{p.name}</span>
                  <span className="mt-1.5 block max-w-[52ch] text-[16px] leading-6 text-pretty">{p.includes}</span>
                </span>
                <span className="text-right">
                  <span className={cn(slab, "block text-[24px] leading-[1.2] tabular-nums @min-[48rem]/mz:text-[30px]")}>{money(p.price, m)}</span>
                  <span className="mt-1.5 block text-[16px] leading-6">{p.per}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-12 grid gap-x-16 gap-y-10 @min-[60rem]/mz:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-2">
          <FormField label="Name" required error={tried && wrong.name ? wrong.name : undefined}>
            <Input ref={nameField} size="lg" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </FormField>
          <EmailInput ref={emailField} size="lg" label={<>Email<span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">*</span></>} hint="For the link to pay, and nothing else unless you ask" value={email} onValueChange={setEmail} error={tried && wrong.email ? wrong.email : undefined} autoComplete="email" aria-required="true" />
          {plan.print && (
            <>
              <FormField label="Where it goes" required error={tried && wrong.address ? wrong.address : undefined}>
                {(control) => <Textarea {...control} ref={addressField} rows={3} value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />}
              </FormField>
              <FormField label="Region">
                <Select size="lg" value={region} onChange={(e) => setRegion(e.target.value)} options={m.postage.map((p) => ({ value: p.id, label: p.name }))} />
              </FormField>
            </>
          )}
        </div>
        <div className="self-start @min-[60rem]/mz:pt-6">
          <dl aria-live="polite" className="grid gap-2 text-[17px] leading-7 tabular-nums">
            <div className="flex justify-between gap-x-6">
              <dt>
                {plan.name}, {plan.per}
              </dt>
              <dd>{money(plan.price, m)}</dd>
            </div>
            {plan.print && (
              <div className="flex justify-between gap-x-6">
                <dt>Postage, {m.postage.find((p) => p.id === region)?.name}</dt>
                <dd>{post ? money(post, m) : "Free"}</dd>
              </div>
            )}
            <div className={cn(slab, "flex justify-between gap-x-6 border-t-2 border-foreground pt-3 text-[26px] leading-8")}>
              <dt>Total</dt>
              <dd>{money(total, m)}</dd>
            </div>
          </dl>
          {refusal && (
            <p role="alert" className="mt-5 border-l-[12px] border-(--spot) bg-(--plate) px-4 py-3 text-[16px] leading-6 text-pretty">
              {refusal}
            </p>
          )}
          <Button type="submit" size="lg" loading={busy} className="mt-6 h-12 w-full text-[17px]">
            {plan.per === "once" ? "Order this issue" : "Subscribe"}
          </Button>
          <p className="mt-3 text-[15px] leading-[22px] text-pretty text-muted-foreground">{plan.terms}</p>
        </div>
      </div>
    </form>
  );
}

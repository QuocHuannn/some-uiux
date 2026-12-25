"use client";
/**
 * Checkout: a SaaS checkout in one card. The order summary (plan, monthly or yearly, seats, a discount code, tax and
 * the total due today) sits beside the payment form; on a phone it folds behind a bar that shows the total. Paying
 * swaps the card for a confirmation that lists what the plan unlocked.
 *
 * Adapted from polarsource/polar (Apache-2.0, © 2023 Polar Software Inc) clients/apps/web/src/components/Checkout/
 * {Checkout.tsx,CheckoutCollapsibleOrderSummary.tsx,CheckoutDiscountInput.tsx,CheckoutConfirmation.tsx} @1149fe2.
 * Modified by some-uiux: rewritten on kit parts without the payment-provider SDK, the form library or i18n; plans,
 * seats, tax and the confirmation are props and callbacks.
 */
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { MaskInput } from "@/components/ui/some-uiux/mask-input/mask-input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import {
  addInterval,
  cardLast4,
  discountLabel,
  money,
  paymentErrors,
  renewalText,
  shortDate,
  totalsOf,
  yearlySaving,
  type CheckoutDiscount,
  type CheckoutInterval,
  type CheckoutPlan,
  type CheckoutTax,
  type CheckoutTotals,
  type PaymentDraft,
} from "./checkout-utils";

export * from "./checkout-utils";

export interface CheckoutOrder {
  plan: CheckoutPlan;
  interval: CheckoutInterval;
  seats: number;
  discount: CheckoutDiscount | null;
  totals: CheckoutTotals;
  email: string;
  name: string;
  country: string;
  postal: string;
  /** The rest of the card belongs with your payment provider's hosted field, never your server. */
  cardLast4: string;
}

export type CheckoutResult = { ok: true; receiptEmail?: string } | { ok: false; error: string };
export type DiscountResult = CheckoutDiscount | { error: string };

export interface CheckoutCountry {
  value: string;
  label: string;
}

const COUNTRIES: CheckoutCountry[] = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "GB", label: "United Kingdom" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
  { value: "NL", label: "Netherlands" },
  { value: "AU", label: "Australia" },
  { value: "JP", label: "Japan" },
  { value: "SG", label: "Singapore" },
];

export interface CheckoutProps {
  plans: CheckoutPlan[];
  defaultPlanId?: string;
  defaultInterval?: CheckoutInterval;
  defaultSeats?: number;
  /** Who is selling: the name and a short monogram (two letters). */
  seller: { name: string; mark?: string };
  /** Today as an ISO date: the renewal date and the card expiry check use it, so server and browser agree. */
  startsAt: string;
  /** One rate, or a rate per country (null: no tax line). */
  tax?: CheckoutTax | ((country: string) => CheckoutTax | null);
  countries?: CheckoutCountry[];
  defaultCountry?: string;
  defaultEmail?: string;
  currency?: string;
  locale?: string;
  /** Checks a code. Return the discount, or { error } to show under the field. Without it there is no code field. */
  onApplyDiscount?: (code: string) => Promise<DiscountResult> | DiscountResult;
  /** Pay pressed on a valid form. Return { ok: false, error } or reject to keep the form and show the error. */
  onPay: (order: CheckoutOrder) => Promise<CheckoutResult> | CheckoutResult;
  /** A back link to where the buyer came from. */
  back?: { href: string; label: string };
  /** The main action of the confirmation, e.g. Open workspace. */
  successAction?: { label: string; href?: string; onClick?: () => void };
  /** Under the pay button, e.g. a test card hint or your terms. */
  footnote?: ReactNode;
  className?: string;
}

const EMPTY_DRAFT: PaymentDraft = { email: "", card: "", expiry: "", cvc: "", name: "", country: "", postal: "" };
const ORDER: (keyof PaymentDraft)[] = ["email", "card", "expiry", "cvc", "name", "country", "postal"];

const icon = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("flex-none", className)} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const CHEVRON = "M4.5 6.5 8 10l3.5-3.5";
const BACK = "M10 3.5 5.5 8l4.5 4.5";
const LOCK = "M4.5 7.5h7v6h-7zM6 7.5V5.5a2 2 0 0 1 4 0v2";
const TAG = "M2.5 2.5h5.2l5.8 5.8-5.2 5.2-5.8-5.8zM5.25 5.25h.01";
const CHECK = "M3.5 8.5 6.5 11.5 12.5 4.5";
const X = "M4.5 4.5l7 7M11.5 4.5l-7 7";

export function Checkout(props: CheckoutProps) {
  // The plans can come after mount; until one is there, there is nothing to buy.
  return props.plans.length ? <CheckoutForm {...props} /> : null;
}

function CheckoutForm({
  plans,
  defaultPlanId,
  defaultInterval = "month",
  defaultSeats = 1,
  seller,
  startsAt,
  tax,
  countries = COUNTRIES,
  defaultCountry = "",
  defaultEmail = "",
  currency = "USD",
  locale = "en-US",
  onApplyDiscount,
  onPay,
  back,
  successAction,
  footnote,
  className,
}: CheckoutProps) {
  const uid = useId();
  const [planId, setPlanId] = useState(defaultPlanId ?? plans[0]?.id);
  const plan = plans.find((p) => p.id === planId) ?? plans[0]!;
  const [interval, setCycle] = useState<CheckoutInterval>(defaultInterval);
  const minSeats = plan.minSeats ?? 1;
  const maxSeats = plan.maxSeats ?? 500;
  const [seatsRaw, setSeatsRaw] = useState<number | null>(defaultSeats);
  const seats = Math.min(maxSeats, Math.max(minSeats, seatsRaw ?? minSeats));
  const [discount, setDiscount] = useState<CheckoutDiscount | null>(null);
  const [draft, setDraft] = useState<PaymentDraft>({ ...EMPTY_DRAFT, email: defaultEmail, country: defaultCountry });
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState<"idle" | "paying" | "done">("idle");
  const [payError, setPayError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  useEffect(() => {
    if (status === "done") doneHeading.current?.focus();
  }, [status]);

  const taxNow = typeof tax === "function" ? (draft.country ? tax(draft.country) : null) : (tax ?? null);
  const totals = totalsOf(plan, interval, seats, discount, taxNow);
  const m = (n: number) => money(n, currency, locale);
  const errors = tried ? paymentErrors(draft, startsAt) : {};
  const set = (k: keyof PaymentDraft, v: string) => setDraft((d) => ({ ...d, [k]: v }));
  const fid = (k: keyof PaymentDraft) => `${uid}-${k}`;
  const per = interval === "year" ? "year" : "month";
  const perSeat = plan.perSeat !== false;
  const saving = Math.max(...plans.map(yearlySaving));
  const paying = status === "paying";
  // One short line for screen readers, sent once the order stops changing (not on every seat step).
  const liveText = paying ? "Confirming your payment with your bank." : `Due today: ${m(totals.total)}`;
  const [spoken, setSpoken] = useState(liveText);
  useEffect(() => {
    const t = setTimeout(() => setSpoken(liveText), paying ? 0 : 700);
    return () => clearTimeout(t);
  }, [liveText, paying]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (paying) return;
    setTried(true);
    setPayError(null);
    const errs = paymentErrors(draft, startsAt);
    const first = ORDER.find((k) => errs[k]);
    if (first) {
      document.getElementById(fid(first))?.focus();
      return;
    }
    setStatus("paying");
    let result: CheckoutResult;
    try {
      result = await onPay({ plan, interval, seats, discount, totals, email: draft.email.trim(), name: draft.name.trim(), country: draft.country, postal: draft.postal.trim(), cardLast4: cardLast4(draft.card) });
    } catch {
      result = { ok: false, error: "The payment didn't go through. Nothing was charged; try again." };
    }
    if (!alive.current) return;
    if (result.ok) {
      setReceipt(result.receiptEmail ?? draft.email.trim());
      setStatus("done");
    } else {
      setPayError(result.error);
      setStatus("idle");
    }
  };

  if (status === "done") {
    return (
      <section aria-labelledby={`${uid}-done`} className={cn("rounded-2xl border bg-card text-card-foreground", className)}>
        <div className="mx-auto flex max-w-md flex-col items-center gap-6 px-5 py-10 text-center sm:py-12">
          <span className="grid size-12 place-items-center rounded-full bg-emerald-500/12 text-emerald-700 motion-safe:animate-[su-pop_var(--su-dur-slow)_var(--su-ease-out)_both] dark:text-emerald-300">
            {icon(CHECK, "size-5")}
          </span>
          <div className="flex flex-col gap-2">
            <h2 id={`${uid}-done`} ref={doneHeading} tabIndex={-1} className="text-xl font-semibold tracking-tight outline-none">
              {`You're on ${plan.name}`}
            </h2>
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              {`We sent a receipt for ${m(totals.total)} to ${receipt}. Your plan renews on ${shortDate(addInterval(startsAt, interval), locale)}.`}
            </p>
          </div>
          {plan.features.length > 0 && (
            <div className="w-full rounded-xl border bg-muted/30 p-4 text-left">
              <h3 className="text-[12.5px] font-medium text-muted-foreground">{`Unlocked with ${plan.name}`}</h3>
              <ul className="mt-2.5 flex flex-col gap-2 text-[13.5px]">
                {plan.features.map((f, i) => (
                  <li key={f} style={{ animationDelay: `${120 + i * 50}ms` }} className="flex items-start gap-2.5 motion-safe:animate-[su-rise_var(--su-dur-slow)_var(--su-ease-out)_both]">
                    <span className="mt-0.5 text-emerald-600 dark:text-emerald-400">{icon(CHECK, "size-3.5")}</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {perSeat && seats > 1 && <p className="text-[13px] text-muted-foreground">{`${seats} seats are ready. Invite your team from Members.`}</p>}
          {successAction &&
            (successAction.href ? (
              <a href={successAction.href} onClick={successAction.onClick} className={buttonClass("primary", "lg", false, "w-full sm:w-auto")}>
                {successAction.label}
              </a>
            ) : (
              <Button size="lg" className="w-full sm:w-auto" onClick={successAction.onClick}>
                {successAction.label}
              </Button>
            ))}
        </div>
      </section>
    );
  }

  const summaryLines = (
    <dl className="flex flex-col gap-2 text-[13px]">
      <div className="flex items-start justify-between gap-3">
        <dt className="text-muted-foreground">{perSeat ? `${plan.name}, ${seats} ${seats === 1 ? "seat" : "seats"} × ${m(totals.unit)}` : plan.name}</dt>
        <dd className="shrink-0 tabular-nums">{m(totals.subtotal)}</dd>
      </div>
      {discount && totals.discount > 0 && (
        <div className="flex items-start justify-between gap-3">
          <dt className="text-muted-foreground">{`Discount (${discount.code})`}</dt>
          <dd className="shrink-0 text-emerald-700 tabular-nums dark:text-emerald-300">{`−${m(totals.discount)}`}</dd>
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        <dt className="text-muted-foreground">{taxNow ? `${taxNow.label} (${Math.round(taxNow.rate * 1000) / 10}%)` : "Tax"}</dt>
        <dd className={cn("shrink-0 tabular-nums", !taxNow && "text-muted-foreground")}>{taxNow ? m(totals.tax) : typeof tax === "function" ? "Pick a country" : m(0)}</dd>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-2.5 text-[14px] font-semibold">
        <dt>Due today</dt>
        <dd className="shrink-0 tabular-nums">{m(totals.total)}</dd>
      </div>
    </dl>
  );

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}>
      <div className="grid @2xl:grid-cols-2">
        {/* ── Order summary ── */}
        <div className="flex min-w-0 flex-col gap-5 border-b bg-muted/30 p-4 sm:p-6 @2xl:border-r @2xl:border-b-0">
          <div className="flex items-center gap-3">
            {back && (
              <a href={back.href} aria-label={back.label} className={cn("-ml-1.5 grid size-7 place-items-center rounded-[8px] text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
                {icon(BACK)}
              </a>
            )}
            <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-[8px] border bg-background text-[11px] font-semibold tracking-tight">
              {seller.mark ?? seller.name.slice(0, 2).toUpperCase()}
            </span>
            <span className="truncate text-[13.5px] font-medium">{seller.name}</span>
          </div>

          <button
            type="button"
            aria-expanded={summaryOpen}
            aria-controls={`${uid}-summary`}
            onClick={() => setSummaryOpen((o) => !o)}
            className={cn("flex items-center justify-between gap-3 rounded-xl border bg-background px-3.5 py-2.5 text-left @2xl:hidden", focusRing)}
          >
            <span className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-medium">
              <span className="truncate">{summaryOpen ? "Hide order summary" : "Show order summary"}</span>
              {icon(CHEVRON, cn("size-3.5 text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", summaryOpen && "rotate-180"))}
            </span>
            <span className="shrink-0 text-[14px] font-semibold tabular-nums">{m(totals.total)}</span>
          </button>

          <div id={`${uid}-summary`} className={cn("flex-col gap-5", summaryOpen ? "flex" : "hidden @2xl:flex")}>
            <div className="flex flex-col gap-1">
              <h2 id={`${uid}-title`} className="text-[13.5px] text-muted-foreground">{`Subscribe to ${plan.name}`}</h2>
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-3xl font-semibold tracking-tight tabular-nums">{m(totals.total)}</span>
                <span className="text-[13px] text-muted-foreground">due today</span>
              </p>
              {plan.description && plans.length === 1 && <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{plan.description}</p>}
            </div>

            {plans.length > 1 && (
              <RadioGroup
                legend="Plan"
                variant="card"
                value={plan.id}
                disabled={paying}
                onValueChange={(v) => setPlanId(v)}
                options={plans.map((p) => ({
                  value: p.id,
                  label: (
                    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      {p.name}
                      <span className="font-normal text-muted-foreground tabular-nums">{`${money(p.price[interval], currency, locale)}${p.perSeat === false ? "" : " a seat"} / ${per}`}</span>
                    </span>
                  ),
                  description: p.description,
                }))}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span aria-hidden="true" className="text-[13px] font-medium">
                Billing
              </span>
              <SegmentedControl
                aria-label="Billing"
                size="sm"
                disabled={paying}
                value={interval}
                onValueChange={(v) => setCycle(v as CheckoutInterval)}
                options={[
                  { value: "month", label: "Monthly" },
                  { value: "year", label: saving > 0 ? `Yearly, save ${saving}%` : "Yearly" },
                ]}
              />
            </div>

            {perSeat && (
              <Field id={`${uid}-seats`} label="Seats" hint={seatsRaw !== null && (seatsRaw < minSeats || seatsRaw > maxSeats) ? `${plan.name} takes ${minSeats} to ${maxSeats} seats; you pay for ${seats}.` : `One per member. Add more any time; you pay for the days left.`}>
                <NumberField id={`${uid}-seats`} value={seatsRaw} onValueChange={setSeatsRaw} min={minSeats} max={maxSeats} disabled={paying} incrementLabel="Add a seat" decrementLabel="Remove a seat" className="w-36" />
              </Field>
            )}

            {summaryLines}

            {onApplyDiscount && <DiscountField uid={uid} discount={discount} interval={interval} currency={currency} locale={locale} disabled={paying} onApply={onApplyDiscount} onChange={setDiscount} />}
          </div>
        </div>

        {/* ── Payment ── */}
        <form noValidate onSubmit={submit} aria-labelledby={`${uid}-pay`} className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
          <h3 id={`${uid}-pay`} className="text-[15px] font-semibold">
            Payment
          </h3>
          <fieldset disabled={paying} className="contents">
            <Field id={fid("email")} label="Email" required error={errors.email} hint={errors.email ? undefined : "Receipts and plan changes go here."}>
              <Input id={fid("email")} type="email" autoComplete="email" value={draft.email} onChange={(e) => set("email", e.target.value)} placeholder="you@company.com" />
            </Field>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              <Field id={fid("card")} label="Card number" required error={errors.card} className="col-span-2">
                <MaskInput id={fid("card")} mask="creditCard" autoComplete="cc-number" value={draft.card} onValueChange={(v) => set("card", v)} placeholder="1234 1234 1234 1234" invalid={!!errors.card} icon={icon("M2 4.5h12v7H2zM2 7h12")} />
              </Field>
              <Field id={fid("expiry")} label="Expiry" required error={errors.expiry}>
                <MaskInput id={fid("expiry")} mask="cardExpiry" autoComplete="cc-exp" value={draft.expiry} onValueChange={(v) => set("expiry", v)} placeholder="MM/YY" invalid={!!errors.expiry} />
              </Field>
              <Field id={fid("cvc")} label="Security code" required error={errors.cvc}>
                <Input id={fid("cvc")} autoComplete="cc-csc" inputMode="numeric" maxLength={4} value={draft.cvc} onChange={(e) => set("cvc", e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="CVC" className="tabular-nums" />
              </Field>
              <Field id={fid("name")} label="Name on card" required error={errors.name} className="col-span-2">
                <Input id={fid("name")} autoComplete="cc-name" value={draft.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
              <Field id={fid("country")} label="Country" required error={errors.country}>
                <Select id={fid("country")} autoComplete="country" options={countries} placeholder="Choose" value={draft.country} onChange={(e) => set("country", e.target.value)} invalid={!!errors.country} />
              </Field>
              <Field id={fid("postal")} label="Postal code" required error={errors.postal}>
                <Input id={fid("postal")} autoComplete="postal-code" value={draft.postal} onChange={(e) => set("postal", e.target.value)} />
              </Field>
            </div>
          </fieldset>

          {payError && (
            <Alert tone="danger" title="Payment failed">
              {payError}
            </Alert>
          )}

          <Button type="submit" size="lg" loading={paying} className="mt-1 w-full">
            {paying ? "Confirming payment" : `Pay ${m(totals.total)}`}
          </Button>
          <p aria-live="polite" className="sr-only">
            {spoken}
          </p>
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            {paying ? "Confirming with your bank. Keep this page open." : renewalText({ plan, interval, seats, discount, tax: taxNow, startsAt, currency, locale })}
          </p>
          <p className="flex items-start gap-2 border-t pt-4 text-[12px] leading-relaxed text-muted-foreground">
            <span className="mt-0.5">{icon(LOCK, "size-3.5")}</span>
            <span>{footnote ?? "Card details go straight to the payment provider over an encrypted connection."}</span>
          </p>
        </form>
      </div>
    </section>
  );
}

/* ── Discount code ── */

function DiscountField({
  uid,
  discount,
  interval,
  currency,
  locale,
  disabled,
  onApply,
  onChange,
}: {
  uid: string;
  discount: CheckoutDiscount | null;
  interval: CheckoutInterval;
  currency: string;
  locale: string;
  disabled: boolean;
  onApply: (code: string) => Promise<DiscountResult> | DiscountResult;
  onChange: (d: CheckoutDiscount | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<"input" | "opener" | null>(null);
  const id = `${uid}-code`;

  useEffect(() => {
    if (focusNext.current === "input") input.current?.focus();
    if (focusNext.current === "opener") opener.current?.focus();
    focusNext.current = null;
  });

  const apply = async () => {
    const c = code.trim().toUpperCase();
    if (!c || pending) return;
    setPending(true);
    setError(null);
    let r: DiscountResult;
    try {
      r = await onApply(c);
    } catch {
      r = { error: "Couldn't check the code. Try again." };
    }
    setPending(false);
    if ("error" in r) {
      setError(r.error);
      focusNext.current = "input";
    } else {
      onChange(r);
      setCode("");
      setOpen(false);
    }
  };

  if (discount) {
    return (
      <div className="flex items-center gap-2.5 rounded-[10px] border bg-background px-3 py-2 text-[13px]">
        <span className="text-emerald-600 dark:text-emerald-400">{icon(TAG, "size-3.5")}</span>
        <span className="min-w-0 flex-1">
          <span className="font-mono text-[12.5px] font-medium">{discount.code}</span>
          <span className="text-muted-foreground">{` · ${discountLabel(discount, interval, currency, locale)}`}</span>
        </span>
        <Button
          variant="ghost"
          size="xs"
          disabled={disabled}
          aria-label={`Remove discount ${discount.code}`}
          className="-mr-1.5"
          icon={icon(X, "size-3.5")}
          onClick={() => {
            onChange(null);
            focusNext.current = "opener";
          }}
        />
      </div>
    );
  }

  if (!open) {
    return (
      <div>
        <Button
          ref={opener}
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-expanded={false}
          className="-ml-3"
          icon={icon(TAG, "size-3.5")}
          onClick={() => {
            setOpen(true);
            focusNext.current = "input";
          }}
        >
          Add a discount code
        </Button>
      </div>
    );
  }

  return (
    <Field id={id} label="Discount code" error={error} optional>
      <Input
        ref={input}
        id={id}
        autoComplete="off"
        spellCheck={false}
        value={code}
        disabled={disabled}
        invalid={!!error}
        onChange={(e) => {
          setCode(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void apply();
          }
          if (e.key === "Escape" && !code) {
            e.preventDefault();
            setOpen(false);
            setError(null);
            focusNext.current = "opener";
          }
        }}
        className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
        placeholder="Enter a code"
        trailing={
          <Button variant="secondary" size="xs" disabled={!code.trim() || disabled} loading={pending} onClick={() => void apply()}>
            Apply
          </Button>
        }
      />
    </Field>
  );
}

export default Checkout;

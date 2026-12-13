"use client";

/**
 * Adapted from tremorlabs/template-insights (MIT, © 2025 Tremor Labs, Inc.) src/app/settings/billing/page.tsx @c94ef1f.
 *
 * The dialogs of BillingTemplate: change plan (plans, monthly or yearly, seats and a proration summary), cancel
 * with confirmation, and a card form that checks the number, expiry and security code before it saves.
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { money } from "@/components/ui/some-uiux/blocks/settings/settings-utils";
import { MEMBERS, NOW, PLANS, STORAGE_GB, TAX_RATE, planOf, prorate, usd, type Card, type Interval, type PlanChange, type PlanId, type Subscription } from "./billing-data";
import { day } from "./billing-parts";

/* ── Change plan ── */

export interface PlanChoice {
  plan: PlanId;
  interval: Interval;
  seats: number;
}

const MAX_SEATS = 500;
export const seatsError = (raw: string) => {
  const n = Number(raw);
  if (!raw.trim() || !Number.isInteger(n)) return "Enter a whole number of seats.";
  if (n < MEMBERS) return `You have ${MEMBERS} members, so you need at least ${MEMBERS} seats.`;
  if (n > MAX_SEATS) return `For more than ${MAX_SEATS} seats, talk to us about an invoiced plan.`;
  return null;
};

export function ChangePlanDialog({ open, onOpenChange, sub, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; sub: Subscription; onConfirm: (next: PlanChoice, change: PlanChange) => void }) {
  const [plan, setPlan] = useState<PlanId>(sub.plan);
  const [interval, setCycle] = useState<Interval>(sub.interval);
  const [seats, setSeats] = useState(String(sub.seats));
  const err = seatsError(seats);
  const next = { plan, interval, seats: err ? sub.seats : Number(seats) };
  const same = next.plan === sub.plan && next.interval === sub.interval && next.seats === sub.seats;
  const change = prorate(sub, next);
  const current = planOf(sub.plan);
  const chosen = planOf(plan);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      sheet
      title="Change plan"
      description="Pick a plan, how often you pay and how many seats you need. You see the cost before you confirm."
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="primary" disabled={same || !!err} onClick={() => onConfirm(next, change)}>
            Confirm change
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span aria-hidden="true" className="text-[13px] font-medium">
            Billing period
          </span>
          <SegmentedControl
            aria-label="Billing period"
            size="sm"
            value={interval}
            onValueChange={(v) => setCycle(v as Interval)}
            options={[
              { value: "month", label: "Monthly" },
              { value: "year", label: "Yearly, save 17%" },
            ]}
          />
        </div>
        <RadioGroup
          legend="Plan"
          variant="card"
          value={plan}
          onValueChange={(v) => setPlan(v as PlanId)}
          options={PLANS.map((p) => {
            const tooSmall = STORAGE_GB > p.storageGb;
            return {
              value: p.id,
              disabled: tooSmall,
              label: (
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {p.name}
                  <span className="font-normal text-muted-foreground tabular-nums">{`${money(p.seat[interval])} per seat a month`}</span>
                  {p.id === sub.plan && (
                    <Badge size="sm" tone="neutral">
                      Current
                    </Badge>
                  )}
                </span>
              ),
              description: tooSmall ? `Not available: you store ${STORAGE_GB} GB and ${p.name} includes ${p.storageGb} GB.` : p.features.join(", "),
            };
          })}
        />
        <Field id="billing-seats" label="Seats" hint={err ? undefined : `${MEMBERS} members today. Each seat is one member.`} error={err}>
          <Input id="billing-seats" type="number" inputMode="numeric" min={MEMBERS} max={MAX_SEATS} step={1} value={seats} onChange={(e) => setSeats(e.target.value)} className="w-32" />
        </Field>
        <section aria-label="Cost of the change" aria-live="polite" className="flex flex-col gap-2 rounded-[12px] border bg-muted/40 px-4 py-3 text-[13px]">
          {same ? (
            <p className="text-muted-foreground">Pick another plan, billing period or seat count to see what it costs.</p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <span className="text-muted-foreground">{`Unused time on ${current.name}, ${change.daysLeft} of ${change.periodDays} days`}</span>
                <span className="shrink-0 tabular-nums">{usd(-change.credit)}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-muted-foreground">
                  {interval === sub.interval ? `${chosen.name}, ${next.seats} seats, for the ${change.daysLeft} days left` : `${chosen.name}, ${next.seats} seats, ${interval === "year" ? "one year" : "one month"} from today`}
                </span>
                <span className="shrink-0 tabular-nums">{usd(change.charge)}</span>
              </div>
              <div className="flex items-start justify-between gap-3 border-t pt-2 font-medium">
                <span>{change.net >= 0 ? "Due today" : "Credit on your next invoice"}</span>
                <span className="shrink-0 tabular-nums">{usd(Math.abs(change.net))}</span>
              </div>
              <p className="text-[12.5px] text-muted-foreground">
                {change.net > 0 ? `Plus ${TAX_RATE * 100}% sales tax, charged to your default card now. ` : ""}
                {`Next renewal ${day(change.periodEnd)} at ${usd(planOf(plan).seat[interval] * next.seats * (interval === "year" ? 12 : 1))}.`}
                {sub.cancelAtPeriodEnd ? " Changing your plan also resumes it." : ""}
              </p>
            </>
          )}
        </section>
      </div>
    </Dialog>
  );
}

/* ── Cancel ── */

export function CancelDialog({ open, onOpenChange, sub, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; sub: Subscription; onConfirm: () => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={`Cancel the ${planOf(sub.plan).name} plan?`}
      description={`You keep everything until ${day(sub.periodEnd)}. After that the workspace turns read-only and your ${MEMBERS} members lose access to new work. You can resume any time before then.`}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Keep plan
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            Cancel plan
          </Button>
        </>
      }
    />
  );
}

/* ── Card form ── */

export const digitsOf = (s: string) => s.replace(/\D/g, "");
export const formatCardNumber = (s: string) => digitsOf(s).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
/** "1228" → "12/28"; keeps a typed slash. */
export const formatExpiry = (s: string) => {
  const d = digitsOf(s).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d.length === 2 && s.endsWith("/") ? `${d}/` : d;
};

export function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return digits.length > 0 && sum % 10 === 0;
}

interface CardDraft {
  holder: string;
  number: string;
  expiry: string;
  cvc: string;
  postal: string;
}
type CardErrors = Partial<Record<keyof CardDraft, string>>;

export function cardErrors(d: CardDraft, now = NOW): CardErrors {
  const e: CardErrors = {};
  if (d.holder.trim().length < 2) e.holder = "Enter the name on the card.";
  const n = digitsOf(d.number);
  if (!n) e.number = "Enter the card number.";
  else if (n.length < 13 || n.length > 19) e.number = "A card number has 13 to 19 digits.";
  else if (!luhn(n)) e.number = "This card number isn't valid. Check for a typo.";
  const m = /^(\d{2})\/(\d{2})$/.exec(d.expiry);
  if (!m) e.expiry = "Use MM/YY.";
  else {
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    const t = new Date(now);
    if (month < 1 || month > 12) e.expiry = "The month runs from 01 to 12.";
    else if (year < t.getUTCFullYear() || (year === t.getUTCFullYear() && month < t.getUTCMonth() + 1)) e.expiry = "This card has expired.";
  }
  if (!/^\d{3,4}$/.test(d.cvc)) e.cvc = "3 or 4 digits.";
  if (!d.postal.trim()) e.postal = "Enter the billing postal code.";
  return e;
}

const EMPTY: CardDraft = { holder: "", number: "", expiry: "", cvc: "", postal: "" };

export function CardDialog({
  open,
  onOpenChange,
  mode,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "update" replaces the default card; "add" adds one to the list. */
  mode: "add" | "update";
  onSave: (card: Card, makeDefault: boolean) => void;
}) {
  const [draft, setDraft] = useState<CardDraft>(EMPTY);
  const [makeDefault, setMakeDefault] = useState(mode === "update");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const errors = tried ? cardErrors(draft) : {};
  const set = (k: keyof CardDraft, v: string) => setDraft((d) => ({ ...d, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setTried(true);
    const errs = cardErrors(draft);
    const first = (Object.keys(errs) as (keyof CardDraft)[])[0];
    if (first) {
      document.getElementById(`card-${first}`)?.focus();
      return;
    }
    setSaving(true);
    // Stands in for the round trip to your payment provider.
    timer.current = setTimeout(() => {
      const [mm, yy] = draft.expiry.split("/");
      const digits = digitsOf(draft.number);
      onSave({ id: `card-${digits.slice(-4)}-${draft.expiry.replace("/", "")}`, holder: draft.holder.trim(), last4: digits.slice(-4), expMonth: Number(mm), expYear: 2000 + Number(yy) }, makeDefault);
    }, 700);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !saving && onOpenChange(o)}
      size="md"
      sheet
      title={mode === "update" ? "Update card" : "Add a card"}
      description={mode === "update" ? "The new card becomes your default and pays the next invoice." : "Cards are checked with your bank before they're saved."}
      footer={
        <>
          <Button variant="ghost" disabled={saving} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="billing-card-form" loading={saving}>
            {saving ? "Saving" : "Save card"}
          </Button>
        </>
      }
    >
      <form id="billing-card-form" noValidate onSubmit={submit} className="grid grid-cols-2 gap-x-3 gap-y-4 pb-2">
        <Field id="card-holder" label="Name on card" required error={errors.holder} className="col-span-2">
          <Input id="card-holder" autoComplete="cc-name" value={draft.holder} onChange={(e) => set("holder", e.target.value)} data-autofocus />
        </Field>
        <Field id="card-number" label="Card number" required error={errors.number} hint={errors.number ? undefined : "Try 4242 4242 4242 4242 in this demo."} className="col-span-2">
          <Input id="card-number" autoComplete="cc-number" inputMode="numeric" placeholder="1234 1234 1234 1234" value={draft.number} onChange={(e) => set("number", formatCardNumber(e.target.value))} className="tabular-nums" />
        </Field>
        <Field id="card-expiry" label="Expiry" required error={errors.expiry}>
          <Input id="card-expiry" autoComplete="cc-exp" inputMode="numeric" placeholder="MM/YY" value={draft.expiry} onChange={(e) => set("expiry", formatExpiry(e.target.value))} className="tabular-nums" />
        </Field>
        <Field id="card-cvc" label="Security code" required error={errors.cvc}>
          <Input id="card-cvc" autoComplete="cc-csc" inputMode="numeric" placeholder="CVC" maxLength={4} value={draft.cvc} onChange={(e) => set("cvc", digitsOf(e.target.value).slice(0, 4))} className="tabular-nums" />
        </Field>
        <Field id="card-postal" label="Postal code" required error={errors.postal} className="col-span-2 sm:col-span-1">
          <Input id="card-postal" autoComplete="postal-code" value={draft.postal} onChange={(e) => set("postal", e.target.value)} />
        </Field>
        {mode === "add" && (
        <div className="col-span-2">
          <Checkbox label="Use as the default card" description="The default card pays every new invoice." checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} />
        </div>
        )}
        {/* Enter in a field submits the form. */}
        <button type="submit" hidden tabIndex={-1} aria-hidden="true" />
      </form>
    </Dialog>
  );
}

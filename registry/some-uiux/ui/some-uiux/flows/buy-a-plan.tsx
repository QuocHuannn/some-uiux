"use client";
/** @flow slug="buy-a-plan" */

/**
 * Buy a plan: Pricing Plans (the current plan marked, the cycle switch), then the checkout for the chosen plan (Order
 * Summary beside a Payment Form; on a phone the summary folds behind a bar with the total), then the Receipt Card
 * made from the payment. Wire `orderFor` to price a plan for a cycle, `onApplyPromo` and `onPay` to your payment
 * provider, and `onEmailReceipt` / `onDownloadReceipt` to your receipts.
 * Steps and states: https://someuiux.ventrarocket.vn/flows/buy-a-plan
 */
import { useId, useReducer, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { PricingPlans, type BillingOption, type PricingPlan } from "@/components/ui/some-uiux/blocks/marketing/pricing-plans";
import { OrderSummary } from "@/components/ui/some-uiux/blocks/checkout/order-summary";
import { PaymentForm } from "@/components/ui/some-uiux/blocks/checkout/payment-form";
import { ReceiptCard } from "@/components/ui/some-uiux/blocks/checkout/receipt-card";
import {
  CHECKOUT_START,
  EMPTY_CARD,
  checkoutReducer,
  formatMoney,
  orderTotals,
  toPaymentError,
  type CardDraft,
  type OrderLine,
  type OrderTotals,
  type PaymentResult,
  type Promo,
  type TaxLine,
} from "@/components/ui/some-uiux/blocks/checkout/checkout-utils";

export type BuyAPlanStage = "plans" | "pay" | "receipt";

/** What a plan costs for a cycle, as the checkout shows it. Amounts are cents. */
export interface PlanOrder {
  lines: OrderLine[];
  tax?: TaxLine | null;
  /** Under the total: what renews and when. */
  note?: ReactNode;
}

export interface BuyAPlanFlowProps {
  /** The plans to compare. Each plan's `cta.label` reads as the choice, e.g. "Choose Team". */
  plans: PricingPlan[];
  /** The plan the account is on, if any: marked, and it cannot be chosen. */
  currentPlanId?: string;
  /** Monthly, yearly: a switch over the plans. Prices keyed by these values follow it. */
  billingOptions?: BillingOption[];
  /** The cycle on show. Leave it out and the flow keeps its own. */
  billingCycle?: string;
  defaultBillingCycle?: string;
  onBillingCycleChange?: (cycle: string) => void;
  /** Prices the chosen plan for the cycle on show: the checkout's lines, tax and renewal note. */
  orderFor: (planId: string, cycle?: string) => PlanOrder;
  currency?: string;
  locale?: string;
  /** Wallet or saved-method buttons above the card fields. */
  wallets?: ReactNode;
  /** Checks a promo code; throw an Error with the reason to refuse it. Without it there is no code field. */
  onApplyPromo?: (code: string, signal: AbortSignal) => Promise<Promo>;
  /** Pays. Resolve with the receipt number, time and method; throw (a decline code or a message) to keep the form. */
  onPay: (draft: CardDraft, totals: OrderTotals, plan: { planId: string; cycle?: string }) => Promise<PaymentResult>;
  /** The form's first values, e.g. the signed-in email. */
  defaultDraft?: Partial<CardDraft>;
  /** Ask for a postal code. */
  askPostal?: boolean;
  /** Who is selling, at the top of the receipt. */
  merchant?: ReactNode;
  /** Sends the receipt again. Throw an Error to show why it failed. */
  onEmailReceipt?: (email: string) => Promise<void>;
  /** Download PDF on the receipt. */
  onDownloadReceipt?: () => void;
  /** The next step under the receipt, e.g. an Open workspace button. */
  receiptAction?: ReactNode;
  /** Opens on this plan's checkout (with stage "pay"). */
  defaultPlanId?: string;
  /** Opens on this receipt (with stage "receipt"), e.g. after a redirect back from the provider. */
  defaultResult?: PaymentResult;
  /** Controlled stage. Leave it out and the flow keeps its own. */
  stage?: BuyAPlanStage;
  defaultStage?: BuyAPlanStage;
  onStageChange?: (stage: BuyAPlanStage) => void;
  className?: string;
}

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 flex-none transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 6.5 8 10l3.5-3.5" />
  </svg>
);

/** Compare the plans, pay for one by card, keep the receipt. */
export function BuyAPlanFlow({
  plans,
  currentPlanId,
  billingOptions,
  billingCycle,
  defaultBillingCycle,
  onBillingCycleChange,
  orderFor,
  currency = "usd",
  locale,
  wallets,
  onApplyPromo,
  onPay,
  defaultDraft,
  askPostal,
  merchant,
  onEmailReceipt,
  onDownloadReceipt,
  receiptAction,
  defaultPlanId,
  defaultResult,
  stage: stageProp,
  defaultStage = "plans",
  onStageChange,
  className,
}: BuyAPlanFlowProps) {
  const uid = useId();
  const [own, setOwn] = useState<BuyAPlanStage>(defaultStage);
  const stage = stageProp ?? own;
  const [ownCycle, setOwnCycle] = useState(defaultBillingCycle ?? billingOptions?.[0]?.value);
  const cycle = billingCycle ?? ownCycle;
  const [planId, setPlanId] = useState<string | undefined>(defaultPlanId);
  const [promo, setPromo] = useState<Promo | null>(null);
  const [draft, setDraft] = useState<CardDraft>({ ...EMPTY_CARD, ...defaultDraft });
  const [pay, dispatch] = useReducer(checkoutReducer, defaultResult ? { ...CHECKOUT_START, status: "paid", result: defaultResult } : CHECKOUT_START);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const go = (s: BuyAPlanStage) => {
    setOwn(s);
    onStageChange?.(s);
  };

  const order = planId ? orderFor(planId, cycle) : null;
  const totals = order ? orderTotals(order.lines, promo, order.tax) : null;
  const total = totals ? formatMoney(totals.total, currency, locale) : "";

  if (stage === "plans" || !order || !totals || !planId) {
    const shown = plans.map<PricingPlan>((p) =>
      p.id === currentPlanId
        ? { ...p, cta: { label: "Your current plan", variant: "ghost", disabled: true } }
        : {
            ...p,
            cta: {
              ...p.cta,
              href: undefined,
              onClick: () => {
                setPlanId(p.id);
                setPromo(null);
                setSummaryOpen(false);
                dispatch({ type: "reset" });
                go("pay");
              },
            },
          },
    );
    return (
      <div className={cn("flex min-w-0 flex-col gap-3", className)}>
        <PricingPlans
          plans={shown}
          billing={
            billingOptions && cycle !== undefined
              ? {
                  options: billingOptions,
                  value: cycle,
                  onValueChange: (v) => {
                    setOwnCycle(v);
                    onBillingCycleChange?.(v);
                  },
                }
              : undefined
          }
        />
      </div>
    );
  }

  if (stage === "receipt" && pay.result) {
    return (
      <div className={cn("flex min-w-0 flex-col items-center gap-3", className)}>
        <ReceiptCard
          className="w-full max-w-[420px]"
          lines={order.lines}
          promo={promo}
          tax={order.tax}
          currency={currency}
          locale={locale}
          result={pay.result}
          merchant={merchant}
          email={draft.email || undefined}
          onEmail={onEmailReceipt}
          onDownload={onDownloadReceipt}
          action={receiptAction}
          note={order.note}
        />
      </div>
    );
  }

  const summaryId = `${uid}-summary`;
  return (
    <div className={cn("@container flex min-w-0 flex-col gap-3", className)}>
      <div className="overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs @[640px]:grid @[640px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <button
          type="button"
          aria-expanded={summaryOpen}
          aria-controls={summaryId}
          onClick={() => setSummaryOpen((o) => !o)}
          className={cn("flex w-full items-center justify-between gap-3 border-b px-5 py-3.5 text-left text-[13px] @[640px]:hidden", focusRing)}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            {summaryOpen ? "Hide order summary" : "Show order summary"}
            <Chevron open={summaryOpen} />
          </span>
          <span className="font-semibold tabular-nums">{total}</span>
        </button>
        <div id={summaryId} className={cn("border-b bg-muted/40 px-5 py-5 @[640px]:block @[640px]:border-r @[640px]:border-b-0", summaryOpen ? "block" : "hidden")}>
          <OrderSummary lines={order.lines} tax={order.tax} note={order.note} currency={currency} locale={locale} promo={promo} onPromoChange={setPromo} onApplyPromo={onApplyPromo} surface={false} />
        </div>
        <div className="px-5 py-5">
          <PaymentForm
            surface={false}
            value={draft}
            onChange={(d) => {
              if (pay.status === "failed") dispatch({ type: "edit" });
              setDraft(d);
            }}
            status={pay.status === "paid" ? "processing" : pay.status}
            error={pay.error}
            amount={total}
            wallets={wallets}
            askPostal={askPostal}
            onSubmit={async (d) => {
              dispatch({ type: "submit" });
              try {
                const result = await onPay(d, totals, { planId, cycle });
                dispatch({ type: "paid", result });
                go("receipt");
              } catch (err) {
                dispatch({ type: "failed", error: toPaymentError(err) });
              }
            }}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" disabled={pay.status === "processing"} onClick={() => go("plans")}>
          Back to plans
        </Button>
      </div>
    </div>
  );
}

export default BuyAPlanFlow;

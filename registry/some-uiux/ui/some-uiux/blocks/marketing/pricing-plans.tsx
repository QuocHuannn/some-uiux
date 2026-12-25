"use client";

import { useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import { AccentPill, Check, Dash, InfoTip, PlanButton, PriceBlock, accentStyle, HAIRLINE } from "./pricing-parts";
import {
  DEFAULT_ACCENT,
  billsByOption,
  planVisible,
  resolvePrice,
  type BillingOption,
  type PlanFeature,
  type PlanHighlight,
  type PricingAudience,
  type PricingBilling,
  type PricingPlan,
} from "./pricing-plans-utils";

export * from "./pricing-plans-utils";

export interface PricingPlansProps {
  plans: PricingPlan[];
  /** SegmentedControl above the cards (or in the featured card): prices follow the option. */
  billing?: PricingBilling;
  /** A switch for who is buying; a plan with `audience` shows only for those values. */
  audience?: PricingAudience;
  /** grid: equal cards that share one subgrid. split: plain plans beside one wide featured card. */
  layout?: "grid" | "split";
  /** CSS colour for the featured edge, glow, checks and badges. */
  accent?: string;
  /** Size of the plan buttons; "lg" matches the hero's and the call to action's. Default "md". */
  ctaSize?: "md" | "lg";
  className?: string;
  "aria-label"?: string;
}

const CARD =
  "relative rounded-2xl border bg-card [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)] shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent),0_1px_2px_rgb(0_0_0/0.04)] dark:[background:color-mix(in_srgb,var(--card)_72%,var(--background))] dark:shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_7%,transparent)]";
const FEATURED =
  "[border-color:color-mix(in_srgb,var(--su-pricing-accent)_32%,transparent)] shadow-[0_6px_22px_-12px_color-mix(in_srgb,var(--su-pricing-accent)_22%,transparent),0_1px_2px_rgb(0_0_0/0.04)] dark:[border-color:color-mix(in_srgb,var(--su-pricing-accent)_28%,transparent)] dark:shadow-[0_6px_22px_-12px_color-mix(in_srgb,var(--su-pricing-accent)_25%,transparent)]";

const LABEL = "text-[11.5px] font-medium tracking-[0.06em] text-muted-foreground uppercase";

function optionLabel(o: BillingOption): ReactNode {
  return (
    <span className="inline-flex items-center gap-1.5">
      {o.label}
      {o.badge != null && <AccentPill>{o.badge}</AccentPill>}
    </span>
  );
}

function BillingSwitch({ billing, value, onChange, size }: { billing: PricingBilling; value: string; onChange: (v: string) => void; size: "sm" | "md" }) {
  return (
    <SegmentedControl
      aria-label="Billing period"
      size={size}
      value={value}
      onValueChange={onChange}
      options={billing.options.map((o) => ({ value: o.value, label: optionLabel(o) }))}
    />
  );
}

function PlanName({ plan, size }: { plan: PricingPlan; size: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-2">
      <h3 id={`${plan.id}-name`} className={cn("font-heading font-semibold tracking-tight", size === "sm" ? "text-[15px]" : "text-[16px]")}>
        {plan.name}
      </h3>
      {plan.badge != null && (
        <span className="inline-flex h-5 items-center rounded-full bg-[color-mix(in_srgb,var(--su-pricing-accent)_14%,transparent)] px-2 text-[11.5px] font-medium whitespace-nowrap text-[color-mix(in_srgb,var(--su-pricing-accent)_75%,var(--foreground))]">
          {plan.badge}
        </span>
      )}
    </div>
  );
}

function HighlightRows({ items, className }: { items: PlanHighlight[]; className?: string }) {
  return (
    <dl className={className}>
      {items.map((h, i) => (
        <div key={i} className="flex items-center justify-between gap-3">
          <dt className="flex min-w-0 items-center gap-2 text-muted-foreground">
            {h.icon != null && (
              <span aria-hidden="true" className="grid size-4 flex-none place-items-center text-foreground/70 [&>svg]:size-full">
                {h.icon}
              </span>
            )}
            <span className="truncate">{h.label}</span>
          </dt>
          <dd className="flex-none font-semibold tabular-nums">{h.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function FeatureItem({ f, rowClass }: { f: PlanFeature; rowClass?: string }) {
  const on = f.included !== false;
  return (
    <li className={cn("flex gap-2.5 leading-snug", !on && "text-muted-foreground", rowClass)}>
      {on ? <Check className="mt-[3px] text-[var(--su-pricing-accent)]" /> : <Dash className="mt-[3px] text-muted-foreground/60" />}
      <span className="min-w-0">
        <span className="sr-only">{on ? "Included: " : "Not included: "}</span>
        {f.label}
        {f.tooltip != null && <InfoTip content={f.tooltip} className="ml-1 translate-y-[2px]" />}
      </span>
    </li>
  );
}

/* ── Grid ── */

function GridCard({ plan, billing, ctaSize }: { plan: PricingPlan; billing: string | undefined; ctaSize: "md" | "lg" }) {
  const price = resolvePrice(plan.price, billing);
  return (
    <div
      role="listitem"
      aria-labelledby={`${plan.id}-name`}
      className={cn(CARD, "mb-4 grid row-span-5 grid-rows-subgrid p-6", plan.featured && FEATURED, plan.featured && "order-first @[720px]:order-none")}
    >
      <header className="relative flex flex-col gap-1.5 pb-5">
        <PlanName plan={plan} size="sm" />
        {plan.description != null && <p className="text-[13px] leading-relaxed text-muted-foreground">{plan.description}</p>}
      </header>
      <div className="relative pb-5">
        <PriceBlock price={price} />
      </div>
      <div className="relative pb-6">
        <PlanButton cta={plan.cta} featured={plan.featured} size={ctaSize} />
        {plan.cta.hint != null && <p className="mt-2 text-center text-[12.5px] leading-snug text-muted-foreground">{plan.cta.hint}</p>}
      </div>
      <div className="relative">
        {plan.highlights && plan.highlights.length > 0 && (
          <HighlightRows items={plan.highlights} className={cn("flex flex-col gap-2.5 border-t pt-5 pb-5 text-[13px]", HAIRLINE)} />
        )}
      </div>
      <div className="relative flex flex-col">
        {plan.features && plan.features.length > 0 && (
          <div className={cn("border-t pt-5", HAIRLINE)}>
            {plan.featuresTitle != null && <p className={cn("mb-3", LABEL)}>{plan.featuresTitle}</p>}
            <ul className="flex flex-col gap-2.5 text-[13px]">
              {plan.features.map((f, i) => (
                <FeatureItem key={i} f={f} />
              ))}
            </ul>
          </div>
        )}
        {plan.footnote != null && <p className="mt-auto pt-5 text-[12px] leading-snug text-muted-foreground">{plan.footnote}</p>}
      </div>
    </div>
  );
}

/* ── Split ── */

function SplitCard({ plan, billing, switchNode, ctaSize }: { plan: PricingPlan; billing: string | undefined; switchNode: ReactNode; ctaSize: "md" | "lg" }) {
  const price = resolvePrice(plan.price, billing);
  const wide = plan.featured === true;
  const head = (
    <header className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <PlanName plan={plan} size="md" />
        {switchNode ?? (plan.aside != null && <div className="text-[12.5px] text-muted-foreground">{plan.aside}</div>)}
      </div>
      {plan.description != null && <p className="text-[13.5px] leading-relaxed text-muted-foreground">{plan.description}</p>}
    </header>
  );
  const buy = (
    <div className={cn("flex flex-col", wide ? "gap-4" : "gap-5")}>
      <PriceBlock price={price} size="lg" />
      <PlanButton cta={plan.cta} featured={plan.featured} size={ctaSize} />
      {plan.cta.hint != null && <p className="text-[12.5px] leading-snug text-muted-foreground">{plan.cta.hint}</p>}
    </div>
  );
  const rows = (
    <div className="flex min-w-0 flex-col">
      {plan.featuresTitle != null && <p className={cn("mb-2.5", LABEL)}>{plan.featuresTitle}</p>}
      {plan.highlights && plan.highlights.length > 0 && <HighlightRows items={plan.highlights} className="flex flex-col text-[13.5px] [&>div]:border-t [&>div]:py-2.5 [&>div]:[border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]" />}
      {plan.features && plan.features.length > 0 && (
        <ul className="flex flex-col text-[13.5px]">
          {plan.features.map((f, i) => (
            <FeatureItem key={i} f={f} rowClass={cn("border-t py-2.5", HAIRLINE)} />
          ))}
        </ul>
      )}
      {plan.footnote != null && <p className="pt-3 text-[12px] leading-snug text-muted-foreground">{plan.footnote}</p>}
    </div>
  );
  return (
    <div
      role="listitem"
      aria-labelledby={`${plan.id}-name`}
      className={cn(CARD, "@container/card flex flex-col gap-5 p-7", wide && FEATURED, wide && "order-first @[860px]:order-none")}
    >
      {head}
      {wide ? (
        <div className="grid gap-6 @[560px]/card:grid-cols-[minmax(0,17.5rem)_minmax(0,1fr)] @[560px]/card:gap-9">
          {buy}
          {rows}
        </div>
      ) : (
        <>
          {buy}
          {rows}
        </>
      )}
    </div>
  );
}

/** Pricing cards: a grid whose cards share one subgrid, or a split layout with one wide featured card. */
export function PricingPlans({ plans, billing, audience, layout = "grid", accent = DEFAULT_ACCENT, ctaSize = "md", className, "aria-label": label = "Plans" }: PricingPlansProps) {
  const [ownBilling, setOwnBilling] = useState<string>();
  const [ownAudience, setOwnAudience] = useState<string>();
  const billingValue = billing?.value ?? ownBilling ?? billing?.defaultValue ?? billing?.options[0]?.value;
  const audienceValue = audience?.value ?? ownAudience ?? audience?.defaultValue ?? audience?.options[0]?.value;
  const setBilling = (v: string) => {
    if (billing?.value === undefined) setOwnBilling(v);
    billing?.onValueChange?.(v);
  };
  const setAudience = (v: string) => {
    if (audience?.value === undefined) setOwnAudience(v);
    audience?.onValueChange?.(v);
  };

  const visible = plans.filter((p) => planVisible(p, audienceValue, billingValue));
  const inCard = billing?.placement === "featured";
  const split = layout === "split";
  const wideId = split ? visible.find((p) => p.featured)?.id : undefined;
  const above = billing && !inCard && billingValue !== undefined;
  const cardSwitch = (p: PricingPlan) =>
    billing && inCard && billingValue !== undefined && p.featured && billsByOption(p) ? <BillingSwitch billing={billing} value={billingValue} onChange={setBilling} size="sm" /> : null;

  return (
    <div className={cn("@container w-full", className)} style={accentStyle(accent)}>
      {(audience || above) && (
        <div className="mb-6 flex flex-col items-center gap-3 @[640px]:mb-8">
          {audience && audienceValue !== undefined && (
            <SegmentedControl
              aria-label="Who is it for"
              value={audienceValue}
              onValueChange={setAudience}
              className="grid w-full @[520px]:inline-grid @[520px]:w-auto [&>button]:h-10 [&>button]:px-5 [&>button]:text-[14px] pointer-coarse:[&>button]:h-11"
              options={audience.options.map((o) => ({
                value: o.value,
                label: (
                  <span className="inline-flex items-baseline gap-1.5">
                    {o.label}
                    {o.hint != null && <span className="text-[12.5px] font-normal text-muted-foreground">{o.hint}</span>}
                  </span>
                ),
              }))}
            />
          )}
          {above && billing && billingValue !== undefined && <BillingSwitch billing={billing} value={billingValue} onChange={setBilling} size="md" />}
        </div>
      )}
      {split ? (
        <div
          role="list"
          aria-label={label}
          className="grid grid-cols-1 gap-4 @[860px]:[grid-template-columns:var(--split)] @[860px]:gap-5"
          style={{ "--split": visible.map((p) => (p.id === wideId ? "minmax(0,1.85fr)" : "minmax(0,1fr)")).join(" ") } as React.CSSProperties}
        >
          {visible.map((p) => (
            <SplitCard key={p.id} plan={p.id === wideId ? p : { ...p, featured: false }} billing={billingValue} switchNode={p.id === wideId ? cardSwitch(p) : null} ctaSize={ctaSize} />
          ))}
        </div>
      ) : (
        <div
          role="list"
          aria-label={label}
          className="-mb-4 grid grid-cols-1 gap-x-4 gap-y-0 @[720px]:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]"
          style={{ "--cols": visible.length } as React.CSSProperties}
        >
          {visible.map((p) => (
            <GridCard key={p.id} plan={p} billing={billingValue} ctaSize={ctaSize} />
          ))}
        </div>
      )}
    </div>
  );
}

export default PricingPlans;

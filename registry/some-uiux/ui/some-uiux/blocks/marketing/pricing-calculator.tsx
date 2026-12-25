"use client";

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import { CalcControl, RULE } from "./pricing-calculator-parts";
import {
  count,
  money,
  quote,
  range,
  recommend,
  scanTicks,
  yearlySaving,
  type CalcBilling,
  type CalcMetric,
  type CalcMode,
  type CalcPlan,
  type CalcResult,
  type CalcSeats,
  type CalcState,
} from "./pricing-calculator-utils";

export * from "./pricing-calculator-utils";

export interface PricingCalculatorProps {
  plans: CalcPlan[];
  mode?: CalcMode;
  /** Usage mode: the metered amount. */
  metric?: CalcMetric;
  seats?: CalcSeats;
  value?: CalcState;
  defaultValue?: Partial<CalcState>;
  /** Runs on every change from a slider, a number box, the billing switch or the Use N seats button. */
  onChange?: (result: CalcResult) => void;
  /** The selected plan's button. Over its seat cap it reads Talk to sales and still calls this, with fits false. */
  onChoose?: (planId: string, result: CalcResult) => void;
  title?: ReactNode;
  description?: ReactNode;
  currency?: string;
  locale?: string;
  className?: string;
}

const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 size-4 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

/** Let people work out what a plan costs: seats (and usage) sliders, the plan that fits, the overage and the yearly saving. */
export function PricingCalculator(props: PricingCalculatorProps) {
  // The plans can come after mount; until one is there, there is nothing to work out.
  return props.plans.length ? <Calculator {...props} /> : null;
}

function Calculator({
  plans,
  mode = "seats",
  metric,
  seats: seatCfg,
  value,
  defaultValue,
  onChange,
  onChoose,
  title = "Estimate your plan",
  description,
  currency = "USD",
  locale = "en-US",
  className,
}: PricingCalculatorProps) {
  const seatMin = seatCfg?.min ?? 1;
  const seatMax = seatCfg?.max ?? 100;
  const seatLabel = seatCfg?.label ?? "Team size";
  const singular = seatCfg?.singular ?? "seat";
  const plural = seatCfg?.plural ?? "seats";
  const usageMode = mode === "usage" && metric !== undefined;

  const [own, setOwn] = useState<CalcState>({
    seats: defaultValue?.seats ?? seatCfg?.default ?? seatMin,
    usage: defaultValue?.usage ?? metric?.default ?? metric?.min ?? 0,
    billing: defaultValue?.billing ?? "monthly",
  });
  const cur = value ?? own;
  const [picked, setPicked] = useState<string | null>(null);

  const recId = recommend(plans, cur, mode, metric);
  const selPlan = plans.find((p) => p.id === (picked ?? recId)) ?? (recId === null ? plans[plans.length - 1] : plans[0]);
  const selQuote = quote(selPlan, cur, mode, metric);
  const period = cur.billing === "yearly" ? 12 : 1;
  const total = selQuote.fits ? selQuote.monthly * period : null;
  const result = (s: CalcState): CalcResult => {
    const p = plans.find((x) => x.id === (picked ?? recommend(plans, s, mode, metric))) ?? selPlan;
    const q = quote(p, s, mode, metric);
    return { ...s, planId: p.id, total: q.fits ? q.monthly * (s.billing === "yearly" ? 12 : 1) : null, fits: q.fits };
  };
  const update = (patch: Partial<CalcState>) => {
    const next = { ...cur, ...patch };
    if (patch.seats !== undefined || patch.usage !== undefined) setPicked(null);
    if (value === undefined) setOwn(next);
    onChange?.(result(next));
  };

  const maxDiscount = Math.max(0, ...plans.map((p) => p.yearlyDiscount ?? 0));
  const largestCap = plans.reduce((m, p) => (p.seatCap === undefined ? m : Math.max(m, p.seatCap)), 0);
  const fmt = (n: number) => money(n, currency, locale);
  const unitName = (n: number) => (n === 1 ? singular : plural);

  const nameOf = (id: string) => plans.find((p) => p.id === id)?.name;
  const seatTicks = useMemo(
    () => scanTicks(range(seatMin, seatMax, 1), (s) => recommend(plans, { ...cur, seats: s }, mode, metric)).map((t) => ({ ...t, name: nameOf(t.planId) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plans, cur.usage, cur.billing, seatMin, seatMax, mode, metric],
  );
  const usageTicks = useMemo(
    () => (metric ? scanTicks(range(metric.min, metric.max, metric.step ?? 1), (u) => recommend(plans, { ...cur, usage: u }, mode, metric)).map((t) => ({ ...t, name: nameOf(t.planId) })) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plans, cur.seats, cur.billing, mode, metric],
  );

  const saving = yearlySaving(selPlan, cur.seats);
  const savingLine =
    saving > 0 ? (
      <p aria-live="polite" className="min-h-5 text-[13px] leading-5 text-muted-foreground tabular-nums">
        {cur.billing === "yearly" ? "You save " : "Save "}
        <span className="tabular-nums text-foreground">{fmt(saving)}</span>
        {cur.billing === "yearly" ? " a year." : " a year by paying yearly."}
      </p>
    ) : null;

  const billingSwitch = (
    <SegmentedControl
      aria-label="Billing period"
      size="sm"
      value={cur.billing}
      onValueChange={(v) => update({ billing: v as CalcBilling })}
      options={[
        { value: "monthly", label: "Monthly" },
        {
          value: "yearly",
          label: (
            <span className="inline-flex items-center gap-1.5">
              Yearly
              {maxDiscount > 0 && <span className="text-[12px] text-muted-foreground tabular-nums">-{Math.round(maxDiscount * 100)}%</span>}
            </span>
          ),
        },
      ]}
    />
  );

  const seatNotice =
    recId === null ? (
      <p className="text-[13px] leading-5 text-muted-foreground">
        No plan takes {count(cur.seats, locale)} {unitName(cur.seats)}. The largest takes up to {count(largestCap, locale)}.{" "}
        <button type="button" className="text-foreground underline underline-offset-[3px]" onClick={() => update({ seats: largestCap })}>
          Use {count(largestCap, locale)} {unitName(largestCap)}
        </button>
      </p>
    ) : null;

  const seatControl = (
    <CalcControl
      label={seatLabel}
      ariaLabel={`${seatLabel}, number of ${plural}`}
      unit={unitName(cur.seats)}
      value={cur.seats}
      min={seatMin}
      max={seatMax}
      step={1}
      scale="linear"
      valueText={`${count(cur.seats, locale)} ${unitName(cur.seats)}${recId ? `, ${typeof nameOf(recId) === "string" ? nameOf(recId) : "recommended"} plan` : ""}`}
      onChange={(v) => update({ seats: v })}
      ticks={seatTicks}
      locale={locale}
      notice={seatNotice}
    />
  );

  const usageControl =
    usageMode && metric ? (
      <CalcControl
        label={metric.label}
        ariaLabel={metric.label}
        unit={metric.unit}
        value={cur.usage}
        min={metric.min}
        max={metric.max}
        step={metric.step ?? 1}
        scale={metric.scale ?? "linear"}
        valueText={`${count(cur.usage, locale)} ${metric.unit}${recId ? `, ${typeof nameOf(recId) === "string" ? nameOf(recId) : "recommended"} plan` : ""}`}
        onChange={(v) => update({ usage: v })}
        ticks={usageTicks}
        locale={locale}
        className="mt-6"
        reserve={false}
      />
    ) : null;

  const money$ = (n: number) => <AnimatedNumber value={n} format={fmt} />;
  const seatLine = `${count(cur.seats, locale)} ${unitName(cur.seats)} x ${fmt(selQuote.unit)}${cur.billing === "yearly" ? " a month" : ""}`;
  const includedUnit = metric ? metric.unit : "";

  const breakdown = (
    <dl className="mt-2 text-[14px]">
      <div className={cn("flex items-start justify-between gap-4 border-t py-3 first:border-t-0", RULE)}>
        <dt className="min-w-0">
          <span className="block leading-5">Seats</span>
          <span className="block text-[13px] leading-5 text-muted-foreground">{seatLine}</span>
        </dt>
        <dd className="shrink-0 leading-5 tabular-nums">{selQuote.fits ? money$(selQuote.seats * period) : "Talk to sales"}</dd>
      </div>
      {usageMode && metric && selQuote.fits && (
        <>
          <div className={cn("flex items-start justify-between gap-4 border-t py-3", RULE)}>
            <dt className="min-w-0">
              <span className="block leading-5">Included usage</span>
              <span className="block text-[13px] leading-5 text-muted-foreground">
                {count(selPlan.included ?? 0, locale)} {includedUnit} a month
              </span>
            </dt>
            <dd className="shrink-0 leading-5 tabular-nums">Included</dd>
          </div>
          <div className={cn("flex items-start justify-between gap-4 border-t py-3", RULE)}>
            <dt className="min-w-0">
              <span className="block leading-5">Overage</span>
              <span className="block text-[13px] leading-5 text-muted-foreground">
                {count(selQuote.overageUnits, locale)} {includedUnit} x {fmt(selPlan.overageRate ?? 0)} per {count(metric.per ?? 1, locale)}
              </span>
            </dt>
            <dd className="shrink-0 leading-5 tabular-nums">{money$(selQuote.overage * period)}</dd>
          </div>
        </>
      )}
    </dl>
  );

  const chooseLabel = (p: CalcPlan, fits: boolean) => (fits ? <>Start {p.name} trial</> : "Talk to sales");
  const choose = () => onChoose?.(selPlan.id, { ...cur, planId: selPlan.id, total, fits: selQuote.fits });

  /* ── Seats mode: plan columns with a gliding marker ── */
  const cols = useRef<(HTMLDivElement | null)[]>([]);
  const wrap = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<{ sel: [number, number, number, number]; rec: [number, number] | null; ready: boolean } | null>(null);
  const selIndex = plans.findIndex((p) => p.id === selPlan.id);
  const recIndex = plans.findIndex((p) => p.id === recId);
  useLayoutEffect(() => {
    if (usageMode) return;
    const measure = () => {
      const s = cols.current[selIndex];
      const r = recIndex >= 0 ? cols.current[recIndex] : null;
      if (!s || s.offsetWidth === 0) return setGeo(null);
      setGeo((g) => ({ sel: [s.offsetLeft, s.offsetTop, s.offsetWidth, s.offsetHeight], rec: r ? [r.offsetLeft, r.offsetTop] : null, ready: g !== null }));
    };
    measure();
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [usageMode, selIndex, recIndex, plans.length, cur.seats, cur.billing]);

  const planColumns = (
    <div ref={wrap} className="relative">
      <div
        aria-hidden="true"
        className={cn("pointer-events-none absolute top-0 left-0 z-0 hidden bg-[color-mix(in_srgb,var(--foreground)_4.5%,transparent)] @[34rem]/plans:block", geo ? "opacity-100" : "opacity-0")}
        style={{
          width: geo?.sel[2] ?? 0,
          height: geo?.sel[3] ?? 0,
          transform: `translate(${geo?.sel[0] ?? 0}px, ${geo?.sel[1] ?? 0}px)`,
          transition: geo?.ready ? "transform 180ms cubic-bezier(0.65, 0, 0.35, 1), opacity 180ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
        }}
      />
      <span
        className={cn("absolute top-5 left-5 z-10 hidden text-[12px] leading-5 font-medium text-foreground @[34rem]/plans:block @xl:top-6 @xl:left-6", geo?.rec ? "opacity-100" : "opacity-0")}
        style={{
          transform: `translate(${geo?.rec?.[0] ?? 0}px, ${geo?.rec?.[1] ?? 0}px)`,
          transition: geo?.ready ? "transform 180ms cubic-bezier(0.65, 0, 0.35, 1), opacity 180ms ease" : "none",
        }}
        aria-hidden="true"
      >
        Recommended
      </span>
      <div className="grid grid-cols-1 @[34rem]/plans:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]" style={{ "--n": plans.length } as React.CSSProperties}>
        {plans.map((p, i) => {
          const q = quote(p, cur, mode, metric);
          const on = p.id === selPlan.id;
          const rec = p.id === recId;
          return (
            <div
              key={p.id}
              ref={(el) => {
                cols.current[i] = el;
              }}
              data-selected={on || undefined}
              className={cn("relative z-10 min-w-0 border-t first:border-t-0 @[34rem]/plans:border-t-0 @[34rem]/plans:border-l @[34rem]/plans:first:border-l-0", RULE)}
            >
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(p.id)}
                className="flex w-full items-center gap-3 px-5 py-3 text-left outline-none @[34rem]/plans:hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
              >
                <span aria-hidden="true" data-on={on} className="grid size-4 flex-none place-items-center rounded-full border-2 border-[color-mix(in_srgb,var(--foreground)_35%,transparent)] data-[on=true]:border-foreground">
                  <span className={cn("size-1.5 rounded-full bg-foreground transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", on ? "opacity-100" : "opacity-0")} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-[14px] font-medium">{p.name}</span>
                  {rec && <span className="ml-2 text-[12px] text-muted-foreground">Recommended</span>}
                </span>
                <span className="flex items-baseline gap-1 tabular-nums">
                  <span className="text-[15px] font-normal tabular-nums">{fmt(q.monthly)}</span>
                  <span className="text-[12.5px] text-muted-foreground">/ mo</span>
                </span>
              </button>
              <div className="hidden flex-col @[34rem]/plans:flex p-5 @xl:p-6">
                <div aria-hidden="true" className="h-5" />
                <h4 className="font-heading text-[15px] leading-6 font-medium tracking-[-0.01em]">{p.name}</h4>
                <p className="mt-1 min-h-10 text-[13.5px] leading-5 text-muted-foreground">{p.description}</p>
                <p className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-[32px] leading-none font-normal tracking-[-0.025em] tabular-nums">{money$(q.monthly)}</span>
                  <span className="text-[13.5px] text-muted-foreground">/ month</span>
                </p>
                <p className="mt-[5px] min-h-10 text-[13px] leading-5 text-muted-foreground">
                  {count(cur.seats, locale)} {unitName(cur.seats)} at {fmt(q.unit)}.
                </p>
                <ul className={cn("mt-4 flex flex-1 flex-col gap-2.5 border-t pt-4 text-[13.5px]", RULE)}>
                  {p.features?.map((f, j) => (
                    <li key={j} className="flex gap-2 leading-5">
                      <Check />
                      <span className="min-w-0">{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 min-h-12 text-[12.5px] leading-5 text-muted-foreground">{p.seatCap !== undefined && `Fits up to ${count(p.seatCap, locale)} ${plural}.`}</div>
                {on ? (
                  <Button onClick={choose} className="mt-3 w-full">
                    {chooseLabel(p, selQuote.fits)}
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={() => setPicked(p.id)} className="mt-3 w-full">
                    Choose {p.name}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {recId ? <>Recommended: {nameOf(recId)}</> : "No plan takes this many seats"}
      </p>
    </div>
  );

  const meterIndex = Math.max(0, selIndex);
  const includedList = (
    <dl className="text-[14px]">
      {selPlan.seatCap !== undefined && (
        <div className={cn("flex items-center justify-between gap-4 border-t py-2.5 first:border-t-0", RULE)}>
          <dt className="text-muted-foreground">{seatLabel === "Team size" ? "Seats" : seatLabel}</dt>
          <dd className="shrink-0 tabular-nums">Up to {count(selPlan.seatCap, locale)}</dd>
        </div>
      )}
      {usageMode && metric && selPlan.included !== undefined && (
        <>
          <div className={cn("flex items-center justify-between gap-4 border-t py-2.5 first:border-t-0", RULE)}>
            <dt className="text-muted-foreground">Included {metric.unit}</dt>
            <dd className="shrink-0 tabular-nums">{count(selPlan.included, locale)}</dd>
          </div>
          <div className={cn("flex items-center justify-between gap-4 border-t py-2.5 first:border-t-0", RULE)}>
            <dt className="text-muted-foreground">Overage</dt>
            <dd className="shrink-0 tabular-nums">
              {fmt(selPlan.overageRate ?? 0)} per {count(metric.per ?? 1, locale)}
            </dd>
          </div>
        </>
      )}
      {selPlan.features?.map((f, i) => (
        <div key={i} className={cn("flex items-center justify-between gap-4 border-t py-2.5 first:border-t-0", RULE)}>
          <dt className="text-muted-foreground">{f}</dt>
          <dd className="shrink-0 tabular-nums">
            <Check />
          </dd>
        </div>
      ))}
    </dl>
  );

  const totalBlock = (
    <>
      <p className="flex items-baseline gap-1.5">
        <span className="text-[32px] leading-none font-normal tracking-[-0.025em] tabular-nums">{total === null ? "Talk to sales" : money$(total)}</span>
        {usageMode && total !== null && <span className="text-[13.5px] text-muted-foreground">per {cur.billing === "yearly" ? "year" : "month"}</span>}
      </p>
    </>
  );

  const aside = usageMode ? (
    <aside className={cn("flex min-w-0 flex-col border-t @3xl:border-t-0 @3xl:border-l bg-[color-mix(in_srgb,var(--foreground)_4.5%,transparent)] p-5 @xl:p-6", RULE)}>
      <div role="img" aria-label={`${typeof selPlan.name === "string" ? selPlan.name : "Selected"} plan, ${meterIndex + 1} of ${plans.length}`}>
        <div className="flex gap-1">
          {plans.map((p, i) => (
            <span key={p.id} className={cn("h-1 flex-1 rounded-full transition-colors duration-(--su-dur) motion-reduce:transition-none", i <= meterIndex ? "bg-[color-mix(in_srgb,var(--foreground)_65%,transparent)]" : "bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)]")} />
          ))}
        </div>
        <div className="mt-2 flex gap-1">
          {plans.map((p, i) => (
            <span key={p.id} className={cn("flex-1 text-[12px] leading-4", i === meterIndex ? "text-foreground" : "text-muted-foreground")}>
              {p.name}
            </span>
          ))}
        </div>
      </div>
      <h4 className="font-heading mt-6 text-[16px] leading-6 font-medium tracking-[-0.01em]">{selPlan.name}</h4>
      <p className="mt-1 text-[13.5px] leading-5 text-muted-foreground">
        {recId === null
          ? `No plan takes ${count(cur.seats, locale)} ${unitName(cur.seats)}.`
          : `${picked && picked !== recId ? "Your choice" : "Lowest total"} for ${count(cur.seats, locale)} ${unitName(cur.seats)} and ${count(cur.usage, locale)} ${metric?.unit}.`}
      </p>
      <div className="mt-[18px]">{totalBlock}</div>
      <details className="group/inc mt-[15px] @3xl:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-md py-1 text-[13.5px] font-medium outline-none [&::-webkit-details-marker]:hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          What&apos;s included
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="text-muted-foreground transition-transform group-open/inc:rotate-180">
            <path d="M4 6.5 8 10.5 12 6.5" />
          </svg>
        </summary>
        <div className="pt-2">{includedList}</div>
      </details>
      <div className="mt-5 hidden @3xl:block">{includedList}</div>
      <Button onClick={choose} className="mt-5 w-full">
        {chooseLabel(selPlan, selQuote.fits)}
      </Button>
      <p className="mt-3 text-[12.5px] leading-5 text-muted-foreground tabular-nums">
        Before tax.{" "}
        {cur.billing === "yearly" && total !== null ? `${fmt(total / 12)} a month on average.` : "Overage is billed after each month."}
      </p>
    </aside>
  ) : (
    <aside className={cn("flex flex-col border-t @4xl:border-t-0 @4xl:border-l p-5 @xl:p-6", RULE)}>
      <p className="text-[13px] text-muted-foreground">{recId === null && !picked ? "No plan fits" : <>{selPlan.name} plan</>}</p>
      <div className="@[34rem]:hidden">
        <p className="mt-1 text-[13.5px] leading-5 text-muted-foreground">{selPlan.description}</p>
        <details className="group/inc mt-2">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-md py-1 text-[13.5px] font-medium outline-none [&::-webkit-details-marker]:hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            What&apos;s included
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="text-muted-foreground transition-transform group-open/inc:rotate-180">
              <path d="M4 6.5 8 10.5 12 6.5" />
            </svg>
          </summary>
          <div className="pt-2">{includedList}</div>
        </details>
      </div>
      <div className="mt-[3px]">{breakdown}</div>
      <div className={cn("mt-2 border-t pt-4", RULE)}>
        <p className="text-[13px] text-muted-foreground">Estimated total per {cur.billing === "yearly" ? "year" : "month"}</p>
        <p className="mt-[5px] text-[32px] leading-none font-normal tracking-[-0.025em] tabular-nums">{total === null ? "Talk to sales" : money$(total)}</p>
        <p className="mt-2 text-[13px] leading-5 text-muted-foreground tabular-nums">
          Before tax.{cur.billing === "yearly" && total !== null ? ` ${fmt(total / 12)} a month on average.` : ""}
        </p>
        {savingLine && <div className="mt-1">{savingLine}</div>}
      </div>
      <Button onClick={choose} className="mt-4 w-full">
        {chooseLabel(selPlan, selQuote.fits)}
      </Button>
    </aside>
  );

  const showTitle = title !== null && title !== undefined;

  return (
    <section data-pcalc="" aria-label="Pricing calculator" className={cn("@container w-full overflow-hidden rounded-2xl border bg-card text-card-foreground", RULE, className)}>
      {usageMode ? (
        <div className="@3xl:grid @3xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 p-5 @xl:p-6">
            {(showTitle || description) && (
              <div className="mb-6">
                {showTitle && <h3 className="font-heading text-[15px] font-medium tracking-[-0.01em]">{title}</h3>}
                {description && <p className="mt-1 text-[13.5px] leading-5 text-muted-foreground">{description}</p>}
              </div>
            )}
            {seatControl}
            {usageControl}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              {billingSwitch}
              {savingLine}
            </div>
            <div className="mt-6">
              <h4 className="text-[13px] text-muted-foreground">Breakdown</h4>
              {breakdown}
            </div>
          </div>
          {aside}
        </div>
      ) : (
        <>
          <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b px-5 py-4 @xl:px-6", RULE)}>
            <div>
              {showTitle && <h3 className="font-heading text-[15px] leading-6 font-medium tracking-[-0.01em]">{title}</h3>}
              {description && <p className="mt-1 text-[13.5px] leading-5 text-muted-foreground">{description}</p>}
            </div>
            {billingSwitch}
          </div>
          <div className="@4xl:grid @4xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="@container/plans min-w-0">
              <div className={cn("border-b p-5 @xl:p-6", RULE)}>{seatControl}</div>
              {planColumns}
            </div>
            {aside}
          </div>
        </>
      )}
    </section>
  );
}

export default PricingCalculator;

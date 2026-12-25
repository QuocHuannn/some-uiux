"use client";
/**
 * UsageBilling: the billing page of a usage-priced product. The month's spend and where it is heading on one chart
 * with the budget and alert rules, every meter against its plan limit with the projected overrun called out, an editor
 * for spend alerts, the plan card with an upgrade that grows into a confirmation sheet, and invoices with downloads.
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { BellRing, Check, CircleAlert, CircleCheck, Download, Mail, MessagesSquare, OctagonAlert, Plus, TriangleAlert, X } from "lucide-react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { EASE } from "@/lib/some-uiux/motion-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { useInView, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SpendChart } from "./usage-billing-chart";
import { UpgradeSheet } from "./usage-billing-sheet";
import {
  SAMPLE_CARD,
  SAMPLE_CYCLE,
  SAMPLE_DAILY,
  SAMPLE_INVOICES,
  SAMPLE_METERS,
  SAMPLE_NEXT_PLAN,
  SAMPLE_PLAN,
  SAMPLE_RULES,
  amountOf,
  dayReaching,
  meterState,
  money,
  projectMeter,
  projectTotals,
  runningTotals,
  sortRules,
  type BillingCard,
  type BillingCycle,
  type BillingInvoice,
  type BillingPlan,
  type BudgetRule,
  type InvoiceStatus,
  type MeterState,
  type UsageMeter,
} from "./usage-billing-data";

export * from "./usage-billing-data";

export interface UsageBillingProps {
  cycle?: BillingCycle;
  /** One amount per elapsed day; the array's length tells the card how far into the month it is. */
  dailySpend?: number[];
  /** Monthly budget, drawn on the chart. */
  budget?: number;
  meters?: UsageMeter[];
  plan?: BillingPlan;
  /** The plan offered on the plan card, or null when the plan is the largest. Left out, nothing is said about it. */
  nextPlan?: BillingPlan | null;
  /** Spend alerts to start from. */
  rules?: BudgetRule[];
  /** Every committed change to the alerts: an amount (on Enter or leaving the field), a channel, an added or removed rule. */
  onRulesChange?: (rules: BudgetRule[]) => void;
  invoices?: BillingInvoice[];
  card?: BillingCard;
  /** Charges for the new plan. Resolving moves the page onto it; rejecting shows your message (a bank decline, say) in the sheet. Left out, it is simulated. */
  onUpgrade?: (plan: BillingPlan) => Promise<void>;
  /** Fetches an invoice. Left out, the download is simulated. */
  onDownload?: (invoice: BillingInvoice) => Promise<void>;
  /** ISO 4217 code. Default "USD". */
  currency?: string;
  /** Default "en-US", the same on server and browser. */
  locale?: string;
  /** Heading. Default "Billing". */
  title?: string;
  className?: string;
}

const MAX_RULES = 5;

const METER_TONE: Record<MeterState, string> = {
  ok: "bg-foreground",
  near: "bg-amber-600 dark:bg-amber-400",
  "projected-over": "bg-amber-600 dark:bg-amber-400",
  over: "bg-red-600 dark:bg-red-500",
};

const INVOICE: Record<InvoiceStatus, { label: string; dot: string; text: string }> = {
  paid: { label: "Paid", dot: "bg-emerald-600 dark:bg-emerald-400", text: "text-emerald-700 dark:text-emerald-400" },
  open: { label: "Due", dot: "bg-amber-600 dark:bg-amber-400", text: "text-amber-700 dark:text-amber-400" },
  failed: { label: "Failed", dot: "bg-red-600 dark:bg-red-400", text: "text-red-600 dark:text-red-400" },
};

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const panel = "rounded-xl border border-border bg-card";

export function UsageBilling(props: UsageBillingProps) {
  // The sample account shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { cycle: SAMPLE_CYCLE, dailySpend: SAMPLE_DAILY, budget: 4500, meters: SAMPLE_METERS, plan: SAMPLE_PLAN, nextPlan: SAMPLE_NEXT_PLAN, rules: SAMPLE_RULES, invoices: SAMPLE_INVOICES, card: SAMPLE_CARD });
  return <UsageBillingView key={data === props ? "data" : "sample"} data={data} />;
}

function UsageBillingView({ data }: { data: UsageBillingProps }) {
  const {
    cycle,
    dailySpend = NONE,
    budget,
    meters = NONE,
    plan: planProp,
    nextPlan: nextProp,
    rules: rulesProp = NONE,
    onRulesChange,
    invoices = NONE,
    card,
    onUpgrade,
    onDownload,
    currency = "USD",
    locale = "en-US",
    title = "Billing",
    className,
  } = data;
  // Somebody without an alert yet can add the first one when there is a way to keep it.
  const canAlert = !!data.rules || !!onRulesChange;
  const root = useRef<HTMLElement>(null);
  const planCard = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState(planProp);
  const [offer, setOffer] = useState(nextProp);
  const [sheet, setSheet] = useState<"closed" | "open" | "closing">("closed");
  // The plans the sheet compares, kept from the moment it opens so it can fold back after the plan changes.
  const [deal, setDeal] = useState<{ current: BillingPlan; next: BillingPlan } | null>(null);
  const [announce, setAnnounce] = useState("");
  const [rules, setRules] = useState(() => sortRules(rulesProp));
  // A plan or rules that come after mount, or change outside, replace the ones here.
  const [given, setGiven] = useState({ plan: planProp, next: nextProp, rules: rulesProp });
  if (given.plan !== planProp || given.next !== nextProp || given.rules !== rulesProp) {
    setGiven({ plan: planProp, next: nextProp, rules: rulesProp });
    if (JSON.stringify([given.plan, given.next]) !== JSON.stringify([planProp, nextProp])) {
      setPlan(planProp);
      setOffer(nextProp);
    }
    if (JSON.stringify(given.rules) !== JSON.stringify(rulesProp)) setRules(sortRules(rulesProp));
  }
  const fmt = (n: number) => money(n, currency, locale);
  const fmtWhole = (n: number) => money(n, currency, locale, false);

  const totals = runningTotals(dailySpend);
  const spent = totals[totals.length - 1] ?? 0;
  const proj = cycle && projectTotals(dailySpend, cycle.days);
  const mon = cycle?.month.slice(0, 3);
  const nextRule = rules.find((r) => r.amount > spent);
  const nextRuleDay = nextRule && cycle ? dayReaching(nextRule.amount, dailySpend, cycle.days) : null;
  const status: { icon: ReactNode; tone: string; text: string } | null =
    budget !== undefined && spent >= budget
      ? { icon: <OctagonAlert className="size-4" />, tone: "text-red-600 dark:text-red-400", text: `Past the ${fmtWhole(budget)} budget` }
      : budget !== undefined && proj && proj.total >= budget
        ? { icon: <TriangleAlert className="size-4" />, tone: "text-amber-700 dark:text-amber-400", text: `At this pace the month ends ${fmtWhole(proj.total - budget)} over budget` }
        : nextRule && nextRuleDay
          ? { icon: <BellRing className="size-4" />, tone: "text-amber-700 dark:text-amber-400", text: `Next alert: ${fmtWhole(nextRule.amount)}, around ${mon} ${nextRuleDay}` }
          : data.rules && cycle
            ? { icon: <CircleCheck className="size-4" />, tone: "text-emerald-700 dark:text-emerald-400", text: "Every alert stays quiet this month" }
            : null;
  const summary = cycle && proj ? `Spend so far ${fmt(spent)} on day ${cycle.today} of ${cycle.days}. Projected ${fmt(proj.total)} by ${mon} ${cycle.days}${budget === undefined ? "" : ` against a budget of ${fmt(budget)}`}.${data.rules ? ` ${rules.length} alert ${rules.length === 1 ? "rule" : "rules"}.` : ""} Use the arrow keys to read each day.` : "";

  /* ── Upgrade ── */

  const openSheet = () => {
    if (!offer || !plan) return;
    setDeal({ current: plan, next: offer });
    setSheet("open");
  };
  const closeSheet = () => setSheet((s) => (s === "open" ? "closing" : s));
  const refocus = useRef(false);
  const afterClose = () => {
    refocus.current = true;
    setSheet("closed");
    setDeal(null);
  };
  // The upgrade button may be gone after a plan change, so focus lands on the plan card itself, once the page behind
  // the sheet is no longer inert.
  useEffect(() => {
    if (sheet !== "closed" || !refocus.current) return;
    refocus.current = false;
    planCard.current?.focus({ preventScroll: true });
  }, [sheet]);
  const pay = async () => {
    if (!deal) return;
    if (onUpgrade) await onUpgrade(deal.next);
    else await wait(900);
    setPlan(deal.next);
    setOffer(null);
    setSheet("closing");
    setAnnounce(onUpgrade ? `You are on ${deal.next.name} now. Every limit went up.` : `Demo only: switched to ${deal.next.name} here, nothing was charged.`);
  };

  /* ── Rules ── */

  const commitRules = (next: BudgetRule[], message?: string) => {
    const sorted = sortRules(next);
    setRules(sorted);
    onRulesChange?.(sorted);
    if (message) setAnnounce(message);
  };

  return (
    <section ref={root} aria-label={title} className={cn("@container relative w-full rounded-2xl border border-border bg-muted/30 p-3 text-foreground @[520px]:p-4", className)}>
      <MotionStyle />
      <div className="grid gap-3" inert={sheet !== "closed" || undefined}>
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 px-1">
          <div>
            <h2 className="text-[16px] font-semibold">{title}</h2>
            {cycle && <p className="text-[12.5px] text-muted-foreground">
              {cycle.month} · {cycle.days - cycle.today} {cycle.days - cycle.today === 1 ? "day" : "days"} to go
            </p>}
          </div>
          {(plan || card) && <p className="text-[12.5px] text-muted-foreground">
            {plan && <>On <span className="font-medium text-foreground">{plan.name}</span></>}
            {plan && card && " · "}
            {card && `${card.label} ending ${card.last4}`}
          </p>}
        </div>

        {/* Figures and chart */}
        {data.dailySpend && <div className={cn(panel, "p-3 @[520px]:p-4")}>
          <dl className="grid grid-cols-2 gap-3">
            <Figure label="Month to date" value={fmt(spent)} note={budget === undefined ? undefined : `${budget > 0 ? Math.round((spent / budget) * 100) : 0}% of a ${fmtWhole(budget)} budget`} strong />
            {cycle && proj && <Figure label="Heading for" value={fmt(proj.total)} note={`by ${mon} ${cycle.days} at the last week's pace`} strong />}
          </dl>
          {cycle && <div className="mt-3">
            <SpendChart daily={dailySpend} cycle={cycle} budget={budget} rules={rules} format={fmtWhole} summary={summary} />
          </div>}
          {status && <p className={cn("mt-2 grid text-[12.5px]", status.tone)}>
            <SwapText value={status.text} className="col-start-1 row-start-1">
              <span className="inline-flex items-center gap-1.5">
                {status.icon}
                {status.text}
              </span>
            </SwapText>
          </p>}
        </div>}

        {(data.meters || plan || canAlert) && <div className={cn("grid gap-3", data.meters && (plan || canAlert) && "@[700px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]")}>
          {data.meters && <Meters meters={meters} plan={plan} cycle={cycle} locale={locale} />}
          {(plan || canAlert) && <div className="grid content-start gap-3">
            {plan && <div ref={planCard} tabIndex={-1} className={cn(panel, "p-3 @[520px]:p-4", focusRing)} aria-label={`Plan: ${plan.name}`} role="group">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[13px] font-semibold">
                  <SwapText value={plan.id}>{plan.name}</SwapText>
                </p>
                <p className="text-[13px] tabular-nums">
                  {fmtWhole(plan.price)}
                  <span className="text-muted-foreground"> / month</span>
                </p>
              </div>
              {plan.perks.length > 0 && <p className="mt-1 text-[12.5px] text-muted-foreground">{plan.perks.join(" · ")}</p>}
              {offer ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <p className="min-w-0 text-[12.5px] text-muted-foreground">
                    {offer.name} raises every limit, from {fmtWhole(offer.price)} a month.
                  </p>
                  {/* The first bill is worked out from the days left, so there is no sheet without the cycle. */}
                  {cycle && <Button size="sm" onClick={openSheet} aria-haspopup="dialog">
                    See {offer.name}
                  </Button>}
                </div>
              ) : nextProp !== undefined && (
                <p className="mt-3 flex items-center gap-1.5 border-t border-border pt-3 text-[12.5px] text-muted-foreground">
                  <Check aria-hidden="true" className="size-3.5" />
                  You are on the largest self-serve plan.
                </p>
              )}
            </div>}
            {canAlert && <Rules rules={rules} setRules={setRules} commit={commitRules} format={fmtWhole} currency={currency} locale={locale} />}
          </div>}
        </div>}

        {data.invoices && <Invoices invoices={invoices} format={fmt} onDownload={onDownload} announce={setAnnounce} />}
      </div>

      {sheet !== "closed" && deal && cycle && (
        <UpgradeSheet
          closing={sheet === "closing"}
          root={root}
          anchor={planCard}
          current={deal.current}
          next={deal.next}
          meters={meters}
          cycle={cycle}
          card={card}
          locale={locale}
          format={fmt}
          simulated={!onUpgrade}
          onPay={pay}
          onCancel={closeSheet}
          onClosed={afterClose}
        />
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

function Figure({ label, value, note, strong }: { label: ReactNode; value: string; note?: string; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[11.5px] text-muted-foreground @[520px]:text-[12px]">{label}</dt>
      <dd className={cn("truncate tabular-nums", strong ? "text-[17px] font-semibold tracking-[-0.01em] @[520px]:text-[22px]" : "text-[14px] font-medium @[520px]:text-[16px]")}>{value}</dd>
      {note && <dd className="text-[11.5px] text-pretty text-muted-foreground">{note}</dd>}
    </div>
  );
}

/* ── Meters ── */

function Meters({ meters, plan, cycle, locale }: { meters: UsageMeter[]; plan?: BillingPlan; cycle?: BillingCycle; locale: string }) {
  const list = useRef<HTMLUListElement>(null);
  const inView = useInView(list, "0px");
  const reduced = useReducedMotion();
  const grown = useRef(false);

  // The bars fill once, with a short stagger, the first time they are seen.
  useLayoutEffect(() => {
    if (grown.current || !inView) return;
    grown.current = true;
    if (reduced) return;
    list.current?.querySelectorAll<HTMLElement>("[data-bar]").forEach((el, i) => {
      if (typeof el.animate === "function") el.animate([{ transform: "scaleX(0)" }, { transform: el.style.transform }], { duration: 560, delay: i * 60, easing: EASE.out, fill: "backwards" });
    });
  }, [inView, reduced]);

  return (
    <div className={cn(panel, "p-3 @[520px]:p-4")}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[13px] font-semibold">Usage this month</h3>
        {plan && <p className="text-[12px] text-muted-foreground">Limits on {plan.name}</p>}
      </div>
      <ul ref={list} className="mt-3 grid gap-3.5">
        {meters.map((m) => {
          const limit = plan?.limits[m.id];
          // Without a limit there is nothing to measure against: the amount stands alone.
          if (limit === undefined)
            return (
              <li key={m.id} className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="min-w-0 truncate">{m.name}</span>
                <span className="flex-none font-medium tabular-nums">{amountOf(m.used, m, locale)}</span>
              </li>
            );
          const projected = cycle ? projectMeter(m, cycle) : m.used;
          const state = meterState(m.used, limit, projected);
          const share = limit > 0 ? Math.min(1, m.used / limit) : 0;
          const ahead = limit > 0 ? Math.min(1, projected / limit) : 0;
          const pct = limit > 0 ? Math.round((m.used / limit) * 100) : 0;
          const note =
            state === "over"
              ? `Over by ${amountOf(m.used - limit, m, locale)}`
              : state === "projected-over"
                ? `${Math.round((projected / limit) * 100)}% of the limit by ${cycle?.month.slice(0, 3)} ${cycle?.days}`
                : state === "near"
                  ? `${pct}% used${m.peak ? " at the peak" : ""}`
                  : null;
          return (
            <li key={m.id}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="min-w-0 truncate">{m.name}</span>
                <span className="flex-none tabular-nums">
                  <span className="font-medium">{amountOf(m.used, m, locale)}</span>
                  <span className="text-muted-foreground"> of {amountOf(limit, m, locale)}</span>
                </span>
              </div>
              <div
                role="meter"
                aria-label={m.name}
                aria-valuemin={0}
                aria-valuemax={limit}
                aria-valuenow={Math.min(m.used, limit)}
                aria-valuetext={`${amountOf(m.used, m, locale)} of ${amountOf(limit, m, locale)}${note ? `. ${note}` : ""}`}
                className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
              >
                {!m.peak && <span className="absolute inset-0 origin-left bg-foreground/15 transition-transform duration-(--su-dur-slow) ease-(--su-ease-out)" style={{ transform: `scaleX(${ahead})` }} />}
                <span data-bar className={cn("absolute inset-0 origin-left transition-transform duration-(--su-dur-slow) ease-(--su-ease-out)", METER_TONE[state])} style={{ transform: `scaleX(${share})` }} />
              </div>
              <div className="mt-1 flex items-center justify-between gap-3 text-[12px]">
                <span className={cn("grid min-w-0", state === "over" ? "text-red-600 dark:text-red-400" : state === "ok" ? "text-muted-foreground" : "text-amber-700 dark:text-amber-400")}>
                  <SwapText value={note ?? "ok"} className="col-start-1 row-start-1 truncate">
                    {note ? (
                      <span className="inline-flex items-center gap-1">
                        {state === "over" ? <CircleAlert aria-hidden="true" className="size-3.5 flex-none" /> : <TriangleAlert aria-hidden="true" className="size-3.5 flex-none" />}
                        {note}
                      </span>
                    ) : (
                      `${pct}% used`
                    )}
                  </SwapText>
                </span>
                {m.overage && <span className="hidden flex-none text-muted-foreground @[520px]:inline">{m.overage}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── Spend alerts ── */

function Rules({
  rules,
  setRules,
  commit,
  format,
  currency,
  locale,
}: {
  rules: BudgetRule[];
  setRules: (r: BudgetRule[]) => void;
  commit: (r: BudgetRule[], message?: string) => void;
  format: (n: number) => string;
  currency: string;
  locale: string;
}) {
  const list = useRef<HTMLUListElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const pendingFocus = useRef<string | null>(null);
  const made = useRef(0);
  const symbol = money(0, currency, locale, false).replace(/[\d.,\s]/g, "");
  const full = rules.length >= MAX_RULES;

  // After adding or removing a rule, focus goes to the right input once it exists (or Add when none are left).
  useLayoutEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    pendingFocus.current = null;
    const target = id === "add" ? addButton.current : list.current?.querySelector<HTMLInputElement>(`input[data-rule="${id}"]`);
    target?.focus();
    if (target instanceof HTMLInputElement) target.select();
  });

  const textOf = (r: BudgetRule) => texts[r.id] ?? new Intl.NumberFormat(locale).format(r.amount);
  const type = (r: BudgetRule, text: string) => {
    setTexts((t) => ({ ...t, [r.id]: text }));
    const n = Number(text.replace(/[^\d.]/g, ""));
    // The chart line follows while typing; the order and the callback wait for the commit.
    if (text.trim() && Number.isFinite(n) && n > 0) setRules(rules.map((x) => (x.id === r.id ? { ...x, amount: Math.round(n) } : x)));
  };
  const settle = (r: BudgetRule) => {
    // Only a typed amount commits; tabbing through untouched fields stays silent.
    if (texts[r.id] === undefined) return;
    setTexts((t) => {
      const rest = { ...t };
      delete rest[r.id];
      return rest;
    });
    const n = Number((texts[r.id] ?? String(r.amount)).replace(/[^\d.]/g, ""));
    const amount = Number.isFinite(n) && n > 0 ? Math.round(n) : r.amount;
    commit(
      rules.map((x) => (x.id === r.id ? { ...x, amount } : x)),
      `Alert set at ${format(amount)}.`,
    );
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>, r: BudgetRule) => {
    if (e.key === "Enter") {
      e.preventDefault();
      settle(r);
    }
  };
  const add = () => {
    if (full) return;
    const top = rules.reduce((m, r) => Math.max(m, r.amount), 0);
    made.current += 1;
    const rule: BudgetRule = { id: `added-${made.current}`, amount: top + 500, email: true, chat: false };
    commit([...rules, rule], `Alert added at ${format(rule.amount)}.`);
    pendingFocus.current = rule.id;
  };
  const remove = (r: BudgetRule) => {
    const i = rules.findIndex((x) => x.id === r.id);
    const next = rules.filter((x) => x.id !== r.id);
    commit(next, `Alert at ${format(r.amount)} removed.`);
    pendingFocus.current = next[Math.min(i, next.length - 1)]?.id ?? "add";
  };
  const toggle = (r: BudgetRule, key: "email" | "chat") => commit(rules.map((x) => (x.id === r.id ? { ...x, [key]: !x[key] } : x)));

  return (
    <div className={cn(panel, "p-3 @[520px]:p-4")}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[13px] font-semibold">Budget alerts</h3>
        <p className="text-[12px] text-muted-foreground">Dashed on the chart</p>
      </div>
      {rules.length === 0 && <p className="mt-2 text-[12.5px] text-muted-foreground">No alerts yet. Add one to hear about spend before the invoice does.</p>}
      <ul ref={list} className="mt-2 grid gap-1.5">
        {rules.map((r) => (
          <li key={r.id} className="flex items-center gap-1.5">
            <label className="flex h-8 min-w-0 flex-1 items-center gap-1 rounded-[9px] border border-border bg-background px-2.5 text-[13px] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
              <span className="sr-only">Alert amount</span>
              <span aria-hidden="true" className="text-muted-foreground">
                {symbol}
              </span>
              <input
                data-rule={r.id}
                inputMode="numeric"
                value={textOf(r)}
                onChange={(e) => type(r, e.target.value)}
                onBlur={() => settle(r)}
                onKeyDown={(e) => onKey(e, r)}
                className="min-w-0 flex-1 bg-transparent tabular-nums outline-none"
              />
            </label>
            <ToggleIcon pressed={r.email} label={`Email at ${format(r.amount)}`} onClick={() => toggle(r, "email")}>
              <Mail className="size-3.5" />
            </ToggleIcon>
            <ToggleIcon pressed={r.chat} label={`Team chat at ${format(r.amount)}`} onClick={() => toggle(r, "chat")}>
              <MessagesSquare className="size-3.5" />
            </ToggleIcon>
            <button
              type="button"
              onClick={() => remove(r)}
              aria-label={`Remove the ${format(r.amount)} alert`}
              className={cn("grid size-8 flex-none place-items-center rounded-[9px] text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
            >
              <X className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <button
        ref={addButton}
        type="button"
        onClick={add}
        aria-disabled={full || undefined}
        className={cn("mt-2 inline-flex items-center gap-1 rounded-md text-[12.5px] font-medium text-muted-foreground hover:text-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-60", focusRing)}
      >
        <Plus aria-hidden="true" className="size-3.5" />
        {full ? `Up to ${MAX_RULES} alerts` : "New alert"}
      </button>
    </div>
  );
}

function ToggleIcon({ pressed, label, onClick, children }: { pressed: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid size-8 flex-none place-items-center rounded-[9px] border transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
        pressed ? "border-foreground/50 bg-foreground text-background" : "border-border text-muted-foreground hover:bg-muted",
        focusRing,
      )}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

/* ── Invoices ── */

type Fetch = "idle" | "busy" | "done" | "error";

function Invoices({ invoices, format, onDownload, announce }: { invoices: BillingInvoice[]; format: (n: number) => string; onDownload?: (i: BillingInvoice) => Promise<void>; announce: (s: string) => void }) {
  const [state, setState] = useState<Record<string, Fetch>>({});
  const timers = useRef<number[]>([]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    const pending = timers.current;
    return () => {
      alive.current = false;
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const get = async (inv: BillingInvoice) => {
    if (state[inv.id] === "busy") return;
    setState((s) => ({ ...s, [inv.id]: "busy" }));
    try {
      if (onDownload) await onDownload(inv);
      else await wait(700);
      if (!alive.current) return;
      setState((s) => ({ ...s, [inv.id]: "done" }));
      announce(onDownload ? `${inv.number} downloaded.` : `Demo only: ${inv.number} was not downloaded.`);
    } catch (e) {
      if (!alive.current) return;
      setState((s) => ({ ...s, [inv.id]: "error" }));
      announce(e instanceof Error && e.message ? e.message : `${inv.number} could not be downloaded. Try again.`);
    }
    timers.current.push(window.setTimeout(() => alive.current && setState((s) => ({ ...s, [inv.id]: "idle" })), 2000));
  };

  return (
    <div className={cn(panel, "p-3 @[520px]:p-4")}>
      <h3 className="text-[13px] font-semibold">Invoices</h3>
      {invoices.length === 0 ? (
        <p className="mt-2 text-[12.5px] text-muted-foreground">Your first invoice appears here after the month closes.</p>
      ) : (
        <table className="mt-2 w-full text-[13px]">
          <thead className="text-left text-[12px] text-muted-foreground">
            <tr>
              <th scope="col" className="py-1.5 pr-2 font-normal">
                Month
              </th>
              <th scope="col" className="hidden py-1.5 pr-2 font-normal @[520px]:table-cell">
                Number
              </th>
              <th scope="col" className="hidden py-1.5 pr-2 font-normal @[520px]:table-cell">
                Issued
              </th>
              <th scope="col" className="py-1.5 pr-2 text-right font-normal">
                Amount
              </th>
              <th scope="col" className="py-1.5 pr-2 font-normal">
                Status
              </th>
              <th scope="col" className="w-8 py-1.5">
                <span className="sr-only">Download</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border border-t border-border">
            {invoices.map((inv) => {
              const s = state[inv.id] ?? "idle";
              const st = INVOICE[inv.status];
              return (
                <tr key={inv.id}>
                  <td className="py-2 pr-2">{inv.period}</td>
                  <td className="hidden py-2 pr-2 text-muted-foreground tabular-nums @[520px]:table-cell">{inv.number}</td>
                  <td className="hidden py-2 pr-2 text-muted-foreground @[520px]:table-cell">{inv.issued}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">{format(inv.amount)}</td>
                  <td className="py-2 pr-2">
                    <span className={cn("inline-flex items-center gap-1.5 text-[12.5px]", st.text)}>
                      <span aria-hidden="true" className={cn("size-1.5 rounded-full", st.dot)} />
                      {st.label}
                    </span>
                  </td>
                  <td className="py-1">
                    <button
                      type="button"
                      onClick={() => void get(inv)}
                      aria-label={`Download ${inv.number}, ${inv.period}`}
                      aria-busy={s === "busy" || undefined}
                      className={cn("grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
                    >
                      {s === "busy" ? (
                        <Spinner className="size-3.5" label="" />
                      ) : s === "done" ? (
                        <Check aria-hidden="true" className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                      ) : s === "error" ? (
                        <CircleAlert aria-hidden="true" className="size-3.5 text-red-600 dark:text-red-400" />
                      ) : (
                        <Download aria-hidden="true" className="size-3.5" />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

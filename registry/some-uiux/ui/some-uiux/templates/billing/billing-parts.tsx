"use client";

/**
 * Adapted from tremorlabs/template-insights (MIT, © 2025 Tremor Labs, Inc.) src/app/settings/billing/page.tsx @c94ef1f.
 *
 * The overview panels of BillingTemplate: the current plan, the next invoice (the upstream "current billing cycle"
 * table), usage meters with a daily chart, the card on file, the billing contact and the latest invoices.
 */
import { useId, useState, type ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { INVOICE_STATUS_LABEL, cardExpired, money, shortDate, usageRatio, type InvoiceStatus } from "@/components/ui/some-uiux/blocks/settings/settings-utils";
import { cn } from "@/lib/some-uiux/utils";
import {
  API_CALLS,
  API_DAILY,
  DAY,
  ICON,
  MEMBERS,
  NOW,
  OVERAGE_BLOCK,
  OVERAGE_PRICE,
  STORAGE_DAILY,
  STORAGE_GB,
  TAX_LABEL,
  USAGE_DAYS,
  USAGE_END,
  USAGE_START,
  daysBetween,
  glyph,
  overageOf,
  planOf,
  renewalCharge,
  subtotalOf,
  taxOf,
  usd,
  type BillingContact,
  type Card,
  type Invoice,
  type InvoiceLine,
  type Subscription,
} from "./billing-data";

/* ── Shared bits ── */

export const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

const INVOICE_TONE: Record<InvoiceStatus, BadgeTone> = { paid: "success", open: "warning", void: "neutral", uncollectible: "danger", refunded: "neutral" };

export function InvoiceBadge({ status }: { status: InvoiceStatus }) {
  return (
    <Badge tone={INVOICE_TONE[status]} size="sm" dot>
      {INVOICE_STATUS_LABEL[status]}
    </Badge>
  );
}

const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n);
export const day = (t: number) => shortDate(t);
export const dayShort = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** Expired, expiring within two months, or fine. */
export function cardState(c: Card): "expired" | "soon" | "ok" {
  if (cardExpired(c.expMonth, c.expYear, NOW)) return "expired";
  const d = new Date(NOW);
  const months = (c.expYear - d.getUTCFullYear()) * 12 + (c.expMonth - (d.getUTCMonth() + 1));
  return months <= 2 ? "soon" : "ok";
}
export const expiry = (c: Card) => `${String(c.expMonth).padStart(2, "0")}/${c.expYear}`;

/** A neutral card mark: no network logos. */
export function CardMark({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("grid h-8 w-12 shrink-0 place-items-center rounded-[8px] border bg-muted text-muted-foreground [&_svg]:size-4", className)}>
      {glyph(ICON.card)}
    </span>
  );
}

/** A titled card on the page. */
export function Panel({ title, description, actions, footer, children, className, bodyClassName }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; footer?: ReactNode; children?: ReactNode; className?: string; bodyClassName?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("flex min-w-0 flex-col rounded-2xl border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.03)]", className)}>
      <header className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id={id} className="text-[14px] leading-6 font-semibold">
            {title}
          </h2>
          {description && <p className="text-[13px] leading-5 text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children !== undefined && <div className={cn("flex flex-1 flex-col px-5 pt-3 pb-5", bodyClassName)}>{children}</div>}
      {footer && <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-b-2xl border-t bg-muted/40 px-5 py-3 text-[12.5px] text-muted-foreground">{footer}</div>}
    </section>
  );
}

/* ── Plan ── */

export function PlanPanel({ sub, onChange, onCancel, onResume, className }: { sub: Subscription; onChange: () => void; onCancel: () => void; onResume: () => void; className?: string }) {
  const plan = planOf(sub.plan);
  const perSeat = plan.seat[sub.interval];
  const total = perSeat * sub.seats * (sub.interval === "year" ? 12 : 1);
  return (
    <Panel
      className={className}
      title="Current plan"
      actions={
        <>
          {sub.cancelAtPeriodEnd ? (
            <Button size="sm" variant="primary" onClick={onResume}>
              Resume plan
            </Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={onCancel}>
              Cancel plan
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={onChange}>
            Change plan
          </Button>
        </>
      }
      footer={
        <span role="status" aria-live="polite">
          {sub.cancelAtPeriodEnd ? `Your plan ends on ${day(sub.periodEnd)}. Resume it to keep your data and seats.` : `Renews on ${day(sub.periodEnd)}, billed ${sub.interval === "year" ? "yearly" : "monthly"} to your default card.`}
        </span>
      }
    >
      <div className="@container flex flex-1 flex-col">
        <div className="flex flex-col gap-4 @lg:flex-row @lg:items-end @lg:justify-between @lg:gap-6">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[20px] leading-7 font-semibold tracking-[-0.01em]">{plan.name}</span>
              <Badge tone={sub.cancelAtPeriodEnd ? "warning" : "success"} dot>
                {sub.cancelAtPeriodEnd ? "Canceling" : "Active"}
              </Badge>
              <Badge tone="neutral">{sub.interval === "year" ? "Yearly" : "Monthly"}</Badge>
            </div>
            <p className="text-[13px] text-muted-foreground">{plan.blurb}</p>
          </div>
          <div className="flex flex-col tabular-nums @lg:items-end">
            <p className="whitespace-nowrap">
              <span className="text-[24px] leading-8 font-semibold tracking-[-0.02em]">{money(total)}</span>
              <span className="ml-1 text-[13px] text-muted-foreground">{sub.interval === "year" ? "/ year" : "/ month"}</span>
            </p>
            <p className="text-[12.5px] text-muted-foreground">{`${sub.seats} seats × ${money(perSeat)} per seat a month`}</p>
          </div>
        </div>
        <ul aria-label={`Included with ${plan.name}`} className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
          {plan.features.map((f) => (
            <li key={f} className="flex items-center gap-1.5">
              {glyph(ICON.check, "size-3.5 text-emerald-600 dark:text-emerald-400")}
              {f}
            </li>
          ))}
        </ul>
        <div className="mt-4 mb-5 flex flex-col gap-2 rounded-[12px] bg-muted/50 px-4 pt-2.5 pb-3.5">
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <span className="font-medium">Seats</span>
              <span className="text-muted-foreground tabular-nums">{`${MEMBERS} of ${sub.seats} used, ${Math.max(0, sub.seats - MEMBERS)} free`}</span>
            </span>
            <Button size="xs" variant="ghost" onClick={onChange} className="-mr-2 shrink-0">
              Change seats
            </Button>
          </div>
          <Progress value={usageRatio(MEMBERS, sub.seats) * 100} valueLabel="none" size="sm" tone={MEMBERS / sub.seats >= 0.9 ? "warning" : "neutral"} aria-label={`Seats: ${MEMBERS} of ${sub.seats} used`} />
        </div>
        <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4 text-[13px] @lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-muted-foreground">Period</dt>
            <dd className="tabular-nums">{`${dayShort(sub.periodStart)} – ${day(sub.periodEnd - DAY)}`}</dd>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-muted-foreground">{sub.cancelAtPeriodEnd ? "Ends" : "Renews"}</dt>
            <dd className="tabular-nums">{day(sub.periodEnd)}</dd>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            {/* The plan alone: the Next invoice card adds usage on top, so this must not read as the total due. */}
            <dt className="text-muted-foreground">Plan renewal</dt>
            <dd className="tabular-nums">
              {sub.cancelAtPeriodEnd ? (
                "None, the plan ends"
              ) : (
                <>
                  {usd(renewalCharge(sub))} incl. tax
                  <span className="block text-[12px] text-muted-foreground">Usage is billed on top</span>
                </>
              )}
            </dd>
          </div>
        </dl>
      </div>
    </Panel>
  );
}

/* ── Next invoice ── */

export interface NextInvoice {
  date: number;
  lines: InvoiceLine[];
  /** The plan renews on this invoice (monthly plans renew on the 1st with the usage). */
  renews: boolean;
  /** Credit that this invoice doesn't use up, kept for later ones. */
  creditLeft: number;
}

/** The next invoice: usage is billed on the 1st, with the plan when it renews that day, less any credit. */
export function nextInvoice(sub: Subscription): NextInvoice {
  const plan = planOf(sub.plan);
  const lines: InvoiceLine[] = [];
  const renews = !sub.cancelAtPeriodEnd && sub.periodEnd === USAGE_END;
  if (renews) lines.push({ description: `${plan.name} plan, per seat`, detail: sub.interval === "year" ? "Next 12 months" : "Next month", qty: sub.seats, unit: plan.seat[sub.interval] * (sub.interval === "year" ? 12 : 1) });
  const { over, cents } = overageOf(API_CALLS, plan.apiCalls);
  if (cents > 0) lines.push({ description: "API calls over limit", detail: `${compact(over)} over so far, billed per 10k`, qty: Math.ceil(over / OVERAGE_BLOCK), unit: OVERAGE_PRICE });
  const applied = Math.min(sub.credit, subtotalOf(lines));
  if (applied > 0) lines.push({ description: "Credit from plan change", qty: 1, unit: -applied });
  return { date: USAGE_END, lines, renews, creditLeft: sub.credit - applied };
}

export interface TotalRow {
  label: string;
  value: string;
  strong?: boolean;
  /** A rule above the row. */
  rule?: boolean;
}

/** Subtotal, tax and total rows, figures right-aligned. */
export function Totals({ rows, className }: { rows: TotalRow[]; className?: string }) {
  return (
    <dl className={cn("flex flex-col gap-1.5 text-[13px] tabular-nums", className)}>
      {rows.map((r) => (
        <div key={r.label} className={cn("flex items-baseline justify-between gap-4", r.rule && "mt-1 border-t pt-2", r.strong && "font-semibold")}>
          <dt className={r.strong ? undefined : "text-muted-foreground"}>{r.label}</dt>
          <dd className="text-right">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function lineTotals(lines: InvoiceLine[]): TotalRow[] {
  const sub = subtotalOf(lines);
  const tax = Math.max(0, taxOf(lines));
  return [
    { label: "Subtotal", value: usd(sub) },
    { label: TAX_LABEL, value: usd(tax) },
    { label: "Total", value: usd(Math.max(0, sub + tax)), strong: true, rule: true },
  ];
}

export function NextInvoicePanel({ sub, card, className }: { sub: Subscription; card?: Card; className?: string }) {
  const next = nextInvoice(sub);
  const final = sub.cancelAtPeriodEnd && sub.periodEnd === next.date;
  const later = sub.cancelAtPeriodEnd ? `Your plan ends on ${day(sub.periodEnd)}.` : `Your plan renews on ${day(sub.periodEnd)}.`;
  return (
    <Panel
      className={className}
      title="Next invoice"
      description={final ? `Final invoice for ${day(next.date)}, from usage so far.` : next.renews ? `Estimated for ${day(next.date)}, from usage so far.` : `Usage billed on ${day(next.date)}. ${later}`}
      footer={<span>{card ? `Charged to the card ending in ${card.last4}.` : "Add a card to pay this invoice."}</span>}
    >
      {next.lines.length === 0 ? (
        <div className="flex flex-col gap-3 text-[13px]">
          <p className="text-muted-foreground">{`Nothing to bill on ${day(next.date)}: no usage over your limits.`}</p>
          {!sub.cancelAtPeriodEnd && (
            <Totals
              className="border-t pt-3"
              rows={[{ label: "Plan renewal", value: `${usd(renewalCharge(sub, next.creditLeft))} on ${day(sub.periodEnd)}` }]}
            />
          )}
        </div>
      ) : (
        <>
          <ul className="flex flex-col divide-y text-[13px]" aria-label="Next invoice lines">
            {next.lines.map((l) => (
              <li key={l.description} className="flex items-start justify-between gap-3 py-2 first:pt-0">
                <span className="flex min-w-0 flex-col">
                  <span>{l.description}</span>
                  {(l.qty > 1 || l.detail) && <span className="text-[12px] text-muted-foreground">{l.qty > 1 ? `${l.qty} × ${usd(l.unit)}${l.detail ? ` · ${l.detail}` : ""}` : l.detail}</span>}
                </span>
                <span className="shrink-0 tabular-nums">{usd(l.qty * l.unit)}</span>
              </li>
            ))}
          </ul>
          <Totals rows={lineTotals(next.lines)} className="border-t pt-3" />
        </>
      )}
      {next.creditLeft > 0 && <p className="mt-3 text-[12.5px] text-muted-foreground">{`${usd(next.creditLeft)} of credit is left for later invoices.`}</p>}
    </Panel>
  );
}

/* ── Usage ── */

function Meter({ label, used, limit, format, foot, over }: { label: string; used: number; limit: number; format: (n: number) => string; foot: ReactNode; over?: ReactNode }) {
  const ratio = usageRatio(used, limit);
  const raw = used / limit;
  const tone = raw > 1 ? "danger" : ratio >= 0.8 ? "warning" : "neutral";
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium">{label}</span>
        {raw > 1 ? (
          <Badge tone="danger" size="sm">
            Over limit
          </Badge>
        ) : ratio >= 0.8 ? (
          <Badge tone="warning" size="sm">
            Near limit
          </Badge>
        ) : null}
      </div>
      <p className="flex items-baseline gap-1.5 whitespace-nowrap tabular-nums">
        <span className="text-[20px] leading-7 font-semibold tracking-[-0.01em]">{format(used)}</span>
        <span className="text-[13px] text-muted-foreground">of {format(limit)}</span>
      </p>
      <Progress value={ratio * 100} valueLabel="none" size="sm" tone={tone} aria-label={`${label}: ${format(used)} of ${format(limit)}`} />
      <p className="text-[12.5px] text-muted-foreground">{over ?? foot}</p>
    </div>
  );
}

/** The first day whose running total is over the limit; -1 when no day is. */
function firstDayOver(daily: number[], limit: number) {
  let total = 0;
  for (let i = 0; i < daily.length; i++) {
    total += daily[i];
    if (total > limit) return i;
  }
  return -1;
}

export function UsagePanel({ sub, className }: { sub: Subscription; className?: string }) {
  const [metric, setMetric] = useState<"api" | "storage">("api");
  const plan = planOf(sub.plan);
  const { over, cents } = overageOf(API_CALLS, plan.apiCalls);
  const gb = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })} TB` : `${n.toLocaleString("en-US")} GB`);
  const passed = firstDayOver(API_DAILY, plan.apiCalls);
  const left = daysBetween(NOW, USAGE_END);
  const data = USAGE_DAYS.map((d, i) => ({ d, api: API_DAILY[i], storage: STORAGE_DAILY[i] }));
  return (
    <Panel
      className={className}
      title="Usage this period"
      description={`${dayShort(USAGE_START)} – ${day(USAGE_END - DAY)}, ${left} ${left === 1 ? "day" : "days"} left. Limits follow your ${plan.name} plan.`}
    >
      <div className="@container"><div className="grid gap-x-8 gap-y-6 @xl:grid-cols-2">
        <Meter label="Storage" used={STORAGE_GB} limit={plan.storageGb} format={gb} foot={STORAGE_GB > plan.storageGb ? `${gb(STORAGE_GB - plan.storageGb)} over, uploads paused` : `${gb(plan.storageGb - STORAGE_GB)} left`} />
        <Meter
          label="API calls"
          used={API_CALLS}
          limit={plan.apiCalls}
          format={compact}
          foot={`${compact(plan.apiCalls - API_CALLS)} left this period`}
          over={cents > 0 ? `${compact(over)} over, ${usd(cents)} added to the next invoice` : undefined}
        />
      </div></div>
      <div className="mt-6 flex flex-col gap-3 border-t pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-medium">{metric === "api" ? "API calls per day" : "Storage at the end of each day"}</h3>
          <SegmentedControl
            aria-label="Chart"
            size="sm"
            value={metric}
            onValueChange={(v) => setMetric(v as "api" | "storage")}
            options={[
              { value: "api", label: "API calls" },
              { value: "storage", label: "Storage" },
            ]}
          />
        </div>
        {metric === "api" ? (
          <Chart
            key="api"
            type="bar"
            data={data}
            x="d"
            series={[{ key: "api", label: "API calls" }]}
            barColors={data.map((_, i) => (passed >= 0 && i >= passed ? "var(--color-red-500)" : "var(--chart-1, oklch(0.585 0.2 277))"))}
            height={168}
            legend={false}
            format={compact}
            label="API calls per day this period"
          />
        ) : (
          <Chart key="storage" type="line" curve="smooth" data={data} x="d" series={[{ key: "storage", label: "Storage" }]} height={168} legend={false} format={(v) => `${Math.round(v)} GB`} label="Storage used at the end of each day this period" />
        )}
        <p className="text-[12.5px] text-muted-foreground">
          {metric === "api"
            ? passed >= 0
              ? `Red bars: days after the ${compact(plan.apiCalls)} limit was passed on ${USAGE_DAYS[passed]}.`
              : `Within the ${compact(plan.apiCalls)} calls your plan includes.`
            : `${gb(plan.storageGb)} included with ${plan.name}.`}
        </p>
      </div>
    </Panel>
  );
}

/* ── Card on file and billing contact ── */

export function PaymentPanel({ card, others, next, onUpdate, onManage }: { card?: Card; others: number; next: { date: number; total: number } | null; onUpdate: () => void; onManage: () => void }) {
  const state = card ? cardState(card) : null;
  return (
    <Panel
      title="Payment method"
      actions={
        <Button size="sm" variant="secondary" onClick={onUpdate}>
          {card ? "Update card" : "Add card"}
        </Button>
      }
      footer={
        <button type="button" onClick={onManage} className={cn("rounded-[5px] text-[12.5px] font-medium text-foreground underline-offset-[3px] hover:underline", focusRing)}>
          Manage cards
        </button>
      }
    >
      {card ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <CardMark />
            <div className="flex min-w-0 flex-col text-[13px]">
              <span className="font-medium">{`Card ending in ${card.last4}`}</span>
              <span className={cn("text-[12.5px]", state === "ok" ? "text-muted-foreground" : "text-amber-700 dark:text-amber-300")}>{`${state === "expired" ? "Expired" : state === "soon" ? "Expires soon," : "Expires"} ${expiry(card)}`}</span>
            </div>
          </div>
          <Totals
            className="border-t pt-3"
            rows={[
              { label: "Next charge", value: next ? `${usd(next.total)} on ${day(next.date)}` : "None scheduled" },
              { label: "Other cards", value: others === 0 ? "None" : `${others} on file` },
            ]}
          />
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">No card on file. Invoices stay open until you add one.</p>
      )}
    </Panel>
  );
}

export function ContactPanel({ contact, onEdit }: { contact: BillingContact; onEdit: () => void }) {
  return (
    <Panel
      title="Billing contact"
      actions={
        <Button size="sm" variant="ghost" onClick={onEdit}>
          Edit
        </Button>
      }
    >
      <dl className="flex flex-col gap-3 text-[13px]">
        <div className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">Invoices go to</dt>
          <dd className="break-words">{contact.email}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">Billing address</dt>
          <dd className="break-words">
            {[contact.company, contact.line1, contact.line2, `${contact.city} ${contact.postal}`.trim(), contact.country].filter(Boolean).map((l) => (
              <span key={l} className="block">
                {l}
              </span>
            ))}
          </dd>
        </div>
        {contact.taxId && (
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">Tax ID</dt>
            <dd className="break-words">{contact.taxId}</dd>
          </div>
        )}
      </dl>
    </Panel>
  );
}

/* ── Latest invoices ── */

export function RecentInvoices({ invoices, onOpen, onViewAll, className }: { invoices: Invoice[]; onOpen: (id: string) => void; onViewAll: () => void; className?: string }) {
  return (
    <Panel
      className={className}
      title="Recent invoices"
      actions={
        <Button size="sm" variant="ghost" onClick={onViewAll}>
          View all
        </Button>
      }
      bodyClassName="px-2 pt-1 pb-2"
    >
      <ul className="flex flex-col" aria-label="Recent invoices">
        {invoices.map((inv, i) => (
          <li key={inv.id} className={i >= 5 ? "hidden xl:block" : undefined}>
            <button
              type="button"
              onClick={() => onOpen(inv.id)}
              aria-label={`${inv.number}, ${inv.summary}, ${usd(subtotalOf(inv.lines) + taxOf(inv.lines))}, ${INVOICE_STATUS_LABEL[inv.status]}`}
              className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-[10px] px-3 py-2.5 text-left text-[13px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/60 motion-reduce:transition-none sm:grid-cols-[minmax(0,1fr)_96px_104px_64px]", focusRing)}
            >
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{inv.summary}</span>
                <span className="truncate font-mono text-[11.5px] text-muted-foreground">{inv.number}</span>
              </span>
              <span className="hidden text-muted-foreground tabular-nums sm:block">{dayShort(inv.date)}</span>
              <span className="text-right tabular-nums">{usd(subtotalOf(inv.lines) + taxOf(inv.lines))}</span>
              <span className="col-start-2 row-start-2 flex justify-end sm:col-start-auto sm:row-start-auto">
                <InvoiceBadge status={inv.status} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

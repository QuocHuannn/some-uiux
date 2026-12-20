"use client";
/**
 * UpgradeGate: the paywall moment. A locked feature opens a dialog that compares the current plan with the next one on
 * only the rows that matter, shows the price with a monthly or yearly switch, and upgrades in one press; then it says the
 * feature is ready. Members who cannot pay ask an admin instead. PlanLock is the small lock badge that marks a locked
 * control, and UpgradeCard is the dismissible inline upsell.
 *
 * Adapted from polarsource/polar (Apache-2.0, © 2023 Polar Software Inc) clients/apps/web/src/components/Upsell/PlanUpsell.tsx
 * @1149fe2. Modified by some-uiux: the inline upsell is rebuilt on kit tokens without the data hooks or analytics; the
 * gate dialog, the comparison rows, the admin request and the lock badge are new.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { SPRING, springEasing } from "@/lib/some-uiux/motion-utils";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type GateInterval = "month" | "year";
/** true: included, false: not included, text: a limit or a level. */
export type GateValue = boolean | string;

export interface GateRow {
  label: string;
  current: GateValue;
  next: GateValue;
  /** The row of the feature that opened the gate: tinted and marked. */
  highlight?: boolean;
}

export interface GatePlan {
  name: string;
  /** Price per interval in cents (per seat when `seats` is set). A plan with no year price has no switch. */
  price: { month: number; year?: number };
  /** Seats to price, shown as "8 seats". */
  seats?: number;
}

export type GateResult = { ok: true } | { ok: false; error: string };

/** An allowance that ran out (or nearly): shown as a meter when the gate opens on a limit rather than a feature. */
export interface GateUsage {
  used: number;
  limit: number;
  /** Plural noun for what is counted: "image credits", "seats". */
  unit: string;
  /** When the allowance refills, phrased to follow "They refill": "on June 1", "tomorrow". */
  resetsOn?: string;
  /** The next plan's allowance. After the upgrade the meter settles to `used` of it. */
  nextLimit?: number;
}

export const gateMoney = (cents: number, currency = "USD", locale = "en-US") =>
  new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(cents / 100);

/** What the next plan costs per interval, all seats included, in cents. */
export function gatePrice(plan: GatePlan, interval: GateInterval) {
  const unit = interval === "year" ? (plan.price.year ?? plan.price.month * 12) : plan.price.month;
  return unit * (plan.seats ?? 1);
}

const icon = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("flex-none", className)} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const LOCK = "M4.5 7.5h7v6h-7zM6 7.5V5.5a2 2 0 0 1 4 0v2";
const CHECK = "M3.5 8.5 6.5 11.5 12.5 4.5";
const X = "M4.5 4.5l7 7M11.5 4.5l-7 7";
const ALERT = "M8 2.25a5.75 5.75 0 1 0 0 11.5 5.75 5.75 0 0 0 0-11.5zM8 5v3.25M8 10.75v.25";
const METER = springEasing(SPRING.glide);
const count = (n: number) => n.toLocaleString("en-US");
const SPARK = "M8 2.5v3M8 10.5v3M2.5 8h3M10.5 8h3M4.2 4.2l1.6 1.6M10.2 10.2l1.6 1.6M11.8 4.2l-1.6 1.6M5.8 10.2l-1.6 1.6";

/* ── PlanLock ── */

export interface PlanLockProps {
  /** The plan the feature needs, e.g. "Team". */
  plan: string;
  /** Makes it a button that opens the gate. Without it the badge is only a label. */
  onClick?: () => void;
  /** Read by screen readers instead of "Needs the Team plan". */
  "aria-label"?: string;
  size?: "sm" | "md";
  className?: string;
}

/** A small lock badge with the plan's name, beside a locked control. */
export function PlanLock({ plan, onClick, "aria-label": label, size = "sm", className }: PlanLockProps) {
  const cls = cn(
    "inline-flex flex-none items-center gap-1 rounded-full font-medium whitespace-nowrap",
    "bg-[color:var(--su-accent,var(--color-indigo-500))]/12 text-[color:var(--su-accent,var(--color-indigo-700))] dark:text-[color:var(--su-accent,var(--color-indigo-300))]",
    size === "sm" ? "h-5 px-1.5 text-[11px]" : "h-6 px-2 text-[12px]",
    className,
  );
  const body = (
    <>
      {icon(LOCK, size === "sm" ? "size-2.5" : "size-3")}
      {plan}
    </>
  );
  if (!onClick)
    return (
      <span className={cls} aria-label={label ?? `Needs the ${plan} plan`} role="img">
        {body}
      </span>
    );
  return (
    <button type="button" onClick={onClick} aria-label={label ?? `Needs the ${plan} plan. Upgrade`} className={cn(cls, "cursor-pointer transition-colors duration-(--su-dur-fast) hover:bg-[color:var(--su-accent,var(--color-indigo-500))]/20 pointer-coarse:h-7", focusRing)}>
      {body}
    </button>
  );
}

/* ── UpgradeGate ── */

export interface UpgradeGateProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The locked feature that opened the gate. */
  feature: { name: string; description?: ReactNode };
  current: { name: string };
  next: GatePlan;
  /** Only the rows that matter for this feature; three to six read best. */
  rows: GateRow[];
  defaultInterval?: GateInterval;
  /** False for people who cannot change the plan: the main action asks an admin instead. Default true. */
  canUpgrade?: boolean;
  /** Upgrade pressed. Return { ok: false, error } or reject to show the error and keep the dialog. */
  onUpgrade: (o: { interval: GateInterval; total: number }) => Promise<GateResult> | GateResult;
  /** Ask pressed by someone who cannot upgrade, with their optional note. */
  onRequest?: (note: string) => Promise<GateResult> | GateResult;
  /** After a successful upgrade: the button that takes the person to the feature. */
  onContinue?: () => void;
  /** Link to the full plan comparison. */
  compareHref?: string;
  /** Under the price, e.g. which card pays and how proration works. */
  paymentNote?: ReactNode;
  currency?: string;
  locale?: string;
  /**
   * Opt in when the gate opens on a used-up allowance: a meter with what is used and the limit at the top, the title
   * "Out of <unit>" once it is reached, and after the upgrade the meter settling to the new limit.
   */
  usage?: GateUsage;
}

/** The allowance meter: the fill glides from `from` to its value once mounted (and to any new value); moved, not scaled, so the round cap keeps its shape. */
function GateMeter({ used, limit, unit, after, from = 0 }: { used: number; limit: number; unit: string; after: boolean; from?: number }) {
  const share = limit > 0 ? Math.min(1, Math.max(0, used / limit)) : 1;
  const out = !after && used >= limit;
  const [shown, setShown] = useState(from);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(share));
    return () => cancelAnimationFrame(raf);
  }, [share]);
  const left = Math.max(0, limit - used);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className={cn("flex min-w-0 items-center gap-1.5 font-medium", out ? "text-amber-700 dark:text-amber-400" : after ? "text-emerald-700 dark:text-emerald-400" : "text-foreground")}>
          {icon(out ? ALERT : CHECK, "size-3.5")}
          <span className="truncate">{out ? "Used up" : `${count(left)} still available`}</span>
        </span>
        <span className="flex-none text-[12.5px] text-muted-foreground tabular-nums">{`${count(used)} / ${count(limit)}`}</span>
      </div>
      <span
        role="meter"
        aria-label={`${unit} used`}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(used, limit)}
        aria-valuetext={`${count(used)} of ${count(limit)} ${unit} used`}
        className="block h-1.5 w-full overflow-hidden rounded-full bg-foreground/[0.08] forced-colors:border"
      >
        <span
          className={cn("block h-full w-full rounded-full transition-transform forced-color-adjust-none motion-reduce:transition-none", out ? "bg-amber-500 dark:bg-amber-400" : "bg-foreground")}
          style={{ transform: `translateX(${(shown - 1) * 100}%)`, transitionDuration: `${METER.ms}ms`, transitionTimingFunction: METER.css }}
        />
      </span>
    </div>
  );
}

function Value({ v, plan }: { v: GateValue; plan: string }) {
  if (typeof v === "string") return <span className="tabular-nums">{v}</span>;
  return v ? (
    <span className="inline-flex text-emerald-600 dark:text-emerald-400">
      {icon(CHECK)}
      <span className="sr-only">{`Included in ${plan}`}</span>
    </span>
  ) : (
    <span className="inline-flex text-muted-foreground">
      <span aria-hidden="true">–</span>
      <span className="sr-only">{`Not in ${plan}`}</span>
    </span>
  );
}

export function UpgradeGate({
  open,
  onOpenChange,
  feature,
  current,
  next,
  rows,
  defaultInterval = "month",
  canUpgrade = true,
  onUpgrade,
  onRequest,
  onContinue,
  compareHref,
  paymentNote,
  currency = "USD",
  locale = "en-US",
  usage,
}: UpgradeGateProps) {
  const uid = useId();
  const [interval, setCycle] = useState<GateInterval>(defaultInterval);
  const [phase, setPhase] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const doneRef = useRef<HTMLHeadingElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  // A fresh gate every time it opens, reset during render so the last result never flashes.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPhase("idle");
      setError(null);
      setNote("");
      setCycle(defaultInterval);
    }
  }
  useEffect(() => {
    if (phase === "done") doneRef.current?.focus();
  }, [phase]);

  const hasYear = next.price.year !== undefined;
  const total = gatePrice(next, interval);
  const per = interval === "year" ? "a year" : "a month";
  const saving = hasYear ? Math.round((1 - next.price.year! / (next.price.month * 12)) * 100) : 0;
  const busy = phase === "busy";
  const close = () => !busy && onOpenChange(false);

  const act = async () => {
    if (busy) return;
    setPhase("busy");
    setError(null);
    let r: GateResult;
    try {
      r = canUpgrade ? await onUpgrade({ interval, total }) : await (onRequest?.(note.trim()) ?? { ok: true as const });
    } catch {
      r = { ok: false, error: canUpgrade ? "The upgrade didn't go through. Nothing was charged; try again." : "Couldn't send the request. Try again." };
    }
    if (!alive.current) return;
    if (r.ok) setPhase("done");
    else {
      setError(r.error);
      setPhase("idle");
    }
  };

  if (phase === "done") {
    return (
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        size="md"
        sheet
        title={canUpgrade ? `You're on ${next.name}` : "Request sent"}
        footer={
          canUpgrade && onContinue ? (
            <>
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button
                data-autofocus
                onClick={() => {
                  onOpenChange(false);
                  onContinue();
                }}
              >
                {`Use ${feature.name}`}
              </Button>
            </>
          ) : (
            <Button onClick={() => onOpenChange(false)}>Done</Button>
          )
        }
      >
        <div className="flex items-start gap-3 pb-2">
          <span className="grid size-9 flex-none place-items-center rounded-full bg-emerald-500/12 text-emerald-700 motion-safe:animate-[su-pop_var(--su-dur-slow)_var(--su-ease-out)_both] dark:text-emerald-300">{icon(CHECK)}</span>
          <div className="min-w-0">
            <h3 ref={doneRef} tabIndex={-1} className="font-medium outline-none">
              {canUpgrade ? `You can use ${feature.name} now.` : `Your admins know you need ${feature.name}.`}
            </h3>
            <p className="mt-1 leading-relaxed text-muted-foreground">
              {canUpgrade
                ? `Everything in ${next.name} is on for your workspace now, at ${gateMoney(total, currency, locale)} ${per}.`
                : `We sent the request to the people who manage billing. You'll get an email when ${next.name} is on.`}
            </p>
          </div>
        </div>
        {usage && canUpgrade && (
          <div className="pt-2 pb-2">
            <GateMeter used={usage.used} limit={usage.nextLimit ?? usage.limit} unit={usage.unit} after from={usage.limit > 0 ? Math.min(1, usage.used / usage.limit) : 1} />
          </div>
        )}
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      size="md"
      sheet
      title={usage && usage.used >= usage.limit ? `Out of ${usage.unit}` : `Unlock ${feature.name} with ${next.name}`}
      description={feature.description ?? (usage?.resetsOn ? `They refill ${usage.resetsOn}, or ${next.name} raises the limit today.` : undefined)}
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          {compareHref && (
            <a href={compareHref} className={buttonClass("quiet", "sm", false, "mr-auto")}>
              Compare all plans
            </a>
          )}
          <Button variant="ghost" disabled={busy} onClick={close}>
            Not now
          </Button>
          <Button data-autofocus loading={busy} onClick={() => void act()}>
            {canUpgrade ? (busy ? "Upgrading" : `Upgrade to ${next.name}`) : busy ? "Sending" : "Ask an admin"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 pb-2">
        {usage && <GateMeter used={usage.used} limit={usage.limit} unit={usage.unit} after={false} />}
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[300px] border-separate border-spacing-0 text-[13px]">
            <caption className="sr-only">{`${current.name} compared with ${next.name}`}</caption>
            <thead>
              <tr className="text-[12px] text-muted-foreground">
                <th scope="col" className="border-b px-3 py-2 text-left font-medium">
                  <span className="sr-only">Feature</span>
                </th>
                <th scope="col" className="w-[28%] border-b px-3 py-2 text-left font-medium">
                  {current.name}
                  <span className="ml-1 font-normal">(now)</span>
                </th>
                <th scope="col" className="w-[28%] border-b bg-[color:var(--su-accent,var(--color-indigo-500))]/6 px-3 py-2 text-left font-medium text-foreground">
                  {next.name}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.label} className={cn(r.highlight && "bg-[color:var(--su-accent,var(--color-indigo-500))]/6")}>
                  <th scope="row" className={cn("px-3 py-2 text-left font-normal", i < rows.length - 1 && "border-b")}>
                    <span className="flex items-center gap-1.5">
                      {r.label}
                      {r.highlight && <span className="sr-only">(the feature you picked)</span>}
                      {r.highlight && <span aria-hidden="true" className="text-[color:var(--su-accent,var(--color-indigo-600))] dark:text-[color:var(--su-accent,var(--color-indigo-300))]">{icon(SPARK, "size-3.5")}</span>}
                    </span>
                  </th>
                  <td className={cn("px-3 py-2 text-muted-foreground", i < rows.length - 1 && "border-b")}>
                    <Value v={r.current} plan={current.name} />
                  </td>
                  <td className={cn("bg-[color:var(--su-accent,var(--color-indigo-500))]/6 px-3 py-2 font-medium", i < rows.length - 1 && "border-b")}>
                    <Value v={r.next} plan={next.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {canUpgrade ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <p className="flex items-baseline gap-1.5">
                <span className="text-xl font-semibold tracking-tight tabular-nums">{gateMoney(total, currency, locale)}</span>
                <span className="text-muted-foreground">{`${per}${next.seats ? ` for ${next.seats} ${next.seats === 1 ? "seat" : "seats"}` : ""}`}</span>
              </p>
              {hasYear && (
                <SegmentedControl
                  aria-label="Billing"
                  size="sm"
                  disabled={busy}
                  value={interval}
                  onValueChange={(v) => setCycle(v as GateInterval)}
                  options={[
                    { value: "month", label: "Monthly" },
                    { value: "year", label: saving > 0 ? `Yearly, −${saving}%` : "Yearly" },
                  ]}
                />
              )}
            </div>
            {paymentNote && <p className="text-[12.5px] leading-relaxed text-muted-foreground">{paymentNote}</p>}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <p className="text-[13px] text-muted-foreground">{`Only workspace admins can change the plan. Ask them to move to ${next.name}.`}</p>
            <label htmlFor={`${uid}-note`} className="sr-only">
              Note to your admins
            </label>
            <Textarea id={`${uid}-note`} rows={2} value={note} disabled={busy} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for your admins (optional)" />
          </div>
        )}

        {error && (
          <Alert tone="danger" title={canUpgrade ? "Upgrade failed" : "Request failed"}>
            {error}
          </Alert>
        )}
      </div>
    </Dialog>
  );
}

/* ── UpgradeCard ── */

export interface UpgradeCardProps {
  /** Short line above the title, e.g. "Lower your token price". */
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  plan: { name: string; description?: string; price: string; per?: string; features: string[] };
  /** The main button. Return { ok: false, error } to show an error under it. */
  onUpgrade: () => Promise<GateResult | void> | GateResult | void;
  compareHref?: string;
  /** Shows a close button; hide the card for good when it is pressed. */
  onDismiss?: () => void;
  className?: string;
}

/** An inline, dismissible upsell for a dashboard: why it pays off on one side, the plan on the other. */
export function UpgradeCard({ eyebrow, title, description, plan, onUpgrade, compareHref, onDismiss, className }: UpgradeCardProps) {
  const uid = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const go = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    let r: GateResult | void;
    try {
      r = await onUpgrade();
    } catch {
      r = { ok: false, error: "Couldn't start the upgrade. Try again." };
    }
    if (!alive.current) return;
    setBusy(false);
    if (r && !r.ok) setError(r.error);
  };

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container relative overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}>
      <div className="grid @2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex flex-col justify-between gap-5 p-5 pr-12 sm:p-6 sm:pr-14">
          <div className="flex flex-col gap-2">
            {eyebrow && <p className="text-[12.5px] font-medium text-[color:var(--su-accent,var(--color-indigo-700))] dark:text-[color:var(--su-accent,var(--color-indigo-300))]">{eyebrow}</p>}
            <h3 id={`${uid}-title`} className="text-lg font-semibold tracking-tight">
              {title}
            </h3>
            {description && <p className="text-[13.5px] leading-relaxed text-muted-foreground">{description}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button loading={busy} onClick={() => void go()}>
                {busy ? "Opening checkout" : `Upgrade to ${plan.name}`}
              </Button>
              {compareHref && (
                <a href={compareHref} className={buttonClass("ghost", "md")}>
                  Compare plans
                </a>
              )}
            </div>
            <p role="alert" className="text-[12.5px] text-red-600 empty:hidden dark:text-red-400">
              {error ?? ""}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-4 border-t bg-muted/30 p-5 sm:p-6 @2xl:border-t-0 @2xl:border-l">
          <div>
            <p className="text-[15px] font-semibold">{plan.name}</p>
            {plan.description && <p className="mt-0.5 text-[13px] text-muted-foreground">{plan.description}</p>}
          </div>
          <p className="flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tracking-tight tabular-nums">{plan.price}</span>
            {plan.per && <span className="text-[13px] text-muted-foreground">{plan.per}</span>}
          </p>
          {plan.features.length > 0 && (
            <ul className="flex flex-col gap-2 border-t pt-4 text-[13px]">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="mt-0.5 text-[color:var(--su-accent,var(--color-indigo-600))] dark:text-[color:var(--su-accent,var(--color-indigo-300))]">{icon(CHECK, "size-3.5")}</span>
                  {f}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {onDismiss && <Button variant="ghost" size="sm" aria-label="Dismiss" onClick={onDismiss} className="absolute top-3 right-3" icon={icon(X)} />}
    </section>
  );
}

export default UpgradeGate;

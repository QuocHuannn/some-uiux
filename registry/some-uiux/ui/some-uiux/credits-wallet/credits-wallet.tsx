"use client";
/**
 * CreditsWallet: prepaid AI credits for a workspace. The balance with how long it lasts and how much of it is expiring
 * grants, top-up packs with bonus tiers or a custom amount, auto-recharge below a threshold, the grants and when they
 * lapse, and a ledger of top-ups, usage and grants.
 *
 * Adapted from polarsource/polar (Apache-2.0, © 2023 Polar Software Inc)
 * clients/apps/web/src/components/{Wallet/WalletCard.tsx,CustomerPortal/CustomerPortalWallet.tsx} @1149fe2.
 * Modified by some-uiux: the wallet card is rebuilt on kit tokens; runway, grants, packs, auto-recharge and the ledger
 * are new.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn } from "@/lib/some-uiux/utils";
import {
  LEDGER_LABEL,
  creditsFor,
  daysUntil,
  formatCredits,
  liveGrants,
  runwayDays,
  shortDay,
  stamp,
  walletMoney,
  type AutoRecharge,
  type CreditGrant,
  type CreditPack,
  type LedgerEntry,
  type LedgerKind,
} from "./credits-wallet-utils";

export * from "./credits-wallet-utils";

export type WalletResult = { ok: true; message?: string } | { ok: false; error: string };
export type TopUp = { kind: "pack"; pack: CreditPack } | { kind: "custom"; price: number; credits: number };

export interface CreditsWalletProps {
  /** The workspace that owns the credits: a name and a two-letter monogram. */
  workspace: { name: string; mark?: string };
  /** Credits available now. */
  balance: number;
  /** Average credits spent a day (last 7 days works well); drives "about N days left". */
  dailyBurn?: number;
  grants?: CreditGrant[];
  /** Newest first. */
  ledger: LedgerEntry[];
  packs: CreditPack[];
  autoRecharge?: AutoRecharge;
  /** Today (ISO), for expiry counts, so server and browser agree. */
  today: string;
  /** Custom top-up range in cents. Omit to offer packs only. */
  custom?: { min: number; max: number };
  /** Who pays, e.g. "Card ending 4242". */
  paymentMethod?: string;
  /** Cents one credit is worth. Default 1. */
  centsPerCredit?: number;
  /** A grant expiring within this many days is flagged. Default 14. */
  expiryWarningDays?: number;
  currency?: string;
  locale?: string;
  /** Buy pressed. Add the entry and the balance yourself when it settles. */
  onTopUp: (topUp: TopUp) => Promise<WalletResult> | WalletResult;
  /** Save pressed on the auto-recharge settings. */
  onAutoRechargeChange?: (next: AutoRecharge) => Promise<WalletResult> | WalletResult;
  /** How many ledger rows show before "Show all". Default 6. */
  ledgerRows?: number;
  className?: string;
}

const FILTERS: { value: string; label: string; kinds: LedgerKind[] }[] = [
  { value: "all", label: "All", kinds: ["topup", "auto", "usage", "grant", "expiry", "refund"] },
  { value: "in", label: "Top-ups", kinds: ["topup", "auto", "refund"] },
  { value: "usage", label: "Usage", kinds: ["usage"] },
  { value: "grants", label: "Grants", kinds: ["grant", "expiry"] },
];

async function settle(p: Promise<WalletResult> | WalletResult, fallback: string): Promise<WalletResult> {
  try {
    return await p;
  } catch {
    return { ok: false, error: fallback };
  }
}

export function CreditsWallet({
  workspace,
  balance,
  dailyBurn,
  grants = [],
  ledger,
  packs,
  autoRecharge,
  today,
  custom,
  paymentMethod,
  centsPerCredit = 1,
  expiryWarningDays = 14,
  currency = "USD",
  locale = "en-US",
  onTopUp,
  onAutoRechargeChange,
  ledgerRows = 6,
  className,
}: CreditsWalletProps) {
  const uid = useId();
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  const c = (n: number) => formatCredits(n, locale);
  const usd = (cents: number) => walletMoney(cents, currency, locale);

  const live = liveGrants(grants, today);
  const granted = Math.min(balance, live.reduce((s, g) => s + g.remaining, 0));
  const purchased = Math.max(0, balance - granted);
  const runway = runwayDays(balance, dailyBurn);
  const low = autoRecharge && !autoRecharge.enabled && balance > 0 && balance < autoRecharge.threshold;
  const soon = live.filter((g) => daysUntil(g.expiresAt, today) <= expiryWarningDays);

  /* ── Top-up ── */
  const popular = packs.find((p) => p.popular) ?? packs[0];
  const [picked, setChoice] = useState<string | null>(null);
  // The popular one is picked once the packs are there, which can be after mount, and stays when they change.
  if (picked === null && popular?.popular) setChoice(popular.id);
  const choice = picked === "custom" || packs.some((p) => p.id === picked) ? picked! : (popular?.id ?? "custom");
  const [amount, setAmount] = useState<number | null>(custom ? Math.max(custom.min, 5000) / 100 : null);
  const [buying, setBuying] = useState(false);
  const [buyMsg, setBuyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const pack = packs.find((p) => p.id === choice);
  const customCents = amount === null ? 0 : Math.round(amount * 100);
  const customBad = choice === "custom" && (!custom || customCents < custom.min || customCents > custom.max);
  const buyCredits = pack ? pack.credits + (pack.bonus ?? 0) : creditsFor(customCents, packs);
  const buyPrice = pack ? pack.price : customCents;

  const buy = async () => {
    if (buying || customBad) return;
    setBuying(true);
    setBuyMsg(null);
    const r = await settle(onTopUp(pack ? { kind: "pack", pack } : { kind: "custom", price: customCents, credits: buyCredits }), "The payment didn't go through. Nothing was charged.");
    if (!alive.current) return;
    setBuying(false);
    setBuyMsg(r.ok ? { ok: true, text: r.message ?? `Added ${c(buyCredits)} credits for ${usd(buyPrice)}.` } : { ok: false, text: r.error });
  };

  /* ── Auto-recharge ── */
  const [edited, setAuto] = useState<AutoRecharge>();
  const auto = edited ?? autoRecharge;
  const [saving, setSaving] = useState(false);
  const [autoMsg, setAutoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = !!auto && !!autoRecharge && (auto.enabled !== autoRecharge.enabled || auto.threshold !== autoRecharge.threshold || auto.packId !== autoRecharge.packId);
  // An empty field is never saved, even with auto-recharge off; turning it off restores the last saved threshold.
  const thresholdBad = !!auto && (!Number.isFinite(auto.threshold) || (auto.enabled && auto.threshold < 100));
  const saveAuto = async () => {
    if (!auto || saving || thresholdBad || !onAutoRechargeChange) return;
    setSaving(true);
    setAutoMsg(null);
    const r = await settle(onAutoRechargeChange(auto), "Couldn't save. Your settings are unchanged.");
    if (!alive.current) return;
    setSaving(false);
    setAutoMsg(r.ok ? { ok: true, text: r.message ?? (auto.enabled ? "Auto-recharge is on." : "Auto-recharge is off.") } : { ok: false, text: r.error });
  };
  const autoPack = packs.find((p) => p.id === auto?.packId);

  /* ── Ledger ── */
  const [filter, setFilter] = useState("all");
  const [all, setAll] = useState(false);
  const kinds = FILTERS.find((f) => f.value === filter)!.kinds;
  const rows = ledger.filter((e) => kinds.includes(e.kind));
  const shown = all ? rows : rows.slice(0, ledgerRows);

  const section = "rounded-2xl border bg-card text-card-foreground";
  const head = (id: string, title: string, sub?: ReactNode, right?: ReactNode, wrap = true) => (
    <div className={cn("flex items-start justify-between gap-x-3 gap-y-2", wrap && "flex-wrap")}>
      <div className="min-w-0">
        <h3 id={id} className="text-[15px] font-semibold">
          {title}
        </h3>
        {sub && <p className="mt-0.5 text-[13px] text-muted-foreground">{sub}</p>}
      </div>
      {right}
    </div>
  );

  return (
    <div className={cn("@container flex flex-col gap-4", className)}>
      {balance <= 0 ? (
        <Alert tone="danger" title="Out of credits">
          {"Runs and API calls are paused until you top up. Nothing is lost; queued runs start again on their own."}
        </Alert>
      ) : low ? (
        <Alert tone="warning" title="Balance is low">
          {`${c(balance)} credits left${runway !== null ? `, about ${runway === 1 ? "1 day" : `${runway} days`} at this pace` : ""}. Top up or turn on auto-recharge so runs don't stop.`}
        </Alert>
      ) : null}

      <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* ── Balance ── */}
        <section aria-labelledby={`${uid}-bal`} className={cn(section, "flex flex-col gap-6 p-5 sm:p-6")}>
          <div className="flex items-center justify-between gap-3">
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-[10px] border bg-muted/50 text-[13px] font-semibold tracking-tight">
              {workspace.mark ?? workspace.name.slice(0, 2).toUpperCase()}
            </span>
            {runway !== null && balance > 0 && (
              <Badge tone={runway <= 3 ? "danger" : runway <= 7 ? "warning" : "neutral"} size="md">
                {`About ${runway === 1 ? "1 day" : `${runway} days`} left`}
              </Badge>
            )}
          </div>
          <div>
            <h3 id={`${uid}-bal`} className="text-[12.5px] font-medium text-muted-foreground">
              Available balance
            </h3>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="text-4xl font-semibold tracking-tight">
                <AnimatedNumber value={balance} locale={locale} format={{ maximumFractionDigits: 0 }} />
              </span>
              <span className="text-[13px] text-muted-foreground">{`credits ≈ ${usd(balance * centsPerCredit)}`}</span>
            </p>
            {dailyBurn ? <p className="mt-1 text-[12.5px] text-muted-foreground">{`Spending about ${c(dailyBurn)} credits a day over the last 7 days.`}</p> : null}
          </div>
          {balance > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className="h-full bg-foreground/80" style={{ width: `${(purchased / balance) * 100}%` }} />
                <span className="h-full bg-[color:var(--su-accent,var(--color-indigo-500))]" style={{ width: `${(granted / balance) * 100}%` }} />
              </div>
              <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[12.5px]">
                <div className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full bg-foreground/80" />
                  <dt className="text-muted-foreground">Purchased</dt>
                  <dd className="tabular-nums">{c(purchased)}</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full bg-[color:var(--su-accent,var(--color-indigo-500))]" />
                  <dt className="text-muted-foreground">Grants</dt>
                  <dd className="tabular-nums">{c(granted)}</dd>
                </div>
              </dl>
            </div>
          )}
          <dl className="flex flex-col gap-2 text-[12.5px]">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Lasts until about</dt>
              <dd className="tabular-nums">{runway !== null && balance > 0 ? shortDay(new Date(Date.parse(today) + runway * 86_400_000).toISOString(), locale) : "—"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Next to expire</dt>
              <dd className="text-right tabular-nums">{live[0] ? `${c(live[0].remaining)} on ${shortDay(live[0].expiresAt, locale)}` : "Nothing"}</dd>
            </div>
            {autoRecharge && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Auto-recharge</dt>
                <dd className="text-right tabular-nums">{autoRecharge.enabled ? `On, below ${c(autoRecharge.threshold)}` : "Off"}</dd>
              </div>
            )}
          </dl>
          <div className="mt-auto flex items-end justify-between gap-3 border-t pt-4 text-[12.5px]">
            <div className="min-w-0">
              <p className="text-muted-foreground">Workspace</p>
              <p className="truncate font-medium">{workspace.name}</p>
            </div>
            <div className="text-right">
              <p className="text-muted-foreground">Currency</p>
              <p className="font-medium">{currency.toUpperCase()}</p>
            </div>
          </div>
        </section>

        {/* ── Top up ── */}
        <section aria-labelledby={`${uid}-top`} className={cn(section, "flex flex-col gap-4 p-5 sm:p-6")}>
          {head(`${uid}-top`, "Top up", paymentMethod ? `Charged to ${paymentMethod}. Credits never expire.` : "Bought credits never expire.")}
          <RadioGroup
            aria-label="Credit pack"
            variant="card"
            value={choice}
            disabled={buying}
            onValueChange={(v) => {
              setChoice(v);
              setBuyMsg(null);
            }}
            options={[
              ...packs.map((p) => ({
                value: p.id,
                label: (
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="tabular-nums">{`${c(p.credits + (p.bonus ?? 0))} credits`}</span>
                    {p.bonus ? (
                      <Badge tone="success" variant="outline" size="sm">
                        {`+${Math.round((p.bonus / p.credits) * 100)}% bonus`}
                      </Badge>
                    ) : null}
                    {p.popular && (
                      <Badge tone="accent" variant="outline" size="sm">
                        Most picked
                      </Badge>
                    )}
                  </span>
                ),
                description: <span className="tabular-nums">{p.bonus ? `${usd(p.price)} · ${c(p.credits)} + ${c(p.bonus)} free` : usd(p.price)}</span>,
              })),
              ...(custom ? [{ value: "custom", label: "Custom amount", description: `${usd(custom.min)} to ${usd(custom.max)}, no bonus` }] : []),
            ]}
          />
          {choice === "custom" && custom && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-amount`} className="text-[13px] font-medium">
                Amount
              </label>
              <NumberField
                id={`${uid}-amount`}
                value={amount}
                onValueChange={setAmount}
                min={custom.min / 100}
                max={custom.max / 100}
                step={5}
                largeStep={50}
                disabled={buying}
                prefix="$"
                invalid={customBad}
                aria-describedby={`${uid}-amount-hint`}
                className="w-44"
              />
              <p id={`${uid}-amount-hint`} className={cn("text-xs", customBad ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                {customBad ? `Enter ${usd(custom.min)} to ${usd(custom.max)}.` : `${c(buyCredits)} credits.`}
              </p>
            </div>
          )}
          <div className="mt-auto flex flex-col gap-2">
            <Button size="lg" className="w-full" loading={buying} disabled={customBad} onClick={() => void buy()}>
              {buying ? "Buying" : `Buy ${c(buyCredits)} credits for ${usd(buyPrice)}`}
            </Button>
            <p aria-live="polite" className={cn("min-h-[1lh] text-[12.5px]", buyMsg && !buyMsg.ok ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
              {buyMsg?.text ?? ""}
            </p>
          </div>
        </section>
      </div>

      {/* ── Auto-recharge ── */}
      {auto && (
        <section aria-labelledby={`${uid}-auto`} className={cn(section, "flex flex-col gap-4 p-5 sm:p-6")}>
          {head(
            `${uid}-auto`,
            "Auto-recharge",
            auto.enabled && autoPack ? `Buys ${c(autoPack.credits + (autoPack.bonus ?? 0))} credits for ${usd(autoPack.price)} when the balance drops below ${c(auto.threshold)}.` : "Top up on its own so long runs never stop halfway.",
            <Switch
              aria-label="Auto-recharge"
              checked={auto.enabled}
              disabled={saving}
              onCheckedChange={(on) => {
                setAuto({ ...auto, enabled: on, threshold: !on && !Number.isFinite(auto.threshold) ? (autoRecharge?.threshold ?? auto.threshold) : auto.threshold });
                setAutoMsg(null);
              }}
            />,
            false,
          )}
          {auto.enabled && (
            <div className="grid gap-3 @lg:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${uid}-threshold`} className="text-[13px] font-medium">
                  When the balance drops below
                </label>
                <NumberField
                  id={`${uid}-threshold`}
                  value={auto.threshold}
                  onValueChange={(v) => {
                    setAuto({ ...auto, threshold: v ?? NaN });
                    setAutoMsg(null);
                  }}
                  min={100}
                  max={1_000_000}
                  step={500}
                  largeStep={5000}
                  disabled={saving}
                  suffix="credits"
                  invalid={thresholdBad}
                  aria-describedby={`${uid}-threshold-hint`}
                />
                <p id={`${uid}-threshold-hint`} className={cn("text-xs", thresholdBad ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                  {thresholdBad ? "Enter 100 credits or more." : runwayDays(auto.threshold, dailyBurn) !== null ? `About ${runwayDays(auto.threshold, dailyBurn)} days of use at this pace.` : " "}
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${uid}-pack`} className="text-[13px] font-medium">
                  Buy
                </label>
                <Select
                  id={`${uid}-pack`}
                  disabled={saving}
                  value={auto.packId}
                  onChange={(e) => {
                    setAuto({ ...auto, packId: e.target.value });
                    setAutoMsg(null);
                  }}
                  options={packs.map((p) => ({ value: p.id, label: `${c(p.credits + (p.bonus ?? 0))} credits for ${usd(p.price)}` }))}
                />
              </div>
            </div>
          )}
          {(dirty || autoMsg) && (
            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 border-t pt-4">
              <p aria-live="polite" className={cn("mr-auto text-[12.5px]", autoMsg && !autoMsg.ok ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                {autoMsg?.text ?? (dirty ? "Unsaved changes" : "")}
              </p>
              {dirty && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={saving}
                    onClick={() => {
                      setAuto(autoRecharge);
                      setAutoMsg(null);
                    }}
                  >
                    Discard
                  </Button>
                  <Button size="sm" loading={saving} disabled={thresholdBad} onClick={() => void saveAuto()}>
                    Save
                  </Button>
                </>
              )}
            </div>
          )}
        </section>
      )}

      {/* ── Grants ── */}
      {live.length > 0 && (
        <section aria-labelledby={`${uid}-grants`} className={cn(section, "flex flex-col gap-3 p-5 sm:p-6")}>
          {head(`${uid}-grants`, "Grants", "Spent before purchased credits, soonest expiry first.")}
          <ul className="flex flex-col divide-y rounded-xl border">
            {live.map((g) => {
              const days = daysUntil(g.expiresAt, today);
              const warn = days <= expiryWarningDays;
              return (
                <li key={g.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3.5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium">{g.label}</p>
                    <p className="text-[12.5px] text-muted-foreground tabular-nums">{`${c(g.remaining)} of ${c(g.amount)} left · expires ${shortDay(g.expiresAt, locale)}`}</p>
                  </div>
                  <Badge tone={warn ? "warning" : "neutral"} size="sm">
                    {days === 1 ? "Expires tomorrow" : `Expires in ${days} days`}
                  </Badge>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <span className={cn("block h-full rounded-full", warn ? "bg-amber-500" : "bg-[color:var(--su-accent,var(--color-indigo-500))]")} style={{ width: `${(g.remaining / g.amount) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          {soon.length > 0 && <p className="text-[12.5px] text-muted-foreground">{`${c(soon.reduce((s, g) => s + g.remaining, 0))} credits expire within ${expiryWarningDays} days; usage spends them first.`}</p>}
        </section>
      )}

      {/* ── Ledger ── */}
      <section aria-labelledby={`${uid}-ledger`} className={cn(section, "flex min-w-0 flex-col gap-3 py-5 sm:py-6")}>
        <div className="px-5 sm:px-6">
          {head(
            `${uid}-ledger`,
            "Activity",
            undefined,
            <SegmentedControl
              aria-label="Show"
              size="sm"
              value={filter}
              onValueChange={(v) => {
                setFilter(v);
                setAll(false);
              }}
              options={FILTERS.map((f) => ({ value: f.value, label: f.label }))}
            />,
          )}
        </div>
        {rows.length === 0 ? (
          <p className="mx-5 rounded-xl border border-dashed px-4 py-6 text-center text-[13px] text-muted-foreground sm:mx-6">Nothing of this kind yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-separate border-spacing-0 text-[13px]">
              <caption className="sr-only">{`Credit activity, newest first, ${rows.length} entries`}</caption>
              <thead>
                <tr className="text-[12px] text-muted-foreground">
                  <th scope="col" className="border-b py-2 pr-3 pl-5 text-left font-medium sm:pl-6">
                    When
                  </th>
                  <th scope="col" className="border-b px-3 py-2 text-left font-medium">
                    What
                  </th>
                  <th scope="col" className="border-b px-3 py-2 text-right font-medium">
                    Credits
                  </th>
                  <th scope="col" className="border-b py-2 pr-5 pl-3 text-right font-medium sm:pr-6">
                    Balance
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((e, i) => {
                  const last = i === shown.length - 1;
                  return (
                    <tr key={e.id}>
                      <td className={cn("py-2.5 pr-3 pl-5 whitespace-nowrap text-muted-foreground tabular-nums sm:pl-6", !last && "border-b")}>{stamp(e.at, locale)}</td>
                      <td className={cn("px-3 py-2.5", !last && "border-b")}>
                        <span className="flex items-center gap-2">
                          <Badge tone={e.kind === "usage" ? "neutral" : e.kind === "expiry" ? "warning" : e.kind === "grant" ? "accent" : "success"} size="sm">
                            {LEDGER_LABEL[e.kind]}
                          </Badge>
                          <span className="whitespace-nowrap">{e.description}</span>
                        </span>
                      </td>
                      <td className={cn("px-3 py-2.5 text-right whitespace-nowrap tabular-nums", e.amount > 0 ? "text-emerald-700 dark:text-emerald-300" : "", !last && "border-b")}>
                        {`${e.amount > 0 ? "+" : "−"}${c(Math.abs(e.amount))}`}
                      </td>
                      <td className={cn("py-2.5 pr-5 pl-3 text-right whitespace-nowrap text-muted-foreground tabular-nums sm:pr-6", !last && "border-b")}>{c(e.balance)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > ledgerRows && (
          <div className="px-5 sm:px-6">
            <Button variant="ghost" size="sm" className="-ml-3" aria-expanded={all} onClick={() => setAll((a) => !a)}>
              {all ? "Show fewer" : `Show all ${rows.length}`}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

export default CreditsWallet;

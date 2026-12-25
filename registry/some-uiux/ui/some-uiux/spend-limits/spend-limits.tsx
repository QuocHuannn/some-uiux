"use client";
/** @registry name="spend-limits" type="ui" title="Spend Limits" description="Budget guardrails for AI spend: a monthly limit that stops new requests or only notifies, alert thresholds sent to email or a webhook, per-project limits, and the screen you see once the limit is hit, with a way to raise or remove it and decide what happens to the requests that queued." */
/**
 * SpendLimits: the month's spend against its limit, the limit itself (hard stop, notify only or none), alerts at
 * thresholds of it, per-project limits, and a resolve panel once a hard limit is reached. Changes are drafts until Save.
 *
 * Adapted from triggerdotdev/trigger.dev (Apache-2.0, © 2023 Trigger.dev) apps/webapp/app/components/billing/
 * {BillingLimitConfigSection.tsx,BillingAlertsSection.tsx,BillingLimitRecoveryPanel.tsx,UsageBar.tsx} @0df2f58.
 * Modified by some-uiux: rewritten on kit parts, notify-only mode, webhook channel, per-project limits, alerts carried
 * across mode changes instead of reset, a forecast on the usage bar.
 */
import { useId, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Input } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { TagsInput } from "@/components/ui/some-uiux/tags-input/tags-input";
import { cn } from "@/lib/some-uiux/utils";
import {
  MAX_ALERTS,
  configsEqual,
  convertAlerts,
  currencySymbol,
  emailError,
  isPercentMode,
  money,
  percentToAmount,
  share,
  suggestedLimit,
  validateConfig,
  type ProjectSpend,
  type SpendLimitConfig,
  type SpendLimitMode,
  type SpendLimitResolution,
} from "./spend-limits-utils";

export * from "./spend-limits-utils";

export interface SpendLimitsProps {
  /** Spend so far this period. */
  spend: number;
  /** The saved settings at first. */
  defaultConfig: SpendLimitConfig;
  /** Spend expected by the end of the period; drawn as a hatched band after the spend. */
  forecast?: number;
  /** The period, e.g. "December 2026". */
  periodLabel?: string;
  /** When the period starts over, e.g. "Jan 1". */
  resetsOn?: string;
  /** Per-project spend and limits. Leave out to hide the section. */
  projects?: ProjectSpend[];
  /** With a hard limit reached: requests waiting since it was hit. */
  queued?: number;
  /** With a hard limit reached: when it was hit, as text ("Dec 9, 14:02 UTC"). */
  reachedAt?: string;
  /** Save pressed with a valid draft. Throw (or reject) to keep the draft and show the message. */
  onSave?: (config: SpendLimitConfig, projects: ProjectSpend[]) => void | Promise<void>;
  /** Resolve pressed in the limit-reached panel. Throw to show the message. */
  onResolve?: (resolution: SpendLimitResolution) => void | Promise<void>;
  /** ISO 4217 code. Default "USD". */
  currency?: string;
  /** Locale for money. Default "en-US", so the server and the browser agree. */
  locale?: string;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const PLUS = "M8 3.5v9M3.5 8h9";
const TRASH = "M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5";
const WARN = "M8 2.5 14 13H2L8 2.5zM8 6.5v3M8 11.5h.01";
const STOP = "M5.5 2.5h5l3 3v5l-3 3h-5l-3-3v-5l3-3zM6 8h4";

const MODES: { value: SpendLimitMode; label: string; description: string }[] = [
  { value: "hard", label: "Stop at the limit", description: "New requests are refused once spend reaches the limit." },
  { value: "notify", label: "Notify only", description: "Alerts go out at each threshold; requests keep running." },
  { value: "none", label: "No limit", description: "Spend is not capped. Alerts can still go out at amounts you pick." },
];

const SECTION = "border-t px-4 py-4 sm:px-5";
const H3 = "text-[13.5px] font-semibold";
const MUTED = "text-[12.5px] leading-relaxed text-muted-foreground";
const ERROR = "text-[12.5px] text-red-600 dark:text-red-400";

function UsageBar({ spend, limit, forecast, alerts, fmt }: { spend: number; limit: number | null; forecast?: number; alerts: number[]; fmt: (n: number) => string }) {
  // Room after the largest mark so the bar never ends flush with it.
  const max = Math.max(limit ?? 0, spend, forecast ?? 0, 1) * 1.1;
  const over = limit != null && spend >= limit;
  const near = limit != null && !over && spend >= limit * 0.8;
  const limitAt = limit != null ? share(limit, max) : null;
  return (
    <div aria-hidden="true" className="pt-1">
      <div className="relative h-2.5 rounded-full bg-muted">
        {forecast != null && forecast > spend && (
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--foreground)_22%,transparent)_0_2px,transparent_2px_5px)]"
            style={{ width: `${share(forecast, max)}%` }}
          />
        )}
        <div
          className={cn("absolute inset-y-0 left-0 rounded-full", over ? "bg-red-500 dark:bg-red-400" : near ? "bg-amber-500 dark:bg-amber-400" : "bg-[color:var(--su-accent,var(--primary))]")}
          style={{ width: `${share(spend, max)}%` }}
        />
        {limit != null &&
          alerts.map((pct) => (
            <span key={pct} className="absolute -top-0.5 -bottom-0.5 w-px bg-foreground/35" style={{ left: `${share(percentToAmount(pct, limit), max)}%` }} />
          ))}
        {limitAt != null && <span className="absolute -top-1.5 -bottom-1.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${limitAt}%` }} />}
      </div>
      <div className="relative mt-1.5 h-4 text-[12px] text-muted-foreground">
        {limitAt != null && (
          <span className={cn("absolute top-0 whitespace-nowrap tabular-nums", limitAt > 70 ? "-translate-x-full pr-1" : "pl-1")} style={{ left: `${limitAt}%` }}>
            Limit {fmt(limit!)}
          </span>
        )}
      </div>
    </div>
  );
}

/** Spend against a monthly limit, with the limit, alerts, project limits and the limit-reached panel. */
export function SpendLimits({
  spend,
  defaultConfig,
  forecast,
  periodLabel,
  resetsOn,
  projects: projectsProp,
  queued = 0,
  reachedAt,
  onSave,
  onResolve,
  currency = "USD",
  locale = "en-US",
  title = "Spend limits",
  description = "Cap what the workspace can spend on model calls in a month, and hear about it before it gets there.",
  className,
}: SpendLimitsProps) {
  const uid = useId();
  const fmt = (n: number) => money(n, currency, locale);
  const sym = currencySymbol(currency, locale);
  const [saved, setSaved] = useState(defaultConfig);
  const [draft, setDraft] = useState(defaultConfig);
  const [savedProjects, setSavedProjects] = useState<ProjectSpend[]>(projectsProp ?? []);
  const [projects, setProjects] = useState<ProjectSpend[]>(projectsProp ?? []);
  // Projects that come after mount, or whose spend moves, show at once; a limit being edited here stays.
  const projectsKey = JSON.stringify(projectsProp ?? []);
  const [seenProjects, setSeenProjects] = useState(projectsKey);
  if (seenProjects !== projectsKey) {
    setSeenProjects(projectsKey);
    const before: ProjectSpend[] = JSON.parse(seenProjects);
    // A limit that did not change outside is the one saved here, not the old one an update may still carry.
    const now = (projectsProp ?? []).map((p) => {
      const here = savedProjects.find((q) => q.id === p.id);
      return here && before.find((q) => q.id === p.id)?.limit === p.limit ? { ...p, limit: here.limit } : p;
    });
    setSavedProjects(now);
    setProjects(
      now.map((p) => {
        const mine = projects.find((q) => q.id === p.id);
        return mine && mine.limit !== savedProjects.find((q) => q.id === p.id)?.limit ? { ...p, limit: mine.limit } : p;
      }),
    );
  }
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  const [action, setAction] = useState<"raise" | "remove">("raise");
  const [raised, setRaiseTo] = useState<number | null>();
  const raiseTo = raised === undefined ? suggestedLimit(spend, defaultConfig.amount) : raised;
  const [queuedChoice, setQueuedChoice] = useState<"run" | "drop">("run");
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const errors = useMemo(() => validateConfig(draft), [draft]);
  const projectsDirty = projects.some((p, i) => p.limit !== savedProjects[i]?.limit);
  const dirty = !configsEqual(draft, saved) || projectsDirty;
  const projectErrors = projects.map((p) => (p.limit != null && p.limit <= 0 ? "Above zero, or empty for none." : undefined));
  const canSave = errors.ok && projectErrors.every((e) => !e);

  const savedLimit = saved.mode === "none" ? null : saved.amount;
  const reached = saved.mode === "hard" && savedLimit != null && spend >= savedLimit;
  const percent = savedLimit ? Math.round((spend / savedLimit) * 100) : null;
  const draftLimit = draft.mode === "none" ? null : draft.amount;

  const patch = (next: Partial<SpendLimitConfig>) => setDraft((d) => ({ ...d, ...next }));
  const setMode = (mode: SpendLimitMode) =>
    setDraft((d) => ({ ...d, mode, amount: mode !== "none" && d.amount == null ? (saved.amount ?? suggestedLimit(spend, null)) : d.amount, alerts: convertAlerts(d.alerts, d.mode, mode, d.amount ?? saved.amount) }));
  const setAlert = (i: number, v: number | null) => patch({ alerts: draft.alerts.map((a, j) => (j === i ? (v ?? 0) : a)) });
  const addAlert = () => {
    const pct = isPercentMode(draft.mode);
    const top = draft.alerts.length ? Math.max(...draft.alerts) : 0;
    let next = pct ? Math.min(100, top ? top + 10 : 50) : top ? Math.round(top * 2) : Math.max(50, Math.round(spend / 50) * 50 || 100);
    // A percent list that already ends at 100: the highest free step of 5 below it.
    while (pct && next > 0 && draft.alerts.includes(next)) next -= 5;
    patch({ alerts: [...draft.alerts, next] });
  };

  const discard = () => {
    setDraft(saved);
    setProjects(savedProjects);
    setSaveError(null);
    setShowErrors(false);
    setStatus("");
  };

  const save = async () => {
    if (!canSave) {
      setShowErrors(true);
      setStatus("Fix the highlighted fields to save.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const clean = { ...draft, alerts: [...draft.alerts].sort((a, b) => a - b), webhook: draft.webhook.trim() };
      await onSave?.(clean, projects);
      setSaved(clean);
      setDraft(clean);
      // Only the limits: the spend may have moved while it was saving.
      setSavedProjects((now) => now.map((p) => ({ ...p, limit: (projects.find((q) => q.id === p.id) ?? p).limit })));
      setShowErrors(false);
      setStatus("Spend limits saved.");
      if (clean.amount != null) setRaiseTo(suggestedLimit(spend, clean.amount));
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const resolve = async () => {
    if (action === "raise" && !(raiseTo != null && raiseTo > spend)) {
      setResolveError(`Pick a limit above what is spent, ${fmt(spend)}.`);
      return;
    }
    setResolving(true);
    setResolveError(null);
    try {
      await onResolve?.({ action, amount: action === "raise" ? raiseTo! : undefined, queued: queuedChoice });
      const next: SpendLimitConfig =
        action === "raise"
          ? { ...saved, amount: raiseTo }
          : { ...saved, mode: "none", alerts: convertAlerts(saved.alerts, saved.mode, "none", saved.amount) };
      setSaved(next);
      // Only the limit changed on the server: unsaved edits to alerts, channels and projects stay in the draft.
      setDraft((d) => (action === "raise" ? { ...d, amount: raiseTo } : { ...d, mode: "none", alerts: convertAlerts(d.alerts, d.mode, "none", d.amount) }));
      const runs = queued > 0 ? ` ${queued.toLocaleString(locale)} queued ${queued === 1 ? "request" : "requests"} ${queuedChoice === "run" ? "are running again" : "were dropped"}.` : "";
      setStatus(action === "raise" ? `Limit raised to ${fmt(raiseTo!)}.${runs}` : `Limit removed.${runs}`);
    } catch (e) {
      setResolveError(e instanceof Error ? e.message : "Could not resolve. Try again.");
    } finally {
      setResolving(false);
    }
  };

  const pctMode = isPercentMode(draft.mode);
  const err = (msg?: string) => (showErrors ? msg : undefined);
  const amountErr = err(errors.amount);

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container relative flex flex-col rounded-2xl border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {periodLabel && <span className="mt-0.5 shrink-0 rounded-md bg-muted px-2 py-0.5 text-[12px] font-medium text-muted-foreground">{periodLabel}</span>}
      </header>

      <div className="px-4 pt-4 pb-4 sm:px-5">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[24px] leading-8 font-semibold tracking-tight tabular-nums">{fmt(spend)}</span>
          <span className="text-[13px] text-muted-foreground tabular-nums">
            {savedLimit != null ? `of ${fmt(savedLimit)} · ${percent}%` : "spent, no limit"}
            {resetsOn ? ` · resets ${resetsOn}` : ""}
          </span>
        </p>
        <UsageBar spend={spend} limit={savedLimit} forecast={forecast} alerts={isPercentMode(saved.mode) ? saved.alerts : []} fmt={fmt} />
        {forecast != null && (
          <p className={cn("text-[12.5px]", savedLimit != null && forecast > savedLimit && !reached ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
            <span aria-hidden="true" className="mr-1.5 inline-block size-2.5 rounded-[3px] bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--foreground)_40%,transparent)_0_2px,transparent_2px_4px)] align-[-1px]" />
            Forecast {fmt(forecast)} by the end of the month
            {savedLimit != null && forecast > savedLimit && !reached ? `, ${fmt(forecast - savedLimit)} over the limit.` : "."}
          </p>
        )}
      </div>

      {reached && (
        <div role="region" aria-labelledby={`${uid}-reached`} className="mx-4 mb-4 rounded-xl border border-red-500/30 bg-red-500/[0.06] p-4 sm:mx-5">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 text-red-600 dark:text-red-400">{glyph(STOP)}</span>
            <div className="min-w-0">
              <h3 id={`${uid}-reached`} className={H3}>
                Spend limit reached
              </h3>
              <p className="mt-0.5 text-[13px] leading-relaxed text-foreground/80">
                New requests are refused{reachedAt ? ` since ${reachedAt}` : ""}.
                {queued > 0 ? ` ${queued.toLocaleString(locale)} ${queued === 1 ? "request is" : "requests are"} waiting in the queue.` : ""}
              </p>
            </div>
          </div>
          <div className="mt-3 grid gap-4 @[34rem]:grid-cols-2 @[34rem]:pl-[26px]">
            <div className="flex flex-col gap-2">
              <RadioGroup
                legend="Resolve it by"
                size="sm"
                value={action}
                onValueChange={(v) => setAction(v as "raise" | "remove")}
                options={[
                  { value: "raise", label: "Raising the limit", description: "Keep a cap, higher for the rest of the month." },
                  { value: "remove", label: "Removing the limit", description: "No cap; alerts switch to amounts." },
                ]}
              />
              {action === "raise" && (
                <div className="flex flex-col gap-1.5 pt-1">
                  <label htmlFor={`${uid}-raise`} className="text-[13px] font-medium">
                    New monthly limit
                  </label>
                  <NumberField id={`${uid}-raise`} size="sm" prefix={sym} locale={locale} min={1} step={50} stepper="none" value={raiseTo} onValueChange={setRaiseTo} className="w-36" />
                </div>
              )}
            </div>
            {queued > 0 && (
              <RadioGroup
                legend="Queued requests"
                size="sm"
                value={queuedChoice}
                onValueChange={(v) => setQueuedChoice(v as "run" | "drop")}
                options={[
                  { value: "run", label: "Run them", description: "In the order they came in." },
                  { value: "drop", label: "Drop them", description: "Callers get a refusal; only new requests run." },
                ]}
              />
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 @[34rem]:pl-[26px]">
            <Button size="sm" loading={resolving} onClick={resolve}>
              {resolving ? "Resolving" : "Resolve"}
            </Button>
            {resolveError && (
              <p role="alert" className={ERROR}>
                {resolveError}
              </p>
            )}
          </div>
        </div>
      )}

      <div className={SECTION}>
        <h3 className={H3}>Monthly limit</h3>
        <RadioGroup aria-label="Monthly limit" variant="card" orientation="horizontal" size="sm" value={draft.mode} onValueChange={(v) => setMode(v as SpendLimitMode)} options={MODES} className="mt-3" />
        {draft.mode !== "none" ? (
          <div className="mt-3 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-amount`} className="text-[13px] font-medium">
                Limit per month
              </label>
              <NumberField
                id={`${uid}-amount`}
                prefix={sym}
                locale={locale}
                min={1}
                step={50}
                stepper="none"
                value={draft.amount}
                onValueChange={(v) => patch({ amount: v })}
                invalid={!!amountErr}
                aria-describedby={`${uid}-amount-msg`}
                className="w-full @[34rem]:w-48"
              />
              <p id={`${uid}-amount-msg`} className={amountErr ? ERROR : MUTED}>
                {amountErr ??
                  (draft.mode === "hard"
                    ? `At ${draft.amount ? fmt(draft.amount) : "the limit"}, new requests are refused until you raise or remove it. Spend is checked every minute, so it can pass the limit by a little.`
                    : `At ${draft.amount ? fmt(draft.amount) : "the limit"}, the alerts below go out and requests keep running.`)}
              </p>
            </div>
            {draft.mode === "hard" && (
              <Checkbox
                size="sm"
                checked={draft.cancelInFlight}
                onChange={(e) => patch({ cancelInFlight: e.target.checked })}
                label="Also cancel agent runs in progress"
                description="Runs that are mid-task stop at the limit instead of finishing their current step."
              />
            )}
          </div>
        ) : (
          <p role="note" className="mt-3 flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-[12.5px] leading-relaxed text-amber-800 dark:text-amber-300">
            <span className="mt-px">{glyph(WARN, "size-3.5")}</span>
            Without a limit, a runaway agent keeps spending until someone notices.
          </p>
        )}
      </div>

      <div className={SECTION}>
        <h3 id={`${uid}-alerts`} className={H3}>
          Alerts
        </h3>
        <p className={cn(MUTED, "mt-0.5")}>{pctMode ? "Send an alert when spend reaches a share of the limit." : "Send an alert when spend reaches an amount."}</p>
        <ul aria-labelledby={`${uid}-alerts`} className="mt-3 flex flex-col gap-2">
          {draft.alerts.map((v, i) => {
            const e = err(errors.alerts[i]);
            const label = pctMode ? `${v}%` : fmt(v);
            return (
              <li key={i} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <NumberField
                    size="sm"
                    aria-label={`Alert ${i + 1}, ${pctMode ? "percent of the limit" : "amount"}`}
                    locale={locale}
                    min={pctMode ? 1 : 0.01}
                    max={pctMode ? 100 : undefined}
                    step={pctMode ? 5 : 50}
                    stepper="none"
                    prefix={pctMode ? undefined : sym}
                    suffix={pctMode ? "%" : undefined}
                    value={v || null}
                    onValueChange={(n) => setAlert(i, n)}
                    invalid={!!e}
                    className="w-28"
                  />
                  {pctMode && <span className="w-20 text-[12.5px] text-muted-foreground tabular-nums">{draftLimit != null && draftLimit > 0 && v > 0 ? fmt(percentToAmount(v, draftLimit)) : ""}</span>}
                  <Button variant="ghost" size="sm" icon={glyph(TRASH)} aria-label={`Remove the ${v > 0 ? label : "empty"} alert`} onClick={() => patch({ alerts: draft.alerts.filter((_, j) => j !== i) })} />
                </div>
                {e && <p className={ERROR}>{e}</p>}
              </li>
            );
          })}
        </ul>
        {draft.alerts.length === 0 && <p className={cn(MUTED, "mt-1")}>No alerts. Add one to hear about spend before the limit.</p>}
        {draft.alerts.length < MAX_ALERTS && (
          <Button variant="secondary" size="xs" icon={glyph(PLUS)} onClick={addAlert} className="mt-2">
            Add alert
          </Button>
        )}

        <div className="mt-4 grid gap-3 @[34rem]:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={`${uid}-emails`} className="text-[13px] font-medium">
              Email to
            </label>
            <TagsInput
              id={`${uid}-emails`}
              aria-label="Alert emails"
              size="sm"
              value={draft.emails}
              onValueChange={(emails) => patch({ emails })}
              validate={emailError}
              delimiters={["Enter", ",", " "]}
              placeholder={draft.emails.length ? "Add another" : "name@company.com"}
              invalid={!!err(errors.channels)}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={`${uid}-hook`} className="text-[13px] font-medium">
              Webhook <span className="font-normal text-muted-foreground">optional</span>
            </label>
            <Input
              id={`${uid}-hook`}
              size="sm"
              type="url"
              inputMode="url"
              placeholder="https://hooks.example.com/spend"
              value={draft.webhook}
              onChange={(e) => patch({ webhook: e.target.value })}
              invalid={!!err(errors.webhook) || !!err(errors.channels)}
              aria-describedby={err(errors.webhook) ? `${uid}-hook-msg` : undefined}
            />
            {err(errors.webhook) && (
              <p id={`${uid}-hook-msg`} className={ERROR}>
                {errors.webhook}
              </p>
            )}
          </div>
        </div>
        {err(errors.channels) && <p className={cn(ERROR, "mt-2")}>{errors.channels}</p>}
      </div>

      {projectsProp && projectsProp.length > 0 && (
        <div className={SECTION}>
          <h3 id={`${uid}-projects`} className={H3}>
            Per-project limits
          </h3>
          <p className={cn(MUTED, "mt-0.5")}>A project stops at its own limit; the workspace limit above still applies to all of them.</p>
          <ul aria-labelledby={`${uid}-projects`} className="mt-3 flex flex-col divide-y rounded-xl border">
            {projects.map((p, i) => {
              const pct = p.limit ? Math.round((p.spend / p.limit) * 100) : null;
              const over = p.limit != null && p.spend >= p.limit;
              const e = err(projectErrors[i]);
              return (
                <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3 py-2.5 @[34rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_auto]">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className={cn("text-[12.5px] tabular-nums", over ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                      {fmt(p.spend)}
                      {p.limit != null ? ` of ${fmt(p.limit)} · ${over ? "stopped" : `${pct}%`}` : " · no limit"}
                    </p>
                  </div>
                  <div aria-hidden="true" className={cn("col-span-2 row-start-2 h-1.5 rounded-full @[34rem]:col-span-1 @[34rem]:row-start-auto", p.limit != null && "bg-muted")}>
                    {p.limit != null && (
                      <div
                        className={cn("h-full rounded-full", over ? "bg-red-500 dark:bg-red-400" : (pct ?? 0) >= 80 ? "bg-amber-500 dark:bg-amber-400" : "bg-[color:var(--su-accent,var(--primary))]")}
                        style={{ width: `${share(p.spend, p.limit)}%` }}
                      />
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <NumberField
                      size="sm"
                      aria-label={`${p.name} monthly limit`}
                      placeholder="No limit"
                      prefix={sym}
                      locale={locale}
                      min={1}
                      step={50}
                      stepper="none"
                      value={p.limit}
                      onValueChange={(v) => setProjects((ps) => ps.map((q) => (q.id === p.id ? { ...q, limit: v } : q)))}
                      invalid={!!e}
                      className="w-28"
                    />
                    {e && <p className={ERROR}>{e}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        {saveError ?? status}
      </p>
      {(dirty || saveError || status) && (
        <div className={cn("bottom-0 z-[2] flex flex-wrap items-center justify-end gap-x-3 gap-y-2 rounded-b-2xl border-t bg-[color-mix(in_srgb,var(--card)_94%,transparent)] px-4 py-3 backdrop-blur-sm sm:px-5", dirty && "sticky")}>
          <p className="mr-auto min-w-0 text-[12.5px] text-muted-foreground">{saveError ? <span className="text-red-600 dark:text-red-400">{saveError}</span> : dirty ? "Unsaved changes" : status}</p>
          {dirty && (
            <>
              <Button variant="ghost" size="sm" disabled={saving} onClick={discard}>
                Discard
              </Button>
              <Button size="sm" loading={saving} onClick={save}>
                Save changes
              </Button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export default SpendLimits;

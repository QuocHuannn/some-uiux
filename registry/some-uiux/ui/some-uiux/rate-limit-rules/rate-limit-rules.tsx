"use client";
/** @registry name="rate-limit-rules" type="ui" title="Rate Limit Rules" description="Request, token and spend limits per user, per API key, per request property or for everyone: rules in the order they are checked, how close the busiest caller is to each limit, an editor with a plain-language preview, and a log of throttled requests with an hourly chart." */
/**
 * RateLimitRules: the gateway's rate limits and what they refused. Rules are listed in the order they are checked,
 * each with a bar for its busiest caller in the current window; the Throttled tab charts refusals per hour and lists them.
 *
 * Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/rateLimit/{rateLimitPage.tsx,
 * RateLimitRulesView.tsx,RateLimitRuleModal.tsx,RateLimitRequestsView.tsx} @9254d10. Modified by some-uiux: per-key
 * scope, tokens as a unit, current consumption bars, on/off per rule, a rule sentence preview, throttled log with filter.
 */
import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { Select } from "@/components/ui/some-uiux/select";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import {
  GRAINS,
  SCOPES,
  UNITS,
  grainOf,
  hourly,
  limitText,
  retryText,
  ruleSentence,
  scopeText,
  sortRules,
  validateDraft,
  type RateLimitRule,
  type RateScope,
  type RateUnit,
  type RuleDraft,
  type ThrottledRequest,
} from "./rate-limit-utils";

export * from "./rate-limit-utils";

export interface RateLimitRulesProps {
  defaultRules: RateLimitRule[];
  /** Requests the rules refused, any order. The Throttled tab shows the last 24 hours before `now`. */
  throttled?: ThrottledRequest[];
  /** The clock the chart and times count from. Pass a fixed value so the server and the browser agree. */
  now: number;
  timeZone?: string;
  /** Throttled rows shown at first; "Show more" adds as many again. Default 12. */
  pageSize?: number;
  /** Create or edit saved. Return the stored rule (to take its id) or nothing. Throw to keep the dialog open with the message. */
  onSaveRule?: (rule: RuleDraft) => Promise<Partial<RateLimitRule> | void> | void;
  onToggleRule?: (rule: RateLimitRule, enabled: boolean) => Promise<void> | void;
  onDeleteRule?: (rule: RateLimitRule) => Promise<void> | void;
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
const MORE = "M3.5 8h.01M8 8h.01M12.5 8h.01";
const GAUGE = "M2.5 11a5.5 5.5 0 1 1 11 0M8 11l2.5-3";
const ERROR = "text-[12.5px] text-red-600 dark:text-red-400";

/** Usage against a limit: amber from 80%, red at 100%; grey for a rule that is off (it is not enforcing anything). */
function Bar({ used, max, off }: { used: number; max: number; off?: boolean }) {
  const pct = max > 0 ? Math.min(100, (used / max) * 100) : 0;
  return (
    <span aria-hidden="true" className="block h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <span className={cn("block h-full rounded-full", off ? "bg-muted-foreground/35" : pct >= 100 ? "bg-red-500 dark:bg-red-400" : pct >= 80 ? "bg-amber-500 dark:bg-amber-400" : "bg-[color:var(--su-accent,var(--primary))]")} style={{ width: `${pct}%` }} />
    </span>
  );
}

const EMPTY_DRAFT: RuleDraft = { name: "", scope: "user", property: "", quota: 600, unit: "requests", windowSeconds: 60 };

function RuleDialog({ open, onClose, initial, taken, onSubmit }: { open: boolean; onClose: () => void; initial: RuleDraft; taken: string[]; onSubmit: (d: RuleDraft) => Promise<void> }) {
  const uid = useId();
  const [d, setD] = useState(initial);
  const [grain, setGrain] = useState(() => grainOf(initial.windowSeconds));
  const [count, setCount] = useState<number | null>(initial.windowSeconds / grainOf(initial.windowSeconds));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const draft: RuleDraft = { ...d, windowSeconds: (count ?? 0) * grain };
  const errors = validateDraft(draft, taken);
  const bad = Object.keys(errors).length > 0;
  const editing = !!initial.id;
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !busy && onClose()}
      title={editing ? `Edit ${initial.name}` : "New rate limit"}
      description="One rule applies per request: property rules first, then per user and per key, then global."
      footer={
        <>
          <Button size="sm" variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form={`${uid}-f`} loading={busy}>
            {editing ? "Save rule" : "Create rule"}
          </Button>
        </>
      }
    >
      <form
        id={`${uid}-f`}
        noValidate
        className="flex flex-col gap-3.5 pb-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setTried(true);
          if (bad) return;
          setBusy(true);
          setError(null);
          try {
            await onSubmit({ ...draft, name: draft.name.trim(), property: draft.scope === "property" ? draft.property : undefined });
          } catch (err) {
            setError(err instanceof Error ? err.message : "The rule could not be saved.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Name" id={`${uid}-n`} error={tried ? errors.name : null}>
          <Input id={`${uid}-n`} data-autofocus placeholder="Free plan per minute" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
        </Field>
        <Field label="Counted for" id={`${uid}-s`}>
          <Select id={`${uid}-s`} value={d.scope} onChange={(e) => setD({ ...d, scope: e.target.value as RateScope })} options={SCOPES} />
        </Field>
        {d.scope === "property" && (
          <Field label="Property" id={`${uid}-p`} error={tried ? errors.property : null} hint="Sent with each request, e.g. plan or customer_id.">
            <Input id={`${uid}-p`} className="font-mono" placeholder="plan" value={d.property ?? ""} onChange={(e) => setD({ ...d, property: e.target.value.trim() })} />
          </Field>
        )}
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-[13px] font-medium">Limit</legend>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
            <NumberField aria-label="Amount" prefix={d.unit === "cost" ? "$" : undefined} locale="en-US" min={d.unit === "cost" ? 0.01 : 1} stepper="none" value={d.quota || null} onValueChange={(v) => setD({ ...d, quota: v ?? 0 })} invalid={tried && !!errors.quota} />
            <Select aria-label="Unit" value={d.unit} onChange={(e) => setD({ ...d, unit: e.target.value as RateUnit })} options={UNITS} />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
            <NumberField aria-label="Window length" prefix="every" locale="en-US" min={1} stepper="none" value={count} onValueChange={setCount} invalid={tried && !!errors.window} />
            <Select aria-label="Window unit" value={String(grain)} onChange={(e) => setGrain(Number(e.target.value))} options={GRAINS} />
          </div>
          {tried && (errors.quota || errors.window) && <p className={ERROR}>{errors.quota ? `Amount: ${errors.quota}` : `Window: ${errors.window}`}</p>}
        </fieldset>
        <p aria-live="polite" className="rounded-lg bg-muted/60 px-3 py-2 text-[12.5px] leading-relaxed text-muted-foreground">
          {bad && (errors.quota || errors.window) ? "Fill in the limit to see what it means." : ruleSentence(draft)}
        </p>
        {error && (
          <p role="alert" className={ERROR}>
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}

/** Rate limit rules in the order they apply, and the requests they refused. */
export function RateLimitRules({
  defaultRules,
  throttled = [],
  now,
  timeZone = "UTC",
  pageSize = 12,
  onSaveRule,
  onToggleRule,
  onDeleteRule,
  title = "Rate limits",
  description = "Limits on how much each caller may send through the gateway. A refused request gets a 429 with how long to wait.",
  className,
}: RateLimitRulesProps) {
  const uid = useId();
  const [rules, setRules] = useState(defaultRules);
  const [tab, setTab] = useState("rules");
  const [filter, setFilter] = useState("all");
  const [shown, setShown] = useState(pageSize);
  const [dialog, setDialog] = useState<{ kind: "edit" | "delete"; rule?: RateLimitRule; open: boolean; seq: number } | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const newRef = useRef<HTMLButtonElement>(null);
  // Ids of rules made here: unique for the life of the block, whatever is deleted in between.
  const seq = useRef(0);

  const ordered = useMemo(() => sortRules(rules), [rules]);
  const recent = useMemo(() => throttled.filter((t) => Date.parse(t.at) <= now && now - Date.parse(t.at) < 86_400_000).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)), [throttled, now]);
  const countBy = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of recent) m.set(t.ruleId, (m.get(t.ruleId) ?? 0) + 1);
    return m;
  }, [recent]);
  const visible = filter === "all" ? recent : recent.filter((t) => t.ruleId === filter);
  const chart = useMemo(() => hourly(visible, now, timeZone), [visible, now, timeZone]);
  const clock = useMemo(() => new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone }), [timeZone]);
  const dayOf = useMemo(() => new Intl.DateTimeFormat("en-US", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }), [timeZone]);
  const today = dayOf.format(now);
  const ruleName = (id: string) => rules.find((r) => r.id === id)?.name ?? "Deleted rule";

  const open = (kind: "edit" | "delete", rule?: RateLimitRule) => {
    setDeleteError(null);
    setDialog((cur) => ({ kind, rule, open: true, seq: (cur?.seq ?? 0) + 1 }));
  };
  const close = () => setDialog((d) => (d ? { ...d, open: false } : d));

  const toggle = async (rule: RateLimitRule, enabled: boolean) => {
    setRules((rs) => rs.map((r) => (r.id === rule.id ? { ...r, enabled } : r)));
    try {
      await onToggleRule?.(rule, enabled);
      setAnnounce(`${rule.name} ${enabled ? "on" : "off"}.`);
    } catch (e) {
      setRules((rs) => rs.map((r) => (r.id === rule.id ? { ...r, enabled: !enabled } : r)));
      setAnnounce(`${rule.name} could not be turned ${enabled ? "on" : "off"}. ${e instanceof Error ? e.message : ""}`);
    }
  };

  const showThrottled = (ruleId: string) => {
    setFilter(ruleId);
    setShown(pageSize);
    setTab("throttled");
  };

  const editing = dialog?.kind === "edit" ? dialog.rule : undefined;

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container flex flex-col rounded-2xl border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        <Button ref={newRef} size="sm" variant="secondary" icon={glyph(PLUS)} className="shrink-0" onClick={() => open("edit")}>
          New rule
        </Button>
      </header>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <Tabs value={tab} onValueChange={setTab} className="mt-3">
        <TabsList aria-label="Rate limit views" className="px-4 sm:px-5">
          <TabsTrigger value="rules" badge={rules.length}>
            Rules
          </TabsTrigger>
          <TabsTrigger value="throttled" badge={recent.length}>
            Throttled
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rules">
          {ordered.length === 0 ? (
            <Empty
              size="sm"
              className="py-10"
              icon={glyph(GAUGE, "size-5")}
              title="No rate limits"
              description="Every caller can send as much as the providers allow. Add a rule to keep one caller from starving the rest."
              actions={
                <Button size="sm" variant="secondary" onClick={() => open("edit")}>
                  New rule
                </Button>
              }
            />
          ) : (
            <>
              <p className="px-4 pt-3 pb-2 text-[12.5px] text-muted-foreground sm:px-5">In the order they are checked. The first rule that matches a request is the one that counts it.</p>
              <ol aria-label="Rules" className="flex flex-col border-t">
                {ordered.map((r, i) => {
                  const n = countBy.get(r.id) ?? 0;
                  return (
                    <li key={r.id} className={cn("grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 border-b px-4 py-3 last:border-b-0 sm:px-5 @[40rem]:grid-cols-[1.5rem_minmax(0,1.2fr)_minmax(0,1fr)_auto] @[40rem]:items-center")}>
                      <span className="pt-0.5 text-[12px] text-muted-foreground tabular-nums @[40rem]:pt-0">{i + 1}</span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="truncate font-medium">{r.name}</span>
                          <span className="rounded-md bg-muted px-1.5 py-px text-[11.5px] font-medium text-muted-foreground">{scopeText(r)}</span>
                          {!r.enabled && <span className="rounded-md border border-dashed px-1.5 py-px text-[11.5px] font-medium text-muted-foreground">Off</span>}
                        </p>
                        <p className="text-[12.5px] text-muted-foreground">{limitText(r)}</p>
                      </div>
                      <div className="col-span-2 col-start-2 row-start-2 flex min-w-0 flex-col gap-1 @[40rem]:col-span-1 @[40rem]:col-start-auto @[40rem]:row-start-auto">
                        {r.usage ? (
                          <>
                            <span className="flex min-w-0 items-baseline justify-between gap-2 text-[12px] text-muted-foreground tabular-nums">
                              <span className="min-w-0 truncate">
                                Busiest: <span className="font-mono text-foreground">{r.usage.subject}</span>
                              </span>
                              <span className="shrink-0">
                                {Math.round((r.usage.used / r.quota) * 100)}%<span className="sr-only"> of the limit used this window</span>
                              </span>
                            </span>
                            <Bar used={r.usage.used} max={r.quota} off={!r.enabled} />
                          </>
                        ) : (
                          <span className="text-[12px] text-muted-foreground">No traffic this window</span>
                        )}
                        {n > 0 ? (
                          <button type="button" onClick={() => showThrottled(r.id)} className={cn("self-start rounded-sm text-[12px] font-medium text-foreground underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground", focusRing)}>
                            {n} throttled in 24 h
                          </button>
                        ) : (
                          <span className="text-[12px] text-muted-foreground">None throttled in 24 h</span>
                        )}
                      </div>
                      <div className="col-start-3 row-start-1 flex items-center gap-1 @[40rem]:col-start-auto @[40rem]:row-start-auto">
                        <Switch checked={r.enabled} onCheckedChange={(on) => void toggle(r, on)} aria-label={`${r.name} on`} />
                        <Menu
                          aria-label={`${r.name} actions`}
                          align="end"
                          trigger={<Button variant="ghost" size="sm" aria-label={`${r.name} actions`} icon={glyph(MORE, "size-4 [stroke-width:2.6]")} />}
                          items={[
                            { id: "edit", label: "Edit" },
                            { id: "log", label: "Show throttled", disabled: n === 0 },
                            { id: "delete", label: "Delete", danger: true },
                          ]}
                          onSelect={(item) => (item.id === "log" ? showThrottled(r.id) : open(item.id as "edit" | "delete", r))}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </TabsContent>

        <TabsContent value="throttled">
          <div className="flex flex-wrap items-center gap-2 px-4 pt-3 sm:px-5">
            <Select
              size="sm"
              aria-label="Rule"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setShown(pageSize);
              }}
              options={[{ value: "all", label: "All rules" }, ...ordered.map((r) => ({ value: r.id, label: r.name }))]}
              className="w-full @[30rem]:w-56"
            />
            <p className="ml-auto text-[12.5px] text-muted-foreground tabular-nums">
              {visible.length} {visible.length === 1 ? "request" : "requests"} in the last 24 hours
            </p>
          </div>
          <div className="px-2 pt-2 sm:px-3">
            <Chart type="bar" data={chart} x="hour" series={[{ key: "count", label: "Throttled", color: "var(--chart-4, oklch(0.74 0.15 75))" }]} label="Throttled requests per hour, last 24 hours" height={140} legend={false} format={(v) => String(Math.round(v))} />
          </div>
          {visible.length === 0 ? (
            <Empty size="sm" className="py-8" title="Nothing throttled" description={filter === "all" ? "No request hit a limit in the last 24 hours." : "This rule refused nothing in the last 24 hours."} />
          ) : (
            <>
              <div className="overflow-x-auto border-t">
                <table className="w-full min-w-[34rem] text-left text-[12.5px]">
                  <caption className="sr-only">Throttled requests, newest first</caption>
                  <thead className="text-muted-foreground">
                    <tr className="border-b">
                      <th scope="col" className="py-2 pr-3 pl-4 font-medium sm:pl-5">
                        Time
                      </th>
                      <th scope="col" className="px-3 py-2 font-medium">
                        Caller
                      </th>
                      <th scope="col" className="px-3 py-2 font-medium">
                        Rule
                      </th>
                      <th scope="col" className="px-3 py-2 font-medium">
                        Model
                      </th>
                      <th scope="col" className="py-2 pr-4 pl-3 text-right font-medium sm:pr-5">
                        Retry after
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.slice(0, shown).map((t) => (
                      <tr key={t.id} className="border-b last:border-b-0">
                        <td className="py-2 pr-3 pl-4 whitespace-nowrap text-muted-foreground tabular-nums sm:pl-5">
                          {dayOf.format(Date.parse(t.at)) !== today && <span className="mr-1 text-[11.5px]">Yesterday</span>}
                          {clock.format(Date.parse(t.at))}
                        </td>
                        <td className="max-w-[12rem] truncate px-3 py-2 font-mono">{t.subject}</td>
                        <td className="max-w-[12rem] truncate px-3 py-2">{ruleName(t.ruleId)}</td>
                        <td className="px-3 py-2 text-muted-foreground">{t.model}</td>
                        <td className="py-2 pr-4 pl-3 text-right whitespace-nowrap tabular-nums sm:pr-5">{retryText(t.retryAfter)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {shown < visible.length && (
                <div className="border-t px-4 py-2.5 sm:px-5">
                  <Button size="sm" variant="ghost" onClick={() => setShown((s) => s + pageSize)}>
                    Show more ({visible.length - shown})
                  </Button>
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

      {dialog?.kind === "edit" && (
        <RuleDialog
          key={dialog.seq}
          open={dialog.open}
          onClose={close}
          initial={editing ? { id: editing.id, name: editing.name, scope: editing.scope, property: editing.property ?? "", quota: editing.quota, unit: editing.unit, windowSeconds: editing.windowSeconds } : EMPTY_DRAFT}
          taken={rules.filter((r) => r.id !== editing?.id).map((r) => r.name)}
          onSubmit={async (d) => {
            const stored = (await onSaveRule?.(d)) || {};
            if (editing) setRules((rs) => rs.map((r) => (r.id === editing.id ? { ...r, ...d, id: editing.id, ...stored } : r)));
            else {
              const id = `${uid}-rule-${++seq.current}`;
              setRules((rs) => [...rs, { ...d, id, enabled: true, usage: null, ...stored }]);
            }
            close();
            setAnnounce(`${d.name} ${editing ? "saved" : "created"}.`);
          }}
        />
      )}
      {dialog?.kind === "delete" && dialog.rule && (
        <Dialog
          key={dialog.seq}
          open={dialog.open}
          size="sm"
          onOpenChange={(o) => !o && !busyDelete && close()}
          title={`Delete ${dialog.rule.name}?`}
          description={`Its limit of ${limitText(dialog.rule)} stops at once; callers it counted fall through to the next rule that matches, or to no limit.`}
          footer={
            <>
              <Button size="sm" variant="ghost" disabled={busyDelete} onClick={close}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                loading={busyDelete}
                onClick={async () => {
                  const rule = dialog.rule!;
                  setBusyDelete(true);
                  try {
                    await onDeleteRule?.(rule);
                    setRules((rs) => rs.filter((r) => r.id !== rule.id));
                    if (filter === rule.id) setFilter("all");
                    close();
                    requestAnimationFrame(() => newRef.current?.focus());
                    setAnnounce(`${rule.name} deleted.`);
                  } catch (e) {
                    setDeleteError(e instanceof Error ? e.message : "The rule could not be deleted.");
                  } finally {
                    setBusyDelete(false);
                  }
                }}
              >
                Delete rule
              </Button>
            </>
          }
        >
          {deleteError && (
            <p role="alert" className={cn(ERROR, "pb-2")}>
              {deleteError}
            </p>
          )}
        </Dialog>
      )}
    </section>
  );
}

export default RateLimitRules;

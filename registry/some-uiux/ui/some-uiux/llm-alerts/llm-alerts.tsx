"use client";
/** @registry name="llm-alerts" type="ui" title="LLM Alerts" description="Alert rules on AI metrics (error rate, p95 latency, cost per hour, eval score, throttled requests): each with its condition, state and a sparkline against its threshold; the selected one opens to a 24-hour chart, where it is sent, its firing history, and mute, resolve, edit and delete." */
/**
 * LlmAlerts: alert rules for an AI product and what they did. The list shows every rule with a sparkline against its
 * threshold; the selected rule shows the day's chart with its firings marked, its channels and its history.
 *
 * Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/alerts/{alertsPage.tsx,
 * alertStatusPill.tsx} @9254d10 and triggerdotdev/trigger.dev (Apache-2.0, © 2023 Trigger.dev) apps/webapp/app/
 * components/alerts/{AlertsList.tsx,AlertMetricSparkline.tsx,AlertStatusBadge.tsx,AlertDetailSidebar.tsx} @0df2f58.
 * Modified by some-uiux: AI metrics, mute with an end time, resolve, firing history with durations, SVG charts from the kit.
 */
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Menu } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { AlertDialog, EMPTY_ALERT } from "./llm-alerts-dialog";
import { METRICS, breaches, conditionText, duration, valueText, type AlertChannel, type AlertDraft, type AlertRule, type AlertState } from "./llm-alerts-utils";

export * from "./llm-alerts-utils";

export interface LlmAlertsProps {
  defaultRules: AlertRule[];
  /** The clock the chart, mutes and durations count from. Pass a fixed value so the server and the browser agree. */
  now: number;
  timeZone?: string;
  /** The rule open at first. Default: the first firing one, else the first. */
  defaultSelected?: string;
  /** Mute chosen: until an ISO time, or null for until it resolves. Throw to undo it and say why. */
  onMute?: (rule: AlertRule, until: string | null) => Promise<void> | void;
  onUnmute?: (rule: AlertRule) => Promise<void> | void;
  /** Resolve pressed on a firing rule. */
  onResolve?: (rule: AlertRule) => Promise<void> | void;
  /** Create or edit saved. Return the stored rule's fields (its id) or nothing. Throw to keep the dialog open with the message. */
  onSaveRule?: (draft: AlertDraft) => Promise<Partial<AlertRule> | void> | void;
  onDeleteRule?: (rule: AlertRule) => Promise<void> | void;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

type View = "all" | "firing" | "muted";

const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const PLUS = "M8 3.5v9M3.5 8h9";
const MORE = "M3.5 8h.01M8 8h.01M12.5 8h.01";
const BELL = "M4 11.5V7a4 4 0 1 1 8 0v4.5l1 1H3l1-1zM6.5 13.5a1.5 1.5 0 0 0 3 0";
const MAIL = "M2.5 4h11v8h-11zM2.5 4.5 8 9l5.5-4.5";
const LINK = "M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 0 1 3.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 0 1 4.5 9l1-1";
const HASH = "M5.5 2.5l-1 11M11.5 2.5l-1 11M2.5 6h11M2 10h11";
const CHANNEL_ICON = { email: MAIL, webhook: LINK, chat: HASH } as const;

const STATE: Record<AlertState, { label: string; dot: string; chip: string }> = {
  firing: { label: "Firing", dot: "bg-red-500", chip: "bg-red-500/12 text-red-700 dark:text-red-400" },
  ok: { label: "OK", dot: "bg-emerald-500", chip: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" },
  muted: { label: "Muted", dot: "bg-muted-foreground/60", chip: "bg-muted text-muted-foreground" },
};
const SEVERITY = { critical: "Critical", warning: "Warning", info: "Info" } as const;

/**
 * A row's sparkline: the series against a dashed threshold. Decorative (the value is written beside it), so it is plain
 * SVG with no tab stop; it sits inside the row's button. Strokes keep their width when the SVG stretches.
 */
function MiniSpark({ values, threshold, firing }: { values: number[]; threshold: number; firing: boolean }) {
  if (values.length < 2) return <span aria-hidden="true" className="block h-[22px] w-full" />;
  const lo = Math.min(threshold, ...values);
  const hi = Math.max(threshold, ...values);
  const span = hi - lo || 1;
  const y = (v: number) => 20 - ((v - lo) / span) * 18;
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${y(v).toFixed(2)}`).join(" ");
  return (
    <svg aria-hidden="true" viewBox="0 0 100 22" preserveAspectRatio="none" className="block h-[22px] w-full overflow-visible">
      <line x1="0" x2="100" y1={y(threshold)} y2={y(threshold)} stroke="color-mix(in srgb, var(--muted-foreground) 70%, transparent)" strokeWidth="1" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />
      <polyline points={points} fill="none" stroke={firing ? "var(--chart-5, oklch(0.62 0.19 20))" : "var(--chart-1, oklch(0.585 0.2 277))"} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Alert rules on AI metrics with a detail pane for the selected one. */
export function LlmAlerts({
  defaultRules,
  now,
  timeZone = "UTC",
  defaultSelected,
  onMute,
  onUnmute,
  onResolve,
  onSaveRule,
  onDeleteRule,
  title = "Alerts",
  description = "Rules on error rate, latency, cost and eval scores. A firing alert goes to its channels once, then again when it clears.",
  className,
}: LlmAlertsProps) {
  const uid = useId();
  const [rules, setRules] = useState(defaultRules);
  const [view, setView] = useState<View>("all");
  const [selected, setSelected] = useState<string | null>(() => defaultSelected ?? (defaultRules.find((r) => r.state === "firing") ?? defaultRules[0])?.id ?? null);
  const [dialog, setDialog] = useState<{ kind: "edit" | "delete"; id?: string; open: boolean; seq: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  const newRef = useRef<HTMLButtonElement>(null);
  // Ids of alerts made here: unique for the life of the block, whatever is deleted in between.
  const seq = useRef(0);

  const hours = useMemo(() => {
    const end = Math.floor(now / 3_600_000) * 3_600_000;
    const f = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone });
    return Array.from({ length: 24 }, (_, i) => f.format(end - (23 - i) * 3_600_000));
  }, [now, timeZone]);
  const clock = useMemo(() => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }), [timeZone]);
  const hhmm = useMemo(() => new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }), [timeZone]);

  const counts = { firing: rules.filter((r) => r.state === "firing").length, muted: rules.filter((r) => r.state === "muted").length };
  const shown = rules.filter((r) => view === "all" || r.state === view);
  const rule = rules.find((r) => r.id === selected) ?? null;
  const patch = (id: string, next: Partial<AlertRule>) => setRules((rs) => rs.map((r) => (r.id === id ? { ...r, ...next } : r)));

  const act = async (r: AlertRule, label: string, change: Partial<AlertRule>, call?: () => Promise<void> | void) => {
    setBusy(label);
    setError(null);
    try {
      await call?.();
      patch(r.id, change);
      setAnnounce(`${r.name}: ${label}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const mute = (r: AlertRule, ms: number | null) => {
    const until = ms == null ? null : new Date(now + ms).toISOString();
    void act(r, until ? `muted until ${hhmm.format(Date.parse(until))}` : "muted until it resolves", { state: "muted", mutedUntil: until }, () => onMute?.(r, until));
  };
  const resolve = (r: AlertRule) =>
    void act(r, "resolved", { state: "ok", history: r.history.map((h) => (h.resolvedAt == null ? { ...h, resolvedAt: new Date(now).toISOString() } : h)) }, () => onResolve?.(r));
  const unmute = (r: AlertRule) => {
    const firing = r.history.some((h) => h.resolvedAt == null);
    void act(r, "unmuted", { state: firing ? "firing" : "ok", mutedUntil: undefined }, () => onUnmute?.(r));
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("[data-rule]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (next == null || i < 0) return;
    e.preventDefault();
    const el = items[Math.max(0, Math.min(items.length - 1, next))];
    el?.focus();
    if (el?.dataset.rule) setSelected(el.dataset.rule);
  };

  const channelText = (c: AlertChannel) => (c.kind === "webhook" ? c.target.replace(/^https:\/\//, "") : c.target);
  const editing = dialog?.kind === "edit" && dialog.id ? rules.find((r) => r.id === dialog.id) : undefined;
  const deleting = dialog?.kind === "delete" ? rules.find((r) => r.id === dialog.id) : undefined;
  const open = (kind: "edit" | "delete", id?: string) => setDialog((d) => ({ kind, id, open: true, seq: (d?.seq ?? 0) + 1 }));
  const close = () => setDialog((d) => (d ? { ...d, open: false } : d));

  const detail = rule && (
    <div className="flex min-w-0 flex-col gap-4 px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={`${uid}-detail`} className="flex flex-wrap items-center gap-2 text-[14.5px] font-semibold">
            {rule.name}
            <span className={cn("rounded-md px-1.5 py-px text-[11.5px] font-medium", STATE[rule.state].chip)}>{STATE[rule.state].label}</span>
            <span className="rounded-md border px-1.5 py-px text-[11.5px] font-medium text-muted-foreground">{SEVERITY[rule.severity]}</span>
          </h3>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {conditionText(rule)}
            {rule.minRequests ? `, at least ${rule.minRequests} requests` : ""}
            {rule.filter ? ` · ${rule.filter}` : ""}
          </p>
          {rule.state === "muted" && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{rule.mutedUntil ? `Muted until ${dateText(clock, Date.parse(rule.mutedUntil))}` : "Muted until it resolves"}</p>}
        </div>
        <div className="flex items-center gap-1.5">
          {rule.state === "firing" && (
            <>
              <Button size="sm" variant="secondary" loading={busy === "resolved"} onClick={() => resolve(rule)}>
                Resolve
              </Button>
              <Menu
                aria-label="Mute for"
                align="end"
                trigger={
                  <Button size="sm" variant="secondary" loading={busy?.startsWith("muted")}>
                    Mute
                  </Button>
                }
                items={[
                  { id: "1h", label: "For 1 hour" },
                  { id: "4h", label: "For 4 hours" },
                  { id: "24h", label: "For 24 hours" },
                  { id: "resolve", label: "Until it resolves" },
                ]}
                onSelect={(item) => mute(rule, item.id === "resolve" ? null : Number.parseInt(item.id, 10) * 3_600_000)}
              />
            </>
          )}
          {rule.state === "muted" && (
            <Button size="sm" variant="secondary" loading={busy === "unmuted"} onClick={() => unmute(rule)}>
              Unmute
            </Button>
          )}
          <Menu
            aria-label={`${rule.name} actions`}
            align="end"
            trigger={<Button variant="ghost" size="sm" aria-label={`${rule.name} actions`} icon={glyph(MORE, "size-4 [stroke-width:2.6]")} />}
            items={[
              { id: "edit", label: "Edit" },
              ...(rule.state === "ok" ? [{ id: "mute", label: "Mute for 24 hours" }] : []),
              { id: "delete", label: "Delete", danger: true },
            ]}
            onSelect={(item) => (item.id === "mute" ? mute(rule, 24 * 3_600_000) : open(item.id as "edit" | "delete", rule.id))}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-[12.5px] text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <Chart
        type="line"
        data={hours.map((h, i) => ({ hour: h, value: rule.series[i] ?? null, threshold: rule.threshold }))}
        x="hour"
        series={[
          { key: "value", label: METRICS[rule.metric].label },
          { key: "threshold", label: "Threshold", dashed: true, color: "var(--chart-5, oklch(0.62 0.19 20))" },
        ]}
        label={`${METRICS[rule.metric].label}, last 24 hours, against the threshold`}
        height={170}
        legend={false}
        format={(v) => valueText(rule.metric, v)}
        annotations={rule.history
          .filter((h) => now - Date.parse(h.firedAt) < 24 * 3_600_000)
          .map((h) => ({ x: hours[23 - Math.floor((Math.floor(now / 3_600_000) * 3_600_000 - Math.floor(Date.parse(h.firedAt) / 3_600_000) * 3_600_000) / 3_600_000)]!, label: `Fired ${hhmm.format(Date.parse(h.firedAt))}`, tooltip: `Peak ${valueText(rule.metric, h.peak)}` }))
          .filter((a) => a.x)}
      />

      <div className="grid gap-4 @[44rem]:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="min-w-0">
          <h4 className="text-[12.5px] font-medium text-muted-foreground">Sends to</h4>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {rule.channels.map((c, i) => (
              <li key={i} className="flex min-w-0 items-center gap-2 text-[13px]">
                <span className="text-muted-foreground">{glyph(CHANNEL_ICON[c.kind], "size-3.5")}</span>
                <span className="sr-only">{c.kind === "email" ? "Email" : c.kind === "webhook" ? "Webhook" : "Chat"}: </span>
                <span className="min-w-0 truncate">{channelText(c)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0">
          <h4 id={`${uid}-hist`} className="text-[12.5px] font-medium text-muted-foreground">
            History
          </h4>
          {rule.history.length === 0 ? (
            <p className="mt-1.5 text-[13px] text-muted-foreground">Never fired.</p>
          ) : (
            <ol aria-labelledby={`${uid}-hist`} className="mt-1.5 flex flex-col">
              {[...rule.history]
                .sort((a, b) => Date.parse(b.firedAt) - Date.parse(a.firedAt))
                .slice(0, 5)
                .map((h) => (
                  <li key={h.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-2.5 border-b py-1.5 text-[12.5px] last:border-b-0">
                    <span aria-hidden="true" className={cn("size-1.5 translate-y-[-1px] rounded-full", h.resolvedAt ? "bg-muted-foreground/50" : "bg-red-500")} />
                    <span className="min-w-0 truncate tabular-nums">
                      {dateText(clock, Date.parse(h.firedAt))}
                      <span className="text-muted-foreground"> · {h.resolvedAt ? `cleared after ${duration(Date.parse(h.resolvedAt) - Date.parse(h.firedAt))}` : `firing for ${duration(now - Date.parse(h.firedAt))}`}</span>
                    </span>
                    <span className="text-muted-foreground tabular-nums">peak {valueText(rule.metric, h.peak)}</span>
                  </li>
                ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );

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
          New alert
        </Button>
      </header>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
      <div className="px-4 pt-3 pb-3 sm:px-5">
        <SegmentedControl
          size="sm"
          aria-label="Show"
          value={view}
          onValueChange={(v) => setView(v as View)}
          options={[
            { value: "all", label: `All ${rules.length}` },
            { value: "firing", label: `Firing ${counts.firing}` },
            { value: "muted", label: `Muted ${counts.muted}` },
          ]}
        />
      </div>

      {rules.length === 0 ? (
        <div className="border-t">
          <Empty
            size="sm"
            className="py-10"
            icon={glyph(BELL, "size-5")}
            title="No alerts yet"
            description="Start with the error rate of your main model; you hear about an outage before your users tell you."
            actions={
              <Button size="sm" variant="secondary" onClick={() => open("edit")}>
                New alert
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid border-t @[56rem]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="min-w-0 @[56rem]:border-r">
            {shown.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-muted-foreground sm:px-5">{view === "firing" ? "Nothing is firing." : "Nothing is muted."}</p>
            ) : (
              <ul ref={listRef} aria-label="Alert rules" onKeyDown={onListKey} className="flex flex-col">
                {shown.map((r) => {
                  const s = STATE[r.state];
                  const cur = r.series[r.series.length - 1];
                  const on = r.id === selected;
                  return (
                    <li key={r.id} className="border-b last:border-b-0 @[56rem]:last:border-b">
                      <button
                        type="button"
                        data-rule={r.id}
                        aria-current={on ? "true" : undefined}
                        aria-controls={`${uid}-pane`}
                        tabIndex={on || (!shown.some((x) => x.id === selected) && r === shown[0]) ? 0 : -1}
                        onClick={() => setSelected(r.id)}
                        className={cn("grid w-full grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-x-3 px-4 py-3 text-left transition-colors duration-(--su-dur-fast) hover:bg-muted/50 sm:px-5", on && "bg-muted/70 hover:bg-muted/70", focusRing, "focus-visible:-outline-offset-2")}
                      >
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span aria-hidden="true" className={cn("size-2 flex-none rounded-full", s.dot)} />
                            <span className="truncate font-medium">{r.name}</span>
                          </span>
                          <span className="mt-0.5 block truncate pl-4 text-[12.5px] text-muted-foreground">
                            <span className={cn("font-medium", r.state === "firing" ? "text-red-700 dark:text-red-400" : "text-foreground/70")}>{s.label}</span> · {conditionText(r)}
                          </span>
                        </span>
                        <span className="flex flex-col items-end gap-1">
                          <span className={cn("text-[12.5px] tabular-nums", cur != null && breaches(r, cur) ? "font-medium text-red-700 dark:text-red-400" : "text-muted-foreground")}>{cur != null ? valueText(r.metric, cur) : "–"}</span>
                          <MiniSpark values={r.series} threshold={r.threshold} firing={r.state === "firing"} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div id={`${uid}-pane`} role="region" aria-labelledby={rule ? `${uid}-detail` : undefined} aria-label={rule ? undefined : "Alert detail"} className="min-w-0 border-t @[56rem]:border-t-0">
            {detail ?? <p className="px-4 py-8 text-center text-[13px] text-muted-foreground sm:px-5">Pick an alert to see its chart and history.</p>}
          </div>
        </div>
      )}

      {dialog?.kind === "edit" && (
        <AlertDialog
          key={dialog.seq}
          open={dialog.open}
          onClose={close}
          initial={editing ? { id: editing.id, name: editing.name, metric: editing.metric, comparator: editing.comparator, threshold: editing.threshold, windowMinutes: editing.windowMinutes, minRequests: editing.minRequests, filter: editing.filter, severity: editing.severity, channels: editing.channels } : EMPTY_ALERT}
          onSubmit={async (d) => {
            const stored = (await onSaveRule?.(d)) || {};
            if (editing) patch(editing.id, { ...d, id: editing.id, ...stored });
            else {
              const id = `${uid}-alert-${++seq.current}`;
              setRules((rs) => [...rs, { ...d, id, state: "ok", series: [], history: [], ...stored }]);
              setSelected(stored.id ?? id);
              setView("all");
            }
            close();
            setAnnounce(`${d.name} ${editing ? "saved" : "created"}.`);
          }}
        />
      )}
      {dialog?.kind === "delete" && deleting && (
        <Dialog
          key={dialog.seq}
          open={dialog.open}
          size="sm"
          onOpenChange={(o) => !o && busy !== "deleted" && close()}
          title={`Delete ${deleting.name}?`}
          description="Nobody hears about this condition any more, and its history goes with it."
          footer={
            <>
              <Button size="sm" variant="ghost" disabled={busy === "deleted"} onClick={close}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                loading={busy === "deleted"}
                onClick={async () => {
                  setBusy("deleted");
                  try {
                    await onDeleteRule?.(deleting);
                    close();
                    setRules((rs) => rs.filter((r) => r.id !== deleting.id));
                    setSelected((s) => (s === deleting.id ? (rules.find((r) => r.id !== deleting.id)?.id ?? null) : s));
                    requestAnimationFrame(() => newRef.current?.focus());
                    setAnnounce(`${deleting.name} deleted.`);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "The alert could not be deleted.");
                    close();
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                Delete alert
              </Button>
            </>
          }
        />
      )}
    </section>
  );
}

export default LlmAlerts;

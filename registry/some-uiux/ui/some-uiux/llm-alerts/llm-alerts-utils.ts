/** @registry part-of="llm-alerts" */
export type AlertMetric = "error-rate" | "latency-p95" | "cost-hour" | "eval-score" | "throttled";
export type AlertState = "firing" | "ok" | "muted";
export type AlertSeverity = "critical" | "warning" | "info";
export type ChannelKind = "email" | "webhook" | "chat";

export interface AlertChannel {
  kind: ChannelKind;
  /** An address, an https URL or a channel name such as "#ai-ops". */
  target: string;
}

export interface AlertEvent {
  id: string;
  /** ISO time the condition was met. */
  firedAt: string;
  /** ISO time it cleared or was resolved; null while it is still firing. */
  resolvedAt: string | null;
  /** The worst value while it fired. */
  peak: number;
}

export interface AlertRule {
  id: string;
  name: string;
  metric: AlertMetric;
  comparator: "above" | "below";
  threshold: number;
  /** Minutes the metric is measured over. */
  windowMinutes: number;
  /** Requests needed in the window before the rule can fire, so a quiet hour with one error does not page anyone. */
  minRequests?: number;
  /** Narrows what is measured, as text: "model is Atlas 4". */
  filter?: string;
  severity: AlertSeverity;
  channels: AlertChannel[];
  state: AlertState;
  /** ISO time a mute ends; null mutes until the alert resolves. */
  mutedUntil?: string | null;
  /** The metric per hour for the last 24 hours, oldest first. */
  series: number[];
  history: AlertEvent[];
}

export type AlertDraft = Omit<AlertRule, "id" | "state" | "mutedUntil" | "series" | "history"> & { id?: string };

// Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/alerts/{constant.ts,alertForm.tsx} @9254d10
// and triggerdotdev/trigger.dev (Apache-2.0, © 2023 Trigger.dev) apps/webapp/app/components/alerts/AlertStatusBadge.tsx @0df2f58. Modified by some-uiux.

export const METRICS: Record<AlertMetric, { label: string; short: string; unit: string; max?: number; step: number }> = {
  "error-rate": { label: "Error rate", short: "error rate", unit: "%", max: 100, step: 0.5 },
  "latency-p95": { label: "p95 latency", short: "p95 latency", unit: "s", step: 0.5 },
  "cost-hour": { label: "Cost per hour", short: "cost per hour", unit: "$", step: 5 },
  "eval-score": { label: "Eval score", short: "eval score", unit: "%", max: 100, step: 1 },
  throttled: { label: "Throttled requests", short: "count of throttled requests", unit: "", step: 10 },
};

export const WINDOWS = [5, 10, 15, 30, 60, 360, 1440];

export function windowText(min: number): string {
  if (min % 1440 === 0) return min === 1440 ? "1 day" : `${min / 1440} days`;
  if (min % 60 === 0) return min === 60 ? "1 hour" : `${min / 60} hours`;
  return `${min} min`;
}

/** A metric value with its unit: "4.2%", "3.8 s", "$84", "0.71", "120". */
export function valueText(metric: AlertMetric, v: number, locale = "en-US"): string {
  const n = (d: number) => v.toLocaleString(locale, { maximumFractionDigits: d });
  switch (metric) {
    case "error-rate":
    case "eval-score":
      return `${n(1)}%`;
    case "latency-p95":
      return `${n(2)} s`;
    case "cost-hour":
      return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: v < 10 ? 2 : 0 }).format(v);
    default:
      return n(0);
  }
}

/** "p95 latency above 4 s over 10 min". */
export const conditionText = (r: Pick<AlertRule, "metric" | "comparator" | "threshold" | "windowMinutes">) =>
  `${METRICS[r.metric].label} ${r.comparator} ${valueText(r.metric, r.threshold)} over ${windowText(r.windowMinutes)}`;

export const breaches = (r: Pick<AlertRule, "comparator" | "threshold">, v: number) => (r.comparator === "above" ? v > r.threshold : v < r.threshold);

/** "14 min", "2 h 5 min", "3 days". */
export function duration(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`;
  const d = Math.round(min / 1440);
  return `${d} ${d === 1 ? "day" : "days"}`;
}

export interface DraftErrors {
  name?: string;
  threshold?: string;
  channels?: string;
  targets: (string | undefined)[];
}

export function channelError(c: AlertChannel): string | undefined {
  const t = c.target.trim();
  if (!t) return "Fill this in or remove it.";
  if (c.kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return "Not an email address.";
  if (c.kind === "webhook" && !/^https:\/\/[^\s/]+\.[^\s]+$/.test(t)) return "Use an https:// URL.";
  if (c.kind === "chat" && !/^#[\w-]{1,79}$/.test(t)) return "A channel name like #ai-ops.";
  return undefined;
}

export function validateDraft(d: AlertDraft): DraftErrors & { ok: boolean } {
  const e: DraftErrors = { targets: d.channels.map(channelError) };
  if (!d.name.trim()) e.name = "Name the alert so the page says what broke.";
  const max = METRICS[d.metric].max;
  if (!Number.isFinite(d.threshold) || d.threshold < 0 || (max != null && d.threshold > max)) e.threshold = max != null ? `From 0 to ${max}.` : "Zero or more.";
  if (d.channels.length === 0) e.channels = "Add at least one place to send it.";
  return { ...e, ok: !e.name && !e.threshold && !e.channels && e.targets.every((t) => !t) };
}

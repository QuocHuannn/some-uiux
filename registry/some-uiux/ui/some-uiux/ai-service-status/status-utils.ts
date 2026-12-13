/** @registry part-of="ai-service-status" */
import type { ReactNode } from "react";

export type ServiceState = "operational" | "degraded" | "outage";
export type Severity = "minor" | "major" | "critical";
export type UpdateKind = "investigating" | "identified" | "monitoring" | "resolved";
export type TimeInput = Date | string | number;

export interface UptimeDay {
  /** The day, as an ISO date (UTC), e.g. "2026-11-02". */
  date: string;
  state: ServiceState;
  /** Minutes the service was affected that day. */
  minutes?: number;
  /** What happened, e.g. the incident title. */
  note?: string;
}

export interface Latency {
  /** 24 hourly points, oldest first. All services have the same count. */
  p50: number[];
  p95: number[];
  target: number;
}

export interface StatusService {
  id: string;
  name: string;
  description?: string;
  /** The uptime bar, usually 90 days, oldest first. */
  days: UptimeDay[];
  /** A state of your own; without it, the running incidents that name the service decide. */
  state?: ServiceState;
  latency: Latency;
  /** A figure beside the chart title, e.g. { label: "Tokens per second", value: "84" }. */
  secondary?: { label: string; value: ReactNode };
}

export interface IncidentUpdate {
  kind: UpdateKind;
  at: TimeInput;
  text: string;
}

export interface StatusIncident {
  id: string;
  title: string;
  severity: Severity;
  startedAt: TimeInput;
  /** Known once it is over; running incidents count from `now`. */
  durationMinutes?: number;
  /** Service ids. */
  services: string[];
  updates: IncidentUpdate[];
}

export const ms = (t: TimeInput) => (t instanceof Date ? t.getTime() : typeof t === "number" ? t : new Date(t).getTime());

export const UPDATE_LABEL: Record<UpdateKind, string> = { investigating: "Investigating", identified: "Identified", monitoring: "Monitoring", resolved: "Resolved" };
export const SEVERITY_LABEL: Record<Severity, string> = { minor: "Minor", major: "Major", critical: "Critical" };
export const STATE_LABEL: Record<ServiceState, string> = { operational: "Operational", degraded: "Degraded", outage: "Outage" };
export const OVERALL_LABEL: Record<ServiceState, string> = { operational: "All systems operational", degraded: "Degraded performance", outage: "Major outage" };

const RANK: Record<ServiceState, number> = { operational: 0, degraded: 1, outage: 2 };
export const worst = (a: ServiceState, b: ServiceState): ServiceState => (RANK[b] > RANK[a] ? b : a);

/** The last update tells whether it is over. */
export function lastUpdate(i: StatusIncident): IncidentUpdate | undefined {
  return [...i.updates].sort((a, b) => ms(a.at) - ms(b.at)).at(-1);
}
export const isOpen = (i: StatusIncident) => lastUpdate(i)?.kind !== "resolved";

export const stateOfSeverity = (s: Severity): ServiceState => (s === "minor" ? "degraded" : "outage");

/** A service's state: the one you give it, or the worst running incident that names it. */
export function serviceState(service: Pick<StatusService, "id" | "state">, incidents: StatusIncident[]): ServiceState {
  if (service.state) return service.state;
  return incidents.filter((i) => isOpen(i) && i.services.includes(service.id)).reduce<ServiceState>((acc, i) => worst(acc, stateOfSeverity(i.severity)), "operational");
}

/** The worst of every service's state and the incidents still running. */
export function overallState(services: Pick<StatusService, "id" | "state">[], incidents: StatusIncident[]): ServiceState {
  const fromServices = services.reduce<ServiceState>((acc, s) => worst(acc, serviceState(s, incidents)), "operational");
  return incidents.filter(isOpen).reduce((acc, i) => worst(acc, stateOfSeverity(i.severity)), fromServices);
}

const DAY = 86_400_000;
const dayStart = (t: number) => Math.floor(t / DAY) * DAY;
export const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

/**
 * Works the day bars out of your incidents, so the bars and the timeline cannot disagree: `count` days ending on `end`,
 * oldest first. An incident that ran past midnight spreads its minutes over the days it ran; a day takes the worst
 * severity that touched the service. A running incident counts up to `from` (default `end`).
 */
export function daysFromIncidents(end: TimeInput, count: number, incidents: StatusIncident[], serviceId: string, from?: TimeInput): UptimeDay[] {
  const last = dayStart(ms(end));
  const until = ms(from ?? end);
  const days: UptimeDay[] = Array.from({ length: count }, (_, i) => ({ date: isoDay(last - (count - 1 - i) * DAY), state: "operational" }));
  for (const inc of incidents) {
    if (!inc.services.includes(serviceId)) continue;
    const start = ms(inc.startedAt);
    const stop = inc.durationMinutes != null ? start + inc.durationMinutes * 60_000 : Math.max(start, until);
    for (let d = dayStart(start); d < stop; d += DAY) {
      const idx = Math.round((d - (last - (count - 1) * DAY)) / DAY);
      if (idx < 0 || idx >= count) continue;
      const minutes = Math.round((Math.min(stop, d + DAY) - Math.max(start, d)) / 60_000);
      if (minutes <= 0) continue;
      const day = days[idx];
      const state = stateOfSeverity(inc.severity);
      days[idx] = { ...day, state: worst(day.state, state), minutes: inc.durationMinutes != null ? (day.minutes ?? 0) + minutes : day.minutes, note: day.note && day.note !== inc.title ? `${day.note}; ${inc.title}` : inc.title };
    }
  }
  return days;
}

/** Uptime in percent over the days, cut (never rounded up) to two decimals: 99.958 reads 99.95. */
export function uptimePercent(days: UptimeDay[]): string {
  if (days.length === 0) return "100%";
  const lost = days.reduce((n, d) => n + (d.state === "operational" ? 0 : (d.minutes ?? 0)), 0);
  const pct = 100 - (lost / (days.length * 1440)) * 100;
  const cut = Math.floor(pct * 100) / 100;
  return `${cut.toFixed(2)}%`;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  const part = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  if (h === 0) return part(m, "minute");
  return m === 0 ? part(h, "hour") : `${part(h, "hour")} ${part(m, "minute")}`;
}

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");
export const formatClock = (t: TimeInput) => {
  const d = new Date(ms(t));
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
};
export const formatDateTime = (t: TimeInput) => {
  const d = new Date(ms(t));
  return `${MONTH[d.getUTCMonth()]} ${d.getUTCDate()}, ${formatClock(t)}`;
};
export const formatDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${MONTH[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
};

/** "Nov 2, 2026: degraded, 23 minutes. model-a rate limited." */
export function daySentence(d: UptimeDay): string {
  if (d.state === "operational" && !d.minutes) return `${formatDay(d.date)}: operational.`;
  const what = d.state === "operational" ? "operational" : d.state === "degraded" ? "degraded" : "outage";
  return `${formatDay(d.date)}: ${what}${d.minutes ? `, ${formatDuration(d.minutes)}` : ""}.${d.note ? ` ${d.note}.` : ""}`;
}

/** 1,082 ms; from 2 seconds up, 2.6 s. */
export function formatLatency(v: number): string {
  if (v >= 2000) return `${Math.round((v / 1000) * 10) / 10} s`;
  return `${Math.round(v).toLocaleString("en-US")} ms`;
}

/** A scale with four steps that holds the largest value with a little air: 1,500 target gives 0 to 2,000. */
export function niceScale(max: number): { max: number; step: number } {
  const need = max * 1.1;
  const mag = 10 ** Math.floor(Math.log10(need / 4));
  for (const m of [1, 1.5, 2, 2.5, 5, 10]) {
    const step = m * mag;
    if (step * 4 >= need) return { max: step * 4, step };
  }
  return { max: need, step: need / 4 };
}

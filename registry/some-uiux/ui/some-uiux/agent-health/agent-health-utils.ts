/** Pure helpers for Agent Health: bands, signal status, countdown, period labels and the summarize input. No React. */

export type HealthStatus = "good" | "watch" | "risk";
export type HealthBand = "healthy" | "watch" | "attention";
export type HealthSignalKind = "rate" | "cost" | "latency" | "eval" | "override";

export interface HealthMilestone {
  /** What happens at the date: "Budget resets". */
  label: string;
  date: Date | string | number;
  /** When the stretch began: adds a progress bar for how far along it is. */
  startedAt?: Date | string | number;
}

export interface HealthCuts {
  healthy: number;
  watch: number;
}

export const DEFAULT_CUTS: HealthCuts = { healthy: 80, watch: 60 };

const DAY = 86_400_000;
const toMs = (d: Date | string | number) => (d instanceof Date ? d.getTime() : typeof d === "number" ? d : new Date(d).getTime());

/** Score at or above healthy is Healthy; at or above watch is Watch; below is Needs attention. */
export function bandOf(score: number, cuts: HealthCuts = DEFAULT_CUTS): HealthBand {
  return score >= cuts.healthy ? "healthy" : score >= cuts.watch ? "watch" : "attention";
}

export const BAND_LABEL: Record<HealthBand, string> = { healthy: "Healthy", watch: "Watch", attention: "Needs attention" };
export const STATUS_LABEL: Record<HealthStatus, string> = { good: "Good", watch: "Watch", risk: "At risk" };
export const bandStatus = (b: HealthBand): HealthStatus => (b === "healthy" ? "good" : b === "watch" ? "watch" : "risk");

/**
 * A signal's status: given, or worked out from `current` and `thresholds`. good above risk means higher is better
 * (good at or above `good`, at risk at or below `risk`); good below risk means lower is better.
 */
export function signalStatus(s: { status?: HealthStatus; current?: number; thresholds?: { good: number; risk: number } }): HealthStatus {
  if (s.status) return s.status;
  if (s.current === undefined || !s.thresholds) return "good";
  const { good, risk } = s.thresholds;
  const c = s.current;
  if (good >= risk) return c >= good ? "good" : c > risk ? "watch" : "risk";
  return c <= good ? "good" : c < risk ? "watch" : "risk";
}

/** 24h, 7d, 30d and 90d get their own labels; any other key is shown as it is. */
export function periodLabel(key: string): string {
  return ({ "24h": "24 hours", "7d": "7 days", "30d": "30 days", "90d": "90 days" } as Record<string, string>)[key] ?? key;
}

/** Whole calendar days from `asOf` to `date` (0 today, 1 tomorrow), in local time. */
export function daysUntil(date: Date | string | number, asOf: Date | string | number): number {
  const a = new Date(toMs(asOf));
  const b = new Date(toMs(date));
  const da = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const db = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((db - da) / DAY);
}

/** The countdown as text: "today", "tomorrow", "in 12 days" (or "12 days ago" once passed). */
export function countdownText(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 0) return `${-days} ${-days === 1 ? "day" : "days"} ago`;
  return `in ${days} days`;
}

/** How far along the stretch from startedAt to date `asOf` is, 0 to 100, or null without startedAt. */
export function stretchPercent(m: HealthMilestone, asOf: Date | string | number): number | null {
  if (m.startedAt === undefined) return null;
  const s = toMs(m.startedAt);
  const e = toMs(m.date);
  if (!(e > s)) return 100;
  return Math.round(Math.min(1, Math.max(0, (toMs(asOf) - s) / (e - s))) * 100);
}

/** "-9 vs the previous 7 days", with the sign always written. */
export function changeText(change: number, period: string): string {
  const sign = change > 0 ? "+" : change < 0 ? "-" : "±";
  return `${sign}${Math.abs(change)} vs the previous ${periodLabel(period)}`;
}

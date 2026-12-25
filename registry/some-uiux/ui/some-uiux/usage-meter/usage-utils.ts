/** @registry part-of="usage-meter" */
import type { ReactNode } from "react";
import { dateText } from "@/lib/some-uiux/utils";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { formatUsd } from "@/lib/some-uiux/status";
import type { AgentSnapshot } from "@/lib/some-uiux/types";

export type UsageState = "ok" | "warn" | "limit";
export type UsagePeriod = "7d" | "30d" | "cycle";
export type UsageGroupBy = "agent" | "model";

export interface UsageSegment {
  id: string;
  label: ReactNode;
  value: number;
  /** Any CSS colour. Default: a ramp of the accent colour, darkest for the biggest. */
  color?: string;
  icon?: ReactNode;
}

export interface UsageDay {
  /** A day alone, "2026-12-08", is that day for everyone. A moment counts on the reader's calendar. */
  date: Date | string | number;
  value: number;
  /** A day after today: drawn as a flat stub. Derived from the date when left out. */
  future?: boolean;
}

export interface UsageLimitAction {
  label: ReactNode;
  onAction?: () => unknown;
  workingLabel?: ReactNode;
  doneLabel?: ReactNode;
}

export interface UsageLimit {
  id: string;
  label: ReactNode;
  used: number;
  /** Leave out for unlimited. */
  total?: number | null;
  unit?: string;
  formatValue?: (n: number) => string;
  /** Opens the row in place with this text. */
  detail?: ReactNode;
  /** Opens the row in place with one button that runs in the row. */
  action?: UsageLimitAction;
}

const NUMBER = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const formatNumber = (n: number) => NUMBER.format(n);

/** How the card writes a number, and the unit word that follows a total ("of 10,000 credits"). usd needs no word. */
export function unitFormat(unit: string, formatValue?: (n: number) => string) {
  const usd = unit === "usd";
  return { fmt: formatValue ?? (usd ? formatUsd : formatNumber), word: usd ? "" : ` ${unit}` };
}

/** ok below warnAt, warn from warnAt, limit at 100%. No total: always ok. */
export function usageState(used: number, total: number | null | undefined, warnAt: number): UsageState {
  if (!total || total <= 0) return "ok";
  const share = used / total;
  return share >= 1 ? "limit" : share >= warnAt ? "warn" : "ok";
}

export type LimitState = "ok" | "almost" | "full";
/** A thin meter is almost full from 80% and full at 100%. */
export const limitState = (used: number, total: number): LimitState => (used >= total ? "full" : used / total >= 0.8 ? "almost" : "ok");

/** Share of the accent colour for segment `i` of `n`: 100% down to 42%. */
export const rampPercent = (i: number, n: number) => Math.round(n <= 1 ? 100 : 100 - (58 * i) / (n - 1));
export const rampColor = (i: number, n: number) => `color-mix(in srgb, var(--su-accent, var(--primary)) ${rampPercent(i, n)}%, var(--background))`;

/** "74" for 74.2%; "<1" for a sliver, so a used bar never says 0%. */
export function percentText(part: number, whole: number) {
  if (whole <= 0) return "0";
  const p = (part / whole) * 100;
  return part > 0 && p < 1 ? "<1" : String(Math.round(p));
}

const DAY = 86_400_000;
const HOUR = 3_600_000;

/** "Resets in 9 days", "Resets in 5 hours", "Resets in under an hour". */
export function resetsText(resetsAt: Date | string | number, now: number): string {
  const ms = new Date(resetsAt).getTime() - now;
  if (!Number.isFinite(ms)) return "";
  if (ms <= 0) return "Resets now";
  if (ms < HOUR) return "Resets in under an hour";
  if (ms < DAY) {
    const h = Math.round(ms / HOUR);
    return `Resets in ${h} ${h === 1 ? "hour" : "hours"}`;
  }
  const d = Math.ceil(ms / DAY);
  return `Resets in ${d} ${d === 1 ? "day" : "days"}`;
}

const EXACT = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const exactDate = (d: Date | string | number) => `Resets ${dateText(EXACT, new Date(d))}`;

const DAY_LABEL = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const DAY_UTC = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
/** "Tue 8 Dec" on the reader's calendar, or in `timeZone`: "UTC" until the reader's zone is known. */
export const dayLabel = (d: Date | string | number, timeZone?: "UTC") => dateText(timeZone ? DAY_UTC : DAY_LABEL, new Date(d));

const startOfDay = (t: Date | string | number, timeZone?: "UTC") => {
  // Without a time the text would be read as midnight UTC, the evening before in America.
  const d = new Date(typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t) ? `${t}T12:00:00${timeZone ? "Z" : ""}` : t);
  if (timeZone) d.setUTCHours(0, 0, 0, 0);
  else d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/**
 * The days a period shows: 7d and 30d are the last days up to today (days after today are kept as stubs only
 * for the cycle), cycle is every day given. Days are cut on the reader's calendar, or in UTC with `timeZone`.
 */
export function periodDays(daily: UsageDay[], period: UsagePeriod, now: number, timeZone?: "UTC"): { date: number; value: number | null }[] {
  const today = startOfDay(now, timeZone);
  const all = daily.map((d) => {
    const date = startOfDay(d.date, timeZone);
    const future = d.future ?? date > today;
    return { date, value: future ? null : d.value };
  });
  if (period === "cycle") return all;
  const past = all.filter((d) => d.value !== null);
  return past.slice(-(period === "7d" ? 7 : 30));
}

/** The caption a screen reader gets: "Daily usage, 22 days: 6,985 credits in total, peak 501 credits on Sun 22 Nov." */
export function dailyCaption(days: { date: number; value: number | null }[], fmt: (n: number) => string, word: string, timeZone?: "UTC") {
  const real = days.filter((d): d is { date: number; value: number } => d.value !== null);
  if (!real.length) return "Daily usage: no data yet.";
  const total = real.reduce((n, d) => n + d.value, 0);
  const peak = real.reduce((a, b) => (b.value > a.value ? b : a));
  return `Daily usage, ${real.length} days: ${fmt(total)}${word} in total, peak ${fmt(peak.value)}${word} on ${dayLabel(peak.date, timeZone)}.`;
}

/** The provider a model name belongs to, for "per model" grouping. */
export function providerOf(model?: string): string {
  if (!model) return "Other";
  const rules: [RegExp, string][] = [
    [/claude|opus|sonnet|haiku/i, "Anthropic"],
    [/gpt|openai|\bo\d\b|codex/i, "OpenAI"],
    [/gemini|gemma|google/i, "Google"],
    [/llama|meta/i, "Meta"],
    [/mistral|mixtral|codestral/i, "Mistral"],
    [/deepseek/i, "DeepSeek"],
    [/grok|xai/i, "xAI"],
    [/qwen/i, "Qwen"],
  ];
  return rules.find(([re]) => re.test(model))?.[1] ?? model;
}

/** Segments from a run: spend per agent, or per model provider, biggest first. Agents with no spend are left out. */
export function segmentsFromRun(snap: AgentSnapshot, groupBy: UsageGroupBy): UsageSegment[] {
  const out = new Map<string, UsageSegment>();
  for (const a of snap.actors) {
    if (a.type !== "agent" || !a.spend || a.spend <= 0) continue;
    const key = groupBy === "agent" ? a.id : providerOf(a.model);
    const prev = out.get(key);
    if (prev) prev.value += a.spend;
    else out.set(key, { id: key, label: groupBy === "agent" ? a.label : key, value: a.spend, icon: groupBy === "agent" ? (a.icon ?? modelIcon(a.model)) : modelIcon(a.model) });
  }
  return [...out.values()].sort((a, b) => b.value - a.value);
}

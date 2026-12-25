import { diffLines } from "@/components/ui/some-uiux/diff/diff-core";
import { dateText } from "@/lib/some-uiux/utils";

export type PromptRole = "system" | "user" | "assistant";

export interface PromptMessage {
  role: PromptRole;
  content: string;
}

/** What a version did in production or in an eval. */
export interface VersionMetrics {
  calls: number;
  /** Total cost of those calls, USD. */
  costUsd: number;
  /** Mean eval or feedback score, 0 to 1. */
  score?: number;
  /** Median latency in ms. */
  latencyMs?: number;
}

export interface PromptVersion {
  /** 1, 2, 3 … in the order they were saved. */
  version: number;
  messages: PromptMessage[];
  model?: string;
  temperature?: number;
  /** Why this version exists. */
  commitMessage?: string;
  author: string;
  /** ISO time. */
  createdAt: string;
  /** Labels on this version when the block keeps them (production, staging …). */
  labels?: string[];
  metrics?: VersionMetrics;
}

export interface PromptRecord {
  id: string;
  name: string;
  versions: PromptVersion[];
}

/** Which version each label points at. A label sits on one version at most. */
export type LabelMap = Record<string, number>;

/*
 * Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/prompts/id/{PromptEditor.tsx,
 * arrayDiffViewer.tsx} @9254d10e5f11 and langfuse/langfuse (MIT, © 2023-2026 ClickHouse, Inc.)
 * web/src/features/prompts/components/SetPromptVersionLabels/index.tsx @d20df5ee86a5. Modified by some-uiux.
 *
 * Pure helpers for PromptRegistry: versions, labels that sit on exactly one version, the text a diff compares,
 * template variables and metric deltas.
 */

export const PRODUCTION = "production";

export function labelsFromVersions(versions: PromptVersion[]): LabelMap {
  const map: LabelMap = {};
  for (const v of [...versions].sort((a, b) => a.version - b.version)) for (const l of v.labels ?? []) map[l] = v.version;
  return map;
}

const ORDER = (l: string) => (l === PRODUCTION ? 0 : l === "staging" ? 1 : 2);

/** The labels on one version: production first, then staging, then the rest by name. */
export function labelsOn(map: LabelMap, version: number): string[] {
  return Object.keys(map)
    .filter((l) => map[l] === version)
    .sort((a, b) => ORDER(a) - ORDER(b) || a.localeCompare(b));
}

/** A label name a person may create: lower case letters, digits, - and _, up to 32, not "latest". */
export function labelProblem(name: string, existing: string[]): string | null {
  const n = name.trim();
  if (!n) return "Type a name.";
  if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(n)) return "Use lower case letters, digits, - and _ (up to 32).";
  if (n === "latest") return "latest always follows the newest version.";
  if (existing.includes(n)) return "This label already exists.";
  return null;
}

/** The text two versions are compared on: each message under its role, then the settings. */
export function promptText(v: PromptVersion): string {
  const parts = v.messages.map((m) => `[${m.role}]\n${m.content}`);
  const settings = [v.model ? `model: ${v.model}` : "", v.temperature !== undefined ? `temperature: ${v.temperature}` : ""].filter(Boolean);
  if (settings.length) parts.push(`[settings]\n${settings.join("\n")}`);
  return parts.join("\n\n");
}

/** Lines added and removed from `a` to `b`. */
export function changeCount(a: PromptVersion, b: PromptVersion): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const op of diffLines(promptText(a), promptText(b))) {
    if (op.type === "add") added++;
    else if (op.type === "del") removed++;
  }
  return { added, removed };
}

/** The {{variables}} a version's messages use, in order of first use. */
export function variablesOf(v: PromptVersion): string[] {
  const out: string[] = [];
  for (const m of v.messages) for (const hit of m.content.matchAll(/\{\{\s*([\w.-]+)\s*\}\}/g)) if (!out.includes(hit[1]!)) out.push(hit[1]!);
  return out;
}

export const costPerCall = (m?: VersionMetrics) => (m && m.calls ? m.costUsd / m.calls : undefined);

export type MetricKey = "score" | "costPerCall" | "latencyMs";

/** The value of a metric on a version; undefined when it has none. */
export function metricOf(v: PromptVersion, key: MetricKey): number | undefined {
  if (key === "costPerCall") return costPerCall(v.metrics);
  return v.metrics?.[key];
}

/** Whether a change from a to b is better: a higher score, a lower cost or latency. */
export const better = (key: MetricKey, a: number, b: number) => (key === "score" ? b > a : b < a);

export function formatMetric(key: MetricKey, v: number | undefined): string {
  if (v === undefined) return "—";
  if (key === "score") return v.toFixed(2);
  if (key === "latencyMs") return v >= 1000 ? `${(v / 1000).toFixed(2)} s` : `${Math.round(v)} ms`;
  return v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(3)}`;
}

/** "+0.06", "−$0.0004", "−120 ms": the signed change from a to b in the metric's unit. */
export function formatDelta(key: MetricKey, a: number, b: number): string {
  const d = b - a;
  const sign = d > 0 ? "+" : d < 0 ? "−" : "±";
  const abs = Math.abs(d);
  if (key === "score") return `${sign}${small(abs, 2)}`;
  if (key === "latencyMs") return `${sign}${abs >= 1000 ? `${(abs / 1000).toFixed(2)} s` : `${Math.round(abs)} ms`}`;
  return `${sign}$${small(abs, abs < 0.01 ? 4 : 3)}`;
}

/** Fixed decimals, or one significant digit when that would round a real change to zero. */
function small(a: number, digits: number): string {
  const fixed = a.toFixed(digits);
  return a > 0 && Number(fixed) === 0 ? String(Number(a.toPrecision(1))) : fixed;
}

export function compactNumber(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
/** "Dec 9, 14:05 UTC", the same on the server and in every browser. */
export const formatWhen = (iso: string) => `${dateText(DATE, new Date(iso))} UTC`;

const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
/** "Dec 9" in UTC. */
export const formatDay = (iso: string) => DAY.format(new Date(iso));

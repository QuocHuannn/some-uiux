/** Types, helpers and the invented sample for Prompt Studio: a yoga studio's note about a moved class. */
import type { ReactNode } from "react";

export type StudioThinking = "low" | "medium" | "high";

export interface StudioVersion {
  id: string;
  /** Short label such as "v4". */
  label: string;
  /** What changed, in a few words. */
  message: string;
  author: { name: string; avatar?: string };
  /** ISO date. */
  createdAt: string;
  system: string;
  user: string;
}

export interface StudioCase {
  id: string;
  /** A word or two: all cases sit side by side in one control. */
  label: string;
  values: Record<string, string>;
}

export interface StudioModel {
  id: string;
  name: string;
  /** Dollars per million tokens. */
  input: number;
  output: number;
  defaultThinking?: StudioThinking;
  mark?: ReactNode;
}

export interface StudioRunRequest {
  template: { system: string; user: string };
  rendered: { system: string; user: string };
  values: Record<string, string>;
  model: string;
  thinking: StudioThinking;
  caseId: string | null;
  versionId: string;
}

const VAR = /\{\{\s*([A-Za-z_][\w-]*)\s*\}\}/g;

/** Variable names in order of first appearance. */
export function variablesIn(...texts: string[]): string[] {
  const out: string[] = [];
  for (const t of texts) for (const m of t.matchAll(VAR)) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}

export const render = (text: string, values: Record<string, string>) => text.replace(VAR, (_, name: string) => values[name]?.trim() || `[${name}]`);

export const estimateTokens = (text: string) => Math.max(1, Math.ceil(text.length / 4));

export function formatCost(usd: number): string {
  if (usd === 0) return "$0";
  if (usd < 0.0001) return "under $0.0001";
  return usd < 0.01 ? `$${usd.toFixed(4)}` : `$${usd.toFixed(3)}`;
}

/** "today", "yesterday", "4 days ago", or the date when `now` is not known. */
export function relativeDay(iso: string, now?: number): string {
  const d = new Date(iso);
  if (now === undefined) return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const days = Math.floor((now - d.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export type DiffPart = { kind: "same" | "del" | "ins"; text: string };

/** Word diff: skips identical leading and trailing words, then runs an LCS on the middle. */
export function wordDiff(a: string, b: string): DiffPart[] {
  const A = a.match(/\S+\s*|\s+/g) ?? [];
  const B = b.match(/\S+\s*|\s+/g) ?? [];
  let s = 0;
  while (s < A.length && s < B.length && A[s] === B[s]) s++;
  let e = 0;
  while (e < A.length - s && e < B.length - s && A[A.length - 1 - e] === B[B.length - 1 - e]) e++;
  const a2 = A.slice(s, A.length - e);
  const b2 = B.slice(s, B.length - e);
  const n = a2.length;
  const m = b2.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a2[i].trim() === b2[j].trim() ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: DiffPart[] = [];
  const push = (kind: DiffPart["kind"], text: string) => {
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.text += text;
    else if (text) out.push({ kind, text });
  };
  push("same", A.slice(0, s).join(""));
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a2[i].trim() === b2[j].trim()) {
      push("same", b2[j]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) push("del", a2[i++]);
    else push("ins", b2[j++]);
  }
  while (i < n) push("del", a2[i++]);
  while (j < m) push("ins", b2[j++]);
  push("same", A.slice(A.length - e).join(""));
  return out;
}

const SYSTEM_V1 = "You let members of Juniper Studio know when a class they booked changes.";
const SYSTEM_V2 =
  "You draft short notes for Juniper Studio members whose booked class moved or was cancelled.\n\nOpen with the change itself, then explain in your own words what it means for their class pass.\n\nClass pass rule: {{pass_rule}}";
const SYSTEM_V3 =
  "You draft short notes for Juniper Studio members whose booked class moved or was cancelled.\n\nOpen with the change itself, then explain in your own words what it means for their class pass. Offer another class instead of money back.\n\nClass pass rule: {{pass_rule}}";

export const SAMPLE_VERSIONS: StudioVersion[] = [
  { id: "v3", label: "v3", message: "Offer a class, not money", author: { name: "Mira Halvorsen" }, createdAt: "2026-12-09T10:20:00Z", system: SYSTEM_V3, user: "{{member}} booked {{class_name}}. It is now at {{new_time}}. Ask whether that still suits them." },
  { id: "v2", label: "v2", message: "Explain the pass rule", author: { name: "Jonah Abara" }, createdAt: "2026-12-02T16:05:00Z", system: SYSTEM_V2, user: "{{member}} booked {{class_name}}. It is now at {{new_time}}. Ask whether that still suits them." },
  { id: "v1", label: "v1", message: "First draft", author: { name: "Mira Halvorsen" }, createdAt: "2026-11-20T13:15:00Z", system: SYSTEM_V1, user: "{{member}}'s {{class_name}} moved to {{new_time}}." },
];

export const SAMPLE_CASES: StudioCase[] = [
  { id: "this-week", label: "This week", values: { member: "Oskar", class_name: "Thursday Flow", new_time: "7:30 pm", pass_rule: "A class moved within the same week keeps the booking; cancelling it returns the class to the pass." } },
  { id: "same-day", label: "Same day", values: { member: "Wren", class_name: "Sunrise Vinyasa", new_time: "8:15 am tomorrow", pass_rule: "If we change a class on the day itself, the member gets one extra class on their pass." } },
  { id: "holiday", label: "Holiday", values: { member: "Amara", class_name: "Saturday Yin", new_time: "", pass_rule: "Cancelled classes go back on the pass automatically." } },
];

export const SAMPLE_MODELS: StudioModel[] = [
  { id: "lumen-4", name: "Lumen 4", input: 1.2, output: 6, defaultThinking: "medium" },
  { id: "lumen-4-pro", name: "Lumen 4 Pro", input: 6, output: 30, defaultThinking: "high" },
  { id: "kestrel-k2", name: "Kestrel K2", input: 0.3, output: 1.2, defaultThinking: "low" },
];

/** The sample's fixed "today", so its relative dates never age. */
export const SAMPLE_NOW = Date.UTC(2026, 11, 12, 9, 0);

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

/** A local stand-in for a model: writes a plausible reply from the values. The first Same day run fails once. */
export function createSimulatedRunner() {
  let failed = false;
  return async function* simulated(req: StudioRunRequest, signal: AbortSignal): AsyncGenerator<string> {
    await wait(req.thinking === "high" ? 1100 : req.thinking === "medium" ? 800 : 500, signal);
    if (req.caseId === "same-day" && !failed) {
      failed = true;
      throw new Error("The model is busy right now (simulated). Try again in a moment.");
    }
    const v = req.values;
    const name = v.member?.trim() || "there";
    const cls = v.class_name?.trim() || "your class";
    const when = v.new_time?.trim();
    const rule = v.pass_rule?.trim();
    const text = when
      ? `${name}, your ${cls} has a new time: ${when}. Does that still fit your week? ${rule ? `Either way your pass is covered: ${rule.charAt(0).toLowerCase()}${rule.slice(1)}` : ""} Reply to this note and we will sort it out. Juniper Studio`
      : `${name}, ${cls} will not run this time and we are sorry for the change. ${rule || "Your pass is untouched."} Pick any other class this week and it is on us. Juniper Studio`;
    for (const chunk of text.replace(/\s+/g, " ").match(/\S+\s*/g) ?? []) {
      await wait(28, signal);
      yield chunk;
    }
  };
}

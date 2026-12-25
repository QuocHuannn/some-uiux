/** Pure helpers for Writing Assistant: word counts, a word-level diff, the built-in stand-in model. */

export type RewriteAction = "shorten" | "fix-tone" | "polish" | "translate" | (string & {});

export interface WritingSuggestion {
  id: string;
  label: string;
  /** Rewrites the selection. Built in: shorten, fix-tone, polish, translate; any other string is passed to respond. */
  action?: RewriteAction;
  /** Without an action, the chip sends this as a message. */
  prompt?: string;
}

export const DEFAULT_SUGGESTIONS: WritingSuggestion[] = [
  { id: "shorten", label: "Shorten", action: "shorten" },
  { id: "fix-tone", label: "Fix the tone", action: "fix-tone" },
  { id: "polish", label: "Polish", action: "polish" },
  { id: "translate", label: "Translate", action: "translate" },
  { id: "reply", label: "Draft a reply", prompt: "Draft a reply" },
];

export const SAMPLE_TAKE = "Tell them the launch moved to next Thursday because the design review ran long";
export const SAMPLE_DRAFT =
  "Thanks for waiting. The launch moves to next Thursday because the design review ran long, and we would rather ship it right. I will send the new checklist tomorrow morning.";

export const words = (t: string) => t.trim().split(/\s+/).filter(Boolean);
export const countWords = (t: string) => words(t).length;

/** The selection as one line for "Working on", cut at 55 characters. */
export function clip(text: string, max = 55): string {
  const one = text.replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max).trimEnd()}…` : one;
}

export type DiffPart = { type: "same" | "del" | "ins"; text: string };

/** Word-level diff: runs of unchanged, removed and added words (a removal is followed by its replacement). */
export function wordDiff(a: string, b: string): DiffPart[] {
  const x = words(a);
  const y = words(b);
  const n = x.length;
  const m = y.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) lcs[i][j] = x[i] === y[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const raw: DiffPart[] = [];
  const push = (type: DiffPart["type"], w: string) => {
    const last = raw[raw.length - 1];
    if (last && last.type === type) last.text += ` ${w}`;
    else raw.push({ type, text: w });
  };
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) {
      push("same", x[i]);
      i++;
      j++;
    } else if (j < m && (i === n || lcs[i][j + 1] >= lcs[i + 1][j])) push("ins", y[j++]);
    else push("del", x[i++]);
  }
  // Put a removal before the addition that replaces it.
  for (let k = 0; k < raw.length - 1; k++) if (raw[k].type === "ins" && raw[k + 1].type === "del") [raw[k], raw[k + 1]] = [raw[k + 1], raw[k]];
  return raw;
}

/** Share of words that changed, 0..1. */
export function changeRatio(parts: DiffPart[]): number {
  let changed = 0;
  let total = 0;
  for (const p of parts) {
    const c = countWords(p.text);
    total += p.type === "ins" ? 0 : c;
    if (p.type !== "same") changed += p.type === "del" ? c : 0;
  }
  return total ? changed / total : 0;
}

export const ACTION_LABEL: Record<string, string> = { shorten: "Shorten", "fix-tone": "Fix the tone", polish: "Polish", translate: "Translate" };

const TRIMS: [RegExp, string][] = [
  [/\bWe would like to inform you that the /g, "The "],
  [/\bI would like to inform you that the /g, "The "],
  [/\bwe would like to inform you that /g, ""],
  [/ a lot\b/g, ""],
  [/\bin order to\b/g, "to"],
  [/\b(very|really|just|quite) /g, ""],
];

/** What the built-in stand-in returns for a rewrite action (no model call). */
export function standIn(action: string, selection: string): string {
  if (action === "shorten") return TRIMS.reduce((t, [re, to]) => t.replace(re, to), selection);
  if (action === "translate") return /^\S/.test(selection) ? `Bonjour, ${selection.charAt(0).toLowerCase()}${selection.slice(1)}` : selection;
  return selection;
}

/** A stand-in for `respond`, for demos: small rewrites of the selection, and one fixed draft for a plain message. */
export async function sampleRespond(_message: string, { selection, action }: { selection: string; action?: RewriteAction; signal: AbortSignal }): Promise<string> {
  await new Promise((r) => setTimeout(r, 900));
  return action ? standIn(action, selection) : SAMPLE_DRAFT;
}

export function* chunkWords(text: string): Generator<string> {
  for (const m of text.matchAll(/\S+\s*/g)) yield m[0];
}

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

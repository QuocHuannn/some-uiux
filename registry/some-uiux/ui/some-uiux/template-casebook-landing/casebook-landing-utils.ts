/** @registry part-of="template-casebook-landing" */
/**
 * Pure helpers for the Docket landing (CasebookLandingTemplate). No React. The pixel dither that frays the edge of a
 * band, the case a typed question matches, the policy read back as sentences and the monthly statement for a number of
 * filed cases.
 */

/** A tiny seeded random, so the same seed always frays the same way (server and client agree). */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/**
 * The cells of a frayed edge: `rows` rows of `cols` cells, each row denser than the one above, from a few stray pixels
 * at the top to solid at the bottom. Returns, per row, the filled column indexes. The tile repeats sideways.
 */
export function ditherRows(rows: number, cols: number, seed = 7): number[][] {
  const rnd = seeded(seed);
  const out: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const t = (r + 1) / rows;
    const density = Math.min(1, 0.04 + t * t * 1.05);
    const row: number[] = [];
    for (let c = 0; c < cols; c++) if (rnd() < density) row.push(c);
    out.push(row);
  }
  return out;
}

export interface CaseKeys {
  id: string;
  keys: string[];
}

/** The case whose keys match most words of a typed question. Null when nothing matches. */
export function matchCase(question: string, cases: readonly CaseKeys[]): string | null {
  const words = question.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  let best: string | null = null;
  let score = 0;
  for (const c of cases) {
    const s = c.keys.reduce((n, k) => n + (words.some((w) => w.startsWith(k) || k.startsWith(w)) ? 1 : 0), 0);
    if (s > score) {
      score = s;
      best = c.id;
    }
  }
  return best;
}

export type Level = "own" | "ask" | "never";

/** "a", "a and b", "a, b and c". */
export function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** The policy as the analyst reads it back: what it does on its own, what it asks first and what it never does. */
export function readback(actions: readonly { id: string; verb: string }[], levels: Record<string, Level>): string {
  const by = (l: Level) => actions.filter((a) => levels[a.id] === l).map((a) => a.verb);
  const own = by("own");
  const ask = by("ask");
  const never = by("never");
  const parts: string[] = [];
  if (own.length) parts.push(`The analyst will ${listOf(own)} on its own.`);
  else parts.push("The analyst does nothing on its own.");
  if (ask.length) parts.push(`It asks you before it will ${listOf(ask)}.`);
  if (never.length) parts.push(`It will never ${listOf(never)}.`);
  return parts.join(" ");
}

/** Cases free every month. */
export const FREE_CASES = 20;
/** Price per filed case after the free ones, in dollars. */
export const CASE_PRICE = 1.8;

export interface StatementLine {
  label: string;
  amount: number;
}

/** The month's statement: the free cases, the paid ones and each add-on, adding up to the total. */
export function statementFor(cases: number, addons: readonly { label: string; price: number; on: boolean }[]): { lines: StatementLine[]; total: number } {
  const free = Math.min(cases, FREE_CASES);
  const paid = Math.max(0, cases - FREE_CASES);
  const lines: StatementLine[] = [{ label: `${free} of ${FREE_CASES} free cases`, amount: 0 }];
  if (paid) lines.push({ label: `${paid} cases × $${CASE_PRICE.toFixed(2)}`, amount: Math.round(paid * CASE_PRICE * 100) / 100 });
  for (const a of addons) if (a.on) lines.push({ label: a.label, amount: a.price });
  const total = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
  return { lines, total };
}

/** Dollars as "$216" or "$1.80". */
export function money(n: number): string {
  return Number.isInteger(n) ? `$${n.toLocaleString("en-US")}` : `$${n.toFixed(2)}`;
}

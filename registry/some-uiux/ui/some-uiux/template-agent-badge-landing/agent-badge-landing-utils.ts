/** @registry part-of="template-agent-badge-landing" */
/**
 * Pure helpers for the Lanyard landing (AgentBadgeLandingTemplate). No React. Which calls a badge lets through, the
 * checks a run writes down, the price of a wall of badges, the code that issues a badge and the logo wall's swaps.
 */

/** One call the agent makes on a run: the tool, the scope it needs and what it does. */
export interface AgentCall {
  tool: string;
  scope: string;
  /** What the call did when it went through. */
  did: string;
  /** What it wanted to do, for the ask when it is turned away. */
  wants: string;
  at: string;
}

export type Verdict = "in" | "out";

export interface CheckResult extends AgentCall {
  verdict: Verdict;
  /** Let through on a one-time pass, not by the badge. */
  pass?: boolean;
}

/**
 * Check every call against the badge's granted scopes, in order. A call whose scope is not granted is turned away
 * unless it holds a one-time pass.
 */
export function runChecks(calls: readonly AgentCall[], granted: readonly string[], passes: readonly string[] = []): CheckResult[] {
  return calls.map((c) => {
    if (granted.includes(c.scope)) return { ...c, verdict: "in" };
    if (passes.includes(c.tool)) return { ...c, verdict: "in", pass: true };
    return { ...c, verdict: "out" };
  });
}

/** How many checks went each way. */
export function tally(results: readonly CheckResult[]): { in: number; out: number } {
  let i = 0;
  for (const r of results) if (r.verdict === "in") i++;
  return { in: i, out: results.length - i };
}

/** The last check that was turned away, else the last check. What the badge's foot line reports. */
export function lastWord(results: readonly CheckResult[]): CheckResult | undefined {
  const outs = results.filter((r) => r.verdict === "out");
  return outs[outs.length - 1] ?? results[results.length - 1];
}

/** Toggle a scope id in a list, keeping the canonical order of `all`. */
export function toggleScope(granted: readonly string[], id: string, all: readonly string[]): string[] {
  const set = new Set(granted);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  return all.filter((s) => set.has(s));
}

/** The first badge-free calls on the wall. */
export const FREE_BADGES = 5;

/** A month for `badges` badges: five free, then $2 a badge up to 50, $1 each after. */
export function monthlyPrice(badges: number): number {
  const n = Math.max(0, Math.round(badges));
  const paidLow = Math.max(0, Math.min(n, 50) - FREE_BADGES);
  const paidHigh = Math.max(0, n - 50);
  return paidLow * 2 + paidHigh;
}

/** "1 day", "14 days". */
export function daysLabel(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"}`;
}

/** The code that issues a badge, in TypeScript or curl. */
export function issueCode(lang: "ts" | "curl", o: { brand: string; agent: string; scopes: readonly string[]; days: number; cap: number }): string {
  const pkg = o.brand.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const env = `${pkg.toUpperCase()}_KEY`;
  const scopes = o.scopes.map((s) => `"${s}"`).join(", ");
  if (lang === "curl")
    return [
      `curl https://api.${pkg}.dev/v1/badges \\`,
      `  -H "Authorization: Bearer $${env}" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '{`,
      `    "agent": "${o.agent}",`,
      `    "scopes": [${scopes}],`,
      `    "expires_in": "${o.days}d",`,
      `    "spend_cap": { "usd": ${o.cap} }`,
      `  }'`,
      ``,
      `# The response carries badge.key; every tool checks it.`,
    ].join("\n");
  const cls = o.brand.replace(/[^A-Za-z0-9]/g, "");
  return [
    `import { ${cls} } from "@${pkg}/sdk";`,
    ``,
    `const ${pkg} = new ${cls}(process.env.${env});`,
    ``,
    `const badge = await ${pkg}.badges.issue({`,
    `  agent: "${o.agent}",`,
    `  scopes: [${scopes}],`,
    `  expiresIn: "${o.days}d",`,
    `  spendCap: { usd: ${o.cap} },`,
    `});`,
    ``,
    `// Hand badge.key to the agent; every tool checks it.`,
  ].join("\n");
}

/**
 * The logo wall after `tick` swaps: `slots` names on show, picked from `names`. Each swap replaces one slot, walking the
 * slots in a fixed shuffled order, with the next name not on show. Same tick, same wall.
 */
export function wallAt(names: readonly string[], slots: number, tick: number): string[] {
  const shown = names.slice(0, slots);
  const order = [3, 0, 6, 1, 5, 2, 7, 4].filter((i) => i < slots);
  let next = slots;
  for (let t = 0; t < tick; t++) {
    const slot = order[t % order.length]!;
    let guard = 0;
    while (shown.includes(names[next % names.length]!) && guard++ < names.length) next++;
    shown[slot] = names[next % names.length]!;
    next++;
  }
  return shown;
}

/** The slot that changed between two walls, or -1. */
export function changedSlot(a: readonly string[], b: readonly string[]): number {
  return a.findIndex((n, i) => n !== b[i]);
}

export interface LogEntry {
  id: string;
  at: string;
  text: string;
  who: string;
  verdict: Verdict;
}

/** Filter the check log by its segmented control. */
export function filterLog(entries: readonly LogEntry[], f: "all" | "in" | "out"): LogEntry[] {
  return f === "all" ? [...entries] : entries.filter((e) => e.verdict === f);
}

/** A clock time `minutes` after "14:04", as the log prints it. */
export function clockAfter(base: string, minutes: number): string {
  const [h, m] = base.split(":").map(Number);
  const t = (h! * 60 + m! + minutes) % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/** The masked key: prefix, dots, then the tail. Revealed: the whole key. */
export function maskKey(prefix: string, body: string, tail: string, revealed: boolean): string {
  return revealed ? `${prefix}${body}${tail}` : `${prefix}${"•".repeat(body.length)}${tail}`;
}

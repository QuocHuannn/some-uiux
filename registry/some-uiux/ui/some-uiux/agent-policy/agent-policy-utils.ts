export type PolicyOutcome = "allow" | "ask" | "deny";

export interface ToolRule {
  id: string;
  /** Tool pattern: `*` any text, `?` one character, case-insensitive, whole text. */
  tool: string;
  /** Optional arguments pattern, same rules. */
  args?: string;
  outcome: PolicyOutcome;
}
export interface ScopeRule {
  id: string;
  pattern: string;
  outcome: PolicyOutcome;
}
export interface Policy {
  fallback: PolicyOutcome;
  tools: ToolRule[];
  files: ScopeRule[];
  hosts: ScopeRule[];
  caps: { spendUsd?: number; steps?: number };
}
export interface PolicyCase {
  tool: string;
  args?: string;
  paths?: string[];
  hosts?: string[];
  costUsd?: number;
}
export interface PolicyUsage {
  spentUsd?: number;
  steps?: number;
}
export type PolicyRuleKind = "tool" | "file" | "host" | "fallback" | "cap";
export interface PolicyDecision {
  outcome: PolicyOutcome;
  /** "Asks first: tool rule shell, git push*" */
  reason: string;
  /** The rule that decides. */
  rule: { kind: PolicyRuleKind; id?: string };
  /** Every rule that matched (the deciding one included). */
  matches: string[];
}

export const OUTCOME_COPY: Record<PolicyOutcome, { label: string; verb: string }> = {
  allow: { label: "Allow", verb: "Runs without asking" },
  ask: { label: "Ask", verb: "Asks first" },
  deny: { label: "Deny", verb: "Blocked" },
};
const RANK: Record<PolicyOutcome, number> = { allow: 0, ask: 1, deny: 2 };

const escape = (s: string) => s.replace(/[.+^${}()|[\]\\]/g, "\\$&");

/** Tools and arguments: `*` is any text, `?` one character, case does not matter, the whole text must match. */
export function textGlob(pattern: string, text: string): boolean {
  const re = escape(pattern).replace(/\*/g, ".*").replace(/\?/g, ".");
  return new RegExp(`^${re}$`, "is").test(text);
}

const foldPath = (p: string) => p.replace(/\\/g, "/").replace(/(^|\/)\.\//g, "$1");

/** Paths: `**` crosses folders and can match none, `*` stays inside one folder name. */
export function pathGlob(pattern: string, text: string): boolean {
  const src = foldPath(pattern);
  let re = "";
  for (let i = 0; i < src.length; ) {
    if (src.startsWith("/**/", i)) {
      re += "(?:/|/.*/)";
      i += 4;
    } else if (src.startsWith("/**", i) && i + 3 === src.length) {
      re += "(?:/.*)?";
      i += 3;
    } else if (src.startsWith("**", i)) {
      re += ".*";
      i += 2;
    } else if (src[i] === "*") {
      re += "[^/]*";
      i++;
    } else if (src[i] === "?") {
      re += "[^/]";
      i++;
    } else {
      re += escape(src[i]!);
      i++;
    }
  }
  return new RegExp(`^${re}$`, "i").test(foldPath(text));
}

const bareHost = (h: string) =>
  h
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/^.*@/, "")
    .replace(/:\d+$/, "");

/** Hosts: `*.acme.dev` is any subdomain at any depth but not `acme.dev`; `*` is every host. Scheme, port and path are ignored. */
export function hostGlob(pattern: string, text: string): boolean {
  const p = bareHost(pattern);
  const h = bareHost(text);
  if (p === "*") return true;
  if (p.startsWith("*.")) return h.endsWith(p.slice(1)) && h.length > p.length - 1;
  return new RegExp(`^${escape(p).replace(/\*/g, ".*").replace(/\?/g, ".")}$`, "i").test(h);
}

/** Paths and hosts found in a call's arguments. */
export function caseTargets(args: string | undefined): { paths: string[]; hosts: string[] } {
  const paths: string[] = [];
  const hosts: string[] = [];
  for (const raw of (args ?? "").split(/\s+/)) {
    const tok = raw.replace(/^["'`(\[]+|["'`)\],;]+$/g, "").replace(/^[\w-]+=(?=\S*[/:])/, "");
    if (!tok) continue;
    const url = tok.match(/^[a-z][a-z0-9+.-]*:\/\/([^/?#\s]+)/i);
    if (url) {
      hosts.push(bareHost(url[1]!));
      continue;
    }
    if (/^(~|\.{1,2})?\//.test(tok) || /^[\w.-]+\/[\w./*-]*$/.test(tok)) paths.push(tok.replace(/[?#].*$/, ""));
  }
  return { paths, hosts };
}

const money = (n: number) => `$${n.toFixed(2)}`;

/** The same matching the editor uses: every rule that matches is collected, the strictest outcome wins (Deny, Ask, Allow), caps are checked first. */
export function evaluatePolicy(policy: Policy, call: PolicyCase, usage: PolicyUsage = {}): PolicyDecision {
  const { spendUsd, steps } = policy.caps;
  const spent = (usage.spentUsd ?? 0) + (call.costUsd ?? 0);
  if (spendUsd !== undefined && spent > spendUsd) {
    return { outcome: "deny", reason: `${OUTCOME_COPY.deny.verb}: the run would spend ${money(spent)}, over the ${money(spendUsd)} cap`, rule: { kind: "cap", id: "spend" }, matches: [] };
  }
  if (steps !== undefined && (usage.steps ?? 0) + 1 > steps) {
    return { outcome: "deny", reason: `${OUTCOME_COPY.deny.verb}: this would be step ${(usage.steps ?? 0) + 1}, over the cap of ${steps}`, rule: { kind: "cap", id: "steps" }, matches: [] };
  }
  const found = caseTargets(call.args);
  const paths = call.paths ?? found.paths;
  const hosts = call.hosts ?? found.hosts;
  const hits: { kind: PolicyRuleKind; id: string; outcome: PolicyOutcome; label: string }[] = [];
  for (const r of policy.tools) {
    if (r.tool && textGlob(r.tool, call.tool) && (!r.args || textGlob(r.args, call.args ?? ""))) hits.push({ kind: "tool", id: r.id, outcome: r.outcome, label: `tool rule ${r.tool}${r.args ? `, ${r.args}` : ""}` });
  }
  for (const r of policy.files) {
    const p = r.pattern && paths.find((x) => pathGlob(r.pattern, x));
    if (p) hits.push({ kind: "file", id: r.id, outcome: r.outcome, label: `file scope ${r.pattern} (${p})` });
  }
  for (const r of policy.hosts) {
    const h = r.pattern && hosts.find((x) => hostGlob(r.pattern, x));
    if (h) hits.push({ kind: "host", id: r.id, outcome: r.outcome, label: `network scope ${r.pattern} (${h})` });
  }
  if (!hits.length) return { outcome: policy.fallback, reason: `${OUTCOME_COPY[policy.fallback].verb}: no rule matches, so the default applies`, rule: { kind: "fallback" }, matches: [] };
  const top = hits.reduce((a, b) => (RANK[b.outcome] > RANK[a.outcome] ? b : a));
  return { outcome: top.outcome, reason: `${OUTCOME_COPY[top.outcome].verb}: ${top.label}`, rule: { kind: top.kind, id: top.id }, matches: hits.map((h) => h.id) };
}

/** "6 tool rules, 2 file scopes, 3 hosts, $5.00 and 200 steps" */
export function policySummary(p: Policy): string {
  const n = (c: number, one: string, many: string) => `${c} ${c === 1 ? one : many}`;
  const caps = [p.caps.spendUsd !== undefined ? money(p.caps.spendUsd) : "", p.caps.steps !== undefined ? `${p.caps.steps} steps` : ""].filter(Boolean);
  return [n(p.tools.length, "tool rule", "tool rules"), n(p.files.length, "file scope", "file scopes"), n(p.hosts.length, "host", "hosts"), caps.join(" and ")].filter(Boolean).join(", ");
}

export function formatUsage(p: Policy, u: PolicyUsage): string {
  const parts: string[] = [];
  if (u.spentUsd !== undefined) parts.push(`${money(u.spentUsd)}${p.caps.spendUsd !== undefined ? ` of ${money(p.caps.spendUsd)}` : ""}`);
  if (u.steps !== undefined) parts.push(`${u.steps}${p.caps.steps !== undefined ? ` of ${p.caps.steps}` : ""} steps`);
  return `Run so far: ${parts.join(", ")}`;
}

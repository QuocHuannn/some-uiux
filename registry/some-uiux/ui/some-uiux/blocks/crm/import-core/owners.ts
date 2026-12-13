import type { AssignResult, Member, OwnerPlan, OwnerRow, OwnerSplit, Unresolved } from "./types";
import { fold, words } from "./values";

/**
 * import-core / owners: who owns each imported contact. The file names an owner, one person takes all, a round robin
 * shares them, or a field decides; whatever no rule settles goes to the fallback. A name that matches nobody, two
 * people or someone who left is listed with its rows, never handed to a member by accident.
 */

/** The key an owner value is saved under in `OwnerPlan.aliases`. */
export const ownerKey = (value: string) => words(value);

/** The plan a person starts from: owners from the file, the rest round robin over everyone, existing contacts left alone. */
export const DEFAULT_OWNER_PLAN: OwnerPlan = { rules: [{ type: "file" }], fallback: { type: "round-robin" }, aliases: {}, reassignExisting: false };

type Resolved = { member: Member } | { reason: Unresolved["reason"]; candidates: string[] };

/** Match a name or email from the file to the members: whole name or email first, then a first name or any one word that only one member has. */
function resolve(value: string, members: Member[]): Resolved {
  const key = ownerKey(value);
  const exact = members.filter((m) => ownerKey(m.name) === key || (m.email && fold(m.email) === fold(value.trim())));
  const hits = exact.length
    ? exact
    : members.filter((m) => {
        const parts = ownerKey(m.name).split(" ");
        return parts.length > 0 && (parts[0] === key || parts.includes(key));
      });
  const active = hits.filter((m) => m.active);
  if (active.length === 1) return { member: active[0] };
  if (active.length > 1) return { reason: "ambiguous", candidates: active.map((m) => m.id) };
  if (hits.length) return { reason: "inactive", candidates: hits.map((m) => m.id) };
  return { reason: "unmatched", candidates: [] };
}

/**
 * Give every row an owner. Rows keep their order, so the result is the same on every run. Rows that update an existing
 * contact keep that contact's owner unless `plan.reassignExisting`.
 */
export function assignOwners(rows: OwnerRow[], plan: OwnerPlan, members: Member[]): AssignResult {
  const active = members.filter((m) => m.active);
  const byId = new Map(members.map((m) => [m.id, m]));
  const owners: Record<number, string | null> = {};
  const counts = new Map<string, OwnerSplit>(active.map((m) => [m.id, { member: m.id, count: 0, fallback: 0 }]));
  const unresolved = new Map<string, Unresolved>();
  const turns = new Map<number, number>();
  let fallbackTurn = 0;
  let total = 0;

  const give = (line: number, member: string | null, viaFallback: boolean) => {
    owners[line] = member;
    total++;
    const split = member ? counts.get(member) : undefined;
    if (split) {
      split.count++;
      if (viaFallback) split.fallback++;
    }
  };

  rows.forEach((row) => {
    if (row.existing && !plan.reassignExisting) return;
    let settled = false;
    for (const [i, rule] of plan.rules.entries()) {
      if (rule.type === "one") {
        if (byId.get(rule.member)?.active) {
          give(row.line, rule.member, false);
          settled = true;
        }
      } else if (rule.type === "round-robin") {
        const pool = rule.members.filter((id) => byId.get(id)?.active);
        if (pool.length) {
          const turn = turns.get(i) ?? 0;
          turns.set(i, turn + 1);
          give(row.line, pool[turn % pool.length], false);
          settled = true;
        }
      } else if (rule.type === "field") {
        const member = rule.map[(row.values[rule.field] ?? "").trim()];
        if (member && byId.get(member)?.active) {
          give(row.line, member, false);
          settled = true;
        }
      } else {
        const value = (row.values.owner ?? "").trim();
        if (!value) continue;
        const key = ownerKey(value);
        const natural = resolve(value, members);
        const alias = plan.aliases[key] && byId.get(plan.aliases[key])?.active ? plan.aliases[key] : undefined;
        if (!("member" in natural)) {
          const entry = unresolved.get(key);
          if (entry) entry.lines.push(row.line);
          else unresolved.set(key, { value, reason: natural.reason, lines: [row.line], candidates: natural.candidates, ...(alias && { alias }) });
        }
        const target = alias ?? ("member" in natural ? natural.member.id : undefined);
        if (target) {
          give(row.line, target, false);
          settled = true;
        }
      }
      if (settled) break;
    }
    if (settled) return;
    const f = plan.fallback;
    if (f.type === "member" && byId.get(f.member)?.active) give(row.line, f.member, true);
    else if (f.type === "round-robin" && active.length) give(row.line, active[fallbackTurn++ % active.length].id, true);
    else give(row.line, null, true);
  });
  return { owners, split: [...counts.values()], unresolved: [...unresolved.values()], total };
}
